import bcrypt from 'bcryptjs';
import { createSeedData } from './demoData.js';
import {
  AppSetting,
  Role,
  User,
  Category,
  Size,
  CommonItem,
  UniformType,
  CategoryUniformMap,
  StockOpening,
  StockArrival,
  ManualStockEdit,
  Issue,
  PlanningScenario,
  Note,
  ActivityLog,
} from '../models/index.js';

export async function seedDatabaseIfNeeded({ force = false } = {}) {
  // Check User count (not Category count) since categories are intentionally empty on a clean DB
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    console.log('[Seed] Database already initialized with user account(s) — skipping auto-seed.');
    return false;
  }

  console.log(`[Seed] ${force ? 'Resetting database' : 'Initializing empty database'} with Super Admin account only...`);
  const seed = createSeedData();

  const userDocs = [];
  for (const u of seed.users) {
    const { password, ...rest } = u;
    const passwordHash = await bcrypt.hash(password, 10);
    userDocs.push({ ...rest, passwordHash });
  }

  await Promise.all([
    AppSetting.deleteMany({}),
    Role.deleteMany({}),
    User.deleteMany({}),
    Category.deleteMany({}),
    Size.deleteMany({}),
    CommonItem.deleteMany({}),
    UniformType.deleteMany({}),
    CategoryUniformMap.deleteMany({}),
    StockOpening.deleteMany({}),
    StockArrival.deleteMany({}),
    ManualStockEdit.deleteMany({}),
    Issue.deleteMany({}),
    PlanningScenario.deleteMany({}),
    Note.deleteMany({}),
    ActivityLog.deleteMany({}),
  ]);

  await Promise.all([
    AppSetting.create({ key: 'default', ...seed.settings, activeUserId: seed.activeUserId }),
    Role.insertMany(seed.roles),
    User.insertMany(userDocs),
  ]);

  console.log('[Seed] Clean reset complete. Only Super Admin (username: superadmin) exists.');
  return true;
}
