const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const JWT_SECRET = process.env.JWT_SECRET || 'right_direction_islamic_app_secret_key_2026';

app.prepare().then(() => {
  const { getDb } = require('./src/lib/db');
  const { seedIslamicContent } = require('./src/lib/islamic-data');
  const db = getDb();
  seedIslamicContent(db);

  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    // Serve uploaded files
    if (parsedUrl.pathname.startsWith('/api/uploads/')) {
      const filePath = path.join(process.cwd(), 'data', 'uploads', parsedUrl.pathname.replace('/api/uploads/', ''));
      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath).toLowerCase();
        const mimeTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.doc': 'application/msword' };
        res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
        fs.createReadStream(filePath).pipe(res);
        return;
      }
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    handle(req, res, parsedUrl);
  });

  const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 5e6 });
  globalThis.__socketIO = io;

  const onlineUsers = new Map();

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    const sockets = onlineUsers.get(userId) || new Set();
    sockets.add(socket.id);
    onlineUsers.set(userId, sockets);
    socket.join(`user_${userId}`);

    console.log(`[socket] connected: user=${userId} socketId=${socket.id}`);

    io.emit('presence:update', { userId, online: true });

    // --- Chat ---
    socket.on('typing', ({ to }) => {
      if (to) io.to(`user_${to}`).emit('typing', { from: userId });
    });

    socket.on('stop-typing', ({ to }) => {
      if (to) io.to(`user_${to}`).emit('stop-typing', { from: userId });
    });

    socket.on('message:read', ({ messageId, senderId }) => {
      try {
        db.prepare('UPDATE messages SET is_read = 1 WHERE id = ? AND receiver_id = ?').run(messageId, userId);
        io.to(`user_${senderId}`).emit('message:read', { messageId });
      } catch {}
    });

    // --- Q&A Rooms ---
    socket.on('qa:join', ({ roomId }) => {
      if (roomId) socket.join(`qa_${roomId}`);
    });
    socket.on('qa:leave', ({ roomId }) => {
      if (roomId) socket.leave(`qa_${roomId}`);
    });

    // --- Voice / Video Calls (WebRTC Signaling) ---
    socket.on('call:initiate', ({ to, callType, signal }) => {
      console.log(`[call] initiate from=${userId} to=${to} type=${callType} signalType=${signal?.type || 'unknown'}`);
      io.to(`user_${to}`).emit('call:incoming', {
        from: userId,
        fromUser: { id: socket.user.id, name: socket.user.name },
        callType,
        signal,
      });
    });
    socket.on('call:accept', ({ to, signal }) => {
      console.log(`[call] accept from=${userId} to=${to} signalType=${signal?.type || 'unknown'}`);
      io.to(`user_${to}`).emit('call:accepted', { from: userId, signal });
    });
    socket.on('call:reject', ({ to }) => {
      console.log(`[call] reject from=${userId} to=${to}`);
      io.to(`user_${to}`).emit('call:rejected', { from: userId });
    });
    socket.on('call:end', ({ to }) => {
      console.log(`[call] end from=${userId} to=${to}`);
      io.to(`user_${to}`).emit('call:ended', { from: userId });
    });
    socket.on('call:ice-candidate', ({ to, candidate }) => {
      // candidate is often an object; log size only
      const cInfo = candidate ? (candidate.candidate ? 'cand' : 'signal') : 'empty';
      console.log(`[call] ice from=${userId} to=${to} ${cInfo}`);
      io.to(`user_${to}`).emit('call:ice-candidate', { from: userId, candidate });
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          io.emit('presence:update', { userId, online: false });

        }
      }
    });
  });

  // Store online users map globally for API access
  globalThis.__onlineUsers = onlineUsers;

  // Safety: never bind to port 3000 by accident. Default dev port is 3001.
  const PORT = process.env.PORT || 3001;
  if (PORT === 3000 && process.env.ALLOW_PORT_3000 !== 'true') {
    console.error('ERROR: binding to port 3000 is disabled by project policy. Use PORT=3001 or set ALLOW_PORT_3000=true to override.');
    process.exit(1);
  }

  server.listen(PORT, () => {
    console.log(`\n☪  Right Direction v2.0 running on http://localhost:${PORT}`);
    console.log(`   Environment: ${dev ? 'development' : 'production'}\n`);
  });
});
