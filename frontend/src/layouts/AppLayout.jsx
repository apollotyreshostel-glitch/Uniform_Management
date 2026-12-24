import React, { useState, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  LayoutGrid,
  ClipboardList,
  FileSpreadsheet,
  Boxes,
  Calculator,
  StickyNote,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Bell,
  Menu,
  X,
  Shirt,
  ChevronDown,
  AlertTriangle,
  Clock,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isOverdue } from '../utils/formatters';

const NAV_ITEMS = [
  { key: 'dashboard', path: '/', icon: LayoutDashboard, fallback: 'Dashboard' },
  { key: 'uniformDashboard', path: '/uniform-dashboard', icon: LayoutGrid, fallback: 'Uniform Dashboard' },
  { key: 'issue', path: '/issue', icon: ClipboardList, fallback: 'Issue' },
  { key: 'reports', path: '/reports', icon: FileSpreadsheet, fallback: 'Reports' },
  { key: 'stock', path: '/stock', icon: Boxes, fallback: 'Stock' },
  { key: 'plans', path: '/plans', icon: Calculator, fallback: 'Plans & Budget' },
  { key: 'notes', path: '/notes', icon: StickyNote, fallback: 'Notes' },
  { key: 'admin', path: '/admin', icon: ShieldCheck, fallback: 'Admin Panel' },
];

export function AppLayout({ children }) {
  const {
    state,
    activeUser,
    activeRole,
    can,
    inventoryLedger,
    toggleDarkMode,
    toggleSidebar,
    switchActiveUser,
    logout,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();

  const { settings } = state;
  const collapsed = Boolean(settings.sidebarCollapsed);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => can(item.key, 'view')),
    [can]
  );

  const lowStockCount = useMemo(
    () => inventoryLedger.filter((r) => r.isLowStock).length,
    [inventoryLedger]
  );
  const overdueNotesCount = useMemo(
    () => state.notes.filter((n) => isOverdue(n.dueDate, n.status)).length,
    [state.notes]
  );
  const totalAlerts = lowStockCount + overdueNotesCount;

  const currentNav = NAV_ITEMS.find((n) =>
    n.path === '/' ? location.pathname === '/' : location.pathname.startsWith(n.path)
  );
  const pageTitle = currentNav
    ? settings.labels?.[currentNav.key] || currentNav.fallback
    : settings.appName;

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div className={`h-16 flex items-center gap-3 px-4 border-b border-slate-100 dark:border-[#241f38] ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}>
        {settings.logoUrl ? (
          <img
            src={settings.logoUrl}
            alt="Logo"
            className="w-9 h-9 rounded-xl object-contain shrink-0 border border-slate-200 dark:border-[#322c4a] bg-white"
          />
        ) : (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Shirt className="w-5 h-5" />
          </div>
        )}
        {(!collapsed || isMobile) && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              {settings.appName}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
              {settings.appSubtitle}
            </p>
          </div>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#25203b]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav className={`flex-1 overflow-y-auto px-3 ${settings.sidebarCompact ? 'py-2.5 space-y-0.5' : 'py-4 space-y-1'}`}>
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const label = settings.labels?.[item.key] || item.fallback;
          return (
            <NavLink
              key={item.key}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl font-medium transition-all duration-150 ${
                  settings.sidebarCompact ? 'py-2 text-[13px]' : 'py-2.5 text-sm'
                } ${collapsed && !isMobile ? 'justify-center px-2' : 'px-3.5'} ${
                  isActive
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-[#231e38] hover:text-brand-800 dark:hover:text-brand-200'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
              {(!collapsed || isMobile) && item.key === 'stock' && lowStockCount > 0 && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300">
                  {lowStockCount}
                </span>
              )}
              {(!collapsed || isMobile) && item.key === 'notes' && overdueNotesCount > 0 && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                  {overdueNotesCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom collapse toggle (desktop — icon only) */}
      {!isMobile && (
        <div className="p-3 border-t border-slate-100 dark:border-[#241f38] flex justify-center">
          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#231e38] hover:text-brand-700 dark:hover:text-brand-300 transition"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f7f6fb] dark:bg-[#0e0c18]">
      {/* Desktop fixed sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-white dark:bg-[#141122] border-r border-slate-200/80 dark:border-[#241f38] transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-[#141122] h-full shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/85 dark:bg-[#141122]/85 backdrop-blur-md border-b border-slate-200/70 dark:border-[#241f38] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#231e38]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Dark/Light toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              title={settings.darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl border border-slate-200/80 dark:border-[#2e2948] bg-white dark:bg-[#1b172e] text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-[#25203b] hover:text-brand-700 transition"
            >
              {settings.darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200/80 dark:border-[#2e2948] bg-white dark:bg-[#1b172e] text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-[#25203b] hover:text-brand-700 transition"
                aria-label="Alerts"
              >
                <Bell className="w-4 h-4" />
                {totalAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalAlerts > 9 ? '9+' : totalAlerts}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-72 z-20 rounded-2xl bg-white dark:bg-[#19152a] border border-slate-200 dark:border-[#2e2948] shadow-xl p-3">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100 px-2 pb-2 border-b border-slate-100 dark:border-[#28233e]">
                      Store Alerts ({totalAlerts})
                    </p>
                    <div className="mt-2 space-y-1.5 text-xs">
                      <NavLink
                        to="/stock"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#241f3b] transition"
                      >
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                        <span className="text-slate-700 dark:text-slate-200">
                          <strong>{lowStockCount}</strong> SKU(s) at or below minimum stock
                        </span>
                      </NavLink>
                      <NavLink
                        to="/notes"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#241f3b] transition"
                      >
                        <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="text-slate-700 dark:text-slate-200">
                          <strong>{overdueNotesCount}</strong> overdue task(s) in Notes
                        </span>
                      </NavLink>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Active user / Role switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-[#2e2948] bg-white dark:bg-[#1b172e] hover:border-brand-300 dark:hover:border-brand-700/60 transition"
              >
                <div className="w-7 h-7 rounded-lg bg-brand-100 dark:bg-brand-900/50 text-brand-800 dark:text-brand-200 text-xs font-bold flex items-center justify-center">
                  {activeUser.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {activeUser.name}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {activeRole?.name || 'User'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-64 z-20 rounded-2xl bg-white dark:bg-[#19152a] border border-slate-200 dark:border-[#2e2948] shadow-xl p-2">
                    <div className="px-2.5 pt-1.5 pb-2 border-b border-slate-100 dark:border-[#28233e] mb-1.5">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{activeUser.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">@{activeUser.username || activeUser.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                    {state.users.filter((u) => u.active).length > 1 && (
                      <>
                        <p className="px-2.5 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-t border-slate-100 dark:border-[#28233e] mt-1.5">
                          Quick Switch User
                        </p>
                        <div className="space-y-0.5 max-h-48 overflow-y-auto">
                          {state.users
                            .filter((u) => u.active)
                            .map((u) => {
                              const role = state.roles.find((r) => r.id === u.roleId);
                              const selected = u.id === activeUser.id;
                              return (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() => {
                                    switchActiveUser(u.id);
                                    setUserMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition ${
                                    selected
                                      ? 'bg-brand-50 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 font-semibold'
                                      : 'hover:bg-slate-50 dark:hover:bg-[#241f3b] text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate">{u.name}</p>
                                    <p className="text-[10px] text-slate-400 truncate">
                                      {role?.name}
                                    </p>
                                  </div>
                                  {selected && <UserCheck className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              );
                            })}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
