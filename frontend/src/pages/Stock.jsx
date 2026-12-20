import React, { useState, useMemo } from 'react';
import {
  Boxes,
  Truck,
  Search,
  AlertTriangle,
  Edit3,
  History,
  FilePenLine,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Badge, KpiCard, Modal, Pagination, EmptyState } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { formatCurrency, formatDate, formatDateTime, formatNumber, todayISO } from '../utils/formatters';

export function StockPage() {
  const {
    state,
    activeUser,
    inventoryLedger,
    commonItemMap,
    uniformMap,
    sizeMap,
    getUniformTypesForCommonItem,
    getSizesForUniform,
    addStockArrival,
    editStockManual,
  } = useApp();
  const { canView, canCreate, canEdit } = usePermissions('stock');

  const [tab, setTab] = useState('stock'); // stock | arrivals | edits
  const [search, setSearch] = useState('');
  const [commonFilter, setCommonFilter] = useState('All');
  const [uniFilter, setUniFilter] = useState('All');
  const [lowOnly, setLowOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Add Stock Arrival Modal
  const [arrivalOpen, setArrivalOpen] = useState(false);
  const [arrivalForm, setArrivalForm] = useState({
    commonItemId: '',
    uniformTypeId: '',
    sizeId: '',
    quantity: '',
    date: todayISO(),
    receivedBy: '',
    remarks: '',
  });
  const [arrivalError, setArrivalError] = useState('');

  // Manual Edit Stock Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    commonItemId: '',
    uniformTypeId: '',
    sizeId: '',
    availableStock: 0,
    minStock: 0,
  });

  const currency = state.settings.currencySymbol || '₹';

  const openArrivalModal = (prefill = null) => {
    const ciId = prefill?.commonItemId || state.commonItems[0]?.id || '';
    const types = ciId ? getUniformTypesForCommonItem(ciId) : [];
    const utId = prefill?.uniformTypeId || types[0]?.id || '';
    const sizes = utId ? getSizesForUniform(utId) : [];
    const sId = prefill?.sizeId || sizes[0]?.id || '';
    setArrivalForm({
      commonItemId: ciId,
      uniformTypeId: utId,
      sizeId: sId,
      quantity: '',
      date: todayISO(),
      receivedBy: activeUser?.name || '',
      remarks: '',
    });
    setArrivalError('');
    setArrivalOpen(true);
  };

  const openEditModal = (row = null) => {
    const target = row || inventoryLedger[0];
    if (!target) return;
    setEditForm({
      commonItemId: target.commonItemId,
      uniformTypeId: target.uniformTypeId,
      sizeId: target.sizeId,
      availableStock: target.availableStock,
      minStock: target.minStock,
    });
    setEditModalOpen(true);
  };

  const arrivalTypeOptions = useMemo(
    () => (arrivalForm.commonItemId ? getUniformTypesForCommonItem(arrivalForm.commonItemId) : []),
    [arrivalForm.commonItemId, getUniformTypesForCommonItem]
  );
  const arrivalSizeOptions = useMemo(
    () => (arrivalForm.uniformTypeId ? getSizesForUniform(arrivalForm.uniformTypeId) : []),
    [arrivalForm.uniformTypeId, getSizesForUniform]
  );

  const editTypeOptions = useMemo(
    () => (editForm.commonItemId ? getUniformTypesForCommonItem(editForm.commonItemId) : []),
    [editForm.commonItemId, getUniformTypesForCommonItem]
  );
  const editSizeOptions = useMemo(
    () => (editForm.uniformTypeId ? getSizesForUniform(editForm.uniformTypeId) : []),
    [editForm.uniformTypeId, getSizesForUniform]
  );

  const handleArrivalSubmit = (e) => {
    e.preventDefault();
    setArrivalError('');
    if (!arrivalForm.commonItemId || !arrivalForm.uniformTypeId || !arrivalForm.sizeId) {
      setArrivalError('Select Common Uniform Item, Uniform Type, and Size.');
      return;
    }
    const qty = Number(arrivalForm.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setArrivalError('Quantity must be a positive number.');
      return;
    }
    const res = addStockArrival({
      ...arrivalForm,
      quantity: qty,
    });
    if (res.ok) setArrivalOpen(false);
    else setArrivalError(res.error || 'Could not save stock arrival.');
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editForm.uniformTypeId || !editForm.sizeId) return;
    editStockManual({
      uniformTypeId: editForm.uniformTypeId,
      sizeId: editForm.sizeId,
      availableStock: editForm.availableStock,
      minStock: editForm.minStock,
    });
    setEditModalOpen(false);
  };

  // Summary metrics
  const summary = useMemo(() => {
    const totalAvail = inventoryLedger.reduce((s, r) => s + r.availableStock, 0);
    const totalArrived = inventoryLedger.reduce((s, r) => s + r.arrivedStock, 0);
    const totalIssued = inventoryLedger.reduce((s, r) => s + r.issuedStock, 0);
    const totalValue = inventoryLedger.reduce((s, r) => s + r.stockValue, 0);
    const lowCount = inventoryLedger.filter((r) => r.isLowStock).length;
    return { totalAvail, totalArrived, totalIssued, totalValue, lowCount };
  }, [inventoryLedger]);

  // Filtered Current Stock rows
  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventoryLedger.filter((r) => {
      if (commonFilter !== 'All' && r.commonItemId !== commonFilter) return false;
      if (uniFilter !== 'All' && r.uniformTypeId !== uniFilter) return false;
      if (lowOnly && !r.isLowStock) return false;
      if (q && !`${r.commonItemName} ${r.uniformTypeName} ${r.sizeLabel}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [inventoryLedger, search, commonFilter, uniFilter, lowOnly]);

  // Filtered Arrival History (no supplier)
  const filteredArrivals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.stockArrivals
      .filter((a) => {
        const uType = uniformMap[a.uniformTypeId];
        const ciId = a.commonItemId || uType?.commonItemId;
        if (commonFilter !== 'All' && ciId !== commonFilter) return false;
        if (uniFilter !== 'All' && a.uniformTypeId !== uniFilter) return false;
        const ciName = commonItemMap[ciId]?.name || '';
        const utName = uType?.name || '';
        const sz = sizeMap[a.sizeId]?.label || '';
        if (q && !`${a.refNo} ${ciName} ${utName} ${sz} ${a.receivedBy} ${a.remarks}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [state.stockArrivals, search, commonFilter, uniFilter, commonItemMap, uniformMap, sizeMap]);

  // Manual Edit History (separate from arrival history)
  const manualEdits = useMemo(() => state.manualStockEdits || [], [state.manualStockEdits]);

  const activeTotal =
    tab === 'stock'
      ? filteredStock.length
      : tab === 'arrivals'
      ? filteredArrivals.length
      : manualEdits.length;

  const pagedStock = filteredStock.slice((page - 1) * pageSize, page * pageSize);
  const pagedArrivals = filteredArrivals.slice((page - 1) * pageSize, page * pageSize);
  const pagedEdits = manualEdits.slice((page - 1) * pageSize, page * pageSize);

  const uniFilterOptions = useMemo(() => {
    if (commonFilter === 'All') return state.uniformTypes;
    return state.uniformTypes.filter((u) => u.commonItemId === commonFilter);
  }, [state.uniformTypes, commonFilter]);

  if (!canView) return <AccessDenied moduleName="Stock Management" />;

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Available Stock"
          value={formatNumber(summary.totalAvail)}
          subtitle={`Value: ${formatCurrency(summary.totalValue, currency)}`}
          icon={Boxes}
          tone="brand"
        />
        <KpiCard
          title="Total Arrived"
          value={formatNumber(summary.totalArrived)}
          subtitle={`${state.stockArrivals.length} arrival record(s)`}
          icon={Truck}
          tone="emerald"
        />
        <KpiCard
          title="Total Issued"
          value={formatNumber(summary.totalIssued)}
          subtitle="Across all uniform types"
          icon={History}
          tone="sky"
        />
        <KpiCard
          title="Low Stock SKUs"
          value={formatNumber(summary.lowCount)}
          subtitle="At or below min stock"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      {/* Main Action Buttons */}
      {(canCreate || canEdit) && (
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Inventory Actions
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canCreate && (
              <button
                type="button"
                onClick={() => openArrivalModal()}
                className="btn-primary !py-2 !text-xs"
              >
                <Truck className="w-4 h-4" /> Add Stock Arrival
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => openEditModal()}
                className="btn-secondary !py-2 !text-xs"
              >
                <Edit3 className="w-4 h-4" /> Edit Stock
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tabs + Table Card */}
      <div className="surface-card overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-[#26213c] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#1e1a30]">
              {[
                { id: 'stock', label: 'Current Stock', icon: Boxes },
                { id: 'arrivals', label: 'Arrival History', icon: Truck },
                { id: 'edits', label: 'Manual Edit Log', icon: FilePenLine },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      setPage(1);
                    }}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      tab === t.id
                        ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {tab === 'stock' && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowOnly}
                  onChange={(e) => {
                    setLowOnly(e.target.checked);
                    setPage(1);
                  }}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Show Low Stock Only
              </label>
            )}
          </div>

          {tab !== 'edits' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search common item, type, size..."
                  className="input-base pl-9 !py-1.5 !text-xs"
                />
              </div>
              <select
                value={commonFilter}
                onChange={(e) => {
                  setCommonFilter(e.target.value);
                  setUniFilter('All');
                  setPage(1);
                }}
                className="input-base !py-1.5 !text-xs"
              >
                <option value="All">All Common Items</option>
                {state.commonItems.map((ci) => (
                  <option key={ci.id} value={ci.id}>{ci.name}</option>
                ))}
              </select>
              <select
                value={uniFilter}
                onChange={(e) => {
                  setUniFilter(e.target.value);
                  setPage(1);
                }}
                className="input-base !py-1.5 !text-xs"
              >
                <option value="All">All Uniform Types</option>
                {uniFilterOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {tab === 'stock' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">Common Item</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-center">Size</th>
                  <th className="px-4 py-3 text-right">Arrived</th>
                  <th className="px-4 py-3 text-right">Issued</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Min Stock</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedStock.length ? (
                  pagedStock.map((r) => (
                    <tr key={r.key} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3"><Badge variant="brand">{r.commonItemName}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{r.uniformTypeName}</td>
                      <td className="px-4 py-3 text-center"><Badge>{r.sizeLabel}</Badge></td>
                      <td className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400">{r.arrivedStock}</td>
                      <td className="px-4 py-3 text-right text-sky-700 dark:text-sky-400">{r.issuedStock}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">{r.availableStock}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{r.minStock}</td>
                      <td className="px-4 py-3 text-center">
                        {r.isOutOfStock ? (
                          <Badge variant="danger">Out of Stock</Badge>
                        ) : r.isLowStock ? (
                          <Badge variant="warning">Low Stock</Badge>
                        ) : (
                          <Badge variant="success">Healthy</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => openArrivalModal(r)}
                              className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                            >
                              + Arrival
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 dark:hover:bg-brand-900/30"
                              title="Edit Stock"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9}>
                      <EmptyState icon={Boxes} title="No stock records found" description="Try clearing your filters or adding uniform types in Admin Panel." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'arrivals' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">Ref No</th>
                  <th className="px-4 py-3 text-left">Common Item</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-center">Size</th>
                  <th className="px-4 py-3 text-right">Quantity</th>
                  <th className="px-4 py-3 text-left">Arrival Date</th>
                  <th className="px-4 py-3 text-left">Received By</th>
                  <th className="px-4 py-3 text-left">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedArrivals.length ? (
                  pagedArrivals.map((a) => {
                    const uType = uniformMap[a.uniformTypeId];
                    const ciName = commonItemMap[a.commonItemId || uType?.commonItemId]?.name || '—';
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                        <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">{a.refNo}</td>
                        <td className="px-4 py-3"><Badge variant="brand">{ciName}</Badge></td>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{uType?.name || '—'}</td>
                        <td className="px-4 py-3 text-center"><Badge>{sizeMap[a.sizeId]?.label || '—'}</Badge></td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">+{a.quantity}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(a.date)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{a.receivedBy}</td>
                        <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{a.remarks || '—'}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState icon={Truck} title="No arrival records" description="Add stock arrivals to build delivery history." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {tab === 'edits' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-left">Edited At</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-center">Size</th>
                  <th className="px-4 py-3 text-right">Available (Before → After)</th>
                  <th className="px-4 py-3 text-right">Min Stock (Before → After)</th>
                  <th className="px-4 py-3 text-left">Edited By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedEdits.length ? (
                  pagedEdits.map((ed) => (
                    <tr key={ed.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(ed.editedAt)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {uniformMap[ed.uniformTypeId]?.name || '—'}
                      </td>
                      <td className="px-4 py-3 text-center"><Badge>{sizeMap[ed.sizeId]?.label || '—'}</Badge></td>
                      <td className="px-4 py-3 text-right font-medium">
                        {ed.previousAvailable} → <strong className="text-brand-700 dark:text-brand-300">{ed.newAvailable}</strong>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {ed.previousMinStock} → <strong>{ed.newMinStock}</strong>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ed.editedBy}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState icon={FilePenLine} title="No manual stock edits yet" description="Manual edits appear here separately from arrival history." />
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
          totalItems={activeTotal}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </div>

      {/* Add Stock Arrival Modal (NO Supplier) */}
      <Modal
        open={arrivalOpen}
        onClose={() => setArrivalOpen(false)}
        title="Add Stock Arrival"
        subtitle="Updates size-wise stock, dashboards, reports, and Issue availability immediately."
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setArrivalOpen(false)}>Cancel</button>
            <button type="submit" form="arrival-form" className="btn-primary">Save Arrival</button>
          </>
        }
      >
        <form id="arrival-form" onSubmit={handleArrivalSubmit} className="space-y-4">
          {arrivalError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {arrivalError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Common Uniform Item *</label>
              <select
                value={arrivalForm.commonItemId}
                onChange={(e) => {
                  const ciId = e.target.value;
                  const types = getUniformTypesForCommonItem(ciId);
                  const utId = types[0]?.id || '';
                  const sizes = utId ? getSizesForUniform(utId) : [];
                  setArrivalForm((p) => ({
                    ...p,
                    commonItemId: ciId,
                    uniformTypeId: utId,
                    sizeId: sizes[0]?.id || '',
                  }));
                }}
                className="input-base"
              >
                {state.commonItems.map((ci) => (
                  <option key={ci.id} value={ci.id}>{ci.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Uniform Type *</label>
              <select
                value={arrivalForm.uniformTypeId}
                onChange={(e) => {
                  const utId = e.target.value;
                  const sizes = getSizesForUniform(utId);
                  setArrivalForm((p) => ({
                    ...p,
                    uniformTypeId: utId,
                    sizeId: sizes[0]?.id || '',
                  }));
                }}
                className="input-base"
              >
                {arrivalTypeOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Size *</label>
              <select
                value={arrivalForm.sizeId}
                onChange={(e) => setArrivalForm((p) => ({ ...p, sizeId: e.target.value }))}
                className="input-base"
              >
                {arrivalSizeOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity *</label>
              <input
                type="number"
                min={1}
                required
                value={arrivalForm.quantity}
                onChange={(e) => setArrivalForm((p) => ({ ...p, quantity: e.target.value }))}
                placeholder="e.g. 50"
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Arrival Date *</label>
              <input
                type="date"
                required
                value={arrivalForm.date}
                onChange={(e) => setArrivalForm((p) => ({ ...p, date: e.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Received By *</label>
              <input
                type="text"
                required
                value={arrivalForm.receivedBy}
                onChange={(e) => setArrivalForm((p) => ({ ...p, receivedBy: e.target.value }))}
                placeholder="Staff name"
                className="input-base"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Remarks (Optional)</label>
            <textarea
              rows={2}
              value={arrivalForm.remarks}
              onChange={(e) => setArrivalForm((p) => ({ ...p, remarks: e.target.value }))}
              placeholder="Optional delivery note..."
              className="input-base"
            />
          </div>
        </form>
      </Modal>

      {/* Manual Edit Stock Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="Edit Stock"
        subtitle="Update available quantity and minimum stock level directly (kept separate from arrival history)."
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
            <button type="submit" form="edit-stock-form" className="btn-primary">Save Changes</button>
          </>
        }
      >
        <form id="edit-stock-form" onSubmit={handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Common Uniform Item</label>
              <select
                value={editForm.commonItemId}
                onChange={(e) => {
                  const ciId = e.target.value;
                  const types = getUniformTypesForCommonItem(ciId);
                  const utId = types[0]?.id || '';
                  const sizes = utId ? getSizesForUniform(utId) : [];
                  const sId = sizes[0]?.id || '';
                  const found = inventoryLedger.find((r) => r.uniformTypeId === utId && r.sizeId === sId);
                  setEditForm({
                    commonItemId: ciId,
                    uniformTypeId: utId,
                    sizeId: sId,
                    availableStock: found?.availableStock ?? 0,
                    minStock: found?.minStock ?? 0,
                  });
                }}
                className="input-base"
              >
                {state.commonItems.map((ci) => (
                  <option key={ci.id} value={ci.id}>{ci.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Uniform Type</label>
              <select
                value={editForm.uniformTypeId}
                onChange={(e) => {
                  const utId = e.target.value;
                  const sizes = getSizesForUniform(utId);
                  const sId = sizes[0]?.id || '';
                  const found = inventoryLedger.find((r) => r.uniformTypeId === utId && r.sizeId === sId);
                  setEditForm((p) => ({
                    ...p,
                    uniformTypeId: utId,
                    sizeId: sId,
                    availableStock: found?.availableStock ?? 0,
                    minStock: found?.minStock ?? 0,
                  }));
                }}
                className="input-base"
              >
                {editTypeOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Size</label>
              <select
                value={editForm.sizeId}
                onChange={(e) => {
                  const sId = e.target.value;
                  const found = inventoryLedger.find(
                    (r) => r.uniformTypeId === editForm.uniformTypeId && r.sizeId === sId
                  );
                  setEditForm((p) => ({
                    ...p,
                    sizeId: sId,
                    availableStock: found?.availableStock ?? 0,
                    minStock: found?.minStock ?? 0,
                  }));
                }}
                className="input-base"
              >
                {editSizeOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-[#26213c]">
            <div>
              <label className="block text-xs font-semibold mb-1">Available Stock Quantity *</label>
              <input
                type="number"
                min={0}
                required
                value={editForm.availableStock}
                onChange={(e) => setEditForm((p) => ({ ...p, availableStock: e.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Minimum Stock Level *</label>
              <input
                type="number"
                min={0}
                required
                value={editForm.minStock}
                onChange={(e) => setEditForm((p) => ({ ...p, minStock: e.target.value }))}
                className="input-base"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
