require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('./utils/jwtSecret');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');

const { connectDB } = require('./config/db');

const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const facultyRoutes = require('./routes/faculty');
const adminRoutes = require('./routes/admin');
const notesRoutes = require('./routes/notes');
const lostFoundRoutes = require('./routes/lostFound');
const chatRoutes = require('./routes/chat');
const campusRoutes = require('./routes/campus');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: true, credentials: true },
});

/**
 * Require a valid JWT (same secret as REST). Client sends handshake.auth.token.
 * Anonymous connections are rejected so Lost & Found events only go to logged-in users.
 */
io.use((socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    (typeof socket.handshake.query?.token === 'string' ? socket.handshake.query.token : null);
  if (!token) {
    return next(new Error('Authentication required'));
  }
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    socket.userId = decoded.sub;
    socket.userRole = decoded.role;
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
});

app.set('io', io);

io.on('connection', (socket) => {
  console.log('socket connected', socket.id, socket.userRole || '');
});

/** Ensure upload directories exist (local + Docker volume mounts). */
const uploadRoots = [
  path.join(__dirname, 'uploads', 'notes'),
  path.join(__dirname, 'uploads', 'lost-found'),
];
uploadRoots.forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan('dev'));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/faculty', facultyRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', notesRoutes);
app.use('/api', lostFoundRoutes);
app.use('/api', chatRoutes);
app.use('/api', campusRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.message === 'Invalid file type for notes' || err.message === 'Invalid image type') {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: 'Server error' });
});

const PORT = Number(process.env.PORT) || 5000;

connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`ERP API + Socket.IO on http://localhost:${PORT}`);
    });
  })
  .catch((e) => {
    console.error('DB connection failed', e);
    process.exit(1);
  });
