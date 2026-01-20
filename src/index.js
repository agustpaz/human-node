import http from 'http';
import express from 'express';
import dotenv from 'dotenv';
import { Server } from 'socket.io';

import agendaRoutes from './routes/agendaRoutes.js';
import { setBroadcast } from './ws/broadcast.js';
import { roomKeyAgenda } from './utils.js';

import { llamarPaciente } from './controllers/agendaController.js';
import { verificarAutenticacion } from './controllers/userController.js';

dotenv.config();

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception', err);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection', err);
  process.exit(1);
});

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY;
const app = express();

app.use(express.json());

// Middleware para validar que la solicitud tiene la API key correcta
app.use((req, res, next) => {
  if (!API_KEY) {
    return res.status(500).json({ error: 'API key no configurada' });
  }

  const providedKey = req.headers['x-api-key'];
  if (providedKey !== API_KEY) {
    return res.status(401).json({ error: 'API key inválida' });
  }

  next();
});

// Rutas de agenda
app.use('/agenda', agendaRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).json({ error: 'Internal server error' });
});

// Creo servidor HTTP y Socket.IO con mismo puerto
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      'https://sbox1.humansalud.com',
      'https://humansalud.com',
      'https://mucilaginous-maturative-hilaria.ngrok-free.dev',
      '190.139.42.108',
    ],
    methods: ['GET', 'POST'],
  },
  path: '/socket.io',
});

// Middleware de autenticación de socket.io basado en ucode
io.use(async (socket, next) => {
  const ucode = socket.handshake.auth?.ucode;
  if (!ucode) {
    return next(new Error('ucode requerido'));
  }
  const logueado = await verificarAutenticacion(ucode);
  if (!logueado) {
    return next(new Error('ucode inválido o no logueado'));
  }
  socket.ucode = ucode;
  return next();
});

function broadcast(room, payload, evento) {

  console.log(`Broadcasting event "${evento}" to room "${room}"`);

  if (room) {
    io.to(room).emit(evento, payload);
    return io.sockets.adapter.rooms.get(room)?.size || 0;
  }
}

setBroadcast(broadcast);

io.on('connection', (socket) => {
  socket.emit('message', { type: 'welcome', message: 'Connected to Socket.IO server' });

  socket.on('agenda:join', ({ agendaID }) => {
    const room = roomKeyAgenda(agendaID);
    console.log(`Socket ${socket.ucode} joining agenda ${room}`);
    if (!room) return;
    socket.join(room);
  });

  socket.on('agenda:leave', ({ agendaID }) => {
    const room = roomKeyAgenda(agendaID);
    if (!room) return;
    socket.leave(room);
  });

  socket.on('turno:llamar', async ({turnoID}) => {
    if (!turnoID) return;
    try {
      await llamarPaciente(turnoID);
    } catch (err) {
      console.error('Error al llamar paciente', err);
    }
  });

  socket.on('turnero:join', ({ turneroID }) => {
    const room = `turnero:${turneroID}`;
    console.log(`Socket ${socket.ucode} joining turnero ${room}`);
    if (!room) return;
    socket.join(room);
  });
});

server.listen(PORT, () => {
  console.log(`HTTP and WebSocket server listening on port ${PORT}`);
});
