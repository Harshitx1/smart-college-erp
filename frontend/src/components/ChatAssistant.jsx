import { useState, useEffect, useRef, useCallback } from 'react'
import { MessageCircle, Send, X, Trash2, Loader2 } from 'lucide-react'
import client from '../api/client'

const STORAGE_KEY = 'erp_chat_history_v1'
const MAX_MESSAGES = 60

const defaultWelcome = {
  id: 'welcome',
  role: 'bot',
  text: 'Hi! Ask about attendance, marks, timetable, exams, or fees.',
}

function msgId() {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `m-${Date.now()}-${Math.random()}`
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [defaultWelcome]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.length) return [defaultWelcome]
    return parsed.slice(-MAX_MESSAGES).map((m, i) => ({
      ...m,
      id: m.id || `hist-${i}`,
    }))
  } catch {
    return [defaultWelcome]
  }
}

function saveHistory(messages) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)))
  } catch {
    /* ignore quota */
  }
}

export default function ChatAssistant() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(loadHistory)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    saveHistory(messages)
  }, [messages])

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (open) scrollToBottom()
  }, [open, messages, sending, scrollToBottom])

  const send = async () => {
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    setMessages((m) => [...m, { id: msgId(), role: 'user', text }])
    setSending(true)
    try {
      const { data } = await client.post('/api/chat', { message: text })
      setMessages((m) => [...m, { id: msgId(), role: 'bot', text: data.reply }])
    } catch (e) {
      const msg = e.response?.data?.message || 'Could not reach assistant. Try again.'
      setMessages((m) => [...m, { id: msgId(), role: 'bot', text: msg }])
    } finally {
      setSending(false)
    }
  }

  const clearHistory = () => {
    setMessages([defaultWelcome])
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <>
      <button
        type="button"
        className="chat-fab chat-fab-pulse"
        aria-label="Open assistant"
        onClick={() => setOpen(true)}
      >
        <MessageCircle size={26} />
      </button>
      {open ? (
        <div className="chat-panel chat-panel-animate">
          <header>
            <span>Smart assistant</span>
            <div className="chat-head-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={clearHistory}
                aria-label="Clear chat history"
                title="Clear history"
              >
                <Trash2 size={18} />
              </button>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">
                <X size={18} />
              </button>
            </div>
          </header>
          <div className="chat-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-bubble ${msg.role} chat-bubble-enter`}>
                {msg.text.split('\n').map((line, j) => (
                  <p key={j}>{line}</p>
                ))}
              </div>
            ))}
            {sending ? (
              <div className="chat-bubble bot muted chat-loading">
                <Loader2 className="spin" size={18} aria-hidden />
                <span>Thinking…</span>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>
          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask something…"
              maxLength={2000}
              disabled={sending}
            />
            <button
              type="submit"
              className="btn primary icon-only"
              disabled={sending}
              aria-label="Send"
            >
              {sending ? <Loader2 className="spin" size={18} /> : <Send size={18} />}
            </button>
          </form>
        </div>
      ) : null}
    </>
  )
}
