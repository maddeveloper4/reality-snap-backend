require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const { createApp } = require('./app');
const connectDB = require('./config/db');
const { initElasticsearch } = require('./config/elasticsearch');
const { initFirebase } = require('./config/firebase');

// Runtime wiring only — the Express app itself lives in `app.js` so tests can
// import it without binding a port or opening a database connection.
const app = createApp();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [process.env.FRONTEND_URL, process.env.ADMIN_URL],
    methods: ['GET', 'POST'],
  },
});

// `createApp()` runs before `io` exists, so hand the instance over here; the
// app's middleware reads it per-request via `req.app.get('io')`.
app.set('io', io);

connectDB();
initElasticsearch();

try {
  initFirebase();
} catch (e) {
  console.log('Firebase init skipped');
}

io.on('connection', (socket) => {
  socket.on('join', (userId) => socket.join(userId));
  socket.on('joinRoom', (room) => socket.join(room));
  socket.on('leaveRoom', (room) => socket.leave(room));
  socket.on('sendMessage', (data) => {
    io.to(data.receiverId).emit('newMessage', data);
  });
  socket.on('typing', (data) => {
    socket.to(data.receiverId).emit('userTyping', data);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

module.exports = { app, server, io };
