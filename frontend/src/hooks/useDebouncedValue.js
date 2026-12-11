// CONCEPT: custom hook (Day 14) — delays a rapidly changing value.
import { useEffect, useState } from 'react'

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    // CONCEPT: cleanup — cancel the previous timer on every change/unmount.
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}