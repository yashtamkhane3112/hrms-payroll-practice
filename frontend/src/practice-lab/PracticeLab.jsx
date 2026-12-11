// CONCEPT: Practice Lab shell — switch between isolated demos with plain useState (no Router).
import { useState } from 'react'
import Day02JSX from './components/Day02JSX.jsx'
import Day03Props from './props/Day03Props.jsx'
import Day04State from './state/Day04State.jsx'
import Day05Lifecycle from './effects/Day05Lifecycle.jsx'
import Day06Rendering from './performance/Day06Rendering.jsx'
import Day08AdvancedState from './state/Day08AdvancedState.jsx'
import Day09UseEffect from './effects/Day09UseEffect.jsx'
import Day10Refs from './refs/Day10Refs.jsx'
import Day11Memoization from './performance/Day11Memoization.jsx'
import Day12ContextReducer from './context-reducer/Day12ContextReducer.jsx'
import Day13SpecialisedHooks from './specialised-hooks/Day13SpecialisedHooks.jsx'
import Day14CustomHooks from './custom-hooks/Day14CustomHooks.jsx'

// CONCEPT: a registry is just data — each entry maps a label to a component.
const DEMOS = [
  { key: 'day02', label: 'Day 2 — JSX & components', Component: Day02JSX },
  { key: 'day03', label: 'Day 3 — Props & events', Component: Day03Props },
  { key: 'day04', label: 'Day 4 — useState', Component: Day04State },
  { key: 'day05', label: 'Day 5 — Lifecycle & effects', Component: Day05Lifecycle },
  { key: 'day06', label: 'Day 6 — Rendering & keys', Component: Day06Rendering },
  { key: 'day08', label: 'Day 8 — Advanced state', Component: Day08AdvancedState },
  { key: 'day09', label: 'Day 9 — useEffect deep dive', Component: Day09UseEffect },
  { key: 'day10', label: 'Day 10 — useRef & DOM', Component: Day10Refs },
  { key: 'day11', label: 'Day 11 — Memoization', Component: Day11Memoization },
  { key: 'day12', label: 'Day 12 — Context & reducers', Component: Day12ContextReducer },
  { key: 'day13', label: 'Day 13 — Specialised hooks', Component: Day13SpecialisedHooks },
  { key: 'day14', label: 'Day 14 — Custom hooks', Component: Day14CustomHooks },
]

export default function PracticeLab() {
  const [selected, setSelected] = useState('day02')
  const current = DEMOS.find((demo) => demo.key === selected) ?? DEMOS[0]
  const Demo = current.Component

  return (
    <div className="layout lab-layout">
      <aside className="sidebar">
        {DEMOS.map((demo) => (
          <button
            key={demo.key}
            className={demo.key === selected ? 'nav-item active' : 'nav-item'}
            onClick={() => setSelected(demo.key)}
          >
            {demo.label}
          </button>
        ))}
      </aside>
      <main className="content">
        <Demo />
      </main>
    </div>
  )
}