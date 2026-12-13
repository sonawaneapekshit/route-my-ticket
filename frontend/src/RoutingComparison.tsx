import { useState } from 'react'
import { classifyTicket, type Team } from './api'
import tickets from './routing-cases.json'

export default function RoutingComparison() {
  const [predictions, setPredictions] = useState<Team[]>([])
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const complete = predictions.length === tickets.length
  const matches = predictions.filter((team, index) => team === tickets[index].expected).length

  async function run() {
    if (running) return
    setRunning(true)
    setError('')
    const start = complete ? 0 : predictions.length
    if (complete) setPredictions([])
    try {
      for (const ticket of tickets.slice(start)) {
        const { team } = await classifyTicket(ticket.message, AbortSignal.timeout(60_000))
        setPredictions(previous => [...previous, team])
      }
    } catch {
      setError('The comparison stopped. Check that the Python server on port 8000 is ready, then retry.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <details className="panel comparison">
      <summary>Compare routing on {tickets.length} labeled tickets</summary>
      <div className="comparison-body">
        <p>Six tickets ask for one thing. Three mention two teams’ work. For each mixed ticket, the expected team owns the customer’s outstanding request.</p>
        <div className="comparison-actions">
          <button type="button" className="primary-button" onClick={run} disabled={running}>
            {running ? 'Running comparison…' : complete ? 'Run again' : error ? 'Retry comparison' : 'Run comparison'}
          </button>
          <p role="status">{(predictions.length > 0 || running) &&
            `${predictions.length} of ${tickets.length} classified · ${matches} matched the expected team`}</p>
        </div>
        {error && <p role="alert" className="error-message">{error}</p>}
        <table aria-label="Labeled ticket comparison">
          <thead><tr><th scope="col">Ticket</th><th scope="col">Expected</th><th scope="col">Model</th></tr></thead>
          <tbody>{tickets.map((ticket, index) => {
            const actual = predictions[index]
            return <tr key={ticket.message}>
              <td>{ticket.message}{ticket.mixed && <p className="case-reason"><strong>Mixed ticket.</strong> {ticket.reason}</p>}</td>
              <td className="team-name">{ticket.expected}</td>
              <td>{actual ? <>
                <span className="team-name">{actual}</span>
                <small className={actual === ticket.expected ? 'case-match' : 'case-miss'}>
                  {actual === ticket.expected ? 'Match' : 'Mismatch'}
                </small>
              </> : '—'}</td>
            </tr>
          })}</tbody>
        </table>
        <p className="case-reason">This hand-labeled sample illustrates routing decisions. Estimating pilot accuracy takes representative tickets from your own queue.</p>
      </div>
    </details>
  )
}
