import React, { useState, useMemo } from 'react';
import {
  Layers,
  Shirt,
  Boxes,
  Send,
  Truck,
  AlertTriangle,
  ClipboardCheck,
  IndianRupee,
  Download,
  RotateCcw,
  Filter,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { KpiCard, Badge } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { exportDashboardToPPT } from '../services/pptService';
import { normalizeCategoryAssignments } from '../utils/inventory';
import {
  formatCurrency,
  formatNumber,
  formatDate,
  formatDateTime,
  getFinancialYearOptions,
  getFYDateRange,
  isDateInRange,
  getMonthLabel,
  getMonthSortKey,
} from '../utils/formatters';

const PIE_COLORS = ['#7c3aed', '#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#6366f1'];

export function DashboardPage() {
  const {
    state,
    inventoryLedger,
    categoryMap,
    commonItemMap,
    uniformMap,
    sizeMap,
    notify,
  } = useApp();
  const { canView, canExport } = usePermissions('dashboard');

  const [financialYear, setFinancialYear] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [uniformFilter, setUniformFilter] = useState('All');
  const [exporting, setExporting] = useState(false);

  const primaryColor = state.settings.primaryColor || '#7c3aed';
  const secondaryColor = state.settings.secondaryColor || '#a78bfa';
  const currency = state.settings.currencySymbol || '₹';
  const isDark = state.settings.darkMode;

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#2a2540' : '#f1f5f9';
  const tooltipStyle = {
    backgroundColor: isDark ? '#1c1830' : '#ffffff',
    border: `1px solid ${isDark ? '#322c4a' : '#e2e8f0'}`,
    borderRadius: '12px',
    fontSize: '12px',
    color: isDark ? '#f1f5f9' : '#0f172a',
  };

  const handleFYChange = (fy) => {
    setFinancialYear(fy);
    const range = getFYDateRange(fy);
    setDateFrom(range.from);
    setDateTo(range.to);
  };

  const clearFilters = () => {
    setFinancialYear('All');
    setDateFrom('');
    setDateTo('');
    setCategoryFilter('All');
    setUniformFilter('All');
  };

  // Set of uniformTypeIds assigned to selected category (for ledger scoping)
  const categoryAllowedUniformIds = useMemo(() => {
    if (categoryFilter === 'All') return null;
    return new Set(
      normalizeCategoryAssignments(state.categoryUniformMap[categoryFilter]).map(
        (e) => e.uniformTypeId
      )
    );
  }, [categoryFilter, state.categoryUniformMap]);

  const filteredLedger = useMemo(() => {
    return inventoryLedger.filter((row) => {
      if (categoryAllowedUniformIds && !categoryAllowedUniformIds.has(row.uniformTypeId)) {
        return false;
      }
      if (uniformFilter !== 'All' && row.uniformTypeId !== uniformFilter) return false;
      return true;
    });
  }, [inventoryLedger, categoryAllowedUniformIds, uniformFilter]);

  const filteredIssueLines = useMemo(() => {
    const lines = [];
    state.issues.forEach((iss) => {
      if (!isDateInRange(iss.issueDate, dateFrom, dateTo)) return;
      if (categoryFilter !== 'All' && iss.categoryId !== categoryFilter) return;
      iss.items.forEach((item) => {
        if (uniformFilter !== 'All' && item.uniformTypeId !== uniformFilter) return;
        const uType = uniformMap[item.uniformTypeId];
        lines.push({
          ...item,
          issueDate: iss.issueDate,
          refNo: iss.refNo,
          employeeName: iss.employeeName,
          employeeId: iss.employeeId,
          categoryId: iss.categoryId,
          categoryName: categoryMap[iss.categoryId]?.name || 'Other',
          uniformName: uType?.name || 'Item',
          sizeLabel: sizeMap[item.sizeId]?.label || '—',
        });
      });
    });
    return lines;
  }, [state.issues, dateFrom, dateTo, categoryFilter, uniformFilter, categoryMap, uniformMap, sizeMap]);

  const filteredArrivals = useMemo(() => {
    return state.stockArrivals
      .filter((a) => {
        if (!isDateInRange(a.date, dateFrom, dateTo)) return false;
        if (categoryAllowedUniformIds && !categoryAllowedUniformIds.has(a.uniformTypeId)) {
          return false;
        }
        if (uniformFilter !== 'All' && a.uniformTypeId !== uniformFilter) return false;
        return true;
      })
      .map((a) => {
        const uType = uniformMap[a.uniformTypeId];
        return {
          ...a,
          commonItemName: commonItemMap[a.commonItemId || uType?.commonItemId]?.name || '—',
          uniformTypeName: uType?.name || 'Item',
          sizeLabel: sizeMap[a.sizeId]?.label || '—',
        };
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [state.stockArrivals, dateFrom, dateTo, categoryAllowedUniformIds, uniformFilter, commonItemMap, uniformMap, sizeMap]);

  const kpis = useMemo(() => {
    const activeCats = state.categories.filter(
      (c) => c.active !== false && (categoryFilter === 'All' || c.id === categoryFilter)
    );
    const activeUnis = state.uniformTypes.filter(
      (u) =>
        u.active !== false &&
        (!categoryAllowedUniformIds || categoryAllowedUniformIds.has(u.id)) &&
        (uniformFilter === 'All' || u.id === uniformFilter)
    );
    const totalAvailableStock = filteredLedger.reduce((s, r) => s + r.availableStock, 0);
    const totalStockValue = filteredLedger.reduce((s, r) => s + r.stockValue, 0);
    const totalIssued = filteredIssueLines.reduce((s, l) => s + Number(l.quantity || 0), 0);
    const totalArrived = filteredArrivals.reduce((s, a) => s + Number(a.quantity || 0), 0);
    const lowStockRows = filteredLedger.filter((r) => r.isLowStock);
    const pendingRequirements = lowStockRows.reduce(
      (s, r) => s + Math.max(0, r.minStock - r.availableStock + 5),
      0
    );

    return {
      totalCategories: activeCats.length,
      totalUniformTypes: activeUnis.length,
      totalAvailableStock,
      totalIssued,
      totalArrived,
      lowStockCount: lowStockRows.length,
      pendingRequirements,
      totalStockValue,
      lowStockRows,
    };
  }, [
    state.categories,
    state.uniformTypes,
    categoryAllowedUniformIds,
    filteredLedger,
    filteredIssueLines,
    filteredArrivals,
    categoryFilter,
    uniformFilter,
  ]);

  const categoryStockData = useMemo(() => {
    return state.categories
      .filter((c) => categoryFilter === 'All' || c.id === categoryFilter)
      .map((cat) => {
        const assignedIds = new Set(
          normalizeCategoryAssignments(state.categoryUniformMap[cat.id]).map((e) => e.uniformTypeId)
        );
        const available = inventoryLedger
          .filter((r) => assignedIds.has(r.uniformTypeId) && (uniformFilter === 'All' || r.uniformTypeId === uniformFilter))
          .reduce((s, r) => s + r.availableStock, 0);
        const issued = filteredIssueLines
          .filter((l) => l.categoryId === cat.id)
          .reduce((s, l) => s + Number(l.quantity || 0), 0);
        return { name: cat.name, available, issued };
      });
  }, [state.categories, state.categoryUniformMap, inventoryLedger, filteredIssueLines, categoryFilter, uniformFilter]);

  const uniformIssueData = useMemo(() => {
    const map = new Map();
    filteredIssueLines.forEach((l) => {
      map.set(l.uniformName, (map.get(l.uniformName) || 0) + Number(l.quantity || 0));
    });
    return Array.from(map.entries())
      .map(([name, issued]) => ({ name, issued }))
      .sort((a, b) => b.issued - a.issued);
  }, [filteredIssueLines]);

  const monthlyTrendData = useMemo(() => {
    const map = new Map();
    const ensure = (dateStr) => {
      const sortKey = getMonthSortKey(dateStr);
      if (!map.has(sortKey)) {
        map.set(sortKey, { sortKey, month: getMonthLabel(dateStr), issued: 0, arrived: 0 });
      }
      return map.get(sortKey);
    };
    filteredIssueLines.forEach((l) => ensure(l.issueDate).issued += Number(l.quantity || 0));
    filteredArrivals.forEach((a) => ensure(a.date).arrived += Number(a.quantity || 0));
    return Array.from(map.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [filteredIssueLines, filteredArrivals]);

  const availVsIssuedData = useMemo(
    () => [
      { name: 'Available Stock', value: kpis.totalAvailableStock },
      { name: 'Issued Stock', value: kpis.totalIssued },
    ],
    [kpis.totalAvailableStock, kpis.totalIssued]
  );

  const sizeStockData = useMemo(() => {
    const map = new Map();
    filteredLedger.forEach((r) => {
      if (!map.has(r.sizeLabel)) {
        map.set(r.sizeLabel, { size: r.sizeLabel, sort: r.sizeSort, available: 0 });
      }
      map.get(r.sizeLabel).available += r.availableStock;
    });
    return Array.from(map.values()).sort((a, b) => a.sort - b.sort).slice(0, 14);
  }, [filteredLedger]);

  const valuationRows = useMemo(() => {
    const map = new Map();
    filteredLedger.forEach((r) => {
      if (!map.has(r.uniformTypeId)) {
        map.set(r.uniformTypeId, {
          name: r.uniformTypeName,
          unitPrice: r.unitPrice,
          available: 0,
          value: 0,
        });
      }
      const entry = map.get(r.uniformTypeId);
      entry.available += r.availableStock;
      entry.value += r.stockValue;
    });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [filteredLedger]);

  const recentIssues = useMemo(() => {
    return state.issues
      .filter((iss) => {
        if (!isDateInRange(iss.issueDate, dateFrom, dateTo)) return false;
        if (categoryFilter !== 'All' && iss.categoryId !== categoryFilter) return false;
        if (uniformFilter !== 'All' && !iss.items.some((i) => i.uniformTypeId === uniformFilter)) return false;
        return true;
      })
      .slice(0, 5);
  }, [state.issues, dateFrom, dateTo, categoryFilter, uniformFilter]);

  const handleDownloadPPT = async () => {
    setExporting(true);
    try {
      const catLabel = categoryFilter === 'All' ? 'All Categories' : categoryMap[categoryFilter]?.name || 'Category';
      const uniLabel = uniformFilter === 'All' ? 'All Uniform Types' : uniformMap[uniformFilter]?.name || 'Uniform';
      const fyLabel = financialYear === 'All' ? 'All FY' : `FY ${financialYear}`;
      const rangeLabel = dateFrom || dateTo ? `${dateFrom || 'Start'} to ${dateTo || 'Now'}` : 'All Dates';

      await exportDashboardToPPT({
        appName: state.settings.appName,
        primaryColor,
        secondaryColor,
        currencySymbol: currency,
        filterSummary: `${fyLabel} | ${catLabel} | ${uniLabel} | ${rangeLabel}`,
        kpis,
        categoryStockData,
        uniformIssueData,
        monthlyTrendData,
        arrivalSummaryRows: filteredArrivals,
        lowStockRows: kpis.lowStockRows,
        valuationRows,
      });
      notify('PowerPoint report downloaded successfully');
    } catch (err) {
      console.error(err);
      notify('Failed to generate PPT report', 'error');
    } finally {
      setExporting(false);
    }
  };

  if (!canView) return <AccessDenied moduleName="Dashboard" />;

  return (
    <div className="space-y-6">
      {/* Filters & PPT Export */}
      <div className="surface-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Filter className="w-4 h-4 text-brand-600" />
            <span>Dashboard Filters</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={clearFilters} className="btn-secondary !py-1.5 !px-3 !text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            {canExport && (
              <button
                type="button"
                onClick={handleDownloadPPT}
                disabled={exporting}
                className="btn-primary !py-1.5 !px-3.5 !text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                {exporting ? 'Generating...' : 'Download PPT'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Financial Year</label>
            <select value={financialYear} onChange={(e) => handleFYChange(e.target.value)} className="input-base !py-1.5 !text-xs">
              {getFinancialYearOptions().map((fy) => (
                <option key={fy} value={fy}>{fy === 'All' ? 'All Financial Years' : `FY ${fy}`}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">From Date</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input-base !py-1.5 !text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">To Date</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input-base !py-1.5 !text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Category</label>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-base !py-1.5 !text-xs">
              <option value="All">All Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Uniform Type</label>
            <select value={uniformFilter} onChange={(e) => setUniformFilter(e.target.value)} className="input-base !py-1.5 !text-xs">
              <option value="All">All Uniform Types</option>
              {state.uniformTypes.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Categories" value={formatNumber(kpis.totalCategories)} subtitle="Active staff groups" icon={Layers} tone="brand" />
        <KpiCard title="Total Uniform Types" value={formatNumber(kpis.totalUniformTypes)} subtitle="Configured uniform types" icon={Shirt} tone="indigo" />
        <KpiCard title="Total Available Stock" value={formatNumber(kpis.totalAvailableStock)} subtitle="Ready to issue units" icon={Boxes} tone="emerald" />
        <KpiCard title="Total Uniforms Issued" value={formatNumber(kpis.totalIssued)} subtitle="Issued in selected scope" icon={Send} tone="sky" />
        <KpiCard title="Total Stock Arrived" value={formatNumber(kpis.totalArrived)} subtitle="Received in selected scope" icon={Truck} tone="brand" />
        <KpiCard title="Low Stock Items" value={formatNumber(kpis.lowStockCount)} subtitle="At or below min threshold" icon={AlertTriangle} tone="rose" />
        <KpiCard title="Pending Requirements" value={formatNumber(kpis.pendingRequirements)} subtitle="Suggested reorder units" icon={ClipboardCheck} tone="amber" />
        <KpiCard title="Total Stock Value" value={formatCurrency(kpis.totalStockValue, currency)} subtitle="Current inventory valuation" icon={IndianRupee} tone="emerald" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="surface-card p-5 lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Category-Wise Stock Distribution</h3>
            <p className="text-xs text-slate-500">Assigned pool stock vs category issued quantities</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStockData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="available" name="Available Pool" fill={primaryColor} radius={[6, 6, 0, 0]} maxBarSize={38} />
                <Bar dataKey="issued" name="Issued" fill={secondaryColor} radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Available vs Issued Stock</h3>
            <p className="text-xs text-slate-500">Current utilization ratio</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={availVsIssuedData} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={58} outerRadius={88} paddingAngle={4}>
                  {availVsIssuedData.map((_, idx) => (
                    <Cell key={idx} fill={idx === 0 ? primaryColor : '#10b981'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Issue Trends</h3>
            <p className="text-xs text-slate-500">Total uniforms issued each month</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
                <defs>
                  <linearGradient id="issueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryColor} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={primaryColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="issued" name="Issued Qty" stroke={primaryColor} strokeWidth={2.5} fill="url(#issueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Stock Arrival Trends</h3>
            <p className="text-xs text-slate-500">Monthly incoming stock deliveries</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrendData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="arrived" name="Arrived Qty" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Uniform-Wise Issue Statistics</h3>
            <p className="text-xs text-slate-500">Most issued uniform types</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={uniformIssueData} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} width={108} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="issued" name="Issued Qty" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {uniformIssueData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Size-Wise Inventory Distribution</h3>
            <p className="text-xs text-slate-500">Available quantity grouped by size</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sizeStockData} margin={{ top: 5, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="size" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="available" name="Available" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Issues</h3>
            <Link to="/issue" className="text-xs font-semibold text-brand-700 dark:text-brand-300 flex items-center gap-0.5 hover:underline">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">Ref</th>
                  <th className="px-4 py-2.5 text-left">Name</th>
                  <th className="px-4 py-2.5 text-left">Category</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {recentIssues.length ? (
                  recentIssues.map((iss) => {
                    const totalQty = iss.items.reduce((s, i) => s + Number(i.quantity), 0);
                    return (
                      <tr key={iss.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                        <td className="px-4 py-3 font-semibold text-brand-700 dark:text-brand-300">{iss.refNo}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800 dark:text-slate-100">{iss.employeeName}</div>
                          <div className="text-[10px] text-slate-400">{iss.employeeId || 'Pending ID'}</div>
                        </td>
                        <td className="px-4 py-3"><Badge variant="brand">{categoryMap[iss.categoryId]?.name}</Badge></td>
                        <td className="px-4 py-3 text-right font-semibold">{totalQty}</td>
                        <td className="px-4 py-3 text-right text-slate-500">{formatDate(iss.issueDate)}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No recent issues match filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Low Stock Alerts <Badge variant="danger">{kpis.lowStockCount}</Badge>
            </h3>
            <Link to="/stock" className="text-xs font-semibold text-brand-700 dark:text-brand-300 flex items-center gap-0.5 hover:underline">
              Manage Stock <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">Common Item</th>
                  <th className="px-4 py-2.5 text-left">Uniform Type</th>
                  <th className="px-4 py-2.5 text-center">Size</th>
                  <th className="px-4 py-2.5 text-right">Available</th>
                  <th className="px-4 py-2.5 text-right">Min</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {kpis.lowStockRows.length ? (
                  kpis.lowStockRows.slice(0, 6).map((r) => (
                    <tr key={r.key} className="hover:bg-rose-50/40 dark:hover:bg-rose-950/20">
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.commonItemName}</td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{r.uniformTypeName}</td>
                      <td className="px-4 py-3 text-center"><Badge>{r.sizeLabel}</Badge></td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400">{r.availableStock}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{r.minStock}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-emerald-600 font-medium">All items are well stocked.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Stock Arrivals</h3>
            <Link to="/reports" className="text-xs font-semibold text-brand-700 dark:text-brand-300 flex items-center gap-0.5 hover:underline">
              Arrival Report <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-2.5 text-left">Ref</th>
                  <th className="px-4 py-2.5 text-left">Item</th>
                  <th className="px-4 py-2.5 text-left">Received By</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {filteredArrivals.length ? (
                  filteredArrivals.slice(0, 5).map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">{a.refNo}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800 dark:text-slate-100">{a.uniformTypeName} ({a.sizeLabel})</div>
                        <div className="text-[10px] text-slate-400">{a.commonItemName}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{a.receivedBy || '—'}</td>
                      <td className="px-4 py-3 text-right font-semibold">+{a.quantity}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{formatDate(a.date)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No arrivals match filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-brand-600" /> Recent Activities
            </h3>
            <Link to="/admin" className="text-xs font-semibold text-brand-700 dark:text-brand-300 flex items-center gap-0.5 hover:underline">
              Full Audit Log <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {state.activityLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{log.action}</span>
                    <Badge variant="default">{log.module}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{log.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-medium text-slate-600 dark:text-slate-300">{log.user}</p>
                  <p className="text-[10px] text-slate-400">{formatDateTime(log.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
