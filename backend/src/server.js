import './config/loadEnv.js';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import app from './app.js';
import { resolveCorsOrigin } from './config/cors.js';
import { connectDB } from './config/db.js';
import { bootstrapPlatform } from './database/bootstrapPlatform.js';
import { configureMessageSocket } from './modules/messages/message.socket.js';
import { setNotificationSocketServer } from './modules/notifications/notifications.service.js';

const port = Number.parseInt(process.env.PORT || '5001', 10);
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: resolveCorsOrigin(),
    methods: ['GET', 'POST']
  }
});

configureMessageSocket(io);
setNotificationSocketServer(io);

try {
  await connectDB();
  await bootstrapPlatform();
  httpServer.listen(port, () => {
    console.log(`EventSaarthi API listening on port ${port}`);
  });
} catch (error) {
  console.error('Failed to start EventSaarthi API:', error);
  process.exitCode = 1;
}
