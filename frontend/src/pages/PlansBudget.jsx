import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Calculator,
  Download,
  Save,
  Plus,
  Trash2,
  FileSpreadsheet,
  Presentation,
  AlertCircle,
  Users,
  ShoppingCart,
  IndianRupee,
  Boxes,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { KpiCard, Badge, ConfirmDialog } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { exportPlanningToExcel } from '../services/excelService';
import { exportPlanningPPT } from '../services/pptService';
import {
  formatCurrency,
  formatNumber,
  getFinancialYearOptions,
  getMonthLabel,
  getMonthSortKey,
} from '../utils/formatters';

function calcDiff(a, b) {
  const diff = b - a;
  if (a === 0) {
    return { diff, pctLabel: b > 0 ? '+100% (new)' : '0%' };
  }
  const pct = ((diff / a) * 100).toFixed(1);
  return { diff, pctLabel: `${diff >= 0 ? '+' : ''}${pct}%` };
}

export function PlansBudgetPage() {
  const {
    state,
    inventoryLedger,
    categoryMap,
    commonItemMap,
    uniformMap,
    sizeMap,
    getCategoryAssignments,
    savePlanningScenario,
    deletePlanningScenario,
    notify,
  } = useApp();
  const { canView, canCreate, canEdit, canDelete, canExport } = usePermissions('plans');

  const currency = state.settings.currencySymbol || '₹';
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

  const [sectionTab, setSectionTab] = useState('planning'); // planning | forecast

  /* ------------------------------------------------------------------ */
  /* SECTION A: HISTORICAL ISSUE ANALYSIS & FORECASTING                 */
  /* ------------------------------------------------------------------ */
  const historical = useMemo(() => {
    const byMonth = new Map();
    const byYear = new Map();
    const byUniform = new Map();
    const byCategory = new Map();
    const bySize = new Map();
    const byUniMonth = new Map();
    const byUniSize = new Map();

    state.issues.forEach((iss) => {
      const mKey = getMonthSortKey(iss.issueDate);
      const yKey = (iss.issueDate || '').slice(0, 4) || 'Unknown';
      const catName = categoryMap[iss.categoryId]?.name || 'Other';

      iss.items.forEach((it) => {
        const qty = Number(it.quantity) || 0;
        const uType = uniformMap[it.uniformTypeId];
        const uName = uType?.name || 'Unknown';
        const sLabel = sizeMap[it.sizeId]?.label || '—';

        byMonth.set(mKey, (byMonth.get(mKey) || 0) + qty);
        byYear.set(yKey, (byYear.get(yKey) || 0) + qty);
        byUniform.set(it.uniformTypeId, {
          uniformTypeId: it.uniformTypeId,
          name: uName,
          qty: (byUniform.get(it.uniformTypeId)?.qty || 0) + qty,
        });
        byCategory.set(catName, (byCategory.get(catName) || 0) + qty);
        bySize.set(sLabel, (bySize.get(sLabel) || 0) + qty);

        if (!byUniMonth.has(it.uniformTypeId)) byUniMonth.set(it.uniformTypeId, new Map());
        const um = byUniMonth.get(it.uniformTypeId);
        um.set(mKey, (um.get(mKey) || 0) + qty);

        if (!byUniSize.has(it.uniformTypeId)) byUniSize.set(it.uniformTypeId, new Map());
        const us = byUniSize.get(it.uniformTypeId);
        us.set(it.sizeId, (us.get(it.sizeId) || 0) + qty);
      });
    });

    const monthsSorted = Array.from(byMonth.keys()).sort();
    const yearsSorted = Array.from(byYear.keys()).sort();

    return {
      monthsSorted,
      yearsSorted,
      byMonthMap: byMonth,
      byYearMap: byYear,
      byUniMonth,
      byUniSize,
      monthChart: monthsSorted.map((k) => ({ key: k, month: getMonthLabel(`${k}-01`), qty: byMonth.get(k) })),
      yearChart: yearsSorted.map((y) => ({ year: y, qty: byYear.get(y) })),
      byUniform: Array.from(byUniform.values()).sort((a, b) => b.qty - a.qty),
      byCategory: Array.from(byCategory.entries()).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty),
      bySize: Array.from(bySize.entries()).map(([size, qty]) => ({ size, qty })).sort((a, b) => b.qty - a.qty),
      totalHistoricalIssued: Array.from(byMonth.values()).reduce((s, v) => s + v, 0),
    };
  }, [state.issues, categoryMap, uniformMap, sizeMap]);

  // Comparison selectors
  const [monthA, setMonthA] = useState(
    historical.monthsSorted[historical.monthsSorted.length - 2] || historical.monthsSorted[0] || ''
  );
  const [monthB, setMonthB] = useState(
    historical.monthsSorted[historical.monthsSorted.length - 1] || ''
  );
  const [yearA, setYearA] = useState(
    historical.yearsSorted[historical.yearsSorted.length - 2] || historical.yearsSorted[0] || ''
  );
  const [yearB, setYearB] = useState(
    historical.yearsSorted[historical.yearsSorted.length - 1] || ''
  );

  const monthlyComparison = useMemo(() => {
    const aQty = historical.byMonthMap.get(monthA) || 0;
    const bQty = historical.byMonthMap.get(monthB) || 0;
    const { diff, pctLabel } = calcDiff(aQty, bQty);
    return { aQty, bQty, diff, pctLabel };
  }, [historical.byMonthMap, monthA, monthB]);

  const yearlyComparison = useMemo(() => {
    const aQty = historical.byYearMap.get(yearA) || 0;
    const bQty = historical.byYearMap.get(yearB) || 0;
    const { diff, pctLabel } = calcDiff(aQty, bQty);
    return { aQty, bQty, diff, pctLabel };
  }, [historical.byYearMap, yearA, yearB]);

  // Automatic transparent forecasting (requires ≥2 recorded months for monthly forecast, ≥2 years for yearly)
  const hasEnoughMonths = historical.monthsSorted.length >= 2;
  const hasEnoughYears = historical.yearsSorted.length >= 2;

  const forecastSummary = useMemo(() => {
    const mCount = historical.monthsSorted.length || 1;
    const yCount = historical.yearsSorted.length || 1;
    const avgMonthly = Math.round(historical.totalHistoricalIssued / mCount);
    const avgYearly = Math.round(historical.totalHistoricalIssued / yCount);

    // Simple trend-adjusted moving average over last 3 months if available
    const last3 = historical.monthsSorted.slice(-3).map((k) => historical.byMonthMap.get(k) || 0);
    const predNextMonth = hasEnoughMonths
      ? Math.round(last3.reduce((s, v) => s + v, 0) / last3.length)
      : null;

    const predNextYear = hasEnoughYears
      ? Math.round(avgYearly * 1.05) // 5% conservative operational buffer
      : hasEnoughMonths
      ? Math.round(avgMonthly * 12)
      : null;

    const rows = state.uniformTypes.map((uni) => {
      const totalUni = historical.byUniform.find((u) => u.uniformTypeId === uni.id)?.qty || 0;
      const uAvgM = mCount ? Math.round((totalUni / mCount) * 10) / 10 : 0;
      const uAvgY = yCount ? Math.round((totalUni / yCount) * 10) / 10 : 0;
      const umMap = historical.byUniMonth.get(uni.id);
      const last3U = historical.monthsSorted.slice(-3).map((k) => umMap?.get(k) || 0);
      const uPredM = hasEnoughMonths ? Math.ceil(last3U.reduce((s, v) => s + v, 0) / last3U.length) : 0;
      const uPredY = hasEnoughMonths ? Math.ceil(uAvgM * 12) : 0;
      return {
        uniformTypeId: uni.id,
        name: uni.name,
        totalIssued: totalUni,
        avgMonthly: uAvgM,
        avgYearly: uAvgY,
        predNextMonth: uPredM,
        predNextYear: uPredY,
      };
    });

    return { avgMonthly, avgYearly, predNextMonth, predNextYear, rows };
  }, [historical, state.uniformTypes, hasEnoughMonths, hasEnoughYears]);

  /* ------------------------------------------------------------------ */
  /* SECTION B: CATEGORY-WISE FUTURE REQUIREMENT PLANNING               */
  /* ------------------------------------------------------------------ */
  const scenarios = state.planningScenarios || [];
  const [selectedScenarioId, setSelectedScenarioId] = useState(scenarios[0]?.id || 'new');
  const [draft, setDraft] = useState(() =>
    scenarios[0]
      ? { ...scenarios[0], categoryHeadcounts: { ...(scenarios[0].categoryHeadcounts || {}) } }
      : {
          id: null,
          name: 'New Hiring Plan',
          financialYear: '2026-27',
          categoryHeadcounts: {},
          safetyStockMode: 'percentage',
          safetyStockValue: 15,
          notes: '',
        }
  );
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPPT, setExportingPPT] = useState(false);

  const selectScenario = (sc) => {
    setSelectedScenarioId(sc.id);
    setDraft({
      ...sc,
      categoryHeadcounts: { ...(sc.categoryHeadcounts || {}) },
    });
  };

  const startNewScenario = () => {
    const emptyCounts = {};
    state.categories.forEach((c) => {
      emptyCounts[c.id] = 0;
    });
    setSelectedScenarioId('new');
    setDraft({
      id: null,
      name: '',
      financialYear: '2026-27',
      categoryHeadcounts: emptyCounts,
      safetyStockMode: 'percentage',
      safetyStockValue: 15,
      notes: '',
    });
  };

  // Live stock grouped by uniformTypeId
  const stockByUniform = useMemo(() => {
    const map = {};
    inventoryLedger.forEach((row) => {
      map[row.uniformTypeId] = (map[row.uniformTypeId] || 0) + row.availableStock;
    });
    return map;
  }, [inventoryLedger]);

  // Dynamic requirement calculation using Super Admin category-to-uniform qtyPerPerson config
  const { headcountRows, requirementRows, sizeBreakdownRows, planTotals } = useMemo(() => {
    const hcRows = state.categories
      .filter((c) => c.active !== false)
      .map((cat) => ({
        categoryId: cat.id,
        categoryName: cat.name,
        count: Math.max(0, Number(draft.categoryHeadcounts?.[cat.id]) || 0),
      }));

    // Accumulate expected requirement per uniformTypeId
    const reqMap = new Map();
    hcRows.forEach(({ categoryId, count }) => {
      if (count <= 0) return;
      const assignments = getCategoryAssignments(categoryId);
      assignments.forEach(({ uniformType, qtyPerPerson }) => {
        const needed = count * (Number(qtyPerPerson) || 1);
        reqMap.set(uniformType.id, (reqMap.get(uniformType.id) || 0) + needed);
      });
    });

    const safetyVal = Math.max(0, Number(draft.safetyStockValue) || 0);
    const rRows = [];
    const szRows = [];

    reqMap.forEach((expectedReq, uId) => {
      const uni = uniformMap[uId];
      if (!uni) return;
      const existingStock = stockByUniform[uId] || 0;
      const additionalReq = Math.max(0, expectedReq - existingStock);
      const safetyStock =
        draft.safetyStockMode === 'percentage'
          ? Math.ceil((expectedReq * safetyVal) / 100)
          : Math.ceil(safetyVal);
      const recommendedPurchase = additionalReq + safetyStock;
      const unitPrice = Number(uni.purchasePrice) || 0;
      const totalCost = recommendedPurchase * unitPrice;

      rRows.push({
        uniformTypeId: uId,
        commonItemName: commonItemMap[uni.commonItemId]?.name || 'Other',
        uniformTypeName: uni.name,
        expectedReq,
        existingStock,
        additionalReq,
        safetyStock,
        recommendedPurchase,
        unitPrice,
        totalCost,
      });

      // Proportional size-wise split (based on historical issues; even split if no history)
      const uniSizes = (uni.sizeIds || []).map((id) => sizeMap[id]).filter(Boolean);
      const histSizes = historical.byUniSize.get(uId);
      const totalHist = histSizes
        ? Array.from(histSizes.values()).reduce((s, v) => s + v, 0)
        : 0;

      uniSizes.forEach((sz) => {
        const ratio =
          totalHist > 0
            ? (histSizes?.get(sz.id) || 0) / totalHist
            : 1 / Math.max(uniSizes.length, 1);
        const sExp = Math.round(expectedReq * ratio);
        const sRec = inventoryLedger.find((r) => r.uniformTypeId === uId && r.sizeId === sz.id);
        const sExist = sRec?.availableStock || 0;
        const sAdd = Math.max(0, sExp - sExist);
        const sSafety =
          draft.safetyStockMode === 'percentage'
            ? Math.ceil((sExp * safetyVal) / 100)
            : Math.ceil(safetyVal / Math.max(uniSizes.length, 1));
        szRows.push({
          commonItemName: commonItemMap[uni.commonItemId]?.name || 'Other',
          uniformTypeName: uni.name,
          sizeLabel: sz.label,
          expectedReq: sExp,
          existingStock: sExist,
          additionalReq: sAdd,
          safetyStock: sSafety,
          recommendedPurchase: sAdd + sSafety,
        });
      });
    });

    rRows.sort((a, b) => b.totalCost - a.totalCost);

    const totals = {
      people: hcRows.reduce((s, h) => s + h.count, 0),
      expected: rRows.reduce((s, r) => s + r.expectedReq, 0),
      existing: rRows.reduce((s, r) => s + r.existingStock, 0),
      additional: rRows.reduce((s, r) => s + r.additionalReq, 0),
      safety: rRows.reduce((s, r) => s + r.safetyStock, 0),
      recommended: rRows.reduce((s, r) => s + r.recommendedPurchase, 0),
      budget: rRows.reduce((s, r) => s + r.totalCost, 0),
    };

    return { headcountRows: hcRows, requirementRows: rRows, sizeBreakdownRows: szRows, planTotals: totals };
  }, [
    state.categories,
    draft,
    getCategoryAssignments,
    uniformMap,
    commonItemMap,
    sizeMap,
    stockByUniform,
    inventoryLedger,
    historical.byUniSize,
  ]);

  const handleSaveScenario = () => {
    if (!draft.name.trim()) {
      notify('Please enter a scenario name before saving.', 'error');
      return;
    }
    savePlanningScenario({ ...draft, name: draft.name.trim() });
  };

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await exportPlanningToExcel({
        appName: state.settings.appName,
        scenario: draft,
        headcountRows,
        requirementRows,
        sizeBreakdownRows,
        primaryHex: primaryColor,
        currencySymbol: currency,
      });
      notify('Planning Report exported to Excel');
    } catch (err) {
      console.error(err);
      notify('Excel export failed', 'error');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPPT = async () => {
    setExportingPPT(true);
    try {
      await exportPlanningPPT({
        appName: state.settings.appName,
        primaryColor,
        currencySymbol: currency,
        scenario: draft,
        headcountRows,
        historicalSummary: historical,
        monthlyComparison,
        yearlyComparison,
        forecastRows: forecastSummary.rows,
        requirementRows,
      });
      notify('Planning Report PPT downloaded (10 slides)');
    } catch (err) {
      console.error(err);
      notify('PPT export failed', 'error');
    } finally {
      setExportingPPT(false);
    }
  };

  if (!canView) return <AccessDenied moduleName="Plans & Budget" />;

  return (
    <div className="space-y-6">
      {/* Top Section Switcher & Report Downloads */}
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#1e1a30]">
          <button
            type="button"
            onClick={() => setSectionTab('planning')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              sectionTab === 'planning'
                ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calculator className="w-4 h-4" />
            Category Requirement Planning
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('forecast')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              sectionTab === 'forecast'
                ? 'bg-white dark:bg-[#2a2444] text-brand-700 dark:text-brand-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Historical Analysis & Forecasting
          </button>
        </div>

        {canExport && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingExcel || requirementRows.length === 0}
              onClick={handleExportExcel}
              className="btn-secondary !py-2 !text-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              {exportingExcel ? 'Exporting...' : 'Download Planning Excel'}
            </button>
            <button
              type="button"
              disabled={exportingPPT}
              onClick={handleExportPPT}
              className="btn-primary !py-2 !text-xs"
            >
              <Presentation className="w-4 h-4" />
              {exportingPPT ? 'Generating...' : 'Download Planning PPT'}
            </button>
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* SECTION A: HISTORICAL ISSUE ANALYSIS & AUTOMATIC FORECASTING     */}
      {/* ================================================================ */}
      {sectionTab === 'forecast' && (
        <div className="space-y-6">
          {!hasEnoughMonths && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Insufficient multi-month issue history to generate reliable forecasts. Record issues across at least 2 months to enable automatic demand prediction.
              </span>
            </div>
          )}

          {/* Forecast KPIs (Actual vs Predicted clearly labeled) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Actual Historical Issued"
              value={formatNumber(historical.totalHistoricalIssued)}
              subtitle={`Across ${historical.monthsSorted.length} recorded month(s)`}
              icon={Boxes}
              tone="brand"
            />
            <KpiCard
              title="Avg Monthly Requirement"
              value={formatNumber(forecastSummary.avgMonthly)}
              subtitle="Historical monthly mean"
              icon={TrendingUp}
              tone="sky"
            />
            <KpiCard
              title="Predicted Next Month"
              value={forecastSummary.predNextMonth !== null ? formatNumber(forecastSummary.predNextMonth) : 'Insufficient Data'}
              subtitle="3-month moving average forecast"
              icon={Calculator}
              tone="amber"
            />
            <KpiCard
              title="Predicted Next Year"
              value={forecastSummary.predNextYear !== null ? formatNumber(forecastSummary.predNextYear) : 'Insufficient Data'}
              subtitle={hasEnoughYears ? 'Historical avg + 5% buffer' : 'Extrapolated from monthly avg'}
              icon={ShoppingCart}
              tone="emerald"
            />
          </div>

          {/* Monthly & Yearly Comparison Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Issue Comparison</h3>
                <div className="flex items-center gap-2 text-xs">
                  <select value={monthA} onChange={(e) => setMonthA(e.target.value)} className="input-base !py-1 !px-2 !text-xs !w-auto">
                    {historical.monthsSorted.map((m) => (
                      <option key={m} value={m}>{getMonthLabel(`${m}-01`)}</option>
                    ))}
                  </select>
                  <span className="text-slate-400">vs</span>
                  <select value={monthB} onChange={(e) => setMonthB(e.target.value)} className="input-base !py-1 !px-2 !text-xs !w-auto">
                    {historical.monthsSorted.map((m) => (
                      <option key={m} value={m}>{getMonthLabel(`${m}-01`)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-[#1d1930] p-3">
                  <p className="text-[10px] text-slate-400">{monthA ? getMonthLabel(`${monthA}-01`) : '—'}</p>
                  <p className="text-xl font-bold mt-1">{formatNumber(monthlyComparison.aQty)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#1d1930] p-3">
                  <p className="text-[10px] text-slate-400">{monthB ? getMonthLabel(`${monthB}-01`) : '—'}</p>
                  <p className="text-xl font-bold mt-1">{formatNumber(monthlyComparison.bQty)}</p>
                </div>
                <div className="rounded-xl bg-brand-50/70 dark:bg-brand-900/25 p-3">
                  <p className="text-[10px] text-slate-500">Difference</p>
                  <p className={`text-lg font-bold mt-1 flex items-center justify-center gap-0.5 ${monthlyComparison.diff >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                    {monthlyComparison.diff >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    {monthlyComparison.diff >= 0 ? `+${monthlyComparison.diff}` : monthlyComparison.diff}
                  </p>
                  <p className="text-[10px] font-semibold text-brand-700 dark:text-brand-300">{monthlyComparison.pctLabel}</p>
                </div>
              </div>
            </div>

            <div className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Yearly Issue Comparison</h3>
                <div className="flex items-center gap-2 text-xs">
                  <select value={yearA} onChange={(e) => setYearA(e.target.value)} className="input-base !py-1 !px-2 !text-xs !w-auto">
                    {historical.yearsSorted.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <span className="text-slate-400">vs</span>
                  <select value={yearB} onChange={(e) => setYearB(e.target.value)} className="input-base !py-1 !px-2 !text-xs !w-auto">
                    {historical.yearsSorted.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 dark:bg-[#1d1930] p-3">
                  <p className="text-[10px] text-slate-400">{yearA || '—'}</p>
                  <p className="text-xl font-bold mt-1">{formatNumber(yearlyComparison.aQty)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#1d1930] p-3">
                  <p className="text-[10px] text-slate-400">{yearB || '—'}</p>
                  <p className="text-xl font-bold mt-1">{formatNumber(yearlyComparison.bQty)}</p>
                </div>
                <div className="rounded-xl bg-brand-50/70 dark:bg-brand-900/25 p-3">
                  <p className="text-[10px] text-slate-500">Growth / Delta</p>
                  <p className={`text-lg font-bold mt-1 flex items-center justify-center gap-0.5 ${yearlyComparison.diff >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'}`}>
                    {yearlyComparison.diff >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    {yearlyComparison.diff >= 0 ? `+${yearlyComparison.diff}` : yearlyComparison.diff}
                  </p>
                  <p className="text-[10px] font-semibold text-brand-700 dark:text-brand-300">{yearlyComparison.pctLabel}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Trend Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="surface-card p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Month-Wise Actual Issue Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historical.monthChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="qty" name="Actual Issued" stroke={primaryColor} strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Category-Wise Historical Demand</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historical.byCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="qty" name="Issued Qty" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Uniform-Type Forecast Table */}
          <div className="surface-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Uniform-Type Forecast (Actual vs Predicted)
              </h3>
              <p className="text-xs text-slate-500">
                Predicted figures use a transparent 3-month moving average of recorded issues.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="table-header">
                  <tr>
                    <th className="px-4 py-3 text-left">Uniform Type</th>
                    <th className="px-4 py-3 text-right">Actual Total Issued</th>
                    <th className="px-4 py-3 text-right">Avg / Month</th>
                    <th className="px-4 py-3 text-right">Predicted Next Month</th>
                    <th className="px-4 py-3 text-right">Predicted Next Year</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                  {forecastSummary.rows.map((r) => (
                    <tr key={r.uniformTypeId} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{r.name}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatNumber(r.totalIssued)}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{r.avgMonthly}</td>
                      <td className="px-4 py-3 text-right font-bold text-brand-700 dark:text-brand-300">
                        {hasEnoughMonths ? formatNumber(r.predNextMonth) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {hasEnoughMonths ? formatNumber(r.predNextYear) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SECTION B: CATEGORY-WISE FUTURE REQUIREMENT PLANNING             */}
      {/* ================================================================ */}
      {sectionTab === 'planning' && (
        <div className="space-y-6">
          {/* Saved Scenarios Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {scenarios.map((sc) => (
              <div
                key={sc.id}
                onClick={() => selectScenario(sc)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                  selectedScenarioId === sc.id
                    ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                    : 'bg-white dark:bg-[#171426] border-slate-200 dark:border-[#2e2948] text-slate-700 dark:text-slate-200 hover:border-brand-400'
                }`}
              >
                <span>{sc.name}</span>
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(sc);
                    }}
                    className={`p-0.5 rounded ${
                      selectedScenarioId === sc.id ? 'hover:bg-white/20' : 'text-slate-400 hover:text-rose-600'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            {canCreate && (
              <button type="button" onClick={startNewScenario} className="btn-secondary !py-2 !px-3 !text-xs">
                <Plus className="w-3.5 h-3.5" /> New Scenario
              </button>
            )}
          </div>

          {/* Scenario Editor + Category Headcounts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="surface-card p-5 lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Scenario Configuration</h3>
                {(canCreate || canEdit) && (
                  <button type="button" onClick={handleSaveScenario} className="btn-primary !py-1.5 !px-3 !text-xs">
                    <Save className="w-3.5 h-3.5" /> Save Scenario
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">Scenario Name *</label>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. FY 2026-27 Expansion Plan"
                    className="input-base !py-1.5 !text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Financial Year</label>
                  <select
                    value={draft.financialYear}
                    onChange={(e) => setDraft((p) => ({ ...p, financialYear: e.target.value }))}
                    className="input-base !py-1.5 !text-xs"
                  >
                    {getFinancialYearOptions().filter((y) => y !== 'All').map((fy) => (
                      <option key={fy} value={fy}>FY {fy}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Safety Stock Rule</label>
                  <div className="flex gap-1.5">
                    <select
                      value={draft.safetyStockMode}
                      onChange={(e) => setDraft((p) => ({ ...p, safetyStockMode: e.target.value }))}
                      className="input-base !py-1.5 !px-2 !text-xs w-20"
                    >
                      <option value="percentage">%</option>
                      <option value="fixed">Fixed</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={draft.safetyStockValue}
                      onChange={(e) => setDraft((p) => ({ ...p, safetyStockValue: e.target.value }))}
                      className="input-base !py-1.5 !text-xs flex-1"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-[#26213c]">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2.5">
                  Expected New People by Category
                </p>
                <div className="space-y-2">
                  {headcountRows.map((h) => (
                    <div key={h.categoryId} className="flex items-center justify-between gap-3 bg-slate-50 dark:bg-[#1d1930] px-3 py-2 rounded-xl">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{h.categoryName}</span>
                      <input
                        type="number"
                        min={0}
                        value={draft.categoryHeadcounts?.[h.categoryId] ?? 0}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            categoryHeadcounts: {
                              ...p.categoryHeadcounts,
                              [h.categoryId]: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-24 rounded-lg border border-slate-200 dark:border-[#322c4a] bg-white dark:bg-[#120f1f] px-2.5 py-1 text-xs font-bold text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Budget KPIs + Requirement Chart */}
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <KpiCard title="New People" value={formatNumber(planTotals.people)} icon={Users} tone="brand" />
                <KpiCard title="Total Required" value={formatNumber(planTotals.expected)} icon={Boxes} tone="indigo" />
                <KpiCard title="Rec. Purchase" value={formatNumber(planTotals.recommended)} subtitle={`+${planTotals.safety} safety`} icon={ShoppingCart} tone="amber" />
                <KpiCard title="Est. Budget" value={formatCurrency(planTotals.budget, currency)} icon={IndianRupee} tone="emerald" />
              </div>

              <div className="surface-card p-5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                  Expected Requirement vs Existing Stock vs Recommended Purchase
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={requirementRows} margin={{ top: 5, right: 10, left: -12, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="uniformTypeName" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="expectedReq" name="Expected" fill={primaryColor} radius={[4, 4, 0, 0]} maxBarSize={24} />
                      <Bar dataKey="existingStock" name="Existing" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={24} />
                      <Bar dataKey="recommendedPurchase" name="Rec. Purchase" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Purchase & Budget Schedule */}
          <div className="surface-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-[#26213c]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Automatic Requirement & Purchase Budget Calculation
              </h3>
              <p className="text-xs text-slate-500">
                Uses Super Admin category-to-uniform quantity-per-person settings and live store stock.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="table-header">
                  <tr>
                    <th className="px-4 py-3 text-left">Common Item</th>
                    <th className="px-4 py-3 text-left">Uniform Type</th>
                    <th className="px-4 py-3 text-right">Expected Req</th>
                    <th className="px-4 py-3 text-right">Existing Stock</th>
                    <th className="px-4 py-3 text-right">Additional Req</th>
                    <th className="px-4 py-3 text-right">Safety Stock</th>
                    <th className="px-4 py-3 text-right">Recommended Qty</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-right">Est. Total Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                  {requirementRows.map((r) => (
                    <tr key={r.uniformTypeId} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3"><Badge variant="brand">{r.commonItemName}</Badge></td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{r.uniformTypeName}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatNumber(r.expectedReq)}</td>
                      <td className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400">{formatNumber(r.existingStock)}</td>
                      <td className="px-4 py-3 text-right font-semibold">{formatNumber(r.additionalReq)}</td>
                      <td className="px-4 py-3 text-right text-brand-700 dark:text-brand-300">+{formatNumber(r.safetyStock)}</td>
                      <td className="px-4 py-3 text-right font-bold text-amber-700 dark:text-amber-400">{formatNumber(r.recommendedPurchase)}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(r.unitPrice, currency)}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">{formatCurrency(r.totalCost, currency)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-brand-50/80 dark:bg-brand-900/25 font-bold text-xs">
                    <td className="px-4 py-3" colSpan={2}>OVERALL BUDGET</td>
                    <td className="px-4 py-3 text-right">{formatNumber(planTotals.expected)}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(planTotals.existing)}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(planTotals.additional)}</td>
                    <td className="px-4 py-3 text-right">+{formatNumber(planTotals.safety)}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(planTotals.recommended)}</td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-right text-brand-800 dark:text-brand-200">{formatCurrency(planTotals.budget, currency)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          deletePlanningScenario(deleteTarget.id);
          const remaining = scenarios.filter((s) => s.id !== deleteTarget.id);
          if (remaining[0]) selectScenario(remaining[0]);
          else startNewScenario();
        }}
        title="Delete Planning Scenario"
        message={`Delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
