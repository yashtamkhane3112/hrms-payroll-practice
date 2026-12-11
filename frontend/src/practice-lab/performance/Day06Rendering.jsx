// CONCEPT: rendering, reconciliation, keys and component identity.
// Reorder a list and toggle index-keys vs stable-id-keys to see state/DOM behaviour.
import { useState } from 'react'

// CONCEPT: this child re-renders whenever the parent re-renders (no memo yet).
function ExpensiveChild({ label }) {
  return (
    <div className="card">
      <p>Child: {label}</p>
    </div>
  )
}

export default function Day06Rendering() {
  const [items, setItems] = useState([
    { id: 1, name: 'Alpha' },
    { id: 2, name: 'Beta' },
    { id: 3, name: 'Gamma' },
  ])
  const [useIndexKeys, setUseIndexKeys] = useState(false)
  const [tick, setTick] = useState(0)

  function reorder() {
    // CONCEPT: move the first item to the end — keys decide how React matches items.
    setItems((prev) => [prev[1], prev[2], prev[0]])
  }

  return (
    <section className="day">
      <h2>Day 6 — Rendering, reconciliation &amp; keys</h2>
      <p>Parent renders: {tick} time(s)</p>
      <button onClick={() => setTick((t) => t + 1)}>Force parent re-render</button>{' '}
      <button onClick={reorder}>Reorder list</button>
      <label>
        <input
          type="checkbox"
          checked={useIndexKeys}
          onChange={(e) => setUseIndexKeys(e.target.checked)}
        />{' '}
        Use index keys (bad) instead of stable id keys
      </label>

      <ul>
        {items.map((item, index) => (
          <li key={useIndexKeys ? index : item.id}>
            {item.name}
            <ExpensiveChild label={item.name} />
          </li>
        ))}
      </ul>

      <p className="muted">
        Open React DevTools → Profiler to watch render/commit. Fiber &amp; reconciliation are
        explained in notes/day-06.md.
      </p>
    </section>
  )
}