import express from 'express';
import mongoose from 'mongoose';
import { errorHandler } from './middleware/errorHandler.js';
import manageRoutes from './routes/manageRoutes.js';
import secretRoutes from './routes/secretRoutes.js';
import { HttpError } from './utils/HttpError.js';

const app = express();
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});

app.use('/api/secrets', secretRoutes);
app.use('/api/manage', manageRoutes);

app.use((req, res) => {
  throw new HttpError(404, 'This address does not exist');
});
app.use(errorHandler);

export default app;