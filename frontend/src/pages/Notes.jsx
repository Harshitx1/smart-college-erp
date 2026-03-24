import { useEffect, useState } from 'react'
import { Search, Upload, Download, Bookmark, FileText, Sparkles } from 'lucide-react'
import client, { fileUrl } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Loading from '../components/Loading'
import Modal from '../components/Modal'

const SUBJECTS = ['DBMS', 'OS', 'CN', 'AI']

export default function Notes() {
  const { user } = useAuth()
  const [tab, setTab] = useState('DBMS')
  const [q, setQ] = useState('')
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [preview, setPreview] = useState(null)
  const [summarizeNote, setSummarizeNote] = useState(null)
  const [summaryText, setSummaryText] = useState('')
  const [fetchError, setFetchError] = useState('')

  const fetchNotes = async () => {
    setLoading(true)
    setFetchError('')
    try {
      const params = q ? { params: { q } } : {}
      const { data } = await client.get(`/api/notes/${encodeURIComponent(tab)}`, params)
      setNotes(data.notes || [])
    } catch (e) {
      setNotes([])
      setFetchError(e.response?.data?.message || 'Could not load notes. Is the API running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotes()
  }, [tab])

  const onSearch = (e) => {
    e.preventDefault()
    fetchNotes()
  }

  return (
    <div className="page notes-page">
      <h2>Notes</h2>
      <p className="muted">Subject-wise material · upload · bookmark · preview</p>

      <div className="subject-tabs">
        {SUBJECTS.map((s) => (
          <button
            key={s}
            type="button"
            className={tab === s ? 'active' : ''}
            onClick={() => setTab(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <form className="search-row" onSubmit={onSearch}>
        <Search size={18} className="search-icon" />
        <input
          placeholder="Search titles…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit" className="btn secondary">
          Search
        </button>
        {(user?.role === 'faculty' || user?.role === 'admin') && (
          <button type="button" className="btn primary" onClick={() => setUploadOpen(true)}>
            <Upload size={18} /> Upload
          </button>
        )}
      </form>

      {loading ? <Loading /> : null}
      {fetchError ? <div className="error-banner">{fetchError}</div> : null}

      <ul className="notes-list">
        {notes.map((n) => (
          <li key={n._id} className="note-row">
            <FileText size={20} />
            <div className="note-meta">
              <strong>{n.title}</strong>
              <small>
                {n.uploadedBy?.name} · {new Date(n.createdAt).toLocaleDateString()}
              </small>
            </div>
            <div className="note-actions">
              <button
                type="button"
                className="icon-btn"
                title="Bookmark"
                onClick={async () => {
                  await client.post(`/api/note/${n._id}/bookmark`)
                  fetchNotes()
                }}
              >
                <Bookmark
                  size={18}
                  fill={
                    n.bookmarkedBy?.some((id) => String(id) === String(user?._id))
                      ? 'currentColor'
                      : 'none'
                  }
                />
              </button>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => setPreview(n)}
              >
                Preview
              </button>
              <a className="btn secondary small" href={fileUrl(n.fileUrl)} download target="_blank" rel="noreferrer">
                <Download size={16} /> Get
              </a>
              <button
                type="button"
                className="icon-btn"
                title="AI summary (demo)"
                onClick={async () => {
                  setSummarizeNote(n)
                  try {
                    const { data } = await client.post(`/api/note/${n._id}/summarize`)
                    setSummaryText(data.summary)
                  } catch {
                    setSummaryText('Unavailable.')
                  }
                }}
              >
                <Sparkles size={18} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {!loading && !notes.length ? <p className="muted">No notes for this subject.</p> : null}

      {uploadOpen ? (
        <UploadNoteModal
          subject={tab}
          onClose={() => setUploadOpen(false)}
          onDone={() => {
            setUploadOpen(false)
            fetchNotes()
          }}
        />
      ) : null}

      {preview ? (
        <Modal title={preview.title} onClose={() => setPreview(null)} wide>
          {preview.mimeType === 'application/pdf' || preview.fileUrl?.endsWith('.pdf') ? (
            <iframe title="pdf" className="pdf-frame" src={fileUrl(preview.fileUrl)} />
          ) : (
            <p className="muted">
              Preview is optimized for PDF.{' '}
              <a href={fileUrl(preview.fileUrl)} target="_blank" rel="noreferrer">
                Open file
              </a>
            </p>
          )}
        </Modal>
      ) : null}

      {summarizeNote ? (
        <Modal title="Summary" onClose={() => setSummarizeNote(null)}>
          <p>{summaryText}</p>
        </Modal>
      ) : null}
    </div>
  )
}

function UploadNoteModal({ subject, onClose, onDone }) {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!file) {
      setErr('Choose a file')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('subject', subject)
      fd.append('title', title)
      await client.post('/api/upload-note', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      onDone()
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Upload note" onClose={onClose}>
      <form onSubmit={submit} className="stack-form">
        {err ? <div className="error-banner">{err}</div> : null}
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          File (PDF, DOC, images)
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} required />
        </label>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
      </form>
    </Modal>
  )
}
