import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import client, { fileUrl } from '../api/client'
import Loading from '../components/Loading'
import Modal from '../components/Modal'

export default function LostFound() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [detail, setDetail] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await client.get('/api/all-items')
      setItems(data.items || [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h2>Lost &amp; Found</h2>
          <p className="muted">Report items · real-time campus alerts</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setFormOpen(true)}>
          Report item
        </button>
      </div>

      {loading ? <Loading /> : null}

      <div className="lf-grid">
        {items.map((item) => (
          <button
            key={item._id}
            type="button"
            className="lf-card"
            onClick={() => setDetail(item)}
          >
            {item.imageUrl ? (
              <img src={fileUrl(item.imageUrl)} alt="" className="lf-thumb" />
            ) : (
              <div className="lf-placeholder" />
            )}
            <div className="lf-card-body">
              <span className={`lf-badge ${item.status}`}>{item.status}</span>
              <h4>{item.title}</h4>
              <p className="muted small">{item.location}</p>
            </div>
          </button>
        ))}
      </div>

      {formOpen ? <ReportModal onClose={() => setFormOpen(false)} onDone={load} /> : null}

      {detail ? (
        <Modal title={detail.title} onClose={() => setDetail(null)} wide>
          {detail.imageUrl ? (
            <img src={fileUrl(detail.imageUrl)} alt="" className="lf-detail-img" />
          ) : null}
          <p>{detail.description}</p>
          <p>
            <strong>Location:</strong> {detail.location || '—'}
          </p>
          <p>
            <strong>Date:</strong>{' '}
            {detail.date ? format(new Date(detail.date), 'PPP') : '—'}
          </p>
          <p>
            <strong>Contact:</strong> {detail.contact}
          </p>
          <div className="row-actions">
            {detail.contact?.includes('@') ? (
              <a className="btn primary" href={`mailto:${detail.contact}`}>
                Email
              </a>
            ) : (
              <span className="btn secondary">{detail.contact}</span>
            )}
            {detail.status === 'lost' ? (
              <button
                type="button"
                className="btn ghost"
                onClick={async () => {
                  await client.put(`/api/mark-found/${detail._id}`)
                  setDetail(null)
                  load()
                }}
              >
                Mark found
              </button>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  )
}

function ReportModal({ onClose, onDone }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    location: '',
    contact: '',
    status: 'lost',
  })
  const [file, setFile] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      if (file) fd.append('image', file)
      await client.post('/api/report-item', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onDone()
      onClose()
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Failed to report')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Report item" onClose={onClose}>
      <form onSubmit={submit} className="stack-form">
        {err ? <div className="error-banner">{err}</div> : null}
        <label>
          Title
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </label>
        <label>
          Description
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={2}
          />
        </label>
        <label>
          Location
          <input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </label>
        <label>
          Contact (email or phone)
          <input
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            required
          />
        </label>
        <label>
          Status
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="lost">Lost</option>
            <option value="found">Found</option>
          </select>
        </label>
        <label>
          Photo (optional)
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </label>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit'}
        </button>
      </form>
    </Modal>
  )
}
