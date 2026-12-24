import React, { useState, useMemo } from 'react';
import { Plus, Edit3, Trash2, Check, Layers, Package, Shirt, Ruler, Link2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Modal, ConfirmDialog } from '../ui/Primitives';
import { normalizeCategoryAssignments } from '../../utils/inventory';
import { formatCurrency } from '../../utils/formatters';

/* ---------------- CATEGORIES ---------------- */
export function CategoriesTab({ canCreate, canEdit, canDelete }) {
  const { state, saveCategory, deleteCategory } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [delCat, setDelCat] = useState(null);
  const [form, setForm] = useState({ id: null, name: '', code: '', description: '', active: true });

  return (
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-brand-600" /> Category Management
          </h3>
          <p className="text-xs text-slate-500">Deactivated or deleted categories are immediately hidden from new Issue forms.</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setForm({ id: null, name: '', code: '', description: '', active: true });
              setModalOpen(true);
            }}
            className="btn-primary !py-1.5 !px-3 !text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Category
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="table-header">
            <tr>
              <th className="px-4 py-3 text-left">Code</th>
              <th className="px-4 py-3 text-left">Category Name</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-center">Assigned Types</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {state.categories.map((c) => {
              const assignedCount = normalizeCategoryAssignments(state.categoryUniformMap[c.id]).length;
              return (
                <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                  <td className="px-4 py-3 font-mono font-bold text-brand-700 dark:text-brand-300">{c.code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{c.name}</td>
                  <td className="px-4 py-3 text-slate-500">{c.description || '—'}</td>
                  <td className="px-4 py-3 text-center"><Badge variant="info">{assignedCount}</Badge></td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => saveCategory({ ...c, active: !c.active })}
                    >
                      <Badge variant={c.active ? 'success' : 'danger'}>{c.active ? 'Active' : 'Inactive'}</Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...c });
                          setModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-brand-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDelCat(c)}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Category' : 'Add Category'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="cat-form" className="btn-primary">Save Category</button>
          </>
        }
      >
        <form
          id="cat-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return;
            saveCategory({ ...form, code: form.code.trim().toUpperCase() || form.name.slice(0, 3).toUpperCase() });
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Category Name *</label>
            <input required type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input-base" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Short Code</label>
            <input type="text" maxLength={6} value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. TRN" className="input-base uppercase" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input-base" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={Boolean(form.active)} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} className="rounded text-brand-600" />
            Active
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delCat)}
        onClose={() => setDelCat(null)}
        onConfirm={() => deleteCategory(delCat.id)}
        title="Delete Category"
        message={`Delete category "${delCat?.name}"? It will no longer appear in new Issue forms.`}
      />
    </div>
  );
}

/* ---------------- COMMON UNIFORM ITEMS ---------------- */
export function CommonItemsTab({ canCreate, canEdit, canDelete }) {
  const { state, saveCommonItem, deleteCommonItem } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [delItem, setDelItem] = useState(null);
  const [form, setForm] = useState({ id: null, name: '', code: '', description: '', active: true });

  return (
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Package className="w-4 h-4 text-brand-600" /> Common Uniform Items
          </h3>
          <p className="text-xs text-slate-500">Top level of the hierarchy (e.g., T-Shirt, Pant, Shoes). Create specific types under each item.</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setForm({ id: null, name: '', code: '', description: '', active: true });
              setModalOpen(true);
            }}
            className="btn-primary !py-1.5 !px-3 !text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Add Common Item
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="table-header">
            <tr>
              <th className="px-4 py-3 text-left">Code</th>
              <th className="px-4 py-3 text-left">Common Item Name</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-center">Uniform Types</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {state.commonItems.map((ci) => {
              const typeCount = state.uniformTypes.filter((u) => u.commonItemId === ci.id).length;
              return (
                <tr key={ci.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                  <td className="px-4 py-3 font-mono font-bold text-brand-700 dark:text-brand-300">{ci.code}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{ci.name}</td>
                  <td className="px-4 py-3 text-slate-500">{ci.description || '—'}</td>
                  <td className="px-4 py-3 text-center"><Badge variant="brand">{typeCount}</Badge></td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => saveCommonItem({ ...ci, active: !ci.active })}
                    >
                      <Badge variant={ci.active ? 'success' : 'danger'}>{ci.active ? 'Active' : 'Inactive'}</Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...ci });
                          setModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-brand-700"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button type="button" onClick={() => setDelItem(ci)} className="p-1.5 text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Common Uniform Item' : 'Add Common Uniform Item'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="ci-form" className="btn-primary">Save Item</button>
          </>
        }
      >
        <form
          id="ci-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return;
            saveCommonItem({ ...form, code: form.code.trim().toUpperCase() || form.name.slice(0, 3).toUpperCase() });
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Item Name *</label>
            <input required type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. T-Shirt, Pant, Shoes" className="input-base" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Short Code</label>
            <input type="text" maxLength={6} value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="e.g. TSH" className="input-base uppercase" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input-base" />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={Boolean(form.active)} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} className="rounded text-brand-600" />
            Active
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delItem)}
        onClose={() => setDelItem(null)}
        onConfirm={() => deleteCommonItem(delItem.id)}
        title="Delete Common Item"
        message={`Delete "${delItem?.name}"? Items with linked uniform types cannot be deleted until those types are removed.`}
      />
    </div>
  );
}

/* ---------------- UNIFORM TYPES (under Common Item) ---------------- */
export function UniformsTab({ canCreate, canEdit, canDelete }) {
  const { state, commonItemMap, sizeMap, saveUniformType, deleteUniformType } = useApp();
  const currency = state.settings.currencySymbol || '₹';
  const [filterCommon, setFilterCommon] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [delUni, setDelUni] = useState(null);
  const [form, setForm] = useState({
    id: null,
    commonItemId: state.commonItems[0]?.id || '',
    name: '',
    code: '',
    purchasePrice: 350,
    minStock: 10,
    unit: 'Pcs',
    description: '',
    sizeIds: [],
    active: true,
  });

  const filteredTypes = useMemo(() => {
    return state.uniformTypes.filter(
      (u) => filterCommon === 'All' || u.commonItemId === filterCommon
    );
  }, [state.uniformTypes, filterCommon]);

  const openCreate = () => {
    setForm({
      id: null,
      commonItemId: filterCommon !== 'All' ? filterCommon : state.commonItems[0]?.id || '',
      name: '',
      code: '',
      purchasePrice: 350,
      minStock: 10,
      unit: 'Pcs',
      description: '',
      sizeIds: [],
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setForm({ ...u });
    setModalOpen(true);
  };

  const toggleArr = (arr, id) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  return (
    <div className="surface-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Shirt className="w-4 h-4 text-brand-600" /> Uniform Type Management
          </h3>
          <p className="text-xs text-slate-500">Define specific uniform types under each common item with independent sizes, prices, and min stock.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterCommon}
            onChange={(e) => setFilterCommon(e.target.value)}
            className="input-base !w-auto !py-1.5 !text-xs"
          >
            <option value="All">All Common Items</option>
            {state.commonItems.map((ci) => (
              <option key={ci.id} value={ci.id}>{ci.name}</option>
            ))}
          </select>
          {canCreate && (
            <button type="button" onClick={openCreate} className="btn-primary !py-1.5 !px-3 !text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Uniform Type
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="table-header">
            <tr>
              <th className="px-4 py-3 text-left">Common Item</th>
              <th className="px-4 py-3 text-left">Uniform Type</th>
              <th className="px-4 py-3 text-right">Purchase Price</th>
              <th className="px-4 py-3 text-right">Min Stock</th>
              <th className="px-4 py-3 text-left">Assigned Sizes</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {filteredTypes.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                <td className="px-4 py-3"><Badge variant="brand">{commonItemMap[u.commonItemId]?.name || '—'}</Badge></td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{u.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{u.code} · {u.unit}</div>
                </td>
                <td className="px-4 py-3 text-right font-semibold">{formatCurrency(u.purchasePrice, currency)}</td>
                <td className="px-4 py-3 text-right">{u.minStock}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1 max-w-[260px]">
                    {(u.sizeIds || []).map((sId) => (
                      <Badge key={sId}>{sizeMap[sId]?.label || sId}</Badge>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={u.active !== false ? 'success' : 'danger'}>
                    {u.active !== false ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {canEdit && (
                    <button type="button" onClick={() => openEdit(u)} className="p-1.5 text-slate-400 hover:text-brand-700">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {canDelete && (
                    <button type="button" onClick={() => setDelUni(u)} className="p-1.5 text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Uniform Type' : 'Add Uniform Type'}
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="uni-form" className="btn-primary">Save Uniform Type</button>
          </>
        }
      >
        <form
          id="uni-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim() || !form.commonItemId) return;
            saveUniformType({
              ...form,
              code: form.code.trim().toUpperCase() || form.name.slice(0, 4).toUpperCase(),
            });
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Common Uniform Item *</label>
              <select
                required
                value={form.commonItemId}
                onChange={(e) => setForm((p) => ({ ...p, commonItemId: e.target.value }))}
                className="input-base"
              >
                {state.commonItems.map((ci) => (
                  <option key={ci.id} value={ci.id}>{ci.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Uniform Type Name *</label>
              <input
                required
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Round Neck T-Shirt"
                className="input-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Code</label>
              <input type="text" maxLength={6} value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} placeholder="RNTS" className="input-base uppercase" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Purchase Price ({currency})</label>
              <input type="number" min={0} value={form.purchasePrice} onChange={(e) => setForm((p) => ({ ...p, purchasePrice: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Min Stock Level</label>
              <input type="number" min={0} value={form.minStock} onChange={(e) => setForm((p) => ({ ...p, minStock: e.target.value }))} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit</label>
              <select value={form.unit} onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))} className="input-base">
                <option value="Pcs">Pcs</option>
                <option value="Pairs">Pairs</option>
                <option value="Sets">Sets</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold mb-2">Assign Sizes for this Uniform Type</p>
            <div className="flex flex-wrap gap-2">
              {state.sizes
                .slice()
                .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
                .map((s) => {
                  const selected = (form.sizeIds || []).includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, sizeIds: toggleArr(p.sizeIds || [], s.id) }))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                        selected
                          ? 'bg-brand-100 dark:bg-brand-900/50 border-brand-600 text-brand-800 dark:text-brand-200 font-semibold'
                          : 'border-slate-200 dark:border-[#322c4a] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {s.label} <span className="text-[10px] opacity-60">({s.group})</span>
                    </button>
                  );
                })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={form.active !== false} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} className="rounded text-brand-600" />
            Active
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delUni)}
        onClose={() => setDelUni(null)}
        onConfirm={() => deleteUniformType(delUni.id)}
        title="Delete Uniform Type"
        message={`Delete "${delUni?.name}"? It will be unassigned from all categories.`}
      />
    </div>
  );
}

/* ---------------- SIZES ---------------- */
export function SizesTab({ canCreate, canEdit, canDelete }) {
  const { state, commonItemMap, saveSize, deleteSize, updateUniformSizes } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [delSize, setDelSize] = useState(null);
  const [selectedUniId, setSelectedUniId] = useState(state.uniformTypes[0]?.id || '');
  const [form, setForm] = useState({ id: null, label: '', group: 'T-Shirt', sortOrder: 1 });

  const selectedUni = state.uniformTypes.find((u) => u.id === selectedUniId) || state.uniformTypes[0];
  const sortedSizes = state.sizes.slice().sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));

  const toggleUniSize = (sizeId) => {
    if (!canEdit || !selectedUni) return;
    const current = selectedUni.sizeIds || [];
    const next = current.includes(sizeId) ? current.filter((x) => x !== sizeId) : [...current, sizeId];
    updateUniformSizes(selectedUni.id, next);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="surface-card overflow-hidden lg:col-span-6">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Ruler className="w-4 h-4 text-brand-600" /> Master Sizes
            </h3>
            <p className="text-xs text-slate-500">{state.sizes.length} configured sizes</p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => {
                setForm({ id: null, label: '', group: 'T-Shirt', sortOrder: state.sizes.length + 1 });
                setModalOpen(true);
              }}
              className="btn-primary !py-1.5 !px-3 !text-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Add Size
            </button>
          )}
        </div>
        <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-[#26213c]">
          {sortedSizes.map((s) => (
            <div key={s.id} className="px-5 py-2.5 flex items-center justify-between text-xs hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
              <div className="flex items-center gap-2.5">
                <Badge variant="brand">{s.label}</Badge>
                <span className="text-slate-500">{s.group}</span>
              </div>
              <div className="flex items-center gap-1">
                {canEdit && (
                  <button type="button" onClick={() => { setForm({ ...s }); setModalOpen(true); }} className="p-1 text-slate-400 hover:text-brand-700">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
                {canDelete && (
                  <button type="button" onClick={() => setDelSize(s)} className="p-1 text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="surface-card p-5 lg:col-span-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Assign Sizes per Uniform Type</h3>
          <p className="text-xs text-slate-500">Select a uniform type to toggle its configured sizes.</p>
        </div>
        <select
          value={selectedUni?.id || ''}
          onChange={(e) => setSelectedUniId(e.target.value)}
          className="input-base"
        >
          {state.uniformTypes.map((u) => (
            <option key={u.id} value={u.id}>
              {commonItemMap[u.commonItemId]?.name || 'Item'} → {u.name}
            </option>
          ))}
        </select>

        {selectedUni && (
          <div className="flex flex-wrap gap-2 pt-1">
            {sortedSizes.map((s) => {
              const active = (selectedUni.sizeIds || []).includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleUniSize(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                    active
                      ? 'bg-brand-700 text-white border-brand-700'
                      : 'bg-white dark:bg-[#1b172e] border-slate-200 dark:border-[#322c4a] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {s.label}
                  <span className="text-[10px] opacity-70">({s.group})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit Size' : 'Add Size'}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="size-form" className="btn-primary">Save Size</button>
          </>
        }
      >
        <form
          id="size-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.label.trim()) return;
            saveSize(form);
            setModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Size Label *</label>
            <input required type="text" value={form.label} onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))} placeholder="e.g. M, XL, 32, 9" className="input-base" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Group</label>
            <select value={form.group} onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))} className="input-base">
              <option value="T-Shirt">T-Shirt</option>
              <option value="Shirt">Shirt</option>
              <option value="Pant">Pant</option>
              <option value="Footwear">Footwear</option>
              <option value="General">General</option>
              <option value="Accessory">Accessory</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Sort Order</label>
            <input type="number" value={form.sortOrder} onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))} className="input-base" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delSize)}
        onClose={() => setDelSize(null)}
        onConfirm={() => deleteSize(delSize.id)}
        title="Delete Size"
        message={`Delete size "${delSize?.label}"? It will be removed from all uniform types.`}
      />
    </div>
  );
}

/* ---------------- CATEGORY ASSIGNMENT & QTY PER PERSON ---------------- */
export function MappingTab({ canEdit }) {
  const { state, toggleCategoryUniformType, updateCategoryQtyPerPerson } = useApp();
  const [selectedCatId, setSelectedCatId] = useState(state.categories[0]?.id || '');

  const selectedCat = state.categories.find((c) => c.id === selectedCatId) || state.categories[0];
  const assignments = useMemo(() => {
    const list = normalizeCategoryAssignments(state.categoryUniformMap[selectedCat?.id]);
    return new Map(list.map((a) => [a.uniformTypeId, a.qtyPerPerson]));
  }, [state.categoryUniformMap, selectedCat]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Category selector sidebar */}
      <div className="surface-card p-4 lg:col-span-4 space-y-2">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Link2 className="w-4 h-4 text-brand-600" /> Categories
          </h3>
          <p className="text-xs text-slate-500">Select a category to assign uniform types and default issue quantity per person.</p>
        </div>
        {state.categories.map((cat) => {
          const count = normalizeCategoryAssignments(state.categoryUniformMap[cat.id]).length;
          const active = selectedCat?.id === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCatId(cat.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left text-xs transition ${
                active
                  ? 'border-brand-600 bg-brand-50/80 dark:bg-brand-900/25 text-brand-800 dark:text-brand-200 font-bold'
                  : 'border-slate-200/80 dark:border-[#2e2948] hover:border-brand-300 text-slate-700 dark:text-slate-200'
              }`}
            >
              <span>
                {cat.name}
                {!cat.active && <span className="ml-1.5 text-[10px] text-rose-500">(Inactive)</span>}
              </span>
              <Badge variant={active ? 'brand' : 'default'}>{count} assigned</Badge>
            </button>
          );
        })}
      </div>

      {/* Uniform Types grouped by Common Item */}
      <div className="surface-card p-5 lg:col-span-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#26213c]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Uniform Type Assignment {selectedCat ? `— ${selectedCat.name}` : ''}
            </h3>
            <p className="text-xs text-slate-500">
              Assigned uniform types appear automatically on the Issue page and drive Plans & Budget demand calculations.
            </p>
          </div>
          <Badge variant="brand">{assignments.size} Type(s) Assigned</Badge>
        </div>

        {!selectedCat ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            Create at least one category and uniform type first to configure assignments.
          </p>
        ) : (
        <div className="space-y-4">
          {state.commonItems.map((ci) => {
            const types = state.uniformTypes.filter((u) => u.commonItemId === ci.id);
            if (!types.length) return null;
            return (
              <div key={ci.id} className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {ci.name}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {types.map((ut) => {
                    const isAssigned = assignments.has(ut.id);
                    const qtyPerPerson = assignments.get(ut.id) ?? 1;
                    return (
                      <div
                        key={ut.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
                          isAssigned
                            ? 'border-brand-500/60 bg-brand-50/40 dark:bg-brand-900/20'
                            : 'border-slate-200/80 dark:border-[#2e2948]'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={isAssigned}
                            onChange={() => toggleCategoryUniformType(selectedCat.id, ut.id, 1)}
                            className="w-4 h-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {ut.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {(ut.sizeIds || []).length} size(s)
                            </p>
                          </div>
                        </label>
                        {isAssigned && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] font-medium text-slate-500">Qty / person</span>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              disabled={!canEdit}
                              value={qtyPerPerson}
                              onChange={(e) =>
                                updateCategoryQtyPerPerson(selectedCat.id, ut.id, e.target.value)
                              }
                              className="w-14 rounded-lg border border-slate-200 dark:border-[#322c4a] bg-white dark:bg-[#120f1f] px-2 py-1 text-xs font-semibold text-center"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
}
