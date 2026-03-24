import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Loading from '../components/Loading'

export default function Signup() {
  const { signup, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('student')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    course: 'B.Tech CSE',
    year: 2,
    subjects: ['DBMS', 'OS'],
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (authLoading) return <Loading />

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
        role,
        ...(role === 'student' ? { course: form.course, year: Number(form.year) } : {}),
        ...(role === 'faculty' ? { subjects: form.subjects } : {}),
      }
      await signup(payload)
      navigate('/')
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg
      setError(msg || 'Signup failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card wide">
        <h1>Create account</h1>
        <form onSubmit={onSubmit} className="auth-form">
          {error ? <div className="error-banner">{error}</div> : null}
          <label>
            Role
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <label>
            Full name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Password (min 8)
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
            />
          </label>
          {role === 'student' ? (
            <>
              <label>
                Course
                <input
                  value={form.course}
                  onChange={(e) => setForm({ ...form, course: e.target.value })}
                  required
                />
              </label>
              <label>
                Year
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  required
                />
              </label>
            </>
          ) : null}
          {role === 'faculty' ? (
            <label>
              Subjects (comma separated)
              <input
                value={form.subjects.join(', ')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    subjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
                required
              />
            </label>
          ) : null}
          <button type="submit" className="btn primary stretch" disabled={submitting}>
            {submitting ? 'Creating…' : 'Sign up'}
          </button>
        </form>
        <p className="auth-footer">
          Have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
