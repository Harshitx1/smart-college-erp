import { useEffect, useState, useRef } from 'react'
import { format } from 'date-fns'
import { MapPin, Calendar, MessageCircle, Eye } from 'lucide-react'
import { getSocket } from '../socket'
import { fileUrl } from '../api/client'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Registers `new_lost_item` only when logged in. Re-binds on each `connect` / `reconnect`
 * so listeners work after token-based reconnect. Dedupes same id within ~2.8s (double emit).
 */
export default function LostFoundPopup() {
  const { user } = useAuth()
  const [item, setItem] = useState(null)
  const navigate = useNavigate()
  const dedupeRef = useRef({ id: null, t: 0 })

  useEffect(() => {
    if (!user) return undefined

    const s = getSocket()
    if (!s) return undefined

    const handler = (payload) => {
      const id = payload?.id != null ? String(payload.id) : `noid-${Date.now()}`
      const now = Date.now()
      if (dedupeRef.current.id === id && now - dedupeRef.current.t < 2800) return
      dedupeRef.current = { id, t: now }
      setItem(payload)
    }

    const attach = () => {
      s.off('new_lost_item', handler)
      s.on('new_lost_item', handler)
    }

    attach()
    s.on('connect', attach)
    s.on('reconnect', attach)

    return () => {
      s.off('new_lost_item', handler)
      s.off('connect', attach)
      s.off('reconnect', attach)
    }
  }, [user])

  if (!item) return null

  const img = item.imageUrl ? fileUrl(item.imageUrl) : null

  return (
    <div className="popup-toast popup-toast-animate" role="alert">
      <div className="popup-toast-inner">
        <p className="popup-badge">New {item.status === 'found' ? 'found' : 'lost'} item</p>
        <h3>{item.title}</h3>
        <p className="popup-meta">
          <MapPin size={14} /> {item.location || 'Campus'}
          <span className="dot" />
          <Calendar size={14} />{' '}
          {item.date ? format(new Date(item.date), 'MMM d, yyyy') : '—'}
        </p>
        {img ? <img src={img} alt="" className="popup-img" /> : null}
        <div className="popup-actions">
          <button type="button" className="btn secondary" onClick={() => setItem(null)}>
            Dismiss
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setItem(null)
              navigate('/lost-found')
            }}
          >
            <Eye size={16} /> View details
          </button>
          {item.contact ? (
            <a
              className="btn primary"
              href={
                item.contact.includes('@')
                  ? `mailto:${item.contact}`
                  : `tel:${item.contact.replace(/\s/g, '')}`
              }
              onClick={() => setItem(null)}
            >
              <MessageCircle size={16} /> Contact
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}
