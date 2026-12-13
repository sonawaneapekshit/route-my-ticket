import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { transform } from 'esbuild'

const { code } = await transform(await readFile(new URL('../src/api.ts', import.meta.url), 'utf8'), {
  loader: 'ts', format: 'esm',
})
const { classifyTicket, extractScreenshot, screenshotMime } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

const valid = {
  team: 'billing',
  probabilities: { billing: 0.8, technical: 0.15, sales: 0.05 },
  inference_ms: 46.7,
  model_id: 'convaiinnovations/laya',
  model_revision: 'test-revision',
}

test('a complete classification sends the message and preserves the returned decision', async t => {
  let submitted
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    submitted = { url, method: options.method, body: JSON.parse(options.body) }
    return Response.json(valid)
  })
  assert.deepEqual(await classifyTicket('Refund the duplicate charge.'), valid)
  assert.deepEqual(submitted, {
    url: '/api/classify', method: 'POST', body: { message: 'Refund the duplicate charge.' },
  })
})

test('malformed successful responses become recoverable errors before result rendering', async t => {
  const cases = [
    ['missing inference time', { ...valid, inference_ms: undefined }],
    ['text inference time', { ...valid, inference_ms: '46.7' }],
    ['negative inference time', { ...valid, inference_ms: -1 }],
    ['missing revision', { ...valid, model_revision: undefined }],
    ['numeric revision', { ...valid, model_revision: 42 }],
    ['empty model identity', { ...valid, model_id: ' ' }],
    ['unknown team', { ...valid, team: 'other' }],
    ['missing probability', { ...valid, probabilities: { billing: 0.8, technical: 0.2 } }],
    ['extra probability', { ...valid, probabilities: { ...valid.probabilities, other: 0 } }],
    ['text probability', { ...valid, probabilities: { ...valid.probabilities, billing: '0.8' } }],
    ['null probability', { ...valid, probabilities: { ...valid.probabilities, billing: null } }],
    ['negative probability', { ...valid, probabilities: { billing: 0.8, technical: 0.3, sales: -0.1 } }],
    ['probability over one', { ...valid, probabilities: { billing: 1.1, technical: 0, sales: 0 } }],
    ['invalid probability total', { ...valid, probabilities: { billing: 0.2, technical: 0.2, sales: 0.2 } }],
    ['null response', null],
  ]
  for (const [name, body] of cases) {
    await t.test(name, async child => {
      child.mock.method(globalThis, 'fetch', async () => Response.json(body))
      await assert.rejects(classifyTicket('Refund the duplicate charge.'), /unexpected response/i)
    })
  }
})

test('ticket fields are sent as given', async t => {
  let body
  t.mock.method(globalThis, 'fetch', async (_url, options) => { body = JSON.parse(options.body); return Response.json(valid) })
  await classifyTicket({ title: 'Receipt', screenshot_text: 'ERR 404' })
  assert.deepEqual(body, { title: 'Receipt', screenshot_text: 'ERR 404' })
})

test('screenshot type and size are checked before upload', () => {
  assert.equal(screenshotMime(new File(['x'], 'a.PNG')), 'image/png')
  assert.equal(screenshotMime(new File(['x'], 'a.jpg', { type: 'image/jpeg' })), 'image/jpeg')
  assert.throws(() => screenshotMime(new File(['x'], 'a.gif', { type: 'image/gif' })), /PNG or JPEG/)
  assert.throws(() => screenshotMime(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'a.png')), /5 MiB/)
})

test('screenshot reading posts raw bytes and keeps only known fields', async t => {
  let sent
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, type: options.headers['Content-Type'] }
    return Response.json({ text: ' ERR 404 ', engine: 'Other', comparison: 'differ', alternate_text: 'ERR 4O4' })
  })
  const reading = await extractScreenshot(new File(['x'], 'a.png'), 'image/png', new AbortController().signal)
  assert.deepEqual(sent, { url: '/api/screenshot-text', type: 'image/png' })
  assert.deepEqual(reading, { text: 'ERR 404', engine: undefined, comparison: 'differ', alternate_text: 'ERR 4O4' })
})

test('screenshot errors surface the server message or a fallback', async t => {
  const signal = new AbortController().signal
  const file = new File(['x'], 'a.png')
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: { code: 'no_text', message: 'No readable text found.' } }, { status: 422 }))
  await assert.rejects(extractScreenshot(file, 'image/png', signal), /No readable text found\./)
  t.mock.method(globalThis, 'fetch', async () => new Response('bad gateway', { status: 502 }))
  await assert.rejects(extractScreenshot(file, 'image/png', signal), /Python server is running/)
  t.mock.method(globalThis, 'fetch', async () => Response.json({ text: '  ' }))
  await assert.rejects(extractScreenshot(file, 'image/png', signal), /No readable text/)
})
