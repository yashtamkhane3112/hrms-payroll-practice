// CONCEPT: advanced useState — functional/queued updates, nested object & array
// updates, lazy init, normalization, derived values, reset patterns, stale snapshots.
import { useRef, useState } from 'react'

export default function Day08AdvancedState() {
  // CONCEPT: skills are stored as stable {id, value} rows (never index-keyed strings).
  const [form, setForm] = useState({ name: '', skills: [{ id: 1, value: 'React' }] })
  const [rows, setRows] = useState([{ id: 1, task: '' }])
  const nextSkillId = useRef(2)

  // CONCEPT: derived value — never stored, always computed from state.
  const skillCount = form.skills.length

  function addSkill() {
    setForm((prev) => ({
      ...prev,
      skills: [...prev.skills, { id: nextSkillId.current++, value: '' }],
    }))
  }
  function updateSkill(id, value) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.map((skill) => (skill.id === id ? { ...skill, value } : skill)),
    }))
  }
  function removeSkill(id) {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((skill) => skill.id !== id) }))
  }

  function addRow() {
    setRows((prev) => [...prev, { id: Date.now(), task: '' }])
  }
  function updateRow(id, value) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, task: value } : row)))
  }
  function removeRow(id) {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  // CONCEPT: reset pattern — restore the initial shape in one setter call.
  function resetAll() {
    nextSkillId.current = 2
    setForm({ name: '', skills: [{ id: 1, value: 'React' }] })
    setRows([{ id: 1, task: '' }])
  }

  return (
    <section className="day">
      <h2>Day 8 — Advanced useState patterns</h2>
      <p>Derived skillCount = {skillCount}</p>

      <input
        value={form.name}
        onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
        placeholder="Name"
      />

      {form.skills.map((skill) => (
        <div className="skill-row" key={skill.id}>
          <input value={skill.value} onChange={(e) => updateSkill(skill.id, e.target.value)} />
          <button onClick={() => removeSkill(skill.id)}>x</button>
        </div>
      ))}
      <button onClick={addSkill}>Add skill row</button>

      <h3>Dynamic rows (array of objects)</h3>
      {rows.map((row) => (
        <div className="skill-row" key={row.id}>
          <input value={row.task} onChange={(e) => updateRow(row.id, e.target.value)} />
          <button onClick={() => removeRow(row.id)}>x</button>
        </div>
      ))}
      <button onClick={addRow}>Add row</button> <button onClick={resetAll}>Reset all</button>
    </section>
  )
}