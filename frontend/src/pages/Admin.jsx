import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import client from '../api/client'
import Loading from '../components/Loading'
import Modal from '../components/Modal'

export default function Admin() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [fees, setFees] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [editFaculty, setEditFaculty] = useState(null)
  const [subjectStr, setSubjectStr] = useState('')
  const [newUser, setNewUser] = useState({
    email: '',
    password: 'Temp12345',
    name: '',
    role: 'student',
    course: 'B.Tech CSE',
    year: 1,
    subjects: 'DBMS, OS',
  })
  const [timetableJson, setTimetableJson] = useState(
    JSON.stringify(
      {
        course: 'B.Tech CSE',
        year: 2,
        entries: [
          { day: 'Monday', slot: '09:00-10:00', subject: 'DBMS', room: 'A-101', facultyName: 'TBD' },
        ],
      },
      null,
      2
    )
  )
  const [feeForm, setFeeForm] = useState({
    studentId: '',
    amount: 10000,
    status: 'pending',
    description: 'Semester fee',
  })

  const load = async (silent) => {
    if (silent) setRefreshing(true)
    else setLoading(true)
    setErr('')
    try {
      const [u, f, s] = await Promise.all([
        client.get('/api/admin/users'),
        client.get('/api/admin/fees'),
        client.get('/api/admin/reports/summary'),
      ])
      setUsers(u.data.users || [])
      setFees(f.data.fees || [])
      setSummary(s.data)
    } catch {
      setErr('Failed to load admin data. Check you are logged in as admin.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load(false)
  }, [])

  const createUser = async (e) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      await client.post('/api/admin/users', {
        email: newUser.email,
        password: newUser.password,
        name: newUser.name,
        role: newUser.role,
        course: newUser.role === 'student' ? newUser.course : undefined,
        year: newUser.role === 'student' ? Number(newUser.year) : undefined,
        subjects:
          newUser.role === 'faculty'
            ? newUser.subjects.split(',').map((s) => s.trim()).filter(Boolean)
            : undefined,
      })
      setMsg('User created')
      load(true)
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Could not create user')
    }
  }

  const saveTimetable = async (e) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      const body = JSON.parse(timetableJson)
      await client.put('/api/admin/timetable', body)
      setMsg('Timetable saved')
    } catch {
      setErr('Invalid JSON or server error')
    }
  }

  const addFee = async (e) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      await client.post('/api/admin/fees', {
        ...feeForm,
        amount: Number(feeForm.amount),
      })
      setMsg('Fee added')
      load(true)
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Could not add fee')
    }
  }

  const runReminders = async () => {
    setMsg('')
    setErr('')
    try {
      const { data } = await client.post('/api/fee-reminders/run')
      setMsg(`Reminders created: ${data.remindersCreated}`)
    } catch {
      setErr('Reminder run failed')
    }
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return
    setErr('')
    try {
      await client.delete(`/api/admin/users/${id}`)
      setMsg('User removed')
      load(true)
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Delete failed')
    }
  }

  const openEditFaculty = (u) => {
    setEditFaculty(u)
    setSubjectStr((u.subjects || []).join(', '))
  }

  const saveFacultySubjects = async (e) => {
    e.preventDefault()
    if (!editFaculty) return
    setErr('')
    try {
      const subjects = subjectStr.split(',').map((s) => s.trim()).filter(Boolean)
      await client.patch(`/api/admin/users/${editFaculty._id}`, { subjects })
      setMsg('Subjects updated')
      setEditFaculty(null)
      load(true)
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Update failed')
    }
  }

  if (loading) return <Loading />

  return (
    <div className="page admin-page">
      <h2>Admin</h2>
      {msg ? <div className="info-banner">{msg}</div> : null}
      {err ? <div className="error-banner">{err}</div> : null}
      {refreshing ? <p className="muted small">Refreshing…</p> : null}

      {summary ? (
        <section className="admin-stats-grid">
          <div className="admin-stat-card">
            <strong>{summary.studentCount}</strong>
            <span>Students</span>
          </div>
          <div className="admin-stat-card">
            <strong>{summary.facultyCount}</strong>
            <span>Faculty</span>
          </div>
          <div className="admin-stat-card">
            <strong>{summary.attendanceRecords}</strong>
            <span>Attendance rows</span>
          </div>
          <div className="admin-stat-card">
            <strong>{summary.pendingFeeRecords}</strong>
            <span>Pending fees</span>
          </div>
        </section>
      ) : null}

      <section className="admin-section">
        <h3>Add user</h3>
        <form onSubmit={createUser} className="grid-form">
          <input
            placeholder="Name"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            required
          />
          <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admin</option>
          </select>
          {newUser.role === 'student' ? (
            <>
              <input
                placeholder="Course"
                value={newUser.course}
                onChange={(e) => setNewUser({ ...newUser, course: e.target.value })}
              />
              <input
                type="number"
                placeholder="Year"
                value={newUser.year}
                onChange={(e) => setNewUser({ ...newUser, year: e.target.value })}
              />
            </>
          ) : null}
          {newUser.role === 'faculty' ? (
            <input
              placeholder="Subjects comma separated"
              value={newUser.subjects}
              onChange={(e) => setNewUser({ ...newUser, subjects: e.target.value })}
            />
          ) : null}
          <button type="submit" className="btn primary">
            Create
          </button>
        </form>
      </section>

      <section className="admin-section">
        <h3>Timetable (JSON)</h3>
        <form onSubmit={saveTimetable}>
          <textarea
            className="code-area"
            rows={12}
            value={timetableJson}
            onChange={(e) => setTimetableJson(e.target.value)}
          />
          <button type="submit" className="btn primary">
            Save timetable
          </button>
        </form>
      </section>

      <section className="admin-section">
        <h3>Fees</h3>
        <form onSubmit={addFee} className="grid-form">
          <select
            value={feeForm.studentId}
            onChange={(e) => setFeeForm({ ...feeForm, studentId: e.target.value })}
            required
          >
            <option value="">Select student</option>
            {users
              .filter((u) => u.role === 'student')
              .map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
          </select>
          <input
            type="number"
            value={feeForm.amount}
            onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
          />
          <select
            value={feeForm.status}
            onChange={(e) => setFeeForm({ ...feeForm, status: e.target.value })}
          >
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
          </select>
          <input
            placeholder="Description"
            value={feeForm.description}
            onChange={(e) => setFeeForm({ ...feeForm, description: e.target.value })}
          />
          <button type="submit" className="btn secondary">
            Add fee
          </button>
        </form>
        <button type="button" className="btn ghost" onClick={runReminders}>
          Run fee reminders (notifications)
        </button>
      </section>

      <section className="admin-section">
        <h3>Users ({users.length})</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Info</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    {u.role === 'student' ? `${u.course || '—'} Y${u.year ?? '—'}` : ''}
                    {u.role === 'faculty' ? (u.subjects || []).join(', ') || '—' : ''}
                  </td>
                  <td className="admin-actions">
                    {u.role === 'faculty' ? (
                      <button type="button" className="btn ghost small" onClick={() => openEditFaculty(u)}>
                        Subjects
                      </button>
                    ) : null}
                    {u._id !== me?._id ? (
                      <button type="button" className="btn ghost small danger-text" onClick={() => deleteUser(u._id)}>
                        Delete
                      </button>
                    ) : (
                      <span className="muted small">You</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-section">
        <h3>Fee records</h3>
        <ul className="list-plain small">
          {fees.map((f) => (
            <li key={f._id}>
              {f.studentId?.name || f.studentId} — ₹{f.amount} — {f.status}
            </li>
          ))}
        </ul>
      </section>

      {editFaculty ? (
        <Modal title={`Subjects — ${editFaculty.name}`} onClose={() => setEditFaculty(null)}>
          <form onSubmit={saveFacultySubjects} className="stack-form">
            <label>
              Subjects (comma separated)
              <input
                value={subjectStr}
                onChange={(e) => setSubjectStr(e.target.value)}
                placeholder="DBMS, OS, CN, AI"
                required
              />
            </label>
            <button type="submit" className="btn primary">
              Save
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
