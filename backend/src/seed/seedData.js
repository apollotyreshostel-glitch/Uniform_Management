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
  const existingCount = await Category.countDocuments();
  if (existingCount > 0 && !force) {
    console.log('[Seed] Database already populated — skipping auto-seed.');
    return false;
  }

  console.log(`[Seed] ${force ? 'Resetting and re-seeding' : 'Seeding'} MongoDB with initial UniformVault v2 data...`);
  const seed = createSeedData();

  const userDocs = [];
  for (const u of seed.users) {
    const { password, ...rest } = u;
    const passwordHash = await bcrypt.hash(password || 'Password@123', 10);
    userDocs.push({ ...rest, passwordHash });
  }

  const mappingDocs = Object.entries(seed.categoryUniformMap).map(([categoryId, assignments]) => ({
    categoryId,
    assignments,
  }));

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
    Category.insertMany(seed.categories),
    Size.insertMany(seed.sizes),
    CommonItem.insertMany(seed.commonItems),
    UniformType.insertMany(seed.uniformTypes),
    CategoryUniformMap.insertMany(mappingDocs),
    StockOpening.insertMany(seed.stockOpening),
    StockArrival.insertMany(seed.stockArrivals),
    ManualStockEdit.insertMany(seed.manualStockEdits),
    Issue.insertMany(seed.issues),
    PlanningScenario.insertMany(seed.planningScenarios),
    Note.insertMany(seed.notes),
    ActivityLog.insertMany(seed.activityLogs),
  ]);

  console.log('[Seed] MongoDB seed complete.');
  return true;
}
