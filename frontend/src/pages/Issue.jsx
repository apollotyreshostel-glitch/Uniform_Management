import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Search,
  Printer,
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  Send,
  Clock,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Badge, ConfirmDialog, EmptyState, Modal, Pagination } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { IssueSlipModal } from '../components/shared/IssueSlipModal';
import { formatDate, todayISO, isDateInRange } from '../utils/formatters';
import { stockSkuKey } from '../utils/inventory';

function createSpecialRow(commonItemId = '', uniformTypeId = '', sizeId = '') {
  return {
    rowId: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    commonItemId,
    uniformTypeId,
    sizeId,
    quantity: 1,
  };
}

export function IssuePage() {
  const {
    state,
    categoryMap,
    commonItemMap,
    uniformMap,
    sizeMap,
    getCategoryAssignments,
    getUniformTypesForCommonItem,
    getSizesForUniform,
    getAvailableStock,
    createIssue,
    updateIssueEmployeeId,
    deleteIssue,
  } = useApp();
  const { canView, canCreate, canEdit, canDelete, canExport } = usePermissions('issue');

  const activeCategories = useMemo(
    () => state.categories.filter((c) => c.active !== false),
    [state.categories]
  );

  // Issue form state
  const [employeeName, setEmployeeName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id || '');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [remarks, setRemarks] = useState('');
  // Map of uniformTypeId -> { selected: boolean, sizeId: string, quantity: number }
  const [regularSelections, setRegularSelections] = useState({});
  // Additional special uniforms not tied to category defaults
  const [specialRows, setSpecialRows] = useState([]);
  const [formError, setFormError] = useState('');

  // History / Pending ID tab state
  const [listTab, setListTab] = useState('pending'); // pending | history
  const [search, setSearch] = useState('');
  const [listCategory, setListCategory] = useState('All');
  const [histFrom, setHistFrom] = useState('');
  const [histTo, setHistTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [slipIssue, setSlipIssue] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [assignModalIssue, setAssignModalIssue] = useState(null);
  const [assignIdInput, setAssignIdInput] = useState('');

  const effectiveCategoryId = activeCategories.some((c) => c.id === categoryId)
    ? categoryId
    : activeCategories[0]?.id || '';

  const assignedItems = useMemo(
    () => (effectiveCategoryId ? getCategoryAssignments(effectiveCategoryId) : []),
    [effectiveCategoryId, getCategoryAssignments]
  );

  // Sync regularSelections whenever category or its assignments change
  useEffect(() => {
    setRegularSelections((prev) => {
      const next = {};
      assignedItems.forEach(({ uniformType, qtyPerPerson }) => {
        const sizes = getSizesForUniform(uniformType.id);
        const existing = prev[uniformType.id];
        const validSize = existing?.sizeId && sizes.some((s) => s.id === existing.sizeId)
          ? existing.sizeId
          : sizes[0]?.id || '';
        next[uniformType.id] = existing
          ? { ...existing, sizeId: validSize }
          : { selected: false, sizeId: validSize, quantity: qtyPerPerson || 1 };
      });
      return next;
    });
  }, [assignedItems, getSizesForUniform]);

  const handleCategoryChange = (nextCatId) => {
    setCategoryId(nextCatId);
    setRegularSelections({});
    setFormError('');
  };

  const toggleRegularSelect = (uniformTypeId) => {
    setRegularSelections((prev) => ({
      ...prev,
      [uniformTypeId]: {
        ...prev[uniformTypeId],
        selected: !prev[uniformTypeId]?.selected,
      },
    }));
    setFormError('');
  };

  const updateRegularField = (uniformTypeId, field, value) => {
    setRegularSelections((prev) => ({
      ...prev,
      [uniformTypeId]: {
        ...prev[uniformTypeId],
        [field]: value,
      },
    }));
    setFormError('');
  };

  // Special uniform handlers
  const activeCommonItems = useMemo(
    () => state.commonItems.filter((c) => c.active !== false),
    [state.commonItems]
  );

  const addSpecialRow = () => {
    const firstCommon = activeCommonItems[0];
    const types = firstCommon ? getUniformTypesForCommonItem(firstCommon.id) : [];
    const firstType = types[0];
    const sizes = firstType ? getSizesForUniform(firstType.id) : [];
    setSpecialRows((prev) => [
      ...prev,
      createSpecialRow(firstCommon?.id || '', firstType?.id || '', sizes[0]?.id || ''),
    ]);
    setFormError('');
  };

  const updateSpecialCommonItem = (rowId, nextCommonId) => {
    const types = getUniformTypesForCommonItem(nextCommonId);
    const firstType = types[0];
    const sizes = firstType ? getSizesForUniform(firstType.id) : [];
    setSpecialRows((prev) =>
      prev.map((r) =>
        r.rowId === rowId
          ? {
              ...r,
              commonItemId: nextCommonId,
              uniformTypeId: firstType?.id || '',
              sizeId: sizes[0]?.id || '',
            }
          : r
      )
    );
    setFormError('');
  };

  const updateSpecialUniformType = (rowId, nextTypeId) => {
    const sizes = getSizesForUniform(nextTypeId);
    setSpecialRows((prev) =>
      prev.map((r) =>
        r.rowId === rowId
          ? { ...r, uniformTypeId: nextTypeId, sizeId: sizes[0]?.id || '' }
          : r
      )
    );
    setFormError('');
  };

  const updateSpecialField = (rowId, field, value) => {
    setSpecialRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, [field]: value } : r))
    );
    setFormError('');
  };

  const removeSpecialRow = (rowId) => {
    setSpecialRows((prev) => prev.filter((r) => r.rowId !== rowId));
    setFormError('');
  };

  // Summary counts (NO price/cost displayed!)
  const selectedRegularCount = assignedItems.filter(
    ({ uniformType }) => regularSelections[uniformType.id]?.selected
  ).length;
  const totalUnitsSelected =
    assignedItems.reduce((sum, { uniformType }) => {
      const sel = regularSelections[uniformType.id];
      return sel?.selected ? sum + (Number(sel.quantity) || 0) : sum;
    }, 0) +
    specialRows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!employeeName.trim()) {
      setFormError('Name is mandatory.');
      return;
    }
    if (!effectiveCategoryId) {
      setFormError('Please select a category.');
      return;
    }

    const items = [];

    // Collect selected regular assigned uniform types
    for (const { uniformType } of assignedItems) {
      const sel = regularSelections[uniformType.id];
      if (!sel?.selected) continue;
      if (!sel.sizeId) {
        setFormError(`Please select a size for ${uniformType.name}.`);
        return;
      }
      const qty = Number(sel.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        setFormError(`Enter a valid positive quantity for ${uniformType.name}.`);
        return;
      }
      items.push({
        commonItemId: uniformType.commonItemId,
        uniformTypeId: uniformType.id,
        sizeId: sel.sizeId,
        quantity: qty,
        isSpecial: false,
      });
    }

    // Collect special uniform rows
    for (let i = 0; i < specialRows.length; i++) {
      const r = specialRows[i];
      if (!r.commonItemId || !r.uniformTypeId || !r.sizeId) {
        setFormError(`Special Uniform Row ${i + 1}: Select Common Item, Uniform Type, and Size.`);
        return;
      }
      const qty = Number(r.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        setFormError(`Special Uniform Row ${i + 1}: Quantity must be a positive whole number.`);
        return;
      }
      items.push({
        commonItemId: r.commonItemId,
        uniformTypeId: r.uniformTypeId,
        sizeId: r.sizeId,
        quantity: qty,
        isSpecial: true,
      });
    }

    if (!items.length) {
      setFormError('Please select at least one assigned uniform or add a special uniform.');
      return;
    }

    // Aggregate SKU stock validation across regular + special rows
    const reqTotals = new Map();
    items.forEach((it) => {
      const key = stockSkuKey(it.uniformTypeId, it.sizeId);
      reqTotals.set(key, (reqTotals.get(key) || 0) + it.quantity);
    });
    for (const [key, reqQty] of reqTotals.entries()) {
      const [uId, sId] = key.split('__');
      const avail = getAvailableStock(uId, sId);
      if (reqQty > avail) {
        setFormError(
          `Insufficient stock for ${uniformMap[uId]?.name || 'Item'} (Size ${sizeMap[sId]?.label || ''}). Available: ${avail}, Requested: ${reqQty}.`
        );
        return;
      }
    }

    const res = createIssue({
      employeeName,
      employeeId,
      categoryId: effectiveCategoryId,
      issueDate,
      remarks,
      items,
    });

    if (res.ok) {
      setEmployeeName('');
      setEmployeeId('');
      setRemarks('');
      setIssueDate(todayISO());
      setSpecialRows([]);
      setRegularSelections((prev) => {
        const next = {};
        Object.entries(prev).forEach(([k, v]) => {
          next[k] = { ...v, selected: false };
        });
        return next;
      });
      if (res.issue) setSlipIssue(res.issue);
    } else if (res.error) {
      setFormError(res.error);
    }
  };

  // Pending ID list
  const pendingIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.issues.filter((iss) => {
      if (iss.idStatus !== 'Pending ID' && iss.employeeId?.trim()) return false;
      if (listCategory !== 'All' && iss.categoryId !== listCategory) return false;
      if (!isDateInRange(iss.issueDate, histFrom, histTo)) return false;
      if (!q) return true;
      const catName = (categoryMap[iss.categoryId]?.name || '').toLowerCase();
      return (
        iss.employeeName.toLowerCase().includes(q) ||
        iss.refNo.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });
  }, [state.issues, search, listCategory, histFrom, histTo, categoryMap]);

  // Full Issue History list
  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.issues.filter((iss) => {
      if (listCategory !== 'All' && iss.categoryId !== listCategory) return false;
      if (!isDateInRange(iss.issueDate, histFrom, histTo)) return false;
      if (!q) return true;
      const catName = (categoryMap[iss.categoryId]?.name || '').toLowerCase();
      const itemMatch = iss.items.some((it) =>
        (uniformMap[it.uniformTypeId]?.name || '').toLowerCase().includes(q)
      );
      return (
        iss.refNo.toLowerCase().includes(q) ||
        (iss.employeeId || '').toLowerCase().includes(q) ||
        iss.employeeName.toLowerCase().includes(q) ||
        catName.includes(q) ||
        itemMatch
      );
    });
  }, [state.issues, search, listCategory, histFrom, histTo, categoryMap, uniformMap]);

  const totalPendingAll = useMemo(
    () => state.issues.filter((iss) => iss.idStatus === 'Pending ID' || !iss.employeeId?.trim()).length,
    [state.issues]
  );

  const activeList = listTab === 'pending' ? pendingIssues : filteredHistory;
  const pagedList = activeList.slice((page - 1) * pageSize, page * pageSize);

  const handleAssignIdSubmit = (e) => {
    e.preventDefault();
    if (!assignModalIssue) return;
    if (updateIssueEmployeeId(assignModalIssue.id, assignIdInput)) {
      setAssignModalIssue(null);
      setAssignIdInput('');
    }
  };

  if (!canView) return <AccessDenied moduleName="Issue Module" />;

  return (
    <div className="space-y-6">
      {/* Uniform Issue Form */}
      {canCreate && (
        <form onSubmit={handleSubmit} className="surface-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-[#26213c] flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-brand-50/70 to-transparent dark:from-brand-900/20">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-brand-700 dark:text-brand-400" />
                Issue Uniforms
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Trainee / Employee ID is optional — blank IDs are saved automatically under Pending ID.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="text-right">
                <span className="text-slate-500 block">Selected Types</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {selectedRegularCount + specialRows.length}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block">Total Units</span>
                <span className="font-bold text-brand-700 dark:text-brand-300 text-sm">
                  {totalUnitsSelected}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {formError && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Person & Category Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  placeholder="Enter full name"
                  className="input-base"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Trainee / Employee ID <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="Leave blank if Pending ID"
                  className="input-base"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={effectiveCategoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="input-base"
                >
                  {activeCategories.length === 0 && (
                    <option value="">No active categories</option>
                  )}
                  {activeCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Issue Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="input-base"
                />
              </div>
            </div>

            {/* Category-Assigned Uniform Types Checklist Table */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Assigned Uniform Types — {categoryMap[effectiveCategoryId]?.name || 'Category'}
                </h3>
                <span className="text-[11px] text-slate-400">
                  Select only the uniforms being issued
                </span>
              </div>

              {assignedItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-xs text-amber-800 dark:text-amber-300">
                  No uniform types are assigned to this category yet. Assign them in{' '}
                  <strong>Admin Panel → Category Assignment</strong>.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-[#2e2948]">
                  <table className="w-full text-xs">
                    <thead className="table-header">
                      <tr>
                        <th className="px-4 py-3 text-center w-16">Select</th>
                        <th className="px-4 py-3 text-left">Uniform Type</th>
                        <th className="px-4 py-3 text-left">Common Item</th>
                        <th className="px-4 py-3 text-left w-44">Size</th>
                        <th className="px-4 py-3 text-left w-32">Quantity</th>
                        <th className="px-4 py-3 text-center w-36">Available Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                      {assignedItems.map(({ uniformType, commonItem }) => {
                        const sel = regularSelections[uniformType.id] || {
                          selected: false,
                          sizeId: '',
                          quantity: 1,
                        };
                        const sizes = getSizesForUniform(uniformType.id);
                        const avail = getAvailableStock(uniformType.id, sel.sizeId);
                        const overStock = sel.selected && Number(sel.quantity) > avail;

                        return (
                          <tr
                            key={uniformType.id}
                            className={`transition ${
                              sel.selected
                                ? 'bg-brand-50/50 dark:bg-brand-900/20'
                                : 'hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/40'
                            }`}
                          >
                            <td className="px-4 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={Boolean(sel.selected)}
                                onChange={() => toggleRegularSelect(uniformType.id)}
                                className="w-4 h-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500 cursor-pointer"
                              />
                            </td>
                            <td
                              onClick={() => toggleRegularSelect(uniformType.id)}
                              className="px-4 py-3 font-semibold text-slate-900 dark:text-white cursor-pointer"
                            >
                              {uniformType.name}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="default">{commonItem?.name || '—'}</Badge>
                            </td>
                            <td className="px-4 py-3">
                              <select
                                disabled={!sel.selected}
                                value={sel.sizeId}
                                onChange={(e) =>
                                  updateRegularField(uniformType.id, 'sizeId', e.target.value)
                                }
                                className="input-base !py-1.5 !text-xs disabled:opacity-45"
                              >
                                {sizes.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min={1}
                                disabled={!sel.selected}
                                value={sel.quantity}
                                onChange={(e) =>
                                  updateRegularField(uniformType.id, 'quantity', e.target.value)
                                }
                                className={`input-base !py-1.5 !text-xs disabled:opacity-45 ${
                                  overStock ? '!border-rose-500 !ring-rose-500/20' : ''
                                }`}
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {sel.sizeId ? (
                                <Badge
                                  variant={
                                    avail === 0 || overStock
                                      ? 'danger'
                                      : avail <= uniformType.minStock
                                      ? 'warning'
                                      : 'success'
                                  }
                                >
                                  {avail} in stock
                                </Badge>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Special Uniform Issue Section */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#26213c]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Special Uniform Issue
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Issue extra uniforms outside this category's standard assignment without modifying defaults.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSpecialRow}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Special Uniform
                </button>
              </div>

              {specialRows.length > 0 && (
                <div className="space-y-2.5">
                  {specialRows.map((row, idx) => {
                    const typeOptions = row.commonItemId
                      ? getUniformTypesForCommonItem(row.commonItemId)
                      : [];
                    const sizeOptions = row.uniformTypeId
                      ? getSizesForUniform(row.uniformTypeId)
                      : [];
                    const avail = getAvailableStock(row.uniformTypeId, row.sizeId);
                    const over = Number(row.quantity) > avail;

                    return (
                      <div
                        key={row.rowId}
                        className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-3.5 rounded-xl bg-amber-50/40 dark:bg-amber-950/15 border border-amber-200/80 dark:border-amber-800/40"
                      >
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-amber-800 dark:text-amber-300 mb-1">
                            Common Item #{idx + 1} <Badge variant="warning" className="ml-1">Special</Badge>
                          </label>
                          <select
                            value={row.commonItemId}
                            onChange={(e) => updateSpecialCommonItem(row.rowId, e.target.value)}
                            className="input-base !py-1.5 !text-xs"
                          >
                            <option value="">Select item...</option>
                            {activeCommonItems.map((ci) => (
                              <option key={ci.id} value={ci.id}>
                                {ci.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Uniform Type
                          </label>
                          <select
                            value={row.uniformTypeId}
                            onChange={(e) => updateSpecialUniformType(row.rowId, e.target.value)}
                            disabled={!row.commonItemId}
                            className="input-base !py-1.5 !text-xs disabled:opacity-50"
                          >
                            <option value="">Select type...</option>
                            {typeOptions.map((ut) => (
                              <option key={ut.id} value={ut.id}>
                                {ut.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Size
                          </label>
                          <select
                            value={row.sizeId}
                            onChange={(e) => updateSpecialField(row.rowId, 'sizeId', e.target.value)}
                            disabled={!row.uniformTypeId}
                            className="input-base !py-1.5 !text-xs disabled:opacity-50"
                          >
                            <option value="">Select size...</option>
                            {sizeOptions.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-1">
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={row.quantity}
                            onChange={(e) => updateSpecialField(row.rowId, 'quantity', e.target.value)}
                            className={`input-base !py-1.5 !text-xs ${over ? '!border-rose-500' : ''}`}
                          />
                        </div>

                        <div className="md:col-span-2 pb-1 text-center">
                          {row.uniformTypeId && row.sizeId ? (
                            <Badge variant={avail === 0 || over ? 'danger' : 'success'}>
                              {avail} avail
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>

                        <div className="md:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeSpecialRow(row.rowId)}
                            title="Remove special uniform"
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-9">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. Day-1 joinee kit, ID awaited from HR..."
                  className="input-base"
                />
              </div>
              <div className="lg:col-span-3 flex justify-end">
                <button type="submit" className="btn-primary w-full py-2.5">
                  <Send className="w-4 h-4" />
                  Confirm & Issue Uniforms
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Pending ID List & Full Issue History Tabs */}
      <div className="surface-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-[#26213c] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#1e1a30]">
              <button
                type="button"
                onClick={() => {
                  setListTab('pending');
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                  listTab === 'pending'
                    ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Pending ID List
                <Badge variant={totalPendingAll > 0 ? 'warning' : 'success'}>
                  {totalPendingAll}
                </Badge>
              </button>
              <button
                type="button"
                onClick={() => {
                  setListTab('history');
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                  listTab === 'history'
                    ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Issue History ({filteredHistory.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, ID, ref..."
                className="input-base pl-9 !py-1.5 !text-xs"
              />
            </div>
            <select
              value={listCategory}
              onChange={(e) => {
                setListCategory(e.target.value);
                setPage(1);
              }}
              className="input-base !py-1.5 !text-xs"
            >
              <option value="All">All Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={histFrom}
              onChange={(e) => {
                setHistFrom(e.target.value);
                setPage(1);
              }}
              className="input-base !py-1.5 !text-xs"
              title="From date"
            />
            <input
              type="date"
              value={histTo}
              onChange={(e) => {
                setHistTo(e.target.value);
                setPage(1);
              }}
              className="input-base !py-1.5 !text-xs"
              title="To date"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {listTab === 'pending' ? (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Issue Date</th>
                  <th className="px-4 py-3 text-center">ID Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedList.length ? (
                  pagedList.map((iss, idx) => (
                    <tr key={iss.id} className="hover:bg-amber-50/30 dark:hover:bg-amber-950/10">
                      <td className="px-4 py-3 text-center text-slate-400">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{iss.employeeName}</div>
                        <div className="text-[10px] text-slate-400">{iss.refNo}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="brand">{categoryMap[iss.categoryId]?.name || '—'}</Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {formatDate(iss.issueDate)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant="warning">Pending ID</Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setAssignModalIssue(iss);
                                setAssignIdInput('');
                              }}
                              className="btn-primary !py-1 !px-2.5 !text-[11px]"
                            >
                              <UserPlus className="w-3.5 h-3.5" /> Update ID
                            </button>
                          )}
                          {canExport && (
                            <button
                              type="button"
                              onClick={() => setSlipIssue(iss)}
                              title="View / Print Slip"
                              className="p-1.5 rounded-lg text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/30"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState
                        icon={CheckCircle2}
                        title="No Pending ID entries"
                        description="All issued personnel have assigned IDs."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">Ref No</th>
                  <th className="px-4 py-3 text-left">Name & ID</th>
                  <th className="px-4 py-3 text-center">ID Status</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Issued Items</th>
                  <th className="px-4 py-3 text-right">Total Qty</th>
                  <th className="px-4 py-3 text-left">Issue Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedList.length ? (
                  pagedList.map((iss) => {
                    const totalQty = iss.items.reduce((s, i) => s + Number(i.quantity), 0);
                    const isPending = iss.idStatus === 'Pending ID' || !iss.employeeId?.trim();
                    return (
                      <tr key={iss.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/60">
                        <td className="px-4 py-3 font-bold text-brand-700 dark:text-brand-300 whitespace-nowrap">
                          {iss.refNo}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-900 dark:text-white">{iss.employeeName}</div>
                          <div className="text-[10px] text-slate-400">{iss.employeeId || '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge variant={isPending ? 'warning' : 'success'}>
                            {isPending ? 'Pending ID' : 'ID Assigned'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant="brand">{categoryMap[iss.categoryId]?.name || '—'}</Badge>
                        </td>
                        <td className="px-4 py-3 min-w-[230px]">
                          <div className="flex flex-wrap gap-1">
                            {iss.items.map((it, idx) => (
                              <span
                                key={idx}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                                  it.isSpecial
                                    ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                                    : 'bg-slate-100 dark:bg-[#241f3b] text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {it.isSpecial ? '★ ' : ''}
                                {uniformMap[it.uniformTypeId]?.name || 'Item'} · {sizeMap[it.sizeId]?.label || ''} × {it.quantity}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-800 dark:text-slate-100">
                          {totalQty}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {formatDate(iss.issueDate)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canEdit && isPending && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAssignModalIssue(iss);
                                  setAssignIdInput('');
                                }}
                                title="Assign ID"
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                              >
                                <UserPlus className="w-4 h-4" />
                              </button>
                            )}
                            {canExport && (
                              <button
                                type="button"
                                onClick={() => setSlipIssue(iss)}
                                title="Print / Download Issue Slip"
                                className="p-1.5 rounded-lg text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/30"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(iss)}
                                title="Delete & restore stock"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        icon={ClipboardList}
                        title="No issue records found"
                        description="Try adjusting your search or date filters."
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={activeList.length}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </div>

      {/* Update Trainee / Employee ID Modal */}
      <Modal
        open={Boolean(assignModalIssue)}
        onClose={() => setAssignModalIssue(null)}
        title="Assign Trainee / Employee ID"
        subtitle={
          assignModalIssue
            ? `${assignModalIssue.employeeName} · ${assignModalIssue.refNo} (${categoryMap[assignModalIssue.categoryId]?.name || ''})`
            : ''
        }
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setAssignModalIssue(null)}>
              Cancel
            </button>
            <button type="submit" form="assign-id-form" className="btn-primary">
              Save ID & Mark Assigned
            </button>
          </>
        }
      >
        <form id="assign-id-form" onSubmit={handleAssignIdSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Permanent Trainee / Employee ID *</label>
            <input
              type="text"
              required
              autoFocus
              value={assignIdInput}
              onChange={(e) => setAssignIdInput(e.target.value)}
              placeholder="e.g. TR-1042 or EMP-1299"
              className="input-base"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Updates the original issue transaction without creating a duplicate record. Status will change from <strong>Pending ID</strong> to <strong>ID Assigned</strong>.
          </p>
        </form>
      </Modal>

      <IssueSlipModal issue={slipIssue} onClose={() => setSlipIssue(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteIssue(deleteTarget.id)}
        title="Delete Issue Record"
        message={`Delete ${deleteTarget?.refNo} for ${deleteTarget?.employeeName}? All issued quantities will be automatically restored to available stock.`}
        confirmLabel="Delete & Restore Stock"
      />
    </div>
  );
}
