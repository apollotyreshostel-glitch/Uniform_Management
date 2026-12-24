import bcrypt from 'bcryptjs';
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
import { seedDatabaseIfNeeded } from '../seed/seedData.js';

export async function getBootstrapState(_req, res, next) {
  try {
    const [
      settingsDoc,
      roles,
      users,
      categories,
      sizes,
      commonItems,
      uniformTypes,
      mappingDocs,
      stockOpening,
      stockArrivals,
      manualStockEdits,
      issues,
      planningScenarios,
      notes,
      activityLogs,
    ] = await Promise.all([
      AppSetting.findOne({ key: 'default' }),
      Role.find({}),
      User.find({}),
      Category.find({}),
      Size.find({}).sort({ sortOrder: 1 }),
      CommonItem.find({}),
      UniformType.find({}),
      CategoryUniformMap.find({}),
      StockOpening.find({}),
      StockArrival.find({}).sort({ date: -1 }),
      ManualStockEdit.find({}).sort({ editedAt: -1 }),
      Issue.find({}).sort({ issueDate: -1 }),
      PlanningScenario.find({}).sort({ updatedAt: -1 }),
      Note.find({}).sort({ createdAt: -1 }),
      ActivityLog.find({}).sort({ timestamp: -1 }).limit(250),
    ]);

    const categoryUniformMap = {};
    mappingDocs.forEach((doc) => {
      categoryUniformMap[doc.categoryId] = doc.assignments || [];
    });

    const settingsObj = settingsDoc ? settingsDoc.toJSON() : null;
    const activeUserId = settingsObj?.activeUserId || users[0]?.id || 'usr_superadmin';
    if (settingsObj) {
      delete settingsObj.key;
      delete settingsObj.activeUserId;
    }

    return res.json({
      status: 'ok',
      data: {
        version: 3,
        activeUserId,
        settings: settingsObj || undefined,
        roles: roles.map((r) => r.toJSON()),
        users: users.map((u) => u.toJSON()),
        categories: categories.map((c) => c.toJSON()),
        sizes: sizes.map((s) => s.toJSON()),
        commonItems: commonItems.map((c) => c.toJSON()),
        uniformTypes: uniformTypes.map((u) => u.toJSON()),
        categoryUniformMap,
        stockOpening: stockOpening.map((o) => o.toJSON()),
        stockArrivals: stockArrivals.map((a) => a.toJSON()),
        manualStockEdits: manualStockEdits.map((m) => m.toJSON()),
        issues: issues.map((i) => i.toJSON()),
        planningScenarios: planningScenarios.map((p) => p.toJSON()),
        notes: notes.map((n) => n.toJSON()),
        activityLogs: activityLogs.map((l) => l.toJSON()),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Replaces MongoDB collections with the latest frontend v2 state snapshot.
 * Keeps passwords hashed when creating/updating users.
 */
export async function syncFullState(req, res, next) {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.categories)) {
      return res.status(400).json({ status: 'error', message: 'Invalid state payload.' });
    }

    // Preserve existing password hashes for users whose password wasn't changed
    const existingUsers = await User.find({}).select('id passwordHash').lean();
    const existingHashMap = new Map(existingUsers.map((u) => [u.id, u.passwordHash]));

    const upsertCollection = async (Model, items = []) => {
      await Model.deleteMany({});
      if (Array.isArray(items) && items.length > 0) {
        await Model.insertMany(items, { ordered: false });
      }
    };

    const userDocs = [];
    for (const u of payload.users || []) {
      const hash = u.password
        ? await bcrypt.hash(String(u.password), 10)
        : existingHashMap.get(u.id) || (await bcrypt.hash('Password@123', 10));
      const { password: _pw, ...rest } = u;
      userDocs.push({ ...rest, passwordHash: hash });
    }

    const mappingDocs = Object.entries(payload.categoryUniformMap || {}).map(
      ([categoryId, assignments]) => ({
        categoryId,
        assignments: Array.isArray(assignments) ? assignments : [],
      })
    );

    const settingsUpdate = {
      key: 'default',
      ...(payload.settings || {}),
      activeUserId: payload.activeUserId || 'usr_superadmin',
    };

    await Promise.all([
      AppSetting.findOneAndUpdate({ key: 'default' }, settingsUpdate, { upsert: true, new: true }),
      upsertCollection(Role, payload.roles || []),
      upsertCollection(User, userDocs),
      upsertCollection(Category, payload.categories || []),
      upsertCollection(Size, payload.sizes || []),
      upsertCollection(CommonItem, payload.commonItems || []),
      upsertCollection(UniformType, payload.uniformTypes || []),
      upsertCollection(CategoryUniformMap, mappingDocs),
      upsertCollection(StockOpening, payload.stockOpening || []),
      upsertCollection(StockArrival, payload.stockArrivals || []),
      upsertCollection(ManualStockEdit, payload.manualStockEdits || []),
      upsertCollection(Issue, payload.issues || []),
      upsertCollection(PlanningScenario, payload.planningScenarios || []),
      upsertCollection(Note, payload.notes || []),
      upsertCollection(ActivityLog, (payload.activityLogs || []).slice(0, 250)),
    ]);

    return res.json({ status: 'ok', syncedAt: new Date().toISOString() });
  } catch (err) {
    return next(err);
  }
}

export async function resetAndReseed(_req, res, next) {
  try {
    await seedDatabaseIfNeeded({ force: true });
    return getBootstrapState(_req, res, next);
  } catch (err) {
    return next(err);
  }
}
