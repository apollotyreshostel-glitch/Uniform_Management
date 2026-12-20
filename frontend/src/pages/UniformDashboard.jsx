import React, { useMemo, useState } from 'react';
import {
  Truck,
  Boxes,
  Send,
  Download,
  Layers,
  LayoutGrid,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Badge, KpiCard } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { exportUniformDashboardPPT } from '../services/pptService';
import { formatNumber } from '../utils/formatters';

export function UniformDashboardPage() {
  const {
    state,
    inventoryLedger,
    commonItemMap,
    sizeMap,
    getCategoryAssignments,
    notify,
  } = useApp();
  const { canView, canExport } = usePermissions('uniformDashboard');

  const [exporting, setExporting] = useState(false);
  const [activeSlideTab, setActiveSlideTab] = useState('all'); // all | arrived | current | issued

  const primaryColor = state.settings.primaryColor || '#7c3aed';
  const isDark = state.settings.darkMode;
  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#2a2540' : '#f1f5f9';
  const tooltipStyle = {
    backgroundColor: isDark ? '#1c1830' : '#ffffff',
    border: `1px solid ${isDark ? '#322c4a' : '#e2e8f0'}`,
    borderRadius: '12px',
    fontSize: '12px',
  };

  // Build matrix rows per Uniform Type (grouped under Common Item) with size-wise Arrived / Current / Issued
  const uniformMatrixRows = useMemo(() => {
    return state.uniformTypes
      .map((uni) => {
        const commonItemName = commonItemMap[uni.commonItemId]?.name || 'Other';
        const sizes = (uni.sizeIds || [])
          .map((sId) => sizeMap[sId])
          .filter(Boolean)
          .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
          .map((sz) => {
            const rec = inventoryLedger.find(
              (r) => r.uniformTypeId === uni.id && r.sizeId === sz.id
            );
            return {
              sizeId: sz.id,
              label: sz.label,
              arrived: rec?.arrivedStock || 0,
              current: rec?.availableStock || 0,
              issued: rec?.issuedStock || 0,
            };
          });

        return {
          uniformTypeId: uni.id,
          commonItemId: uni.commonItemId,
          commonItemName,
          uniformTypeName: uni.name,
          sizes,
          totalArrived: sizes.reduce((s, x) => s + x.arrived, 0),
          totalCurrent: sizes.reduce((s, x) => s + x.current, 0),
          totalIssued: sizes.reduce((s, x) => s + x.issued, 0),
        };
      })
      .sort((a, b) => {
        if (a.commonItemName !== b.commonItemName) {
          return a.commonItemName.localeCompare(b.commonItemName);
        }
        return a.uniformTypeName.localeCompare(b.uniformTypeName);
      });
  }, [state.uniformTypes, inventoryLedger, commonItemMap, sizeMap]);

  // Grand totals
  const totals = useMemo(() => ({
    arrived: uniformMatrixRows.reduce((s, r) => s + r.totalArrived, 0),
    current: uniformMatrixRows.reduce((s, r) => s + r.totalCurrent, 0),
    issued: uniformMatrixRows.reduce((s, r) => s + r.totalIssued, 0),
    commonItems: state.commonItems.length,
    uniformTypes: state.uniformTypes.length,
  }), [uniformMatrixRows, state.commonItems.length, state.uniformTypes.length]);

  // Category-wise inventory sections (one per configured category)
  const categorySections = useMemo(() => {
    return state.categories.map((cat) => {
      const assigned = getCategoryAssignments(cat.id);
      const items = assigned.map(({ uniformType, commonItem }) => {
        const sizes = (uniformType.sizeIds || [])
          .map((sId) => sizeMap[sId])
          .filter(Boolean)
          .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
          .map((sz) => {
            const rec = inventoryLedger.find(
              (r) => r.uniformTypeId === uniformType.id && r.sizeId === sz.id
            );
            // Category-specific issued count for this uniform type & size
            const catIssued = state.issues
              .filter((iss) => iss.categoryId === cat.id)
              .reduce((sum, iss) => {
                return (
                  sum +
                  iss.items
                    .filter((it) => it.uniformTypeId === uniformType.id && it.sizeId === sz.id)
                    .reduce((s, it) => s + Number(it.quantity || 0), 0)
                );
              }, 0);
            return {
              sizeId: sz.id,
              label: sz.label,
              arrived: rec?.arrivedStock || 0,
              current: rec?.availableStock || 0,
              issued: catIssued,
            };
          });

        return {
          uniformTypeId: uniformType.id,
          commonItemName: commonItem?.name || 'Other',
          uniformTypeName: uniformType.name,
          sizes,
          totalArrived: sizes.reduce((s, x) => s + x.arrived, 0),
          totalCurrent: sizes.reduce((s, x) => s + x.current, 0),
          totalIssued: sizes.reduce((s, x) => s + x.issued, 0),
        };
      });

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        active: cat.active !== false,
        items,
      };
    });
  }, [state.categories, state.issues, getCategoryAssignments, inventoryLedger, sizeMap]);

  const chartData = useMemo(
    () =>
      uniformMatrixRows.map((r) => ({
        name: r.uniformTypeName.length > 14 ? r.uniformTypeName.slice(0, 14) + '…' : r.uniformTypeName,
        Arrived: r.totalArrived,
        Current: r.totalCurrent,
        Issued: r.totalIssued,
      })),
    [uniformMatrixRows]
  );

  const handleDownloadPPT = async () => {
    setExporting(true);
    try {
      await exportUniformDashboardPPT({
        appName: state.settings.appName,
        primaryColor,
        secondaryColor: state.settings.secondaryColor,
        uniformMatrixRows,
        categorySections,
      });
      notify(
        `Uniform Dashboard PPT downloaded (3 overview + ${categorySections.length} category slides)`
      );
    } catch (err) {
      console.error(err);
      notify('Failed to export Uniform Dashboard PPT', 'error');
    } finally {
      setExporting(false);
    }
  };

  const renderStockSlideSection = (slideLabel, title, description, valueKey, totalField, accentClass, badgeVariant, icon) => {
    const Icon = icon;
    return (
      <div className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentClass}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{slideLabel}</p>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="text-xs text-slate-500">{description}</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block">Total Units</span>
            <span className="text-xl font-extrabold text-slate-900 dark:text-white">
              {formatNumber(uniformMatrixRows.reduce((s, r) => s + r[totalField], 0))}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="table-header">
              <tr>
                <th className="px-4 py-3 text-left w-40">Common Item</th>
                <th className="px-4 py-3 text-left w-52">Uniform Type</th>
                <th className="px-4 py-3 text-left">Size-Wise Quantities</th>
                <th className="px-4 py-3 text-right w-28">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
              {uniformMatrixRows.map((row) => (
                <tr key={row.uniformTypeId} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                  <td className="px-4 py-3">
                    <Badge variant="brand">{row.commonItemName}</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                    {row.uniformTypeName}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {row.sizes.map((sz) => (
                        <span
                          key={sz.sizeId}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#322c4a] bg-slate-50/70 dark:bg-[#1d1930] text-[11px]"
                        >
                          <span className="text-slate-500 font-medium">{sz.label}:</span>
                          <strong className="text-slate-900 dark:text-white">{sz[valueKey]}</strong>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Badge variant={badgeVariant} className="text-xs font-bold">
                      {formatNumber(row[totalField])}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (!canView) return <AccessDenied moduleName="Uniform Dashboard" />;

  return (
    <div className="space-y-6">
      {/* Header Toolbar + PPT Download */}
      <div className="surface-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Uniform Inventory Analytics Dashboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Complete size-wise overview of Arrived, Current, and Issued stock plus per-category breakdowns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#1e1a30]">
            {[
              { id: 'all', label: 'All Sections' },
              { id: 'arrived', label: 'Arrived' },
              { id: 'current', label: 'Current' },
              { id: 'issued', label: 'Issued' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSlideTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeSlideTab === t.id
                    ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {canExport && (
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadPPT}
              className="btn-primary !py-2 !text-xs"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Generating PPT...' : 'Download Uniform Dashboard PPT'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Common Items / Types" value={`${totals.commonItems} / ${totals.uniformTypes}`} subtitle="Active hierarchy levels" icon={Layers} tone="indigo" />
        <KpiCard title="Total Arrived Stock" value={formatNumber(totals.arrived)} subtitle="All uniform types & sizes" icon={Truck} tone="emerald" />
        <KpiCard title="Total Current Stock" value={formatNumber(totals.current)} subtitle="Available to issue right now" icon={Boxes} tone="brand" />
        <KpiCard title="Total Issued Stock" value={formatNumber(totals.issued)} subtitle="Issued across all categories" icon={Send} tone="sky" />
      </div>

      {/* Comparison Bar Chart */}
      <div className="surface-card p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Arrived vs Current vs Issued by Uniform Type
          </h3>
          <p className="text-xs text-slate-500">Live consolidated counts across all configured sizes</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Arrived" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="Current" fill={primaryColor} radius={[4, 4, 0, 0]} maxBarSize={24} />
              <Bar dataKey="Issued" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Slide 1 – Arrived Stock */}
      {(activeSlideTab === 'all' || activeSlideTab === 'arrived') &&
        renderStockSlideSection(
          'Slide 1',
          'Arrived Stock',
          'Total received quantities per Common Item, Uniform Type, and Size',
          'arrived',
          'totalArrived',
          'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
          'success',
          Truck
        )}

      {/* Slide 2 – Current Stock */}
      {(activeSlideTab === 'all' || activeSlideTab === 'current') &&
        renderStockSlideSection(
          'Slide 2',
          'Current Stock',
          'Live available inventory per Common Item, Uniform Type, and Size',
          'current',
          'totalCurrent',
          'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300',
          'brand',
          Boxes
        )}

      {/* Slide 3 – Issued Stock */}
      {(activeSlideTab === 'all' || activeSlideTab === 'issued') &&
        renderStockSlideSection(
          'Slide 3',
          'Issued Stock',
          'Total uniforms issued per Common Item, Uniform Type, and Size',
          'issued',
          'totalIssued',
          'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
          'info',
          Send
        )}

      {/* Category-Wise Stock Analysis Sections */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Category-Wise Stock Analysis
            </h3>
            <p className="text-xs text-slate-500">
              Each category section below exports as its own dedicated slide in the Uniform Dashboard PPT.
            </p>
          </div>
          <Badge variant="brand">{categorySections.length} Categories</Badge>
        </div>

        <div className="space-y-5">
          {categorySections.map((cat, idx) => {
            const catIssued = cat.items.reduce((s, r) => s + r.totalIssued, 0);
            const catCurrent = cat.items.reduce((s, r) => s + r.totalCurrent, 0);
            return (
              <div key={cat.categoryId} className="surface-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-[#26213c] flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#1c1830]">
                  <div className="flex items-center gap-2.5">
                    <Badge variant="brand">Slide {4 + idx}</Badge>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {cat.categoryName}
                    </h4>
                    {!cat.active && <Badge variant="danger">Inactive</Badge>}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-slate-500">Assigned: <strong>{cat.items.length}</strong></span>
                    <span className="text-brand-700 dark:text-brand-300">Current Pool: <strong>{formatNumber(catCurrent)}</strong></span>
                    <span className="text-sky-700 dark:text-sky-400">Category Issued: <strong>{formatNumber(catIssued)}</strong></span>
                  </div>
                </div>

                {cat.items.length === 0 ? (
                  <p className="px-5 py-6 text-xs text-slate-400">
                    No uniform types assigned to {cat.categoryName}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="table-header">
                        <tr>
                          <th className="px-4 py-2.5 text-left w-48">Uniform Type</th>
                          <th className="px-4 py-2.5 text-left">Arrived (Size-Wise)</th>
                          <th className="px-4 py-2.5 text-left">Current (Size-Wise)</th>
                          <th className="px-4 py-2.5 text-left">Issued by {cat.categoryName}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                        {cat.items.map((item) => (
                          <tr key={item.uniformTypeId} className="hover:bg-slate-50/60 dark:hover:bg-[#1e1a30]/40">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900 dark:text-white">{item.uniformTypeName}</div>
                              <div className="text-[10px] text-slate-400">{item.commonItemName}</div>
                            </td>
                            <td className="px-4 py-3 text-emerald-700 dark:text-emerald-400">
                              {item.sizes.map((s) => `${s.label}:${s.arrived}`).join('  ·  ')}
                            </td>
                            <td className="px-4 py-3 font-medium text-brand-700 dark:text-brand-300">
                              {item.sizes.map((s) => `${s.label}:${s.current}`).join('  ·  ')}
                            </td>
                            <td className="px-4 py-3 text-sky-700 dark:text-sky-400">
                              {item.sizes.map((s) => `${s.label}:${s.issued}`).join('  ·  ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
