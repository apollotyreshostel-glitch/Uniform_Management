import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { seedDatabaseIfNeeded } from './seedData.js';

async function run() {
  try {
    await connectDatabase();
    const force = process.argv.includes('--force');
    await seedDatabaseIfNeeded({ force });
  } catch (err) {
    console.error('[Seed] Error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
