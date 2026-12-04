import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Exercise the real Worker endpoint without spending the account's AI allowance.
const source = await readFile(new URL('../backend/cloudflare-worker.js', import.meta.url), 'utf8');
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
let client = 0;
const feedback = 'Coffee was good but the service was slow.';
async function rewrite(result, throws = false) {
  let calls = 0;
  const response = await worker.fetch(new Request('https://reviewflow.example/api/rewrite-review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-ReviewFlow-Request': 'review-rewrite', 'CF-Connecting-IP': `test-${++client}` },
    body: JSON.stringify({ feedback, language: 'auto' })
  }), { AI: { async run(model, input) {
    calls++;
    assert.equal(model, '@cf/google/gemma-4-26b-a4b-it');
    assert.equal(input.chat_template_kwargs.enable_thinking, false);
    if (throws) throw new Error('Provider unavailable');
    return result;
  } } });
  assert.equal(response.status, 200);
  assert.equal(calls, 1);
  return response.json();
}

for (const text of [
  'The coffee was good, but the service was slow.',
  'कॉफ़ी अच्छी थी, लेकिन सेवा धीमी थी।',
  'Coffee achhi thi, lekin service slow thi.'
]) {
  test(`reads Gemma final content: ${text}`, async () => {
    const result = await rewrite({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: text, reasoning_content: 'Private reasoning must not become the review.' } }] });
    assert.equal(result.aiAvailable, true);
    assert.equal(result.review, text);
  });
}

test('reads wrapped responses and text content parts', async () => {
  const result = await rewrite({ result: { choices: [{ message: { content: [
    { type: 'text', text: 'Good coffee. ' }, { type: 'reasoning', text: 'Ignore this.' }, { type: 'text', text: 'Slow service.' }
  ] }, finish_reason: 'stop' }] } });
  assert.equal(result.aiAvailable, true);
  assert.equal(result.review, 'Good coffee. Slow service.');
});

test('preserves compatibility with legacy responses', async () => {
  const result = await rewrite({ response: feedback });
  assert.equal(result.aiAvailable, true);
  assert.equal(result.review, feedback);
});

for (const [name, result] of [
  ['empty', { choices: [] }],
  ['reasoning only', { choices: [{ message: { content: null, reasoning_content: 'Not a review.' } }] }],
  ['truncated', { choices: [{ finish_reason: 'length', message: { content: 'The coffee was' } }] }],
  ['refusal', { choices: [{ finish_reason: 'stop', message: { content: 'Cannot comply.', refusal: 'Refused' } }] }],
  ['unknown', { unexpected: 'not a review' }]
]) {
  test(`${name} response keeps the original manual draft`, async () => {
    const data = await rewrite(result);
    assert.equal(data.aiAvailable, false);
    assert.equal(data.review, feedback);
  });
}

test('provider failure still keeps the manual draft', async () => {
  const result = await rewrite(null, true);
  assert.equal(result.aiAvailable, false);
  assert.equal(result.review, feedback);
});
