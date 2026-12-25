import assert from 'node:assert/strict'
import test from 'node:test'
import {
  readJsonBody,
  RequestBodyTooLargeError,
  UnsupportedJsonContentTypeError,
} from '../supabase/functions/_shared/requestBody.ts'

test('JSON request bodies are typed and size-limited', async () => {
  const valid = await readJsonBody(
    new Request('https://example.test', {
      body: JSON.stringify({ ok: true }),
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      method: 'POST',
    }),
    64,
  )
  assert.deepEqual(valid, { ok: true })
  await assert.rejects(
    readJsonBody(
      new Request('https://example.test', {
        body: '{}',
        headers: { 'Content-Type': 'text/plain' },
        method: 'POST',
      }),
      64,
    ),
    UnsupportedJsonContentTypeError,
  )
  await assert.rejects(
    readJsonBody(
      new Request('https://example.test', {
        body: JSON.stringify({ value: 'x'.repeat(100) }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      }),
      32,
    ),
    RequestBodyTooLargeError,
  )
})
