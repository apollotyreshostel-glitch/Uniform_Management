import React, { useState, useMemo } from 'react';
import { Search, Activity } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Pagination, EmptyState } from '../ui/Primitives';
import { formatDateTime } from '../../utils/formatters';

export function ActivityLogsTab() {
  const { state } = useApp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const modules = useMemo(() => {
    const set = new Set(state.activityLogs.map((l) => l.module));
    return ['All', ...Array.from(set)];
  }, [state.activityLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.activityLogs.filter((l) => {
      if (moduleFilter !== 'All' && l.module !== moduleFilter) return false;
      if (q && !`${l.user} ${l.action} ${l.module} ${l.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.activityLogs, search, moduleFilter]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="surface-card overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-[#26213c] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-brand-600" /> System Activity Audit Logs
          </h3>
          <p className="text-xs text-slate-500">Tracks user, role, category, uniform, stock, issue, and theme changes.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search logs..."
              className="input-base pl-9 !py-1.5 !text-xs w-52"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="input-base !w-auto !py-1.5 !text-xs"
          >
            {modules.map((m) => (
              <option key={m} value={m}>{m === 'All' ? 'All Modules' : m}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="table-header">
            <tr>
              <th className="px-4 py-3 text-left">Date / Time</th>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Module</th>
              <th className="px-4 py-3 text-left">Action</th>
              <th className="px-4 py-3 text-left">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#26213c]">
            {paged.length ? (
              paged.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1e1a30]/50">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(log.timestamp)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">{log.user}</td>
                  <td className="px-4 py-3"><Badge variant="brand">{log.module}</Badge></td>
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{log.action}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{log.description}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <EmptyState icon={Activity} title="No audit logs found" description="Actions taken across modules will be tracked automatically." />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n);
          setPage(1);
        }}
      />
    </div>
  );
}
