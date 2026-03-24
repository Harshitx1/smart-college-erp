import { Outlet, Link, useNavigate } from 'react-router-dom'
import { LogOut, Moon, Sun, Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import BottomNav from './BottomNav'
import ChatAssistant from './ChatAssistant'
import LostFoundPopup from './LostFoundPopup'
import { useState } from 'react'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="logo-mark">ERP</span>
          <div>
            <strong>Smart College</strong>
            <small>{user?.role}</small>
          </div>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            Dashboard
          </Link>
          <Link to="/notes" onClick={() => setSidebarOpen(false)}>
            Notes
          </Link>
          <Link to="/lost-found" onClick={() => setSidebarOpen(false)}>
            Lost &amp; Found
          </Link>
          {user?.role === 'admin' ? (
            <Link to="/admin" onClick={() => setSidebarOpen(false)}>
              Admin
            </Link>
          ) : null}
        </nav>
      </aside>
      {sidebarOpen ? (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <header className="top-bar">
        <button
          type="button"
          className="icon-btn menu-toggle"
          aria-label="Open menu"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={22} />
        </button>
        <h1 className="top-title">Campus ERP</h1>
        <div className="top-actions">
          <button type="button" className="icon-btn" onClick={toggle} aria-label="Toggle theme">
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <span className="user-pill">{user?.name}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              logout()
              navigate('/login')
            }}
            aria-label="Log out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <BottomNav role={user?.role} />
      <ChatAssistant />
      <LostFoundPopup />
    </div>
  )
}
