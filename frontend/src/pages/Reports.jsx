import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Download,
  Search,
  RotateCcw,
  ClipboardList,
  Boxes,
  Truck,
  ListChecks,
  Ruler,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Badge, Pagination, EmptyState } from '../components/ui/Primitives';
import { AccessDenied } from '../components/ui/Feedback';
import { exportReportToExcel } from '../services/excelService';
import { formatDate, isDateInRange } from '../utils/formatters';

const TABS = [
  { id: 'consolidated', label: 'Issued List (Consolidated)', icon: ListChecks },
  { id: 'sizeRegister', label: 'Uniform Size Register', icon: Ruler },
  { id: 'issue', label: 'Issue Report', icon: ClipboardList },
  { id: 'stock', label: 'Stock Report', icon: Boxes },
  { id: 'arrival', label: 'Arrived Stock Report', icon: Truck },
];

export function ReportsPage() {
  const {
    state,
    inventoryLedger,
    categoryMap,
    commonItemMap,
    uniformMap,
    sizeMap,
    notify,
  } = useApp();
  const { canView, canExport } = usePermissions('reports');

  const [activeTab, setActiveTab] = useState('consolidated');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [uniformFilter, setUniformFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [exporting, setExporting] = useState(false);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setUniformFilter('All');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  // A. Consolidated Issued List (ONE ROW PER ISSUE TRANSACTION)
  const consolidatedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.issues
      .filter((iss) => {
        if (!isDateInRange(iss.issueDate, dateFrom, dateTo)) return false;
        if (categoryFilter !== 'All' && iss.categoryId !== categoryFilter) return false;
        if (
          uniformFilter !== 'All' &&
          !iss.items.some((it) => it.uniformTypeId === uniformFilter)
        ) {
          return false;
        }
        return true;
      })
      .map((iss) => {
        const typesList = iss.items.map((it) => uniformMap[it.uniformTypeId]?.name || 'Item');
        const sizesList = iss.items.map((it) => sizeMap[it.sizeId]?.label || '—');
        const countsList = iss.items.map((it) => String(it.quantity));
        return {
          id: iss.id,
          date: iss.issueDate,
          name: iss.employeeName,
          empId: (iss.employeeId || '').trim(), // blank string if Pending ID
          categoryName: categoryMap[iss.categoryId]?.name || '—',
          uniformTypes: typesList.join(', '),
          sizes: sizesList.join(', '),
          counts: countsList.join(', '),
        };
      })
      .filter((row) => {
        if (!q) return true;
        return `${row.name} ${row.empId} ${row.categoryName} ${row.uniformTypes} ${row.sizes}`
          .toLowerCase()
          .includes(q);
      });
  }, [state.issues, search, categoryFilter, uniformFilter, dateFrom, dateTo, categoryMap, uniformMap, sizeMap]);

  // B. Uniform Size Register (ONE CONSOLIDATED ROW PER PERSON)
  const sizeRegisterRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.issues
      .filter((iss) => {
        if (!isDateInRange(iss.issueDate, dateFrom, dateTo)) return false;
        if (categoryFilter !== 'All' && iss.categoryId !== categoryFilter) return false;
        if (
          uniformFilter !== 'All' &&
          !iss.items.some((it) => it.uniformTypeId === uniformFilter)
        ) {
          return false;
        }
        return true;
      })
      .map((iss) => {
        // Use matching ordered pairs between Uniform Type and Size
        const typesList = iss.items.map((it) => uniformMap[it.uniformTypeId]?.name || 'Item');
        const sizesList = iss.items.map((it) => sizeMap[it.sizeId]?.label || '—');
        return {
          id: iss.id,
          name: iss.employeeName,
          empId: (iss.employeeId || '').trim(), // blank if Pending ID; latest assigned ID if updated
          categoryName: categoryMap[iss.categoryId]?.name || '—',
          uniformTypes: typesList.join(', '),
          sizes: sizesList.join(', '),
        };
      })
      .filter((row) => {
        if (!q) return true;
        return `${row.name} ${row.empId} ${row.categoryName} ${row.uniformTypes} ${row.sizes}`
          .toLowerCase()
          .includes(q);
      });
  }, [state.issues, search, categoryFilter, uniformFilter, dateFrom, dateTo, categoryMap, uniformMap, sizeMap]);

  // C. Detailed Line-by-Line Issue Report
  const issueReportRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = [];
    state.issues.forEach((iss) => {
      if (!isDateInRange(iss.issueDate, dateFrom, dateTo)) return;
      if (categoryFilter !== 'All' && iss.categoryId !== categoryFilter) return;
      iss.items.forEach((item) => {
        if (uniformFilter !== 'All' && item.uniformTypeId !== uniformFilter) return;
        const uType = uniformMap[item.uniformTypeId];
        const row = {
          id: `${iss.id}_${item.uniformTypeId}_${item.sizeId}_${rows.length}`,
          refNo: iss.refNo,
          employeeId: (iss.employeeId || '').trim(),
          employeeName: iss.employeeName,
          categoryName: categoryMap[iss.categoryId]?.name || '—',
          commonItemName: commonItemMap[item.commonItemId || uType?.commonItemId]?.name || '—',
          uniformName: `${uType?.name || '—'}${item.isSpecial ? ' (Special)' : ''}`,
          sizeLabel: sizeMap[item.sizeId]?.label || '—',
          quantity: Number(item.quantity) || 0,
          issueDate: iss.issueDate,
          issuedBy: iss.issuedBy,
        };
        if (
          q &&
          !`${row.refNo} ${row.employeeId} ${row.employeeName} ${row.categoryName} ${row.commonItemName} ${row.uniformName} ${row.sizeLabel} ${row.issuedBy}`
            .toLowerCase()
            .includes(q)
        ) {
          return;
        }
        rows.push(row);
      });
    });
    return rows;
  }, [state.issues, search, categoryFilter, uniformFilter, dateFrom, dateTo, categoryMap, commonItemMap, uniformMap, sizeMap]);

  // D. Stock Report (global hierarchy: Common Item → Uniform Type → Size)
  const stockReportRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventoryLedger.filter((row) => {
      if (uniformFilter !== 'All' && row.uniformTypeId !== uniformFilter) return false;
      if (
        q &&
        !`${row.commonItemName} ${row.uniformTypeName} ${row.sizeLabel}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventoryLedger, search, uniformFilter]);

  // E. Arrived Stock Report (NO Supplier column)
  const arrivalReportRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.stockArrivals
      .filter((a) => isDateInRange(a.date, dateFrom, dateTo))
      .filter((a) => uniformFilter === 'All' || a.uniformTypeId === uniformFilter)
      .map((a) => {
        const uType = uniformMap[a.uniformTypeId];
        return {
          id: a.id,
          refNo: a.refNo,
          commonItemName: commonItemMap[a.commonItemId || uType?.commonItemId]?.name || '—',
          uniformName: uType?.name || '—',
          sizeLabel: sizeMap[a.sizeId]?.label || '—',
          quantity: Number(a.quantity) || 0,
          date: a.date,
          receivedBy: a.receivedBy || '—',
          remarks: a.remarks || '—',
        };
      })
      .filter((row) => {
        if (!q) return true;
        return `${row.refNo} ${row.commonItemName} ${row.uniformName} ${row.sizeLabel} ${row.receivedBy} ${row.remarks}`
          .toLowerCase()
          .includes(q);
      });
  }, [state.stockArrivals, search, uniformFilter, dateFrom, dateTo, commonItemMap, uniformMap, sizeMap]);

  const currentRows =
    activeTab === 'consolidated'
      ? consolidatedRows
      : activeTab === 'sizeRegister'
      ? sizeRegisterRows
      : activeTab === 'issue'
      ? issueReportRows
      : activeTab === 'stock'
      ? stockReportRows
      : arrivalReportRows;

  const pagedRows = currentRows.slice((page - 1) * pageSize, page * pageSize);

  const exportButtonLabel =
    activeTab === 'consolidated'
      ? 'Download Issued List (Excel)'
      : activeTab === 'sizeRegister'
      ? 'Download Size Register (Excel)'
      : 'Export Excel';

  const handleExportExcel = async () => {
    if (!currentRows.length) {
      notify('No filtered rows available to export.', 'error');
      return;
    }
    setExporting(true);
    try {
      const catText = categoryFilter === 'All' ? 'All Categories' : categoryMap[categoryFilter]?.name;
      const uniText = uniformFilter === 'All' ? 'All Uniform Types' : uniformMap[uniformFilter]?.name;
      const subtitle = `Filters: ${catText} | ${uniText}${dateFrom || dateTo ? ` | ${dateFrom || 'Start'} to ${dateTo || 'Now'}` : ''}`;
      const stamp = new Date().toISOString().slice(0, 10);

      if (activeTab === 'consolidated') {
        await exportReportToExcel({
          title: `${state.settings.appName} — Issued Uniform Consolidated List`,
          subtitle,
          sheetName: 'Issued List',
          filename: `Issued_List_Consolidated_${stamp}.xlsx`,
          primaryHex: state.settings.primaryColor,
          columns: [
            { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
            { header: 'Date', key: 'date', width: 14, value: (r) => formatDate(r.date) },
            { header: 'Name', key: 'name', width: 24 },
            { header: 'ID', key: 'empId', width: 16, value: (r) => r.empId || '' },
            { header: 'Uniform Type', key: 'uniformTypes', width: 42 },
            { header: 'Size', key: 'sizes', width: 22 },
            { header: 'Count', key: 'counts', width: 18 },
          ],
          rows: currentRows,
        });
      } else if (activeTab === 'sizeRegister') {
        await exportReportToExcel({
          title: `${state.settings.appName} — Uniform Size Register`,
          subtitle,
          sheetName: 'Size Register',
          filename: `Uniform_Size_Register_${stamp}.xlsx`,
          primaryHex: state.settings.primaryColor,
          columns: [
            { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
            { header: 'Name', key: 'name', width: 24 },
            { header: 'ID', key: 'empId', width: 16, value: (r) => r.empId || '' },
            { header: 'Category', key: 'categoryName', width: 18 },
            { header: 'Uniform Type', key: 'uniformTypes', width: 42 },
            { header: 'Size', key: 'sizes', width: 24 },
          ],
          rows: currentRows,
        });
      } else if (activeTab === 'issue') {
        await exportReportToExcel({
          title: `${state.settings.appName} — Issue Report`,
          subtitle,
          sheetName: 'Issue Report',
          filename: `Issue_Report_${stamp}.xlsx`,
          primaryHex: state.settings.primaryColor,
          columns: [
            { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
            { header: 'Issue Reference', key: 'refNo', width: 18 },
            { header: 'ID', key: 'employeeId', width: 15, value: (r) => r.employeeId || '' },
            { header: 'Name', key: 'employeeName', width: 22 },
            { header: 'Category', key: 'categoryName', width: 16 },
            { header: 'Common Item', key: 'commonItemName', width: 16 },
            { header: 'Uniform Type', key: 'uniformName', width: 24 },
            { header: 'Size', key: 'sizeLabel', align: 'center', width: 11 },
            { header: 'Quantity', key: 'quantity', align: 'right', width: 11, numFmt: '#,##0' },
            { header: 'Issue Date', key: 'issueDate', width: 14 },
            { header: 'Issued By', key: 'issuedBy', width: 18 },
          ],
          rows: currentRows,
          totalsRow: { sno: 'TOTAL', quantity: currentRows.reduce((s, r) => s + r.quantity, 0) },
        });
      } else if (activeTab === 'stock') {
        await exportReportToExcel({
          title: `${state.settings.appName} — Stock Report`,
          subtitle,
          sheetName: 'Stock Report',
          filename: `Stock_Report_${stamp}.xlsx`,
          primaryHex: state.settings.primaryColor,
          columns: [
            { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
            { header: 'Common Item', key: 'commonItemName', width: 16 },
            { header: 'Uniform Type', key: 'uniformTypeName', width: 24 },
            { header: 'Size', key: 'sizeLabel', align: 'center', width: 11 },
            { header: 'Opening Stock', key: 'openingStock', align: 'right', width: 14, numFmt: '#,##0' },
            { header: 'Arrived Quantity', key: 'arrivedStock', align: 'right', width: 16, numFmt: '#,##0' },
            { header: 'Issued Quantity', key: 'issuedStock', align: 'right', width: 15, numFmt: '#,##0' },
            { header: 'Available Stock', key: 'availableStock', align: 'right', width: 15, numFmt: '#,##0' },
            { header: 'Minimum Stock', key: 'minStock', align: 'right', width: 14, numFmt: '#,##0' },
          ],
          rows: currentRows,
          totalsRow: {
            sno: 'TOTAL',
            openingStock: currentRows.reduce((s, r) => s + r.openingStock, 0),
            arrivedStock: currentRows.reduce((s, r) => s + r.arrivedStock, 0),
            issuedStock: currentRows.reduce((s, r) => s + r.issuedStock, 0),
            availableStock: currentRows.reduce((s, r) => s + r.availableStock, 0),
          },
        });
      } else {
        await exportReportToExcel({
          title: `${state.settings.appName} — Arrived Stock Report`,
          subtitle,
          sheetName: 'Arrived Stock',
          filename: `Arrived_Stock_Report_${stamp}.xlsx`,
          primaryHex: state.settings.primaryColor,
          columns: [
            { header: 'S.No', key: 'sno', align: 'center', width: 8, value: (_, i) => i + 1 },
            { header: 'Arrival Reference', key: 'refNo', width: 18 },
            { header: 'Common Item', key: 'commonItemName', width: 16 },
            { header: 'Uniform Type', key: 'uniformName', width: 24 },
            { header: 'Size', key: 'sizeLabel', align: 'center', width: 11 },
            { header: 'Quantity', key: 'quantity', align: 'right', width: 12, numFmt: '#,##0' },
            { header: 'Arrival Date', key: 'date', width: 14 },
            { header: 'Received By', key: 'receivedBy', width: 18 },
            { header: 'Remarks', key: 'remarks', width: 28 },
          ],
          rows: currentRows,
          totalsRow: { sno: 'TOTAL', quantity: currentRows.reduce((s, r) => s + r.quantity, 0) },
        });
      }
      notify('Filtered report exported to Excel');
    } catch (err) {
      console.error(err);
      notify('Excel export failed', 'error');
    } finally {
      setExporting(false);
    }
  };

  if (!canView) return <AccessDenied moduleName="Reports" />;

  return (
    <div className="space-y-5">
      {/* Tabs & Export Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="surface-card p-1 overflow-x-auto max-w-full">
          <div className="inline-flex items-center gap-1 min-w-max">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setPage(1);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-[#231e38]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={resetFilters} className="btn-secondary !py-2 !text-xs">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          {canExport && (
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting || currentRows.length === 0}
              className="btn-primary !py-2 !text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              {exporting ? 'Exporting...' : `${exportButtonLabel} (${currentRows.length})`}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card p-4">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${activeTab === 'stock' ? 'lg:grid-cols-2' : 'lg:grid-cols-5'} gap-3`}>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, uniform, size..."
              className="input-base pl-9 !py-1.5 !text-xs"
            />
          </div>
          {activeTab !== 'stock' && activeTab !== 'arrival' && (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="input-base !py-1.5 !text-xs"
            >
              <option value="All">All Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          <select
            value={uniformFilter}
            onChange={(e) => {
              setUniformFilter(e.target.value);
              setPage(1);
            }}
            className="input-base !py-1.5 !text-xs"
          >
            <option value="All">All Uniform Types</option>
            {state.uniformTypes.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          {activeTab !== 'stock' && (
            <>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="input-base !py-1.5 !text-xs"
                title="From Date"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="input-base !py-1.5 !text-xs"
                title="To Date"
              />
            </>
          )}
        </div>
      </div>

      {/* Report Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'consolidated' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-left">Size</th>
                  <th className="px-4 py-3 text-left">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedRows.length ? (
                  pagedRows.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(r.date)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{r.name}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {r.empId ? r.empId : <Badge variant="warning">Pending</Badge>}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{r.uniformTypes}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.sizes}</td>
                      <td className="px-4 py-3 font-bold text-brand-700 dark:text-brand-300">{r.counts}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={7}><EmptyState icon={ListChecks} title="No matching issued records" description="Adjust filters to view consolidated issue list." /></td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'sizeRegister' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-left">Size</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedRows.length ? (
                  pagedRows.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{r.name}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {r.empId ? r.empId : <span className="text-slate-400 italic">Pending</span>}
                      </td>
                      <td className="px-4 py-3"><Badge variant="brand">{r.categoryName}</Badge></td>
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{r.uniformTypes}</td>
                      <td className="px-4 py-3 font-semibold text-brand-700 dark:text-brand-300">{r.sizes}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6}><EmptyState icon={Ruler} title="No size register records" description="Adjust filters to view uniform size register." /></td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'issue' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Ref No</th>
                  <th className="px-4 py-3 text-left">ID</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Category</th>
                  <th className="px-4 py-3 text-left">Common Item</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-center">Size</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Issued By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedRows.length ? (
                  pagedRows.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-brand-700 dark:text-brand-300 whitespace-nowrap">{r.refNo}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{r.employeeId || <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">{r.employeeName}</td>
                      <td className="px-4 py-3"><Badge variant="brand">{r.categoryName}</Badge></td>
                      <td className="px-4 py-3 text-slate-500">{r.commonItemName}</td>
                      <td className="px-4 py-3">{r.uniformName}</td>
                      <td className="px-4 py-3 text-center"><Badge>{r.sizeLabel}</Badge></td>
                      <td className="px-4 py-3 text-right font-bold">{r.quantity}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(r.issueDate)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{r.issuedBy}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={11}><EmptyState icon={FileSpreadsheet} title="No matching issue records" description="Adjust filters to view issue report rows." /></td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'stock' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Common Item</th>
                  <th className="px-4 py-3 text-left">Uniform Type</th>
                  <th className="px-4 py-3 text-center">Size</th>
                  <th className="px-4 py-3 text-right">Opening Stock</th>
                  <th className="px-4 py-3 text-right">Arrived</th>
                  <th className="px-4 py-3 text-right">Issued</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Min Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
                {pagedRows.length ? (
                  pagedRows.map((r, idx) => (
                    <tr key={r.key} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3"><Badge variant="brand">{r.commonItemName}</Badge></td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.uniformTypeName}</td>
                      <td className="px-4 py-3 text-center"><Badge>{r.sizeLabel}</Badge></td>
                      <td className="px-4 py-3 text-right">{r.openingStock}</td>
                      <td className="px-4 py-3 text-right text-emerald-700 dark:text-emerald-400 font-medium">{r.arrivedStock}</td>
                      <td className="px-4 py-3 text-right text-sky-700 dark:text-sky-400 font-medium">{r.issuedStock}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${r.isLowStock ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                          {r.availableStock}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500">{r.minStock}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={9}><EmptyState icon={Boxes} title="No matching stock records" description="Adjust filters to view stock report rows." /></td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'arrival' && (
            <table className="w-full text-xs">
              <thead className="table-header">
                <tr>
                  <th className="px-4 py-3 text-center w-14">S.No</th>
                  <th className="px-4 py-3 text-left">Arrival Ref</th>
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
                {pagedRows.length ? (
                  pagedRows.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                      <td className="px-4 py-3 text-center text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">{r.refNo}</td>
                      <td className="px-4 py-3"><Badge variant="brand">{r.commonItemName}</Badge></td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{r.uniformName}</td>
                      <td className="px-4 py-3 text-center"><Badge>{r.sizeLabel}</Badge></td>
                      <td className="px-4 py-3 text-right font-bold">{r.quantity}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDate(r.date)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{r.receivedBy}</td>
                      <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{r.remarks}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={9}><EmptyState icon={Truck} title="No matching stock arrivals" description="Adjust filters to view arrived stock rows." /></td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={currentRows.length}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}
