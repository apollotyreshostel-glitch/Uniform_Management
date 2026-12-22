import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { config, connectDatabase, getDbStatus } from './config/db.js';
import { seedDatabaseIfNeeded } from './seed/seedData.js';
import apiRoutes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Trust proxy headers when deployed behind Render / Railway / Vercel / Nginx
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / curl requests without Origin header
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(
  '/api/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));

app.get('/', (_req, res) => {
  res.json({
    name: 'Uniform Store Management System API',
    status: 'running',
    database: getDbStatus(),
    health: '/api/health',
  });
});

app.use('/api', apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

let server;

async function startServer() {
  try {
    await connectDatabase();
    if (config.autoSeed) {
      await seedDatabaseIfNeeded({ force: false });
    }
    server = app.listen(config.port, () => {
      console.log(
        `[API] Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`
      );
      console.log(`[API] Allowed CORS origins: ${config.corsOrigins.join(', ')}`);
    });
  } catch (err) {
    console.error('[API] Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[API] Received ${signal}. Closing server and database...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
