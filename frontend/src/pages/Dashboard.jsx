import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CalendarCheck,
  Grid3x3,
  Wallet,
  Palmtree,
  Bell,
  ClipboardList,
  IdCard,
  MessageSquare,
  Users,
  TrendingUp,
  Search,
  BarChart3,
  BookOpen,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { format } from 'date-fns'
import { useAuth } from '../context/AuthContext'
import client from '../api/client'
import Modal from '../components/Modal'
import Loading from '../components/Loading'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

const CARDS = [
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'timetable', label: 'Timetable', icon: Grid3x3 },
  { key: 'fees', label: 'Fees', icon: Wallet },
  { key: 'holidays', label: 'Holidays', icon: Palmtree },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'assignments', label: 'Assignments', icon: ClipboardList },
  { key: 'enrollment', label: 'Enrollment', icon: IdCard },
  { key: 'feedback', label: 'Feedback', icon: MessageSquare },
  { key: 'mentorship', label: 'Mentorship', icon: Users },
  { key: 'performance', label: 'Performance', icon: TrendingUp },
  { key: 'lost', label: 'Lost & Found', icon: Search },
  { key: 'notes', label: 'Notes', icon: BookOpen },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [data, setData] = useState({})

  useEffect(() => {
    if (user?.role !== 'student') return
    client
      .get('/api/student/fees')
      .then((r) => setData((d) => ({ ...d, fees: r.data })))
      .catch(() => {})
  }, [user])

  useEffect(() => {
    if (user?.role !== 'student') return
    Promise.all([
      client.get('/api/student/attendance-analytics'),
      client.get('/api/student/marks'),
    ])
      .then(([an, m]) => {
        setData((d) => ({
          ...d,
          attendanceAnalytics: an.data,
          marks: m.data,
        }))
      })
      .catch(() => {})
  }, [user])

  const load = useCallback(async (key) => {
    if (!user) return
    setErr('')
    setLoading(true)
    try {
      if (user.role === 'student') {
        if (key === 'attendance') {
          const [a, an] = await Promise.all([
            client.get('/api/student/attendance'),
            client.get('/api/student/attendance-analytics'),
          ])
          setData((d) => ({ ...d, attendance: a.data, attendanceAnalytics: an.data }))
        }
        if (key === 'timetable') {
          const r = await client.get('/api/student/timetable')
          setData((d) => ({ ...d, timetable: r.data }))
        }
        if (key === 'fees') {
          const r = await client.get('/api/student/fees')
          setData((d) => ({ ...d, fees: r.data }))
        }
        if (key === 'assignments') {
          const r = await client.get('/api/student/assignments')
          setData((d) => ({ ...d, assignments: r.data }))
        }
        if (key === 'performance') {
          const r = await client.get('/api/student/performance-analytics')
          setData((d) => ({ ...d, performance: r.data }))
        }
      }
      if (key === 'holidays') {
        const r = await client.get('/api/holidays')
        setData((d) => ({ ...d, holidays: r.data }))
      }
      if (key === 'notifications') {
        const r = await client.get('/api/notifications')
        setData((d) => ({ ...d, notifications: r.data }))
      }
      if (key === 'calendar' || key === 'holidays') {
        const r = await client.get('/api/calendar-events')
        setData((d) => ({ ...d, calendar: r.data }))
      }
      if (key === 'mentorship') {
        const r = await client.get('/api/mentorship/mine')
        setData((d) => ({ ...d, mentorship: r.data }))
      }
      if (user.role === 'admin' && key === 'analytics') {
        const r = await client.get('/api/admin/reports/summary')
        setData((d) => ({ ...d, adminSummary: r.data }))
      }
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (modal) load(modal)
  }, [modal, load])

  const open = (key) => {
    if (key === 'lost') {
      navigate('/lost-found')
      return
    }
    if (key === 'notes') {
      navigate('/notes')
      return
    }
    if (key === 'enrollment') {
      setModal('enrollment')
      return
    }
    if (key === 'feedback') {
      setModal('feedback')
      return
    }
    setModal(key)
  }

  const visibleCards = CARDS.filter((c) => {
    if (c.key === 'analytics') return user?.role === 'admin'
    if (c.key === 'notes') return user?.role === 'faculty' || user?.role === 'admin'
    return true
  })

  if (!user) return <Loading />

  return (
    <div className="dashboard">
      <section className="welcome">
        <h2>Hello, {user.name}</h2>
        <p className="muted">
          {user.role === 'student' && (
            <>
              {user.course} · Year {user.year}
            </>
          )}
          {user.role === 'faculty' && <>Faculty · {(user.subjects || []).join(', ')}</>}
          {user.role === 'admin' && <>Administrator</>}
        </p>
      </section>

      {user.role === 'student' && data.fees?.fees?.some((f) => f.status !== 'paid') ? (
        <div className="fee-banner">
          <Wallet size={18} /> You have pending fee items. Open the Fees card for details.
        </div>
      ) : null}

      {user.role === 'student' ? (
        <div className="student-overview">
          {data.attendanceAnalytics?.rawCount != null ? (
            <div className="overview-chip">
              <CalendarCheck size={16} />
              <span>{data.attendanceAnalytics.rawCount} attendance records</span>
            </div>
          ) : null}
          {data.marks?.marks?.length ? (
            <div className="overview-chip">
              <TrendingUp size={16} />
              <span>{data.marks.marks.length} grade entries</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="card-grid">
        {visibleCards.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className="dash-card"
            onClick={() => open(key)}
          >
            <Icon className="dash-card-icon" size={28} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {modal === 'enrollment' ? (
        <Modal title="Enrollment" onClose={() => setModal(null)}>
          <p>
            <strong>Program:</strong> {user.course || '—'}
          </p>
          <p>
            <strong>Year:</strong> {user.year || '—'}
          </p>
          <p>
            <strong>Email:</strong> {user.email}
          </p>
          <p className="muted small">Contact admin for course changes.</p>
        </Modal>
      ) : null}

      {modal === 'feedback' ? (
        <FeedbackModal onClose={() => setModal(null)} />
      ) : null}

      {modal === 'attendance' && user.role === 'student' ? (
        <Modal title="Attendance" onClose={() => setModal(null)} wide>
          {loading ? <Loading /> : null}
          {err ? <p className="error-text">{err}</p> : null}
          {!loading && data.attendanceAnalytics?.bySubject ? (
            <div className="chart-wrap">
              <h4>By subject</h4>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={Object.entries(data.attendanceAnalytics.bySubject).map(([subject, v]) => ({
                    subject,
                    rate: v.total ? Math.round((v.present / v.total) * 100) : 0,
                  }))}
                >
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="rate" fill="var(--accent)" name="Attendance %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : null}
          <ul className="list-plain">
            {(data.attendance?.attendance || []).slice(0, 15).map((a) => (
              <li key={a._id}>
                {format(new Date(a.date), 'MMM d')} · {a.subject} ·{' '}
                <strong>{a.status}</strong>
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}

      {modal === 'timetable' && user.role === 'student' ? (
        <Modal title="Timetable" onClose={() => setModal(null)} wide>
          {loading ? <Loading /> : null}
          <ul className="list-plain">
            {(data.timetable?.timetable?.entries || []).map((e, i) => (
              <li key={i}>
                <strong>{e.day}</strong> {e.slot} — {e.subject}
                {e.room ? ` · ${e.room}` : ''}
              </li>
            ))}
          </ul>
          {!data.timetable?.timetable?.entries?.length && !loading ? (
            <p className="muted">No timetable published.</p>
          ) : null}
        </Modal>
      ) : null}

      {modal === 'fees' && user.role === 'student' ? (
        <Modal title="Fees" onClose={() => setModal(null)}>
          {loading ? <Loading /> : null}
          <ul className="list-plain">
            {(data.fees?.fees || []).map((f) => (
              <li key={f._id}>
                {f.description || 'Fee'} — <strong>{f.status}</strong> — ₹{f.amount}
                {f.dueDate ? ` · due ${format(new Date(f.dueDate), 'MMM d')}` : ''}
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}

      {modal === 'holidays' ? (
        <Modal title="Holidays & calendar" onClose={() => setModal(null)} wide>
          {loading ? <Loading /> : null}
          <h4>Upcoming events</h4>
          <ul className="list-plain">
            {(data.calendar?.events || []).map((ev) => (
              <li key={`${ev.type}-${ev.id}`}>
                {format(new Date(ev.date), 'MMM d')} · <strong>{ev.title}</strong> ({ev.type})
                {ev.subject ? ` · ${ev.subject}` : ''}
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}

      {modal === 'notifications' ? (
        <Modal title="Notifications" onClose={() => setModal(null)}>
          {loading ? <Loading /> : null}
          <ul className="list-plain">
            {(data.notifications?.notifications || []).map((n) => (
              <li key={n._id}>
                <strong>{n.title}</strong> — {n.message}
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}

      {modal === 'assignments' && user.role === 'student' ? (
        <Modal title="Assignments" onClose={() => setModal(null)}>
          {loading ? <Loading /> : null}
          <ul className="list-plain">
            {(data.assignments?.assignments || []).map((a) => (
              <li key={a._id}>
                <strong>{a.title}</strong> ({a.subject}) — due{' '}
                {format(new Date(a.dueDate), 'MMM d, yyyy')}
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}

      {modal === 'mentorship' ? (
        <Modal title="Mentorship" onClose={() => setModal(null)}>
          {loading ? <Loading /> : null}
          <ul className="list-plain">
            {(data.mentorship?.mentorships || []).map((m) => (
              <li key={m._id}>
                {m.topic || 'Mentorship'} — {m.status}
              </li>
            ))}
          </ul>
          {!data.mentorship?.mentorships?.length && !loading ? (
            <p className="muted">No mentorship records.</p>
          ) : null}
        </Modal>
      ) : null}

      {modal === 'performance' && user.role === 'student' ? (
        <Modal title="Performance" onClose={() => setModal(null)} wide>
          {loading ? <Loading /> : null}
          {(data.performance?.bySubject || []).length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={(data.performance?.bySubject || []).map((s) => ({
                      name: s.subject,
                      value: s.percentage,
                    }))}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    label
                  >
                    {(data.performance?.bySubject || []).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            !loading && <p className="muted">No marks to chart yet.</p>
          )}
        </Modal>
      ) : null}

      {modal === 'analytics' && user.role === 'admin' ? (
        <Modal title="Admin analytics" onClose={() => setModal(null)} wide>
          {loading ? <Loading /> : null}
          {data.adminSummary ? (
            <ul className="list-plain metrics">
              <li>Students: {data.adminSummary.studentCount}</li>
              <li>Faculty: {data.adminSummary.facultyCount}</li>
              <li>Attendance records: {data.adminSummary.attendanceRecords}</li>
              <li>Pending fee records: {data.adminSummary.pendingFeeRecords}</li>
              <li>
                Avg marks:{' '}
                {data.adminSummary.averageMarks != null
                  ? data.adminSummary.averageMarks.toFixed(1)
                  : '—'}
              </li>
            </ul>
          ) : null}
        </Modal>
      ) : null}

      {user.role === 'faculty' ? <FacultyPanel /> : null}
    </div>
  )
}

function FeedbackModal({ onClose }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [subject, setSubject] = useState('')
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    try {
      await client.post('/api/feedback', { rating, comment, subject })
      setMsg('Thanks — feedback recorded.')
    } catch {
      setMsg('Could not submit.')
    }
  }
  return (
    <Modal title="Feedback" onClose={onClose}>
      <form onSubmit={submit} className="stack-form">
        <label>
          Rating (1–5)
          <input
            type="number"
            min={1}
            max={5}
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
          />
        </label>
        <label>
          Subject (optional)
          <input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label>
          Comment
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
        </label>
        <button type="submit" className="btn primary">
          Submit
        </button>
        {msg ? <p className="muted">{msg}</p> : null}
      </form>
    </Modal>
  )
}

function FacultyPanel() {
  const { user: facultyUser } = useAuth()
  const [tab, setTab] = useState('attendance')
  const [students, setStudents] = useState([])
  const [form, setForm] = useState({
    studentId: '',
    subject: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'present',
    marks: '',
    maxMarks: 100,
  })
  const [note, setNote] = useState('')

  useEffect(() => {
    client.get('/api/faculty/students').then((r) => setStudents(r.data.students || []))
  }, [])

  const markAttendance = async (e) => {
    e.preventDefault()
    setNote('')
    try {
      await client.post('/api/faculty/attendance', {
        ...form,
        date: new Date(form.date).toISOString(),
      })
      setNote('Attendance saved.')
    } catch (err) {
      setNote(err.response?.data?.message || 'Error')
    }
  }

  const uploadMarks = async (e) => {
    e.preventDefault()
    setNote('')
    try {
      await client.post('/api/faculty/marks', {
        studentId: form.studentId,
        subject: form.subject,
        marks: Number(form.marks),
        maxMarks: Number(form.maxMarks),
      })
      setNote('Marks saved.')
    } catch (err) {
      setNote(err.response?.data?.message || 'Error')
    }
  }

  const subjectOptions = facultyUser?.subjects?.length ? facultyUser.subjects : []

  return (
    <section className="faculty-panel">
      <h3>Faculty tools</h3>
      <p className="muted small faculty-notes-hint">
        Share PDFs and materials from the <strong>Notes</strong> tab in the bottom menu (or open the Notes card above).
      </p>
      <div className="tabs">
        <button type="button" className={tab === 'attendance' ? 'active' : ''} onClick={() => setTab('attendance')}>
          Mark attendance
        </button>
        <button type="button" className={tab === 'marks' ? 'active' : ''} onClick={() => setTab('marks')}>
          Upload marks
        </button>
      </div>
      <form onSubmit={tab === 'attendance' ? markAttendance : uploadMarks} className="stack-form">
        <label>
          Student
          <select
            value={form.studentId}
            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            required
          >
            <option value="">Select</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>
        </label>
        <label>
          Subject
          {subjectOptions.length ? (
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            >
              <option value="">Select subject</option>
              {subjectOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
              placeholder="Ask admin to assign subjects"
            />
          )}
        </label>
        {tab === 'attendance' ? (
          <>
            <label>
              Date
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </label>
            <label>
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
              </select>
            </label>
          </>
        ) : (
          <>
            <label>
              Marks
              <input
                type="number"
                value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })}
                required
              />
            </label>
            <label>
              Max marks
              <input
                type="number"
                value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: e.target.value })}
              />
            </label>
          </>
        )}
        <button type="submit" className="btn primary">
          Save
        </button>
        {note ? <p className="muted">{note}</p> : null}
      </form>
    </section>
  )
}
