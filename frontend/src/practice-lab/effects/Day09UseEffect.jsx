// CONCEPT: useEffect deep dive — deps, cleanup, fetch + AbortController, loading/error,
// race conditions (stale responses), timers, and Strict Mode double-runs.
import { useEffect, useState } from 'react'

export default function Day09UseEffect() {
  const [query, setQuery] = useState('')
  const [state, setState] = useState({ status: 'idle', data: [], error: '' })

  useEffect(() => {
    // CONCEPT: AbortController cancels the previous request when query changes.
    const controller = new AbortController()

    // CONCEPT: debounce with a timer; cleanup clears it to avoid stale runs.
    const timer = setTimeout(async () => {
      setState({ status: 'loading', data: [], error: '' })
      try {
        const response = await fetch('/data/employees.json', { signal: controller.signal })
        if (!response.ok) throw new Error('Request failed: ' + response.status)
        const data = await response.json()
        const filtered = data.filter((employee) =>
          employee.name.toLowerCase().includes(query.toLowerCase()),
        )
        setState({ status: 'success', data: filtered, error: '' })
      } catch (error) {
        // CONCEPT: ignore AbortError — it is expected, not a real failure.
        if (error.name !== 'AbortError') {
          setState({ status: 'error', data: [], error: error.message })
        }
      }
    }, 400)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  return (
    <section className="day">
      <h2>Day 9 — useEffect deep dive</h2>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Type to search (debounced + aborted)…"
      />

      {state.status === 'loading' && <p>Loading…</p>}
      {state.status === 'error' && <p className="err">Error: {state.error}</p>}
      {state.status === 'success' &&
        (state.data.length === 0 ? (
          <p className="empty">No matches.</p>
        ) : (
          <ul>
            {state.data.map((employee) => (
              <li key={employee.id}>{employee.name}</li>
            ))}
          </ul>
        ))}

      <p className="muted">
        Cleanup aborts stale requests and clears the timer. Strict Mode double-runs effects in
        development.
      </p>
    </section>
  )
}