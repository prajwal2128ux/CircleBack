
import { io } from 'socket.io-client';

let socket = null;
let lastToken = null;

const API_URL = import.meta.env.VITE_API_URL || '/api';

const SOCKET_URL = API_URL.startsWith('http')
  ? API_URL.replace(/\/api\/?$/, '')
  : window.location.origin;

export function getSocket() {
  const token = localStorage.getItem('circleback_token');

  if (!token) {
    if (socket) {
      socket.disconnect();
      socket = null;
      lastToken = null;
    }
    return null;
  }

  if (socket && lastToken === token) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  lastToken = token;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = null;
  }
}
