import { useEffect, useRef, useState, type FormEvent } from 'react'
import { classifyTicket, extractScreenshot, type Classification, type ScreenshotReading, type Team, screenshotMime } from './api'
import RoutingComparison from './RoutingComparison'
import tickets from './routing-cases.json'

const teams: { id: Team; name: string; description: string }[] = [
  { id: 'billing', name: 'Billing', description: 'Payments, invoices, and refunds' },
  { id: 'technical', name: 'Technical', description: 'Bugs, outages, and product issues' },
  { id: 'sales', name: 'Sales', description: 'Pricing, plans, and purchases' },
]

const samples = [
  { name: 'Billing', message: 'I was charged twice for my subscription. Please refund the duplicate payment.' },
  { name: 'Technical', message: 'The app crashes whenever I upload a PDF.' },
  { name: 'Sales', message: 'Can you share pricing for a team of 25 people?' },
  { name: 'Mixed', message: 'I want to upgrade, but checkout keeps failing.' },
]

function RouteIcon({ large = false }: { large?: boolean }) {
  return (
    <svg width={large ? 34 : 24} height={large ? 34 : 24} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 7h8a4 4 0 0 1 4 4v6M14 7l-3-3m3 3-3 3M18 17l-3-3m3 3 3-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6" cy="7" r="2" fill="currentColor" />
      <circle cx="6" cy="17" r="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M6 9v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

export default function App() {
  const [message, setMessage] = useState('')
  const [title, setTitle] = useState('')
  const [screenshotText, setScreenshotText] = useState('')
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState('')
  const [zoomed, setZoomed] = useState(false)
  const [ocr, setOcr] = useState<ScreenshotReading | null>(null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const [reading, setReading] = useState(false)
  const [imageError, setImageError] = useState('')
  const upload = useRef<AbortController | null>(null)
  useEffect(() => () => upload.current?.abort(), [])
  const [result, setResult] = useState<Classification | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function clearResult() {
    setResult(null)
    setError('')
  }

  function resetImage() {
    upload.current?.abort()
    upload.current = null
    setReading(false)
    setImageError('')
    setFileName('')
    setPreview('')
    setZoomed(false)
    setOcr(null)
    setScreenshotText('')
    clearResult()
  }

  function loadExample(next: string) {
    resetImage()
    setTitle('')
    setMessage(next)
  }

  async function readScreenshot(file: File) {
    resetImage()
    const controller = new AbortController()
    upload.current = controller
    setFileName(file.name)
    setReading(true)
    const timer = window.setTimeout(() => controller.abort(), 65_000)
    try {
      const mime = screenshotMime(file)
      setPreview(URL.createObjectURL(file))
      const response = await extractScreenshot(file, mime, controller.signal)
      if (upload.current === controller) {
        setOcr(response)
        setScreenshotText(response.text)
      }
    } catch (failure) {
      if (upload.current === controller) setImageError(controller.signal.aborted
        ? 'Reading timed out. Choose a smaller screenshot or type the text.'
        : failure instanceof Error && !(failure instanceof TypeError) ? failure.message : 'Cannot reach the Python server. You can still type your ticket.')
    } finally {
      window.clearTimeout(timer)
      if (upload.current === controller) setReading(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || reading) return
    const ticket = {
      title: title.trim() || undefined,
      message: message.trim() || undefined,
      screenshot_text: screenshotText.trim() || undefined,
    }
    if (!ticket.title && !ticket.message && !ticket.screenshot_text) {
      setError('Add a title, description, or readable screenshot before classifying.')
      return
    }
    setPending(true)
    setError('')
    setResult(null)
    try {
      setResult(await classifyTicket(ticket))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  const suggestedTeam = teams.find(team => team.id === result?.team)
  const selectedCase = title.trim() || screenshotText.trim() ? undefined : tickets.find(ticket => ticket.message === message)

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Route My Ticket home">
          <span className="brand-mark"><RouteIcon /></span>
          <span>route<span className="brand-light">my</span>ticket<span className="brand-dot">.</span></span>
        </a>
        <nav aria-label="Project navigation">
          <span className="header-note">A full-stack learning project</span>
          <a className="slides-link" href="/slides/">View slides <span aria-hidden="true">↗</span></a>
        </nav>
      </header>

      <main>
        <section className="introduction" aria-labelledby="page-title">
          <div className="eyebrow"><span className="small-dot" /> THE LAYA PLAYGROUND</div>
          <h1 id="page-title">Route My Ticket</h1>
          <p>See how an AI model chooses the right support team.</p>
          <div className="intro-details"><span>One message.</span><span>Three possible teams.</span><span>A decision you can explore.</span></div>
        </section>

        <div className="workspace">
          <section className="panel input-panel" aria-labelledby="input-title">
            <div className="panel-heading">
              <span className="step-number">01</span>
              <div><h2 id="input-title">Write a ticket</h2><p>Start with an example, or try your own.</p></div>
            </div>
            <div className="sample-area">
              <span className="field-caption">TRY AN EXAMPLE</span>
              <div className="sample-buttons">
                {samples.map(sample => (
                  <button key={sample.name} type="button" aria-label={`${sample.name} example`} disabled={pending}
                    className={`sample-button ${message === sample.message ? 'selected' : ''}`}
                    onClick={() => loadExample(sample.message)}>
                    {sample.name}<span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
              <div className="case-picker">
                <label htmlFor="routing-case">Explore a routing case</label>
                <select id="routing-case" disabled={pending} value={selectedCase?.message ?? ''}
                  onChange={event => loadExample(event.target.value)}>
                  <option value="" disabled>Choose a situation…</option>
                  {[false, true].map(mixed => (
                    <optgroup key={String(mixed)} label={mixed ? 'Mixed requests' : 'Single requests'}>
                      {tickets.filter(ticket => ticket.mixed === mixed).map(ticket =>
                        <option key={ticket.title} value={ticket.message}>{ticket.title}</option>
                      )}
                    </optgroup>
                  ))}
                </select>
                {selectedCase && <p className="case-reason"><strong>Expected team · <span className="team-name">{selectedCase.expected}</span></strong>. {selectedCase.reason}</p>}
              </div>
            </div>
            <form onSubmit={submit} noValidate>
              <div className="label-row"><label htmlFor="ticket-title">Ticket title</label></div>
              <input id="ticket-title" className="ticket-title" value={title} disabled={pending} placeholder="e.g. Receipt download fails"
                onChange={event => { setTitle(event.target.value); clearResult() }} />
              <div className="label-row"><label htmlFor="ticket-message">Description</label></div>
              <textarea id="ticket-message" value={message} onChange={event => { setMessage(event.target.value); clearResult() }}
                disabled={pending} rows={4} placeholder="What happened?"
                aria-invalid={Boolean(error)} aria-describedby={`message-help${error ? ' ticket-error' : ''}`} />
              <div className="screenshot-field">
                <label htmlFor="ticket-image">Add screenshot</label>
                <input id="ticket-image" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" disabled={pending}
                  aria-describedby="upload-help" onChange={event => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void readScreenshot(file)
                  }} />
                <p id="upload-help" className="input-help">PNG or JPEG, up to 5 MiB. Review the extracted English text before submitting.</p>
                {fileName && <div className="attachment"><span>{fileName}</span><button type="button" className="clear-button" disabled={pending} onClick={resetImage}>Remove screenshot</button></div>}
                {preview && <>
                  <div className="original-screenshot" tabIndex={zoomed ? 0 : undefined}>
                    <img src={preview} className={zoomed ? 'original-size' : ''} alt="Original ticket screenshot for comparison" />
                  </div>
                  <button type="button" className="clear-button" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>
                    {zoomed ? 'Fit to width' : 'View at original size'}
                  </button>
                </>}
                {reading && <p role="status">Reading screenshot…</p>}
                {imageError && <p role="alert" className="error-message">{imageError}</p>}
                {preview && !reading && <>
                  {ocr?.comparison === 'agree' && <p className="ocr-note">Tesseract and RapidOCR returned the same words.</p>}
                  {ocr?.comparison === 'single' && <p className="ocr-note">Only {ocr.engine} returned text. Compare it with the image.</p>}
                  {ocr?.comparison === 'differ' && <div className="ocr-alternate">
                    <strong>The two readings differ.</strong>
                    <p>Compare this RapidOCR reading with the editable Tesseract text below.</p>
                    <pre>{ocr.alternate_text}</pre>
                  </div>}
                  <label htmlFor="screenshot-text">Screenshot text</label>
                  <textarea id="screenshot-text" rows={3} disabled={pending} value={screenshotText} aria-describedby="context-help"
                    onChange={event => { setScreenshotText(event.target.value); clearResult() }} />
                  <p className="input-help" id="context-help">Check codes and amounts against the image. Add visual clues, such as which button is disabled.</p>
                </>}
              </div>
              <p id="message-help" className="input-help">A title, description, or readable screenshot is enough.</p>
              {error && <div id="ticket-error" className="error-message" role="alert"><span aria-hidden="true">!</span><p>{error}</p></div>}
              <div className="form-actions">
                <button className="primary-button" type="submit" disabled={pending || reading}>
                  {pending ? <><span className="spinner" aria-hidden="true" />Classifying…</> : <>Classify ticket <span aria-hidden="true">→</span></>}
                </button>
                <button className="clear-button" type="button" aria-label="Clear message" disabled={pending || !(message || title || fileName)} onClick={() => loadExample('')}>Clear</button>
              </div>
            </form>
            <div className="model-note"><span className="small-dot" /> Powered by Laya <span className="note-divider">/</span> Local model inference</div>
          </section>

          <section className={`panel result-panel ${result ? 'has-result' : ''}`} aria-labelledby="result-title" aria-busy={pending}>
            <div className="panel-heading">
              <span className="step-number">02</span>
              <div><h2 id="result-title">Explore the result</h2><p>See the choice and how the teams compare.</p></div>
              {result && <span className="result-tag">Prediction</span>}
            </div>
            <div className="result-content" role="status" aria-live="polite" aria-atomic="true">
              {pending ? (
                <div className="empty-result loading-result">
                  <div className="empty-icon"><span className="spinner large-spinner" aria-hidden="true" /></div>
                  <h3>Laya is reading your message…</h3>
                  <p>The backend is asking the model<br />which team is the best match.</p>
                </div>
              ) : result && suggestedTeam ? (
                <div className="prediction">
                  <div className="suggestion">
                    <div><span className="field-caption">SUGGESTED TEAM</span><h3>{suggestedTeam.name}</h3><p>{suggestedTeam.description}</p></div>
                    <span className="suggestion-icon" aria-hidden="true">↗</span>
                  </div>
                  {selectedCase && <p className="case-reason">{result.team === selectedCase.expected
                    ? 'Matches the expected team for this case.'
                    : <>The case expects <strong className="team-name">{selectedCase.expected}</strong>. {selectedCase.reason}</>}</p>}
                  <div className="distribution"><h4>How the teams compare</h4>
                    {teams.map(team => {
                      const percentage = result.probabilities[team.id] * 100
                      return <div className={`probability-row ${team.id === result.team ? 'winning' : ''}`} key={team.id}>
                        <div className="probability-label"><span>{team.name}</span><span>{percentage.toFixed(1)}%</span></div>
                        <div className="probability-track" aria-hidden="true"><div style={{ width: `${percentage}%` }} /></div>
                      </div>
                    })}
                  </div>
                  <p className="probability-explanation">These are model estimates, not a guarantee that the chosen team is correct.</p>
                  <dl className="prediction-details"><div><dt>Model</dt><dd>{result.model_id}</dd></div><div><dt>Inference</dt><dd>{result.inference_ms.toFixed(1)} ms</dd></div><div><dt>Revision</dt><dd title={result.model_revision}>{result.model_revision.slice(0, 12)}</dd></div></dl>
                </div>
              ) : (
                <div className="empty-result">
                  <div className="empty-icon"><RouteIcon large /></div>
                  <h3>Your result will appear here.</h3>
                  <p>Classify a message to see how Laya<br />weighs the three possible teams.</p>
                  <div className="empty-bars" aria-hidden="true"><span /><span /><span /></div>
                </div>
              )}
            </div>
          </section>
        </div>

        <RoutingComparison />

        <section className="learning-section" aria-labelledby="journey-title">
          <div className="learning-heading"><span className="field-caption">THE FULL-STACK CONNECTION</span><h2 id="journey-title">A small form. A complete journey.</h2></div>
          <div className="journey">
            <div className="journey-step"><span className="journey-icon" aria-hidden="true">01</span><div><h3>Browser</h3><p>Captures your message<br />and displays the result.</p></div></div>
            <span className="journey-arrow" aria-hidden="true">→</span>
            <div className="journey-step"><span className="journey-icon" aria-hidden="true">02</span><div><h3>Backend</h3><p>Validates the request<br />and calls the model.</p></div></div>
            <span className="journey-arrow" aria-hidden="true">→</span>
            <div className="journey-step"><span className="journey-icon" aria-hidden="true">03</span><div><h3>Laya</h3><p>Scores the allowed teams<br />and returns a decision.</p></div></div>
          </div>
        </section>
      </main>
      <footer><span>Made for frontend developers learning full stack.</span><span>React <span aria-hidden="true">·</span> FastAPI <span aria-hidden="true">·</span> Laya</span></footer>
    </div>
  )
}
