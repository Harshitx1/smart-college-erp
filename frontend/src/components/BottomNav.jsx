import { NavLink } from 'react-router-dom'
import { LayoutDashboard, BookOpen, Search, Settings } from 'lucide-react'

export default function BottomNav({ role }) {
  return (
    <nav className={`bottom-nav ${role === 'admin' ? 'four' : 'three'}`} aria-label="Main">
      <NavLink to="/" className={({ isActive }) => (isActive ? 'active' : '')} end>
        <LayoutDashboard size={22} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/notes" className={({ isActive }) => (isActive ? 'active' : '')}>
        <BookOpen size={22} />
        <span>Notes</span>
      </NavLink>
      <NavLink to="/lost-found" className={({ isActive }) => (isActive ? 'active' : '')}>
        <Search size={22} />
        <span>Lost &amp; Found</span>
      </NavLink>
      {role === 'admin' ? (
        <NavLink to="/admin" className={({ isActive }) => (isActive ? 'active' : '')}>
          <Settings size={22} />
          <span>Admin</span>
        </NavLink>
      ) : null}
    </nav>
  )
}
