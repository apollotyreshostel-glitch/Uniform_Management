// Centralized localStorage persistence adapter (v2 hierarchy with safe migration from v1)

import { createSeedData } from './seedData';
import { normalizeCategoryAssignments } from '../utils/inventory';

export const STORAGE_KEY = 'usms_enterprise_state_v2';
const LEGACY_KEY = 'usms_enterprise_state_v1';

/**
 * Gracefully migrates v1 localStorage state into v2 hierarchy.
 * Preserves users, roles, appearance settings, notes, activity logs,
 * and maps existing categories, uniforms, sizes, arrivals & issues cleanly.
 */
function migrateV1ToV2(old) {
  const seed = createSeedData();
  if (!old || typeof old !== 'object') return seed;

  const settings = {
    ...seed.settings,
    ...(old.settings || {}),
    labels: {
      ...seed.settings.labels,
      ...(old.settings?.labels || {}),
      uniformDashboard: old.settings?.labels?.uniformDashboard || 'Uniform Dashboard',
    },
  };

  const roles = Array.isArray(old.roles) && old.roles.length
    ? old.roles.map((r) => ({
        ...r,
        permissions: {
          ...r.permissions,
          uniformDashboard:
            r.permissions?.uniformDashboard ||
            r.permissions?.dashboard || { view: true, create: false, edit: false, delete: false, export: false },
        },
      }))
    : seed.roles;

  const users = Array.isArray(old.users) && old.users.length ? old.users : seed.users;
  const activeUserId = users.some((u) => u.id === old.activeUserId) ? old.activeUserId : users[0]?.id;

  // Build fallback common item buckets from legacy uniform names
  const commonItems = [];
  const commonByName = new Map();
  const ensureCommon = (uniName) => {
    const lower = (uniName || '').toLowerCase();
    let groupName = 'General Uniform';
    let code = 'GEN';
    if (lower.includes('t-shirt') || lower.includes('tshirt') || lower.includes('polo')) {
      groupName = 'T-Shirt'; code = 'TSH';
    } else if (lower.includes('shirt')) {
      groupName = 'Shirt'; code = 'SHT';
    } else if (lower.includes('pant') || lower.includes('trouser')) {
      groupName = 'Pant'; code = 'PNT';
    } else if (lower.includes('shoe') || lower.includes('boot')) {
      groupName = 'Shoes'; code = 'SHO';
    } else if (lower.includes('jacket') || lower.includes('coat')) {
      groupName = 'Jacket'; code = 'JKT';
    } else if (lower.includes('belt')) {
      groupName = 'Belt'; code = 'BLT';
    } else if (lower.includes('apron')) {
      groupName = 'Apron'; code = 'APR';
    } else if (lower.includes('cap') || lower.includes('helmet')) {
      groupName = 'Cap'; code = 'CAP';
    }
    if (!commonByName.has(groupName)) {
      const obj = {
        id: `ci_mig_${code.toLowerCase()}`,
        name: groupName,
        code,
        description: `Migrated ${groupName} items`,
        active: true,
      };
      commonByName.set(groupName, obj);
      commonItems.push(obj);
    }
    return commonByName.get(groupName).id;
  };

  const uniformTypes = (old.uniformTypes || []).map((u) => ({
    ...u,
    commonItemId: u.commonItemId || ensureCommon(u.name),
  }));
  const uniMap = Object.fromEntries(uniformTypes.map((u) => [u.id, u]));

  const categoryUniformMap = {};
  Object.entries(old.categoryUniformMap || {}).forEach(([catId, entries]) => {
    categoryUniformMap[catId] = normalizeCategoryAssignments(entries);
  });

  // Aggregate legacy per-category opening balances into global (uniformTypeId, sizeId)
  const openingMap = new Map();
  (old.inventoryOpening || []).forEach((rec) => {
    const key = `${rec.uniformTypeId}__${rec.sizeId}`;
    const existing = openingMap.get(key) || {
      uniformTypeId: rec.uniformTypeId,
      sizeId: rec.sizeId,
      openingStock: 0,
    };
    existing.openingStock += Number(rec.openingStock) || 0;
    if (rec.minStockOverride !== undefined && rec.minStockOverride !== '') {
      existing.minStockOverride = Number(rec.minStockOverride);
    }
    openingMap.set(key, existing);
  });

  // Carry over only arrival records (drop supplier & legacy return/damage/adjust)
  const stockArrivals = (old.stockTransactions || [])
    .filter((tx) => tx.type === 'arrival')
    .map((tx) => ({
      id: tx.id,
      refNo: tx.refNo,
      commonItemId: uniMap[tx.uniformTypeId]?.commonItemId || '',
      uniformTypeId: tx.uniformTypeId,
      sizeId: tx.sizeId,
      quantity: Number(tx.quantity) || 0,
      date: tx.date,
      receivedBy: tx.recordedBy || 'Store Manager',
      remarks: tx.notes || '',
    }));

  // Carry over issues with Pending ID / ID Assigned status + isSpecial flag
  const issues = (old.issues || []).map((iss) => {
    const empId = (iss.employeeId || '').trim();
    return {
      id: iss.id,
      refNo: iss.refNo,
      employeeId: empId,
      idStatus: empId ? 'ID Assigned' : 'Pending ID',
      employeeName: iss.employeeName || 'Unknown',
      categoryId: iss.categoryId,
      issueDate: iss.issueDate,
      issuedBy: iss.issuedBy || 'Store Operator',
      remarks: iss.remarks || '',
      items: (iss.items || []).map((item) => ({
        commonItemId: uniMap[item.uniformTypeId]?.commonItemId || '',
        uniformTypeId: item.uniformTypeId,
        sizeId: item.sizeId,
        quantity: Number(item.quantity) || 0,
        isSpecial: Boolean(item.isSpecial),
      })),
    };
  });

  return {
    version: 2,
    activeUserId,
    settings,
    roles,
    users,
    categories: old.categories?.length ? old.categories : seed.categories,
    sizes: old.sizes?.length ? old.sizes : seed.sizes,
    commonItems: commonItems.length ? commonItems : seed.commonItems,
    uniformTypes: uniformTypes.length ? uniformTypes : seed.uniformTypes,
    categoryUniformMap: Object.keys(categoryUniformMap).length
      ? categoryUniformMap
      : seed.categoryUniformMap,
    stockOpening: openingMap.size ? Array.from(openingMap.values()) : seed.stockOpening,
    stockArrivals,
    manualStockEdits: [],
    issues,
    planningScenarios: seed.planningScenarios,
    notes: Array.isArray(old.notes) ? old.notes : seed.notes,
    activityLogs: Array.isArray(old.activityLogs) ? old.activityLogs : seed.activityLogs,
  };
}

export function loadState() {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === 'object' && parsed.version === 2 && parsed.commonItems) {
        return parsed;
      }
    }
    const rawV1 = window.localStorage.getItem(LEGACY_KEY);
    if (rawV1) {
      const migrated = migrateV1ToV2(JSON.parse(rawV1));
      saveState(migrated);
      return migrated;
    }
    const seed = createSeedData();
    saveState(seed);
    return seed;
  } catch (err) {
    console.warn('Failed to load state from localStorage, restoring v2 seed data:', err);
    return createSeedData();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to persist state to localStorage:', err);
  }
}

export function resetStateToSeed() {
  const seed = createSeedData();
  saveState(seed);
  return seed;
}
