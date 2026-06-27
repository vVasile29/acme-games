import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { registerHandlers } from './socketHandlers.js';
import { registerInternalHandlers } from './internalHandlers.js';
import { INTERNAL_NAMESPACE } from '@acme/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.PORT || '9999', 10);
const INTERNAL_TOKEN = process.env.INTERNAL_AUTH_TOKEN || 'dev-token';

const app = express();
app.use(cors({ origin: true }));

const clientDist = path.join(__dirname, '..', '..', '..', 'clients', 'shell', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, methods: ['GET', 'POST'] },
});

io.on('connection', (socket) => {
  registerHandlers(io, socket);
});

const internalNsp = io.of(INTERNAL_NAMESPACE);
internalNsp.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (token !== INTERNAL_TOKEN) {
    return next(new Error('Unauthorized'));
  }
  next();
});

internalNsp.on('connection', (socket) => {
  registerInternalHandlers(io, socket);
});

httpServer.listen(PORT, () => {
  console.log(`Lobby server running on port ${PORT}`);
});
