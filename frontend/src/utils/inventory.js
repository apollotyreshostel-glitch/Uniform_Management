// Centralized inventory ledger calculation for Common Item → Uniform Type → Size hierarchy

export function stockSkuKey(uniformTypeId, sizeId) {
  return `${uniformTypeId}__${sizeId}`;
}

/**
 * Normalizes category assignment entries to [{ uniformTypeId, qtyPerPerson }]
 * Supports both v2 object entries and legacy string ID arrays gracefully.
 */
export function normalizeCategoryAssignments(entries) {
  if (!Array.isArray(entries)) return [];
  const seen = new Set();
  const result = [];
  entries.forEach((entry) => {
    if (typeof entry === 'string') {
      if (!seen.has(entry)) {
        seen.add(entry);
        result.push({ uniformTypeId: entry, qtyPerPerson: 1 });
      }
    } else if (entry && entry.uniformTypeId && !seen.has(entry.uniformTypeId)) {
      seen.add(entry.uniformTypeId);
      result.push({
        uniformTypeId: entry.uniformTypeId,
        qtyPerPerson: Math.max(0, Number(entry.qtyPerPerson) || 1),
      });
    }
  });
  return result;
}

/**
 * Computes live stock ledger per (uniformTypeId, sizeId)
 * Global per Common Uniform Item + Uniform Type + Size.
 * Available = openingStock + arrivedStock - issuedStock
 * Manual edits adjust openingStock directly and log separately in manualStockEdits.
 */
export function computeInventoryLedger(state) {
  const {
    commonItems = [],
    uniformTypes = [],
    sizes = [],
    stockOpening = [],
    stockArrivals = [],
    issues = [],
  } = state;

  const commonMap = Object.fromEntries(commonItems.map((c) => [c.id, c]));
  const uniMap = Object.fromEntries(uniformTypes.map((u) => [u.id, u]));
  const sizeMap = Object.fromEntries(sizes.map((s) => [s.id, s]));

  const rowsMap = new Map();

  const ensureRow = (uniformTypeId, sizeId) => {
    const key = stockSkuKey(uniformTypeId, sizeId);
    if (!rowsMap.has(key)) {
      const uni = uniMap[uniformTypeId];
      const common = uni ? commonMap[uni.commonItemId] : null;
      const sz = sizeMap[sizeId];
      rowsMap.set(key, {
        key,
        commonItemId: uni?.commonItemId || '',
        commonItemName: common?.name || 'Other',
        uniformTypeId,
        uniformTypeName: uni?.name || 'Unknown Type',
        uniformName: uni?.name || 'Unknown Type',
        sizeId,
        sizeLabel: sz?.label || 'N/A',
        sizeSort: sz?.sortOrder ?? 999,
        unitPrice: Number(uni?.purchasePrice) || 0,
        openingStock: 0,
        arrivedStock: 0,
        issuedStock: 0,
        availableStock: 0,
        minStock: Number(uni?.minStock ?? 10),
        stockValue: 0,
        isLowStock: false,
        isOutOfStock: false,
        uniformActive: uni?.active !== false,
        commonActive: common?.active !== false,
      });
    }
    return rowsMap.get(key);
  };

  // Seed rows for every configured Uniform Type × Size
  uniformTypes.forEach((uni) => {
    (uni.sizeIds || []).forEach((sId) => {
      if (!sizeMap[sId]) return;
      ensureRow(uni.id, sId);
    });
  });

  // Apply opening balances & minStock overrides
  stockOpening.forEach((rec) => {
    if (!uniMap[rec.uniformTypeId] || !sizeMap[rec.sizeId]) return;
    const row = ensureRow(rec.uniformTypeId, rec.sizeId);
    row.openingStock = Number(rec.openingStock) || 0;
    if (
      rec.minStockOverride !== undefined &&
      rec.minStockOverride !== null &&
      rec.minStockOverride !== ''
    ) {
      row.minStock = Number(rec.minStockOverride);
    }
  });

  // Apply stock arrivals
  stockArrivals.forEach((arr) => {
    if (!uniMap[arr.uniformTypeId] || !sizeMap[arr.sizeId]) return;
    const row = ensureRow(arr.uniformTypeId, arr.sizeId);
    row.arrivedStock += Number(arr.quantity) || 0;
  });

  // Apply issued items (regular & special both deduct from uniformTypeId + sizeId)
  issues.forEach((iss) => {
    (iss.items || []).forEach((item) => {
      if (!uniMap[item.uniformTypeId] || !sizeMap[item.sizeId]) return;
      const row = ensureRow(item.uniformTypeId, item.sizeId);
      row.issuedStock += Number(item.quantity) || 0;
    });
  });

  const ledger = Array.from(rowsMap.values()).map((row) => {
    const rawAvailable = row.openingStock + row.arrivedStock - row.issuedStock;
    const availableStock = Math.max(0, rawAvailable);
    return {
      ...row,
      rawAvailable,
      availableStock,
      stockValue: availableStock * row.unitPrice,
      isOutOfStock: availableStock === 0,
      isLowStock: availableStock <= row.minStock,
    };
  });

  ledger.sort((a, b) => {
    if (a.commonItemName !== b.commonItemName) {
      return a.commonItemName.localeCompare(b.commonItemName);
    }
    if (a.uniformTypeName !== b.uniformTypeName) {
      return a.uniformTypeName.localeCompare(b.uniformTypeName);
    }
    return a.sizeSort - b.sizeSort;
  });

  return ledger;
}

export function getAvailableStockForSku(ledgerMap, uniformTypeId, sizeId) {
  const rec = ledgerMap.get(stockSkuKey(uniformTypeId, sizeId));
  return rec ? rec.availableStock : 0;
}

export const MODULE_KEYS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'uniformDashboard', label: 'Uniform Dashboard' },
  { id: 'issue', label: 'Issue' },
  { id: 'reports', label: 'Reports' },
  { id: 'stock', label: 'Stock' },
  { id: 'plans', label: 'Plans & Budget' },
  { id: 'notes', label: 'Notes' },
  { id: 'admin', label: 'Admin Panel' },
];

export const PERMISSION_ACTIONS = ['view', 'create', 'edit', 'delete', 'export'];

export function hasPermission(user, roles, moduleKey, action = 'view') {
  if (!user) return false;
  const role = roles.find((r) => r.id === user.roleId);
  if (!role) return false;
  // Fallback for migrated roles that haven't explicitly toggled uniformDashboard yet
  if (moduleKey === 'uniformDashboard' && !role.permissions?.uniformDashboard) {
    return Boolean(role.permissions?.dashboard?.[action]);
  }
  return Boolean(role.permissions?.[moduleKey]?.[action]);
}
