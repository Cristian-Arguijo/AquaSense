import cors from 'cors';
import express from 'express';
import { HttpError } from './http.js';
import { authRoutes } from './routes/auth.js';
import { sensorRoutes } from './routes/sensors.js';
import { tankRoutes } from './routes/tanks.js';

export function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'aquasense-server' }));
  app.use('/api/auth', authRoutes(db));
  app.use('/api/tanks', tankRoutes(db));
  app.use('/api/sensors', sensorRoutes(db));

  app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  });
  return app;
}
