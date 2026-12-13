import { expect, test } from '@playwright/test'

test('browser renders genuine backend/model output for a sample and an original edit', async ({ page, request }) => {
  const health = await request.get('/api/health')
  expect(health.ok(), 'Start the real model backend on port 8000 before this check.').toBe(true)
  const identity = await health.json()
  expect(identity.model_id).toBe('convaiinnovations/laya')
  await page.goto('/')
  for (const message of [
    'I was charged twice for my subscription. Please refund the duplicate payment.',
    'Our whole team cannot sign in after the latest app update.',
  ]) {
    await page.getByLabel('Description', { exact: true }).fill(message)
    const responsePromise = page.waitForResponse(response => response.url().endsWith('/api/classify'))
    await page.getByRole('button', { name: 'Classify ticket' }).click()
    const response = await responsePromise
    expect(response.ok()).toBe(true)
    const answer = await response.json()
    await expect(page.getByRole('heading', { name: answer.team[0].toUpperCase() + answer.team.slice(1), exact: true })).toBeVisible()
    for (const probability of Object.values(answer.probabilities) as number[]) {
      await expect(page.getByText(`${(probability * 100).toFixed(1)}%`, { exact: true }).first()).toBeVisible()
    }
    expect(answer.model_revision).toBe(identity.model_revision)
  }
})

test('a screenshot alone reaches local OCR and the real routing model', async ({ page }) => {
  await page.goto('/')
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 110
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = '36px sans-serif'
    ctx.fillStyle = 'black'
    ctx.fillText('Download receipt failed 404', 16, 62)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await page.getByLabel('Add screenshot').setInputFiles({
    name: 'receipt.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64'),
  })
  const review = page.getByLabel('Screenshot text', { exact: true })
  await expect(review).toHaveValue(/404/, { timeout: 65_000 })
  const corrected = (await review.inputValue()).replace('404', '403')
  await review.fill(corrected)
  const prediction = page.waitForResponse(r => r.url().endsWith('/api/classify'))
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  const response = await prediction
  expect(response.ok()).toBe(true)
  expect(response.request().postDataJSON()).toEqual({ screenshot_text: corrected })
  const { team } = await response.json()
  await expect(page.getByRole('heading', { name: team[0].toUpperCase() + team.slice(1), exact: true })).toBeVisible({ timeout: 10000 })
})
