import bcrypt from 'bcryptjs';
import {
  Category,
  CommonItem,
  UniformType,
  Size,
  CategoryUniformMap,
  StockOpening,
  StockArrival,
  ManualStockEdit,
  Issue,
  PlanningScenario,
  Note,
  User,
  Role,
  AppSetting,
  ActivityLog,
} from '../models/index.js';

function genId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Generic CRUD factory for id-keyed collections
export function makeCrudController(Model, prefix, sort = { createdAt: -1 }) {
  return {
    list: async (_req, res, next) => {
      try {
        const docs = await Model.find({}).sort(sort);
        return res.json({ status: 'ok', data: docs.map((d) => d.toJSON()) });
      } catch (err) {
        return next(err);
      }
    },
    create: async (req, res, next) => {
      try {
        const body = { ...req.body, id: req.body?.id || genId(prefix) };
        const doc = await Model.create(body);
        return res.status(201).json({ status: 'ok', data: doc.toJSON() });
      } catch (err) {
        return next(err);
      }
    },
    update: async (req, res, next) => {
      try {
        const doc = await Model.findOneAndUpdate(
          { id: req.params.id },
          { ...req.body, id: req.params.id },
          { new: true, runValidators: true }
        );
        if (!doc) return res.status(404).json({ status: 'error', message: 'Record not found' });
        return res.json({ status: 'ok', data: doc.toJSON() });
      } catch (err) {
        return next(err);
      }
    },
    remove: async (req, res, next) => {
      try {
        const deleted = await Model.findOneAndDelete({ id: req.params.id });
        if (!deleted) return res.status(404).json({ status: 'error', message: 'Record not found' });
        return res.json({ status: 'ok', deletedId: req.params.id });
      } catch (err) {
        return next(err);
      }
    },
  };
}

export const categoryCtrl = makeCrudController(Category, 'cat', { name: 1 });
export const commonItemCtrl = makeCrudController(CommonItem, 'ci', { name: 1 });
export const uniformTypeCtrl = makeCrudController(UniformType, 'ut', { name: 1 });
export const sizeCtrl = makeCrudController(Size, 'sz', { sortOrder: 1 });
export const planCtrl = makeCrudController(PlanningScenario, 'plan', { updatedAt: -1 });
export const noteCtrl = makeCrudController(Note, 'note', { createdAt: -1 });
export const roleCtrl = makeCrudController(Role, 'role', { name: 1 });
export const arrivalCtrl = makeCrudController(StockArrival, 'arr', { date: -1 });
export const manualEditCtrl = makeCrudController(ManualStockEdit, 'mse', { editedAt: -1 });
export const issueCtrl = makeCrudController(Issue, 'iss', { issueDate: -1 });
export const activityLogCtrl = makeCrudController(ActivityLog, 'act', { timestamp: -1 });

// Specialized Issue ID assignment (updates existing Pending ID entry without duplicating)
export async function assignIssueId(req, res, next) {
  try {
    const cleanId = String(req.body?.employeeId || '').trim();
    if (!cleanId) {
      return res.status(400).json({ status: 'error', message: 'employeeId is required.' });
    }
    const updated = await Issue.findOneAndUpdate(
      { id: req.params.id },
      { employeeId: cleanId, idStatus: 'ID Assigned', idAssignedAt: new Date().toISOString() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    return res.json({ status: 'ok', data: updated.toJSON() });
  } catch (err) {
    return next(err);
  }
}

// Category-to-Uniform mapping
export async function getCategoryMappings(_req, res, next) {
  try {
    const docs = await CategoryUniformMap.find({});
    const map = {};
    docs.forEach((d) => { map[d.categoryId] = d.assignments || []; });
    return res.json({ status: 'ok', data: map });
  } catch (err) {
    return next(err);
  }
}

export async function updateCategoryMapping(req, res, next) {
  try {
    const { categoryId } = req.params;
    const assignments = Array.isArray(req.body?.assignments) ? req.body.assignments : [];
    const doc = await CategoryUniformMap.findOneAndUpdate(
      { categoryId },
      { categoryId, assignments },
      { upsert: true, new: true }
    );
    return res.json({ status: 'ok', data: doc.toJSON() });
  } catch (err) {
    return next(err);
  }
}

// Stock Opening & Manual Edit
export async function listStockOpening(_req, res, next) {
  try {
    const docs = await StockOpening.find({});
    return res.json({ status: 'ok', data: docs.map((d) => d.toJSON()) });
  } catch (err) {
    return next(err);
  }
}

export async function applyManualStockEdit(req, res, next) {
  try {
    const { uniformTypeId, sizeId, availableStock, minStock, editedBy = 'Store Manager' } = req.body || {};
    const targetAvail = Math.max(0, Math.floor(Number(availableStock) || 0));
    const targetMin = Math.max(0, Math.floor(Number(minStock) || 0));

    const [arrivals, issues, existingOpen, uni] = await Promise.all([
      StockArrival.find({ uniformTypeId, sizeId }),
      Issue.find({ 'items.uniformTypeId': uniformTypeId, 'items.sizeId': sizeId }),
      StockOpening.findOne({ uniformTypeId, sizeId }),
      UniformType.findOne({ id: uniformTypeId }),
    ]);

    const arrivedQty = arrivals.reduce((s, a) => s + Number(a.quantity || 0), 0);
    const issuedQty = issues.reduce(
      (s, iss) =>
        s +
        iss.items
          .filter((i) => i.uniformTypeId === uniformTypeId && i.sizeId === sizeId)
          .reduce((sum, i) => sum + Number(i.quantity || 0), 0),
      0
    );

    const prevAvail = Math.max(0, (existingOpen?.openingStock || 0) + arrivedQty - issuedQty);
    const prevMin = existingOpen?.minStockOverride ?? uni?.minStock ?? 10;
    const nextOpening = targetAvail - arrivedQty + issuedQty;

    await StockOpening.findOneAndUpdate(
      { uniformTypeId, sizeId },
      { uniformTypeId, sizeId, openingStock: nextOpening, minStockOverride: targetMin },
      { upsert: true, new: true }
    );

    const editLog = await ManualStockEdit.create({
      id: genId('mse'),
      uniformTypeId,
      sizeId,
      previousAvailable: prevAvail,
      newAvailable: targetAvail,
      previousMinStock: prevMin,
      newMinStock: targetMin,
      editedBy,
      editedAt: new Date().toISOString(),
    });

    return res.json({ status: 'ok', data: editLog.toJSON() });
  } catch (err) {
    return next(err);
  }
}

// Users (hashes password cleanly)
export const userCtrl = {
  list: async (_req, res, next) => {
    try {
      const users = await User.find({});
      return res.json({ status: 'ok', data: users.map((u) => u.toJSON()) });
    } catch (err) {
      return next(err);
    }
  },
  create: async (req, res, next) => {
    try {
      const { password = 'Password@123', ...rest } = req.body || {};
      const passwordHash = await bcrypt.hash(String(password), 10);
      const user = await User.create({
        ...rest,
        id: rest.id || genId('usr'),
        passwordHash,
      });
      return res.status(201).json({ status: 'ok', data: user.toJSON() });
    } catch (err) {
      return next(err);
    }
  },
  update: async (req, res, next) => {
    try {
      const { password, ...rest } = req.body || {};
      const update = { ...rest, id: req.params.id };
      if (password) update.passwordHash = await bcrypt.hash(String(password), 10);
      const user = await User.findOneAndUpdate({ id: req.params.id }, update, { new: true });
      if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
      return res.json({ status: 'ok', data: user.toJSON() });
    } catch (err) {
      return next(err);
    }
  },
  remove: async (req, res, next) => {
    try {
      const deleted = await User.findOneAndDelete({ id: req.params.id });
      if (!deleted) return res.status(404).json({ status: 'error', message: 'User not found' });
      return res.json({ status: 'ok', deletedId: req.params.id });
    } catch (err) {
      return next(err);
    }
  },
};

// Settings
export async function getSettings(_req, res, next) {
  try {
    const doc = await AppSetting.findOne({ key: 'default' });
    return res.json({ status: 'ok', data: doc ? doc.toJSON() : null });
  } catch (err) {
    return next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const doc = await AppSetting.findOneAndUpdate(
      { key: 'default' },
      { ...req.body, key: 'default' },
      { upsert: true, new: true }
    );
    return res.json({ status: 'ok', data: doc.toJSON() });
  } catch (err) {
    return next(err);
  }
}
