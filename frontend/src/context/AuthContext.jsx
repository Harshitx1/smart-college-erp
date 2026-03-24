import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import client, { setToken, getToken } from '../api/client'
import { disconnectSocket, getSocket } from '../socket'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const t = getToken()
    if (!t) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const { data } = await client.get('/api/auth/me')
      setUser(data.user)
    } catch {
      setToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = async (email, password) => {
    const { data } = await client.post('/api/auth/login', { email, password })
    setToken(data.token)
    setUser(data.user)
    disconnectSocket()
    getSocket()
    return data.user
  }

  const signup = async (payload) => {
    const { data } = await client.post('/api/auth/signup', payload)
    setToken(data.token)
    setUser(data.user)
    disconnectSocket()
    getSocket()
    return data.user
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    disconnectSocket()
    try {
      localStorage.removeItem('erp_chat_history_v1')
    } catch {
      /* ignore */
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside AuthProvider')
  return ctx
}
