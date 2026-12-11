// CONCEPT: memoization — useMemo (cached value), useCallback (stable function),
// React.memo (skip re-render), referential equality. Profile before/after.
import { memo, useCallback, useMemo, useState } from 'react'

const BIG = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  name: 'Employee ' + (i + 1),
  dept: i % 2 ? 'Eng' : 'Sales',
}))

// CONCEPT: memo skips re-render when props are shallowly equal (stable onSelect matters).
const Row = memo(function Row({ employee, onSelect }) {
  return (
    <tr onClick={() => onSelect(employee.id)}>
      <td>{employee.id}</td>
      <td>{employee.name}</td>
      <td>{employee.dept}</td>
    </tr>
  )
})

export default function Day11Memoization() {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [renders, setRenders] = useState(0)

  // CONCEPT: useMemo caches the filtered array until query changes.
  const filtered = useMemo(
    () => BIG.filter((employee) => employee.name.toLowerCase().includes(query.toLowerCase())),
    [query],
  )

  // CONCEPT: useCallback keeps function identity stable so memoized children skip re-render.
  const handleSelect = useCallback((id) => setSelected(id), [])

  return (
    <section className="day">
      <h2>Day 11 — Memoization</h2>
      <p>
        Rows: {filtered.length} · selected: {selected ?? 'none'} · parent renders: {renders}
      </p>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter 200 rows…" />{' '}
      <button onClick={() => setRenders((r) => r + 1)}>Force re-render</button>

      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Dept</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((employee) => (
            <Row key={employee.id} employee={employee} onSelect={handleSelect} />
          ))}
        </tbody>
      </table>

      <p className="muted">
        useMemo caches the filtered array; useCallback keeps handleSelect stable; React.memo skips
        unchanged rows. Verify with the DevTools Profiler.
      </p>
    </section>
  )
}