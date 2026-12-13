import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('the initial screen renders a labeled message form with a submit control', async () => {
  const built = await build({
    entryPoints: ['src/App.tsx'],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    jsx: 'automatic',
  })
  const directory = new URL('../node_modules/.cache/route-my-ticket/', import.meta.url)
  await mkdir(directory, { recursive: true })
  const artifact = new URL('render-app.mjs', directory)
  await writeFile(artifact, built.outputFiles[0].text)
  const { default: App } = await import(pathToFileURL(artifact.pathname).href)
  const markup = renderToStaticMarkup(createElement(App))
  assert.match(markup, /<form\b/)
  assert.match(markup, /<label[^>]*for="ticket-message"/)
  assert.match(markup, /<textarea[^>]*id="ticket-message"/)
  assert.match(markup, /<button[^>]*type="submit"/)
})
