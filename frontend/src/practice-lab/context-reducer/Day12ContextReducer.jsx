// CONCEPT: createContext + Provider + useContext, plus useReducer with a pure reducer.
// Shows a theme context and a cart reducer (add/remove/clear).
import { createContext, useContext, useReducer, useState } from 'react'

const ThemeCtx = createContext(null)

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light')
  return (
    <ThemeCtx.Provider
      value={{ theme, toggle: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')) }}
    >
      {children}
    </ThemeCtx.Provider>
  )
}

function useTheme() {
  return useContext(ThemeCtx)
}

// CONCEPT: pure reducer — same input -> same output, no mutation.
function cartReducer(state, action) {
  switch (action.type) {
    case 'add':
      return [...state, action.item]
    case 'remove':
      return state.filter((item) => item.id !== action.id)
    case 'clear':
      return []
    default:
      return state
  }
}

function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <p>
      Theme: {theme} <button onClick={toggle}>Toggle</button>
    </p>
  )
}

function CartDemo() {
  const [cart, dispatch] = useReducer(cartReducer, [])
  return (
    <div>
      <p>Cart items: {cart.length}</p>
      <button onClick={() => dispatch({ type: 'add', item: { id: Date.now() } })}>Add</button>{' '}
      <button onClick={() => dispatch({ type: 'clear' })}>Clear</button>
      <ul>
        {cart.map((item) => (
          <li key={item.id}>
            item {item.id}{' '}
            <button onClick={() => dispatch({ type: 'remove', id: item.id })}>x</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Day12ContextReducer() {
  return (
    <ThemeProvider>
      <section className="day">
        <h2>Day 12 — Context &amp; reducers</h2>
        <ThemeToggle />
        <CartDemo />
      </section>
    </ThemeProvider>
  )
}