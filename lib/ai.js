// Talks to any OpenAI-compatible Chat Completions API (OpenAI, Gemini, Groq, OpenRouter...).
import { mockCompare } from './changes.js';
import { DEPARTMENTS } from './policy.js';

const MAX_DOC_CHARS = 20000; // keeps prompts (and cost) bounded

const SYSTEM_PROMPT = `You compare two versions of a real-estate project brief and list what changed.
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
    timeoutMs: Number(process.env.AI_TIMEOUT_MS || 25000),
  };
}

// Returns { raw: string, model: string }. Throws on timeout / HTTP error.
export async function compareWithAI(oldText, newText) {
  const cfg = aiConfig();
  if (cfg.provider === 'mock') {
    return { raw: JSON.stringify(mockCompare(oldText, newText)), model: 'mock-rule-diff' };
  }
  if (!cfg.apiKey) throw new Error('AI_API_KEY is not configured');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `VERSION OLD:\n"""\n${oldText.slice(0, MAX_DOC_CHARS)}\n"""\n\nVERSION NEW:\n"""\n${newText.slice(0, MAX_DOC_CHARS)}\n"""`,
          },
        ],
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`AI API error ${res.status}: ${body.slice(0, 200)}`);
    }
    const json = await res.json();
    const raw = json?.choices?.[0]?.message?.content;
    if (!raw) throw new Error('AI API returned no content');
    return { raw, model: json.model || cfg.model };
  } catch (err) {
    if (err.name === 'AbortError') throw new Error(`AI request timed out after ${cfg.timeoutMs} ms`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
