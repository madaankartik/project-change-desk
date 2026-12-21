// Talks to any OpenAI-compatible Chat Completions API (Groq, OpenAI, Gemini, OpenRouter...).
// Reliability: per-attempt timeout, retry on 429/5xx/timeout, optional fallback model,
// all inside an overall time budget so the serverless function never runs past its limit.
import { mockCompare } from './changes.js';
import { DEPARTMENTS } from './policy.js';

const MAX_DOC_CHARS = 20000; // keeps prompts (and cost) bounded

export const SYSTEM_PROMPT = `You compare two versions of a real-estate project brief and list what changed.
Return ONLY a JSON object of the form:
{"changes":[{"field":string,"old_value":string|null,"new_value":string|null,
"evidence_old":string,"evidence_new":string,"departments":string[],
"suggested_action":string,"uncertain":boolean,"uncertainty_note":string}]}
Rules:
- Only report differences that actually appear in the text. Never invent changes.
- evidence_old / evidence_new must be exact quotes copied from the respective version ("" if absent).
- departments must be chosen from: ${DEPARTMENTS.join(', ')}.
- Set uncertain=true and explain in uncertainty_note when the department impact or the change itself is inferred rather than stated.
- suggested_action: one short sentence.
- If nothing changed return {"changes":[]}.`;

export function aiConfig() {
  return {
    provider: process.env.AI_PROVIDER || 'openai-compatible',
    baseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    fallbackModel: process.env.AI_FALLBACK_MODEL || '',
    reasoningEffort: process.env.AI_REASONING_EFFORT || '',
    timeoutMs: Number(process.env.AI_TIMEOUT_MS || 25000),
    budgetMs: Number(process.env.AI_TOTAL_BUDGET_MS || 50000),
  };
}

class AIError extends Error {
  constructor(message, { retryable = false } = {}) { super(message); this.retryable = retryable; }
}

async function callOnce(cfg, model, oldText, newText, timeoutMs, { jsonMode = true } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const body = {
    model,
    temperature: 0,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `VERSION OLD:\n"""\n${oldText.slice(0, MAX_DOC_CHARS)}\n"""\n\nVERSION NEW:\n"""\n${newText.slice(0, MAX_DOC_CHARS)}\n"""`,
      },
    ],
  };
  if (jsonMode) body.response_format = { type: 'json_object' };
  if (cfg.reasoningEffort) body.reasoning_effort = cfg.reasoningEffort;

  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
      // Some models reject JSON mode: retry once without it.
      if (res.status === 400 && jsonMode && /response_format|json/i.test(text)) {
        clearTimeout(timer);
        return callOnce(cfg, model, oldText, newText, timeoutMs, { jsonMode: false });
      }
      throw new AIError(`AI API error ${res.status} (${model}): ${text}`, { retryable: res.status === 429 || res.status >= 500 });
    }
    const json = await res.json();
    const raw = json?.choices?.[0]?.message?.content;
    if (!raw) throw new AIError(`AI API returned no content (${model})`, { retryable: true });
    return { raw, model: json.model || model };
  } catch (err) {
    if (err.name === 'AbortError') throw new AIError(`AI request timed out after ${timeoutMs} ms (${model})`, { retryable: true });
    if (err instanceof AIError) throw err;
    throw new AIError(`AI network error (${model}): ${err.message}`, { retryable: true });
  } finally {
    clearTimeout(timer);
  }
}

// Returns { raw: string, model: string }. Throws with a readable message when every attempt fails.
export async function compareWithAI(oldText, newText) {
  const cfg = aiConfig();
  if (cfg.provider === 'mock') {
    return { raw: JSON.stringify(mockCompare(oldText, newText)), model: 'mock-rule-diff' };
  }
  if (!cfg.apiKey) throw new Error('AI_API_KEY is not configured');

  // primary, primary again, then fallback (if configured)
  const plan = [cfg.model, cfg.model];
  if (cfg.fallbackModel && cfg.fallbackModel !== cfg.model) plan.push(cfg.fallbackModel);

  const started = Date.now();
  const errors = [];
  for (let i = 0; i < plan.length; i++) {
    const remaining = cfg.budgetMs - (Date.now() - started);
    if (remaining < 3000) break;
    try {
      return await callOnce(cfg, plan[i], oldText, newText, Math.min(cfg.timeoutMs, remaining));
    } catch (err) {
      errors.push(err.message);
      console.warn(`[ai] attempt ${i + 1} failed: ${err.message}`);
      if (!err.retryable) break;
      await new Promise((r) => setTimeout(r, 1000 * (i + 1)));
    }
  }
  throw new Error(errors.at(-1) || 'AI request failed');
}
