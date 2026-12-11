// CONCEPT: lifecycle (mount/update/unmount) via class methods AND function effects,
// plus error boundaries. Strict Mode double-invokes in dev to expose unsafe effects.
import { Component, useEffect, useState } from 'react'

class ClassLifecycle extends Component {
  constructor(props) {
    super(props)
    this.state = { ticks: 0 }
  }
  componentDidMount() {
    console.log('Class: mounted')
  }
  componentDidUpdate() {
    console.log('Class: updated')
  }
  componentWillUnmount() {
    console.log('Class: unmounted')
  }
  render() {
    return (
      <div>
        <p>Class ticks: {this.state.ticks}</p>
        <button onClick={() => this.setState((s) => ({ ticks: s.ticks + 1 }))}>Tick</button>
      </div>
    )
  }
}

function FunctionLifecycle() {
  const [n, setN] = useState(0)
  // CONCEPT: effect with cleanup — runs on mount and whenever n changes.
  useEffect(() => {
    console.log('Function: effect ran')
    return () => console.log('Function: cleanup')
  }, [n])
  return (
    <div>
      <p>Function n: {n}</p>
      <button onClick={() => setN((v) => v + 1)}>Inc</button>
    </div>
  )
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch(error) {
    console.log('Caught:', error.message)
  }
  render() {
    if (this.state.hasError) return <p>Caught a render error (error boundary).</p>
    return this.props.children
  }
}

function Boom() {
  throw new Error('boom')
}

export default function Day05Lifecycle() {
  const [show, setShow] = useState(true)
  const [trigger, setTrigger] = useState(false)

  return (
    <section className="day">
      <h2>Day 5 — Lifecycle &amp; effects overview</h2>
      <ClassLifecycle />
      <FunctionLifecycle />

      <h3>Unmount (cleanup runs)</h3>
      <button onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'} child</button>
      {show && <FunctionLifecycle />}

      <h3>Error boundary</h3>
      <button onClick={() => setTrigger(true)}>Throw error</button>
      <ErrorBoundary>{trigger && <Boom />}</ErrorBoundary>

      <p className="muted">Check the console to see mount/update/unmount logs.</p>
    </section>
  )
}