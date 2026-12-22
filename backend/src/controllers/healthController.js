import { getDbStatus } from '../config/db.js';

export function getHealth(_req, res) {
  const db = getDbStatus();
  res.status(db.connected ? 200 : 503).json({
    status: db.connected ? 'ok' : 'degraded',
    service: 'Uniform Store Management API',
    database: db,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
