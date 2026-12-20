import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
};

/**
 * Placeholder for Phase 2 MongoDB connection (Mongoose).
 * Database connection is intentionally disabled in Phase 1.
 */
export async function connectDatabase() {
  console.log('[DB] Phase 1 starter mode — MongoDB connection will be enabled in Phase 2.');
}
