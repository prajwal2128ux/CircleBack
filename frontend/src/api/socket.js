import { io } from 'socket.io-client';

let socket = null;
let lastToken = null;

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
  socket = io('/', {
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
