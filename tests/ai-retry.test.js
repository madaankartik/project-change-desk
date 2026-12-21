// AI reliability: a 503 from the provider is retried, then the fallback model is used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareWithAI } from '../lib/ai.js';

test('retries a busy (503) provider and falls back to the second model', async () => {
  Object.assign(process.env, { AI_PROVIDER: 'openai-compatible', AI_API_KEY: 'test', AI_MODEL: 'primary', AI_FALLBACK_MODEL: 'backup', AI_BASE_URL: 'http://ai.test/v1' });
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const { model } = JSON.parse(init.body);
    calls.push(model);
    if (model === 'primary') return new Response('{"error":"overloaded"}', { status: 503 });
    return Response.json({ model, choices: [{ message: { content: '{"changes":[]}' } }] });
  };
  try {
    const out = await compareWithAI('a', 'b');
    assert.deepEqual(calls, ['primary', 'primary', 'backup']);
    assert.equal(out.model, 'backup');
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('does not retry a non-retryable error (401 bad key)', async () => {
  Object.assign(process.env, { AI_PROVIDER: 'openai-compatible', AI_API_KEY: 'bad', AI_MODEL: 'm', AI_FALLBACK_MODEL: '' });
  let n = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => { n++; return new Response('unauthorized', { status: 401 }); };
  try {
    await assert.rejects(compareWithAI('a', 'b'), /401/);
    assert.equal(n, 1);
  } finally {
    globalThis.fetch = realFetch;
  }
});
