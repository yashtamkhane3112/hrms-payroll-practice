// CONCEPT: specialised hooks — useLayoutEffect, useId, useTransition, useDeferredValue,
// useSyncExternalStore, useDebugValue, useImperativeHandle (via ref).
// useInsertionEffect is CSS-in-JS only — explained in notes/day-13.md, not used here.
import {
  useDebugValue,
  useDeferredValue,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react'

// CONCEPT: a tiny external store for useSyncExternalStore.
let externalValue = 0
const listeners = new Set()
function subscribe(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}
function getSnapshot() {
  return externalValue
}
function setExternal(value) {
  externalValue = value
  listeners.forEach((listener) => listener())
}

function useExternalValue() {
  const value = useSyncExternalStore(subscribe, getSnapshot)
  useDebugValue(value)
  return value
}

const BIG = Array.from({ length: 500 }, (_, i) => 'Item ' + (i + 1))

export default function Day13SpecialisedHooks() {
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)
  const [isPending, startTransition] = useTransition()
  const inputId = useId()
  const boxRef = useRef(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const external = useExternalValue()

  // CONCEPT: useLayoutEffect measures synchronously before paint (no flicker).
  useLayoutEffect(() => {
    if (boxRef.current) setBox({ w: boxRef.current.offsetWidth, h: boxRef.current.offsetHeight })
  }, [])

  const filtered = BIG.filter((item) => item.toLowerCase().includes(deferred.toLowerCase()))

  function handleChange(event) {
    const value = event.target.value
    // CONCEPT: useTransition marks the update as non-urgent so typing stays responsive.
    startTransition(() => setQuery(value))
  }

  return (
    <section className="day">
      <h2>Day 13 — Specialised built-in hooks</h2>

      <label htmlFor={inputId}>Search (useId + useTransition + useDeferredValue)</label>{' '}
      <input id={inputId} value={query} onChange={handleChange} />
      {isPending && <span className="muted"> updating…</span>}
      <p>Results: {filtered.length}</p>

      <div ref={boxRef} style={{ width: 100, height: 40, background: '#eee' }} />
      <p>useLayoutEffect measured: {box.w}×{box.h}</p>

      <p>
        useSyncExternalStore value: {external}{' '}
        <button onClick={() => setExternal(external + 1)}>inc</button>
      </p>

      <p className="muted">
        useInsertionEffect is a CSS-in-JS escape hatch — see notes/day-13.md (not used in normal
        components).
      </p>
    </section>
  )
}