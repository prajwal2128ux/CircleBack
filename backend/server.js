require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const { setIO } = require('./utils/notify');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const connectionRoutes = require('./routes/connectionRoutes');
const memoryRoutes = require('./routes/memoryRoutes');
const communityRoutes = require('./routes/communityRoutes');
const messageRoutes = require('./routes/messageRoutes');
const opportunityRoutes = require('./routes/opportunityRoutes');
const reunionRoutes = require('./routes/reunionRoutes');
const tripRoutes = require('./routes/tripRoutes');
const volunteerRoutes = require('./routes/volunteerRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const mentorshipRoutes = require('./routes/mentorshipRoutes');
const thenNowRoutes = require('./routes/thenNowRoutes');
const verificationRoutes = require('./routes/verificationRoutes');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  ...(process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
];

const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true);
  const clean = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(clean) || /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(clean)) {
    return callback(null, true);
  }
  return callback(new Error(`CORS blocked for origin: ${origin}`));
};

app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => res.json({ status: 'ok', app: 'CircleBack API', health: '/api/health' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'CircleBack API' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/reunions', reunionRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', adminRoutes);
app.use('/api/mentorship', mentorshipRoutes);
app.use('/api/then-now', thenNowRoutes);
app.use('/api/verification', verificationRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Unauthorized'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch {
    next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  if (socket.userId) {
    socket.join(`user:${socket.userId}`);
  }
});

setIO(io);

connectDB()
  .then(() => {
    server.listen(PORT, () => console.log(`CircleBack server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
