import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,
})

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('erp_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function setToken(token) {
  if (token) localStorage.setItem('erp_token', token)
  else localStorage.removeItem('erp_token')
}

export function getToken() {
  return localStorage.getItem('erp_token')
}

/** Absolute URL for static uploads (proxy handles /uploads in dev) */
export function fileUrl(path) {
  if (!path) return ''
  const base = import.meta.env.VITE_API_URL || ''
  return `${base}${path}`
}

export default client
