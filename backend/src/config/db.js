import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const rawCors =
  process.env.CORS_ORIGIN ||
  'https://uniform-management-59rc.vercel.app,https://uniform-management-fk6n.onrender.com';

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'production',
  corsOrigins: rawCors
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'uniformvault_fallback_dev_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  autoSeed: String(process.env.AUTO_SEED || 'false').toLowerCase() === 'true',
};

let connectionListenersAttached = false;

export async function connectDatabase() {
  if (!config.mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }

  if (!connectionListenersAttached) {
    mongoose.connection.on('connected', () => {
      console.log(`[DB] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    });
    mongoose.connection.on('error', (err) => {
      console.error('[DB] MongoDB error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected');
    });
    connectionListenersAttached = true;
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 8000,
  });

  return mongoose.connection;
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    connected: mongoose.connection.readyState === 1,
    database: mongoose.connection.name || null,
  };
}
