// ============================================================
// DAY 1 — JAVASCRIPT REFRESH (the JS React uses constantly)
// A "practice file": it runs real JS and shows output on screen.
// No hooks yet — useState is Day 4, useEffect is Day 5/9.
// ============================================================

// ---------- 1) let / const / scope ----------
// CONCEPT: let vs const + block scope
// const = cannot be reassigned. let = can be reassigned. Both are block-scoped.
const fixed = 10
let mutable = 20
mutable = 25 // OK: let can change
// fixed = 30 // ERROR if uncommented: const cannot be reassigned

// CONCEPT: block scope — a new {} block creates a new scope for let/const
function scopeDemo() {
  let blockScoped = 'outer let'
  const results = [blockScoped] // uses the outer variable
  {
    let blockScoped = 'inner let (new block scope)' // shadows the outer one
    results.push(blockScoped)
  }
  return results
}
const scopeResult = scopeDemo() // ['outer let', 'inner let (new block scope)']

// ---------- 2) functions / callbacks / higher-order functions ----------
// CONCEPT: Higher-order function = takes a function as input OR returns a function
function twice(fn, value) {
  return fn(fn(value)) // fn is a callback
}
const addOne = (n) => n + 1
const higherOrderResult = twice(addOne, 5) // addOne(addOne(5)) = 7

// ---------- 3) array methods ----------
const employees = [
  { id: 1, name: 'Asha', active: true, team: 'Frontend', salary: 50000 },
  { id: 2, name: 'Ravi', active: false, team: 'Backend', salary: 60000 },
  { id: 3, name: 'Neha', active: true, team: 'Frontend', salary: 70000 },
  { id: 4, name: 'Kabir', active: true, team: 'Backend', salary: 40000 },
]

// map -> transform each item into a NEW array (same length)
const names = employees.map((e) => e.name)
// filter -> keep only items that pass a test
const activeNames = employees.filter((e) => e.active).map((e) => e.name)
// find -> FIRST matching item (or undefined)
const found = employees.find((e) => e.id === 3)
// reduce -> collapse the array into ONE value
const totalSalary = employees.reduce((sum, e) => sum + e.salary, 0)
// some -> true if AT LEAST ONE matches
const anyInactive = employees.some((e) => !e.active)
// every -> true if ALL match
const allActive = employees.every((e) => e.active)

// ---------- 4) destructuring ----------
// CONCEPT: object + array destructuring (unpacking values into variables)
const { name: firstName, team } = employees[0] // rename name -> firstName
const [first, , third] = ['a', 'b', 'c'] // skip index 1 with a hole

// ---------- 5) spread / rest ----------
// CONCEPT: spread copies/expands; rest collects the remaining items
const copied = [...employees] // shallow copy of the array
const withNew = [...employees, { id: 5, name: 'Zoya', active: true, team: 'HR', salary: 30000 }]
function sumAll(...numbers) {
  // rest: collects all arguments into an array
  return numbers.reduce((a, b) => a + b, 0)
}
const restResult = sumAll(1, 2, 3, 4) // 10

// ---------- 6) reference vs value + shallow copy vs mutation ----------
// CONCEPT: objects are REFERENCE types. Spread copies only the top level (shallow).
const original = { id: 1, meta: { level: 2 } }
const shallow = { ...original } // new top object, SAME nested meta reference
shallow.meta.level = 99 // this MUTATES the shared nested object
const mutationBug = original.meta.level // 99 — the "original" changed too (classic bug)

// ---------- 7) closures / lexical scope ----------
// CONCEPT: a closure = a function that remembers variables from its outer scope
function makeCounter() {
  let count = 0 // private, lives in the closure
  return function () {
    count += 1
    return count
  }
}
const counter = makeCounter()
const closureResults = [counter(), counter(), counter()] // [1, 2, 3]

// ---------- 8) promises / async-await / fetch / try-catch ----------
// CONCEPT: async/await + fetch + try/catch (no backend — we read a LOCAL JSON file)
// NOTE: we touch the DOM directly here ONLY to keep Day 1 free of hooks.
// The React way (useState on Day 4, useEffect on Day 9) will replace this.
async function loadEmployeesFromJson() {
  const statusEl = document.getElementById('day01-async-status')
  const listEl = document.getElementById('day01-async-list')
  try {
    const response = await fetch('/data/employees.json') // real HTTP request to Vite
    if (!response.ok) throw new Error('Request failed: ' + response.status)
    const data = await response.json()
    listEl.textContent = data.map((e) => e.name).join(', ')
    statusEl.textContent = 'Loaded ' + data.length + ' employees (async/fetch).'
  } catch (error) {
    // try/catch catches network errors and the throw above
    statusEl.textContent = 'Error: ' + error.message
  }
}

// ---------- JSX (what the user sees) ----------
export default function Day01JavaScript() {
  return (
    <section className="day">
      <h2>Day 1 — JavaScript in React</h2>

      <h3>let / const / scope</h3>
      <p>
        fixed (const) = {fixed} · mutable (let) = {mutable} · scope = {scopeResult.join(' → ')}
      </p>

      <h3>Higher-order function</h3>
      <p>twice(addOne, 5) = {higherOrderResult}</p>

      <h3>Array methods</h3>
      <ul>
        <li>names: {names.join(', ')}</li>
        <li>activeNames: {activeNames.join(', ')}</li>
        <li>found: {found ? found.name : 'none'}</li>
        <li>totalSalary: {totalSalary}</li>
        <li>anyInactive: {String(anyInactive)} · allActive: {String(allActive)}</li>
      </ul>

      <h3>Destructuring</h3>
      <p>
        firstName = {firstName} · team = {team} · first = {first} · third = {third}
      </p>

      <h3>Spread / rest</h3>
      <p>
        restResult = {restResult} · withNew count = {withNew.length} · copied count = {copied.length}
      </p>

      <h3>Reference vs value (mutation bug)</h3>
      <p>original.meta.level after a shallow edit = {mutationBug} (nested object was shared)</p>

      <h3>Closures</h3>
      <p>counter() called three times = {closureResults.join(', ')}</p>

      <h3>Promises / async-await / fetch / try-catch</h3>
      <button onClick={loadEmployeesFromJson}>Load employees (fetch)</button>
      <p id="day01-async-status">Click the button to run the async fetch.</p>
      <p id="day01-async-list" />
    </section>
  )
}