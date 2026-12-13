export type Team = 'billing' | 'technical' | 'sales'

export type Classification = {
  team: Team
  probabilities: Record<Team, number>
  inference_ms: number
  model_id: string
  model_revision: string
}

type Ticket = { title?: string; message?: string; screenshot_text?: string }

export type ScreenshotReading = {
  text: string
  engine?: 'Tesseract' | 'RapidOCR'
  comparison?: 'agree' | 'differ' | 'single'
  alternate_text?: string
}

export function screenshotMime(file: File): string {
  const mime = file.type || (/\.png$/i.test(file.name) ? 'image/png' : /\.jpe?g$/i.test(file.name) ? 'image/jpeg' : '')
  if (!['image/jpeg', 'image/png'].includes(mime)) throw new Error('Choose a PNG or JPEG screenshot.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a screenshot of 5 MiB or less.')
  return mime
}

export async function extractScreenshot(file: File, mime: string, signal: AbortSignal): Promise<ScreenshotReading> {
  const response = await fetch('/api/screenshot-text', {
    method: 'POST', body: file, headers: { 'Content-Type': mime }, signal,
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(body?.error?.message || 'Check that the Python server is running, then choose the screenshot again.')
  if (typeof body?.text !== 'string' || !body.text.trim()) throw new Error('No readable text found. Try another screenshot or type the text.')
  return {
    text: body.text.trim(),
    engine: ['Tesseract', 'RapidOCR'].includes(body.engine) ? body.engine : undefined,
    comparison: ['agree', 'differ', 'single'].includes(body.comparison) ? body.comparison : undefined,
    alternate_text: typeof body.alternate_text === 'string' ? body.alternate_text : undefined,
  }
}

export async function classifyTicket(ticket: string | Ticket, signal?: AbortSignal): Promise<Classification> {
  let response: Response
  try {
    response = await fetch('/api/classify', {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(typeof ticket === 'string' ? { message: ticket } : ticket),
    })
  } catch {
    throw new Error('Cannot reach the backend. Start the Python server on port 8000, then try again.')
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.error?.message || 'The backend could not classify this message. Please try again.')
  }
  const teams = ['billing', 'technical', 'sales']
  const probabilities = body?.probabilities
  if (
    !body || !teams.includes(body.team) ||
    !probabilities || Object.keys(probabilities).length !== teams.length ||
    !teams.every(team => Number.isFinite(probabilities[team]) && probabilities[team] >= 0 && probabilities[team] <= 1) ||
    Math.abs(teams.reduce((total, team) => total + probabilities[team], 0) - 1) > 0.001 ||
    !Number.isFinite(body.inference_ms) || body.inference_ms < 0 ||
    typeof body.model_id !== 'string' || !body.model_id.trim() ||
    typeof body.model_revision !== 'string' || !body.model_revision.trim()
  ) {
    throw new Error('The backend sent an unexpected response. Please try again.')
  }
  return body as Classification
}
