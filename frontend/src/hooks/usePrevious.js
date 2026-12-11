// CONCEPT: custom hook (Day 14) — remember the value from the previous render.
// A ref is used (not state) so reading it does not cause an extra render.
import { useEffect, useRef } from 'react'

export function usePrevious(value) {
  const ref = useRef(undefined)

  useEffect(() => {
    // CONCEPT: update the ref AFTER commit, so during the next render it still
    // holds the previous value.
    ref.current = value
  }, [value])

  return ref.current
}