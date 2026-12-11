// CONCEPT: custom hooks in action — each is reused logic, not shared state.
import { useRef } from 'react'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js'
import { usePrevious } from '../../hooks/usePrevious.js'
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js'
import { useWindowSize } from '../../hooks/useWindowSize.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { useOutsideClick } from '../../hooks/useOutsideClick.js'

export default function Day14CustomHooks() {
  // CONCEPT: useLocalStorage — state mirrored into localStorage.
  const [text, setText] = useLocalStorage('lab-text', '')
  const debounced = useDebouncedValue(text, 400)
  const previous = usePrevious(text)
  const online = useOnlineStatus()
  const { width, height } = useWindowSize()

  const menuRef = useRef(null)
  const [open, setOpen] = useLocalStorage('lab-menu-open', false)
  // CONCEPT: useOutsideClick — close the popover when clicking elsewhere.
  useOutsideClick(menuRef, () => setOpen(false))

  return (
    <section className="day">
      <h2>Day 14 — Custom hooks</h2>
      <p>
        Online: {online ? 'yes' : 'no'} · Window: {width}×{height}
      </p>

      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Saved to localStorage"
      />
      <p>
        Debounced: {debounced || '—'} · Previous: {previous ?? '—'}
      </p>

      <div ref={menuRef} className="card">
        <button onClick={() => setOpen((o) => !o)}>Menu</button>
        {open && <p>Popover open — click outside to close (useOutsideClick).</p>}
      </div>

      <p className="muted">
        All six custom hooks are demonstrated here and reused across the HRMS app.
      </p>
    </section>
  )
}