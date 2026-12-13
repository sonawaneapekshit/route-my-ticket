import { expect, test } from '@playwright/test'
import tickets from '../src/routing-cases.json' with { type: 'json' }

const result = {
  team: 'billing',
  probabilities: { billing: 0.82, technical: 0.12, sales: 0.06 },
  inference_ms: 46.7,
  model_id: 'convaiinnovations/laya',
  model_revision: 'test-revision',
}

test('sample is editable, a real form submits JSON, and the answer renders', async ({ page }) => {
  await page.route('**/api/classify', async route => {
    expect(route.request().postDataJSON()).toEqual({
      message: 'I was charged twice for my subscription. Please refund the duplicate payment.',
    })
    await route.fulfill({ json: result })
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Route My Ticket', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Billing example' }).click()
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  await expect(page.getByText('82.0%', { exact: true })).toBeVisible()
  await expect(page.getByText('12.0%', { exact: true })).toBeVisible()
  await expect(page.getByText('6.0%', { exact: true })).toBeVisible()
  await expect(page.getByText('convaiinnovations/laya', { exact: true })).toBeVisible()
})

test('blank text shows validation and sends no request', async ({ page }) => {
  let requests = 0
  await page.route('**/api/classify', route => {
    requests += 1
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Description', { exact: true }).fill('   ')
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('alert')).toContainText('Add a title')
  expect(requests).toBe(0)
})

test('choose a mixed case, compare its prediction, then edit the message', async ({ page }) => {
  const ticket = tickets.find(item => item.title === 'Broken receipt download')!
  await page.route('**/api/classify', route => {
    expect(route.request().postDataJSON()).toEqual({ message: ticket.message })
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  const picker = page.getByLabel('Explore a routing case')
  await picker.selectOption({ label: ticket.title })
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue(ticket.message)
  await expect(page.getByText(ticket.reason, { exact: false }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByText(/The case expects technical/i)).toBeVisible()
  await page.getByLabel('Description', { exact: true }).fill('Could you send a copy of my receipt?')
  await expect(picker).toHaveValue('')
  await expect(page.getByText(/The case expects technical/i)).toHaveCount(0)
})

test('comparison retains finished rows on failure and counts only actual matches', async ({ page }) => {
  const messages: string[] = []
  await page.route('**/api/classify', route => {
    messages.push(route.request().postDataJSON().message)
    return messages.length === 2 ? route.abort() : route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByText(/Compare routing on.*labeled tickets/).click()
  await page.getByRole('button', { name: 'Run comparison' }).click()
  await expect(page.getByRole('alert')).toContainText('comparison stopped')
  await expect(page.getByText(/1 of 9 classified/)).toBeVisible()
  await page.getByRole('button', { name: 'Retry comparison' }).click()
  await expect(page.getByText('9 of 9 classified · 3 matched the expected team')).toBeVisible()
  await expect(page.getByText('Mismatch', { exact: true })).toHaveCount(6)
  expect(messages).toEqual([tickets[0].message, tickets[1].message, ...tickets.slice(1).map(ticket => ticket.message)])
})

test('pending request freezes the input snapshot; an edit clears its result', async ({ page }) => {
  let release: () => void = () => {}
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/classify', async route => {
    await pending
    await route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Billing example' }).click()
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByLabel('Description', { exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Technical example' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Clear message' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Classifying…' })).toBeDisabled()
  release()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  await page.getByLabel('Description', { exact: true }).fill('The app crashes when I open my account.')
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toHaveCount(0)
  await expect(page.getByText('Your result will appear here.')).toBeVisible()
})

test('API failure preserves the message and a retry can succeed', async ({ page }) => {
  let attempt = 0
  await page.route('**/api/classify', route => {
    attempt += 1
    return attempt === 1
      ? route.fulfill({ status: 500, json: { error: { code: 'prediction_failed', message: 'The model could not classify this message. Please try again.' } } })
      : route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Description', { exact: true }).fill('Please refund the extra charge.')
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('alert')).toContainText('Please try again')
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Please refund the extra charge.')
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
})

test('network failure explains how to reconnect without losing input', async ({ page }) => {
  await page.route('**/api/classify', route => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Technical example' }).click()
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('alert')).toContainText('backend')
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('The app crashes whenever I upload a PDF.')
  await expect(page.getByRole('button', { name: 'Classify ticket' })).toBeEnabled()
})

test('an incomplete success response preserves the form and permits a successful retry', async ({ page }) => {
  let attempt = 0
  await page.route('**/api/classify', route => route.fulfill({
    json: ++attempt === 1 ? { team: 'billing', probabilities: result.probabilities } : result,
  }))
  await page.goto('/')
  await page.getByLabel('Description', { exact: true }).fill('Please refund the extra charge.')
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('alert')).toContainText('unexpected response')
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Please refund the extra charge.')
  await expect(page.getByText('Your result will appear here.')).toBeVisible()
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
})

test('too-long input shows no partial result', async ({ page }) => {
  await page.route('**/api/classify', route => route.fulfill({
    status: 422,
    json: { error: { code: 'input_too_long', message: 'This message is too long. Please shorten it and try again.' } },
  }))
  await page.goto('/')
  await page.getByLabel('Description', { exact: true }).fill('A long ticket to classify.')
  await page.getByRole('button', { name: 'Classify ticket' }).click()
  await expect(page.getByRole('alert')).toContainText('shorten')
  await expect(page.getByText('Your result will appear here.')).toBeVisible()
})

test('narrow layout fits the screen and the form is keyboard accessible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByLabel('Description', { exact: true }).focus()
  await expect(page.getByLabel('Description', { exact: true })).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await expect(page.getByRole('link', { name: /slides/i })).toBeVisible()
})

test('review screenshot text and route it alone or with typed fields', async ({ page }) => {
  const sent: object[] = []
  await page.route('**/api/screenshot-text', route => route.fulfill({ json: {
    text: 'ERR 4O4', engine: 'Tesseract', comparison: 'differ', alternate_text: 'ERR 404',
  } }))
  await page.route('**/api/classify', route => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Add screenshot').setInputFiles({
    name: 'receipt.png', mimeType: 'image/png', buffer: Buffer.from('browser fixture'),
  })
  const review = page.getByLabel('Screenshot text', { exact: true })
  await expect(review).toHaveValue('ERR 4O4')
  await expect(page.getByText('The two readings differ.')).toBeVisible()
  await expect(page.getByText('ERR 404', { exact: true })).toBeVisible()
  await review.fill('ERR 404')
  const classify = page.getByRole('button', { name: 'Classify ticket' })
  await classify.click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  await page.getByLabel('Ticket title').fill('Receipt')
  await page.getByLabel('Description', { exact: true }).fill('Download failed')
  await classify.click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remove screenshot' }).click()
  await expect(page.getByText('The two readings differ.')).toHaveCount(0)
  await page.getByLabel('Description', { exact: true }).fill('')
  await classify.click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  expect(sent).toEqual([
    { screenshot_text: 'ERR 404' },
    { title: 'Receipt', message: 'Download failed', screenshot_text: 'ERR 404' },
    { title: 'Receipt' },
  ])
})

test('an unreadable screenshot keeps typed fields and allows manual text', async ({ page }) => {
  const sent: object[] = []
  await page.route('**/api/screenshot-text', route => route.fulfill({ status: 422, json: {
    error: { code: 'no_text', message: 'No readable text found. Review the image and enter any relevant details.' },
  } }))
  await page.route('**/api/classify', route => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: result })
  })
  await page.goto('/')
  await page.getByLabel('Ticket title').fill('Receipt download')
  await page.getByLabel('Add screenshot').setInputFiles({
    name: 'blurry.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('browser fixture'),
  })
  await expect(page.getByRole('alert')).toContainText('No readable text found')
  await expect(page.getByLabel('Ticket title')).toHaveValue('Receipt download')
  const classify = page.getByRole('button', { name: 'Classify ticket' })
  await classify.click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  await page.getByLabel('Screenshot text', { exact: true }).fill('Error 404')
  await classify.click()
  await expect(page.getByRole('heading', { name: 'Billing', exact: true })).toBeVisible()
  expect(sent).toEqual([{ title: 'Receipt download' }, { title: 'Receipt download', screenshot_text: 'Error 404' }])
})

test('an unsupported file is rejected without an upload', async ({ page }) => {
  let uploads = 0
  await page.route('**/api/screenshot-text', route => { uploads++; return route.abort() })
  await page.goto('/')
  await page.getByLabel('Add screenshot').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('x') })
  await expect(page.getByRole('alert')).toContainText('Choose a PNG or JPEG screenshot.')
  expect(uploads).toBe(0)
})
