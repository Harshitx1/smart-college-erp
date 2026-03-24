import { io } from 'socket.io-client'
import { getToken } from './api/client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket

/**
 * Socket.IO with JWT in handshake.auth.token (same secret as REST).
 * Recreates the client when the stored JWT changes (e.g. after login).
 */
export function getSocket() {
  const token = getToken()
  if (!token) {
    disconnectSocket()
    return undefined
  }

  if (socket && socket._erpToken !== token) {
    socket.disconnect()
    socket = undefined
  }

  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 800,
    })
    socket._erpToken = token
  }

  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = undefined
  }
}
