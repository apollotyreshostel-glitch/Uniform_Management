import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { loadState, saveState, resetStateToSeed } from '../services/storageService';
import { apiService, IS_API_CONFIGURED } from '../services/apiService';
import {
  computeInventoryLedger,
  hasPermission,
  normalizeCategoryAssignments,
  stockSkuKey,
} from '../utils/inventory';
import { applyThemeColors } from '../utils/theme';
import { applyBranding } from '../utils/branding';
import { generateId, generateRefNo, todayISO } from '../utils/formatters';

const SESSION_KEY = 'usms_session_user_id';
const TOKEN_KEY = 'usms_auth_token';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(() => loadState());
  const [toasts, setToasts] = useState([]);
  const [dbStatus, setDbStatus] = useState(IS_API_CONFIGURED ? 'connecting' : 'local');
  const [sessionUserId, setSessionUserId] = useState(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const hydratedFromApiRef = useRef(false);
  const skipNextSyncRef = useRef(false);
  const syncTimerRef = useRef(null);

  // Capture Chrome PWA install prompt so users can install the app directly
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const onInstalled = () => {
      setInstallPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const installApp = useCallback(async () => {
    if (!installPromptEvent) return false;
    installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice;
    if (choice?.outcome === 'accepted') {
      setInstallPromptEvent(null);
      return true;
    }
    return false;
  }, [installPromptEvent]);

  // Hydrate from MongoDB backend on startup when VITE_API_BASE_URL is configured
  useEffect(() => {
    if (!IS_API_CONFIGURED) return;
    let cancelled = false;
    apiService
      .bootstrap()
      .then((res) => {
        if (cancelled) return;
        if (res?.data && Array.isArray(res.data.users) && res.data.users.length > 0) {
          skipNextSyncRef.current = true;
          hydratedFromApiRef.current = true;
          setState((prev) => ({
            ...prev,
            ...res.data,
            settings: res.data.settings
              ? { ...prev.settings, ...res.data.settings }
              : prev.settings,
          }));
          setDbStatus('connected');
        } else {
          hydratedFromApiRef.current = true;
          setDbStatus('connected');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDbStatus('local');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage immediately & debounce-sync to MongoDB when connected
  useEffect(() => {
    saveState(state);
    if (!IS_API_CONFIGURED || !hydratedFromApiRef.current) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      apiService.syncState(state).catch((err) => {
        console.warn('[Sync] Backend sync failed, kept locally:', err.message);
      });
    }, 600);
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [state]);

  // Apply dynamic theme colors, dark mode, site name, favicon, app icon & PWA manifest globally
  useEffect(() => {
    const { primaryColor, secondaryColor, darkMode } = state.settings;
    applyThemeColors(primaryColor, secondaryColor);
    const html = document.documentElement;
    if (darkMode) html.classList.add('dark');
    else html.classList.remove('dark');
    applyBranding(state.settings);
  }, [state.settings]);

  const notify = useCallback((message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isAuthenticated = Boolean(
    sessionUserId && state.users.some((u) => u.id === sessionUserId && u.active !== false)
  );

  const activeUser = useMemo(() => {
    return (
      state.users.find((u) => u.id === sessionUserId) ||
      state.users.find((u) => u.id === state.activeUserId) ||
      state.users[0] || { id: 'usr_superadmin', name: 'Super Admin', username: 'superadmin', roleId: 'role_super_admin' }
    );
  }, [state.users, sessionUserId, state.activeUserId]);

  const login = useCallback(
    async (identifier, password) => {
      const cleanId = String(identifier || '').trim().toLowerCase();
      if (!cleanId || !password) {
        return { ok: false, error: 'Please enter username/email and password.' };
      }

      // Try backend bcrypt/JWT login first when API is connected
      if (IS_API_CONFIGURED && hydratedFromApiRef.current) {
        try {
          const res = await apiService.login({ username: cleanId, email: cleanId, password });
          if (res?.token && res?.user) {
            try {
              window.localStorage.setItem(TOKEN_KEY, res.token);
              window.localStorage.setItem(SESSION_KEY, res.user.id);
            } catch {
              // ignore storage errors
            }
            setSessionUserId(res.user.id);
            setState((prev) => ({
              ...prev,
              activeUserId: res.user.id,
              users: prev.users.map((u) =>
                u.id === res.user.id ? { ...u, lastLogin: new Date().toISOString() } : u
              ),
              activityLogs: withLog(prev, 'Login', 'Auth', `${res.user.name} signed in`),
            }));
            notify(`Welcome back, ${res.user.name}`);
            return { ok: true, user: res.user };
          }
        } catch (err) {
          // If backend returned an explicit auth failure, surface it directly
          if (/invalid|inactive|required/i.test(err.message || '')) {
            return { ok: false, error: err.message };
          }
          // Otherwise fall through to local credential check when offline
        }
      }

      const match = state.users.find(
        (u) =>
          (u.username?.toLowerCase() === cleanId || u.email?.toLowerCase() === cleanId) &&
          u.password === password
      );
      if (!match) {
        return { ok: false, error: 'Invalid username/email or password.' };
      }
      if (match.active === false) {
        return { ok: false, error: 'This account has been deactivated. Contact Super Admin.' };
      }

      try {
        window.localStorage.setItem(SESSION_KEY, match.id);
      } catch {
        // ignore storage errors
      }
      setSessionUserId(match.id);
      setState((prev) => ({
        ...prev,
        activeUserId: match.id,
        users: prev.users.map((u) =>
          u.id === match.id ? { ...u, lastLogin: new Date().toISOString() } : u
        ),
        activityLogs: withLog(prev, 'Login', 'Auth', `${match.name} signed in`),
      }));
      notify(`Welcome back, ${match.name}`);
      return { ok: true, user: match };
    },
    [state.users, notify]
  );

  const logout = useCallback(() => {
    const departing = state.users.find((u) => u.id === sessionUserId)?.name || 'User';
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
    setSessionUserId('');
    setState((prev) => ({
      ...prev,
      activityLogs: withLog(prev, 'Logout', 'Auth', `${departing} signed out`),
    }));
    notify('You have been logged out', 'info');
  }, [state.users, sessionUserId, notify]);

  const activeRole = useMemo(() => {
    return state.roles.find((r) => r.id === activeUser.roleId) || state.roles[0];
  }, [state.roles, activeUser]);

  const can = useCallback(
    (moduleKey, action = 'view') => hasPermission(activeUser, state.roles, moduleKey, action),
    [activeUser, state.roles]
  );

  // Live computed global inventory ledger keyed by (uniformTypeId, sizeId)
  const inventoryLedger = useMemo(() => computeInventoryLedger(state), [state]);

  const ledgerMap = useMemo(() => {
    const map = new Map();
    inventoryLedger.forEach((row) => map.set(row.key, row));
    return map;
  }, [inventoryLedger]);

  // Fast lookup maps
  const categoryMap = useMemo(() => Object.fromEntries(state.categories.map((c) => [c.id, c])), [state.categories]);
  const commonItemMap = useMemo(() => Object.fromEntries(state.commonItems.map((c) => [c.id, c])), [state.commonItems]);
  const uniformMap = useMemo(() => Object.fromEntries(state.uniformTypes.map((u) => [u.id, u])), [state.uniformTypes]);
  const sizeMap = useMemo(() => Object.fromEntries(state.sizes.map((s) => [s.id, s])), [state.sizes]);
  const userMap = useMemo(() => Object.fromEntries(state.users.map((u) => [u.id, u])), [state.users]);
  const roleMap = useMemo(() => Object.fromEntries(state.roles.map((r) => [r.id, r])), [state.roles]);

  // Audit log helper
  const withLog = (prev, action, module, description) => {
    const actor = prev.users.find((u) => u.id === prev.activeUserId)?.name || 'System User';
    const entry = {
      id: generateId('act'),
      user: actor,
      action,
      module,
      timestamp: new Date().toISOString(),
      description,
    };
    return [entry, ...(prev.activityLogs || [])].slice(0, 250);
  };

  // Hierarchy lookup helpers
  const getCategoryAssignments = useCallback(
    (categoryId) => {
      const normalized = normalizeCategoryAssignments(state.categoryUniformMap[categoryId]);
      return normalized
        .map((entry) => {
          const uni = uniformMap[entry.uniformTypeId];
          if (!uni || uni.active === false) return null;
          return {
            uniformTypeId: uni.id,
            qtyPerPerson: entry.qtyPerPerson,
            uniformType: uni,
            commonItem: commonItemMap[uni.commonItemId] || null,
          };
        })
        .filter(Boolean);
    },
    [state.categoryUniformMap, uniformMap, commonItemMap]
  );

  const getUniformTypesForCommonItem = useCallback(
    (commonItemId) =>
      state.uniformTypes.filter((u) => u.commonItemId === commonItemId && u.active !== false),
    [state.uniformTypes]
  );

  const getSizesForUniform = useCallback(
    (uniformTypeId) => {
      const uni = uniformMap[uniformTypeId];
      if (!uni) return [];
      return (uni.sizeIds || [])
        .map((id) => sizeMap[id])
        .filter(Boolean)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
    },
    [uniformMap, sizeMap]
  );

  const getAvailableStock = useCallback(
    (uniformTypeId, sizeId) => {
      if (!uniformTypeId || !sizeId) return 0;
      return ledgerMap.get(stockSkuKey(uniformTypeId, sizeId))?.availableStock ?? 0;
    },
    [ledgerMap]
  );

  // ---------------- SETTINGS / APPEARANCE ----------------
  const updateSettings = useCallback((patch, logDescription = null) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        labels: patch.labels
          ? { ...prev.settings.labels, ...patch.labels }
          : prev.settings.labels,
      },
      activityLogs: logDescription
        ? withLog(prev, 'Theme Updated', 'Admin Panel', logDescription)
        : prev.activityLogs,
    }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, darkMode: !prev.settings.darkMode },
    }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, sidebarCollapsed: !prev.settings.sidebarCollapsed },
    }));
  }, []);

  const switchActiveUser = useCallback(
    (userId) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        return {
          ...prev,
          activeUserId: userId,
          activityLogs: withLog(prev, 'Switched User', 'System', `Active session switched to ${target.name}`),
        };
      });
      const targetUser = state.users.find((u) => u.id === userId);
      if (targetUser) notify(`Switched active user to ${targetUser.name}`, 'info');
    },
    [state.users, notify]
  );

  // ---------------- ISSUE MODULE ----------------
  const createIssue = useCallback(
    ({ employeeId = '', employeeName, categoryId, issueDate, remarks = '', items = [] }) => {
      const cleanName = (employeeName || '').trim();
      const cleanId = (employeeId || '').trim();

      if (!cleanName) {
        const errorMsg = 'Name is mandatory.';
        notify(errorMsg, 'error');
        return { ok: false, error: errorMsg };
      }
      if (!items.length) {
        const errorMsg = 'Select at least one uniform item to issue.';
        notify(errorMsg, 'error');
        return { ok: false, error: errorMsg };
      }

      const ledger = computeInventoryLedger(state);
      const lMap = new Map(ledger.map((r) => [r.key, r]));

      // Aggregate requested quantity per (uniformTypeId, sizeId) across regular + special rows
      const totalsBySku = new Map();
      for (const item of items) {
        const key = stockSkuKey(item.uniformTypeId, item.sizeId);
        totalsBySku.set(key, (totalsBySku.get(key) || 0) + Number(item.quantity));
      }

      for (const [key, reqQty] of totalsBySku.entries()) {
        const row = lMap.get(key);
        const avail = row ? row.availableStock : 0;
        if (reqQty > avail) {
          const errorMsg = `Insufficient stock for ${row?.uniformTypeName || 'item'} (Size ${row?.sizeLabel || ''}). Available: ${avail}, Requested: ${reqQty}.`;
          notify(errorMsg, 'error');
          return { ok: false, error: errorMsg };
        }
      }

      const uniById = Object.fromEntries(state.uniformTypes.map((u) => [u.id, u]));
      const catName = state.categories.find((c) => c.id === categoryId)?.name || 'Category';
      const actor = state.users.find((u) => u.id === state.activeUserId)?.name || 'Store Operator';
      const refNo = generateRefNo('ISS', state.issues.length);

      const createdIssue = {
        id: generateId('iss'),
        refNo,
        employeeId: cleanId,
        idStatus: cleanId ? 'ID Assigned' : 'Pending ID',
        employeeName: cleanName,
        categoryId,
        issueDate: issueDate || todayISO(),
        issuedBy: actor,
        remarks: remarks.trim(),
        items: items.map((i) => ({
          commonItemId: i.commonItemId || uniById[i.uniformTypeId]?.commonItemId || '',
          uniformTypeId: i.uniformTypeId,
          sizeId: i.sizeId,
          quantity: Number(i.quantity),
          isSpecial: Boolean(i.isSpecial),
        })),
      };

      const totalQty = createdIssue.items.reduce((s, i) => s + i.quantity, 0);
      const specialCount = createdIssue.items.filter((i) => i.isSpecial).length;

      setState((prev) => ({
        ...prev,
        issues: [createdIssue, ...prev.issues],
        activityLogs: withLog(
          prev,
          'Uniform Issued',
          'Issue',
          `Issued ${totalQty} pcs${specialCount ? ` (incl. ${specialCount} special)` : ''} (${refNo}) to ${cleanName}${cleanId ? ` (${cleanId})` : ' — Pending ID'} — ${catName}`
        ),
      }));

      notify(
        cleanId
          ? `Issue ${refNo} recorded & stock deducted`
          : `Issue ${refNo} saved under Pending ID list`
      );
      return { ok: true, issue: createdIssue };
    },
    [state, notify]
  );

  // Updates ID on an existing Pending ID issue record WITHOUT duplicating transactions
  const updateIssueEmployeeId = useCallback(
    (issueId, newEmployeeId) => {
      const cleanId = (newEmployeeId || '').trim();
      if (!cleanId) {
        notify('Please enter a valid Trainee / Employee ID.', 'error');
        return false;
      }
      setState((prev) => {
        const target = prev.issues.find((i) => i.id === issueId);
        if (!target) return prev;
        return {
          ...prev,
          issues: prev.issues.map((i) =>
            i.id === issueId
              ? {
                  ...i,
                  employeeId: cleanId,
                  idStatus: 'ID Assigned',
                  idAssignedAt: new Date().toISOString(),
                }
              : i
          ),
          activityLogs: withLog(
            prev,
            'ID Assigned',
            'Issue',
            `Assigned ID "${cleanId}" to ${target.employeeName} (${target.refNo})`
          ),
        };
      });
      notify(`ID "${cleanId}" assigned — status updated to ID Assigned`);
      return true;
    },
    [notify]
  );

  const deleteIssue = useCallback(
    (issueId) => {
      setState((prev) => {
        const target = prev.issues.find((i) => i.id === issueId);
        if (!target) return prev;
        return {
          ...prev,
          issues: prev.issues.filter((i) => i.id !== issueId),
          activityLogs: withLog(
            prev,
            'Issue Reversed',
            'Issue',
            `Deleted issue record ${target.refNo} (${target.employeeName}) and restored stock`
          ),
        };
      });
      notify('Issue record removed and stock restored', 'info');
    },
    [notify]
  );

  // ---------------- STOCK MODULE (Arrival + Manual Edit Only) ----------------
  const addStockArrival = useCallback(
    ({ commonItemId, uniformTypeId, sizeId, quantity, date, receivedBy, remarks = '' }) => {
      const qty = Number(quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        const errorMsg = 'Arrival quantity must be a positive number.';
        notify(errorMsg, 'error');
        return { ok: false, error: errorMsg };
      }
      if (!uniformTypeId || !sizeId) {
        const errorMsg = 'Please select Uniform Type and Size.';
        notify(errorMsg, 'error');
        return { ok: false, error: errorMsg };
      }

      const uni = state.uniformTypes.find((u) => u.id === uniformTypeId);
      const sizeLabel = state.sizes.find((s) => s.id === sizeId)?.label || '';
      const actor =
        (receivedBy || '').trim() ||
        state.users.find((u) => u.id === state.activeUserId)?.name ||
        'Store Manager';
      const refNo = generateRefNo('ARR', state.stockArrivals.length);

      const createdArrival = {
        id: generateId('arr'),
        refNo,
        commonItemId: commonItemId || uni?.commonItemId || '',
        uniformTypeId,
        sizeId,
        quantity: qty,
        date: date || todayISO(),
        receivedBy: actor,
        remarks: (remarks || '').trim(),
      };

      setState((prev) => ({
        ...prev,
        stockArrivals: [createdArrival, ...prev.stockArrivals],
        activityLogs: withLog(
          prev,
          'Stock Arrival',
          'Stock',
          `${refNo}: Received +${qty} pcs ${uni?.name || ''} (Size ${sizeLabel}) by ${actor}`
        ),
      }));

      notify(`Stock arrival ${refNo} added (+${qty})`);
      return { ok: true, arrival: createdArrival };
    },
    [state, notify]
  );

  // Manual Stock Edit: updates Available Stock & Min Stock cleanly WITHOUT polluting arrival history
  const editStockManual = useCallback(
    ({ uniformTypeId, sizeId, availableStock, minStock }) => {
      const targetAvail = Math.max(0, Math.floor(Number(availableStock) || 0));
      const targetMin = Math.max(0, Math.floor(Number(minStock) || 0));

      const ledger = computeInventoryLedger(state);
      const row = ledger.find(
        (r) => r.uniformTypeId === uniformTypeId && r.sizeId === sizeId
      );
      const arrived = row?.arrivedStock || 0;
      const issued = row?.issuedStock || 0;
      const prevAvail = row?.availableStock ?? 0;
      const prevMin = row?.minStock ?? 0;

      // Exact mathematical adjustment so Available = openingStock + arrived - issued === targetAvail
      const nextOpeningStock = targetAvail - arrived + issued;

      const actor =
        state.users.find((u) => u.id === state.activeUserId)?.name || 'Store Manager';
      const editEntry = {
        id: generateId('mse'),
        uniformTypeId,
        sizeId,
        previousAvailable: prevAvail,
        newAvailable: targetAvail,
        previousMinStock: prevMin,
        newMinStock: targetMin,
        editedBy: actor,
        editedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const openingList = [...(prev.stockOpening || [])];
        const idx = openingList.findIndex(
          (o) => o.uniformTypeId === uniformTypeId && o.sizeId === sizeId
        );
        if (idx >= 0) {
          openingList[idx] = {
            ...openingList[idx],
            openingStock: nextOpeningStock,
            minStockOverride: targetMin,
          };
        } else {
          openingList.push({
            uniformTypeId,
            sizeId,
            openingStock: nextOpeningStock,
            minStockOverride: targetMin,
          });
        }
        const uniName = prev.uniformTypes.find((u) => u.id === uniformTypeId)?.name || 'Item';
        const sizeLabel = prev.sizes.find((s) => s.id === sizeId)?.label || '';
        return {
          ...prev,
          stockOpening: openingList,
          manualStockEdits: [editEntry, ...(prev.manualStockEdits || [])].slice(0, 200),
          activityLogs: withLog(
            prev,
            'Manual Stock Edit',
            'Stock',
            `Edited ${uniName} (Size ${sizeLabel}): Available ${prevAvail} → ${targetAvail}, Min ${prevMin} → ${targetMin}`
          ),
        };
      });

      notify('Stock quantity and minimum level updated');
      return { ok: true };
    },
    [state, notify]
  );

  // ---------------- PLANS & BUDGET (Scenarios) ----------------
  const savePlanningScenario = useCallback(
    (scenario) => {
      const isEdit = Boolean(scenario.id);
      setState((prev) => {
        const now = todayISO();
        const saved = {
          ...scenario,
          id: scenario.id || generateId('plan'),
          createdAt: scenario.createdAt || now,
          updatedAt: now,
        };
        const list = isEdit
          ? (prev.planningScenarios || []).map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...(prev.planningScenarios || [])];
        return {
          ...prev,
          planningScenarios: list,
          activityLogs: withLog(
            prev,
            isEdit ? 'Plan Updated' : 'Plan Created',
            'Plans & Budget',
            `${isEdit ? 'Updated' : 'Created'} planning scenario "${saved.name}"`
          ),
        };
      });
      notify(isEdit ? 'Planning scenario updated' : 'Planning scenario saved');
    },
    [notify]
  );

  const deletePlanningScenario = useCallback(
    (scenarioId) => {
      setState((prev) => {
        const target = (prev.planningScenarios || []).find((p) => p.id === scenarioId);
        return {
          ...prev,
          planningScenarios: (prev.planningScenarios || []).filter((p) => p.id !== scenarioId),
          activityLogs: withLog(
            prev,
            'Plan Deleted',
            'Plans & Budget',
            `Deleted planning scenario "${target?.name || ''}"`
          ),
        };
      });
      notify('Planning scenario deleted', 'info');
    },
    [notify]
  );

  // ---------------- NOTES / TO-DO ----------------
  const saveNote = useCallback(
    (note) => {
      const isEdit = Boolean(note.id);
      setState((prev) => {
        const now = todayISO();
        const saved = {
          ...note,
          id: note.id || generateId('note'),
          status: note.status || 'Pending',
          createdAt: note.createdAt || now,
          updatedAt: now,
        };
        const notes = isEdit
          ? prev.notes.map((n) => (n.id === saved.id ? saved : n))
          : [saved, ...prev.notes];
        return {
          ...prev,
          notes,
          activityLogs: withLog(
            prev,
            isEdit ? 'Task Updated' : 'Task Created',
            'Notes',
            `${isEdit ? 'Updated' : 'Created'} task "${saved.title}" (${saved.priority})`
          ),
        };
      });
      notify(isEdit ? 'Task updated' : 'Task created');
    },
    [notify]
  );

  const toggleNoteStatus = useCallback((noteId) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              status: n.status === 'Completed' ? 'Pending' : 'Completed',
              updatedAt: todayISO(),
            }
          : n
      ),
    }));
  }, []);

  const deleteNote = useCallback(
    (noteId) => {
      setState((prev) => {
        const target = prev.notes.find((n) => n.id === noteId);
        return {
          ...prev,
          notes: prev.notes.filter((n) => n.id !== noteId),
          activityLogs: withLog(prev, 'Task Deleted', 'Notes', `Deleted task "${target?.title || ''}"`),
        };
      });
      notify('Task deleted', 'info');
    },
    [notify]
  );

  // ---------------- ADMIN: USERS ----------------
  const saveUser = useCallback(
    (user) => {
      const isEdit = Boolean(user.id);
      setState((prev) => {
        const saved = {
          ...user,
          id: user.id || generateId('usr'),
          active: user.active !== undefined ? user.active : true,
          password: user.password || 'Password@123',
          lastLogin: user.lastLogin || null,
        };
        const users = isEdit
          ? prev.users.map((u) => (u.id === saved.id ? saved : u))
          : [...prev.users, saved];
        return {
          ...prev,
          users,
          activityLogs: withLog(
            prev,
            isEdit ? 'User Updated' : 'User Created',
            'Admin Panel',
            `${isEdit ? 'Updated' : 'Created'} user ${saved.name} (${saved.email})`
          ),
        };
      });
      notify(isEdit ? 'User updated' : 'User created');
    },
    [notify]
  );

  const deleteUser = useCallback(
    (userId) => {
      if (userId === state.activeUserId) {
        notify('Cannot delete the currently active session user.', 'error');
        return;
      }
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        return {
          ...prev,
          users: prev.users.filter((u) => u.id !== userId),
          activityLogs: withLog(prev, 'User Deleted', 'Admin Panel', `Deleted user ${target?.name || ''}`),
        };
      });
      notify('User deleted', 'info');
    },
    [state.activeUserId, notify]
  );

  const resetUserPassword = useCallback(
    (userId, newPassword) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        return {
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, password: newPassword } : u)),
          activityLogs: withLog(prev, 'Password Reset', 'Admin Panel', `Reset password for ${target?.name || ''}`),
        };
      });
      notify('Password reset successfully');
    },
    [notify]
  );

  // ---------------- ADMIN: ROLES ----------------
  const saveRole = useCallback(
    (role) => {
      const isEdit = Boolean(role.id);
      setState((prev) => {
        const saved = {
          ...role,
          id: role.id || generateId('role'),
          system: role.system || false,
        };
        const roles = isEdit
          ? prev.roles.map((r) => (r.id === saved.id ? saved : r))
          : [...prev.roles, saved];
        return {
          ...prev,
          roles,
          activityLogs: withLog(
            prev,
            isEdit ? 'Role Updated' : 'Role Created',
            'Admin Panel',
            `${isEdit ? 'Updated permissions for' : 'Created'} role "${saved.name}"`
          ),
        };
      });
      notify(isEdit ? 'Role permissions updated' : 'Custom role created');
    },
    [notify]
  );

  const deleteRole = useCallback(
    (roleId) => {
      const assignedCount = state.users.filter((u) => u.roleId === roleId).length;
      if (assignedCount > 0) {
        notify(`Cannot delete role assigned to ${assignedCount} user(s).`, 'error');
        return;
      }
      setState((prev) => {
        const target = prev.roles.find((r) => r.id === roleId);
        return {
          ...prev,
          roles: prev.roles.filter((r) => r.id !== roleId),
          activityLogs: withLog(prev, 'Role Deleted', 'Admin Panel', `Deleted role "${target?.name || ''}"`),
        };
      });
      notify('Role deleted', 'info');
    },
    [state.users, notify]
  );

  // ---------------- ADMIN: CATEGORIES ----------------
  const saveCategory = useCallback(
    (cat) => {
      const isEdit = Boolean(cat.id);
      setState((prev) => {
        const saved = {
          ...cat,
          id: cat.id || generateId('cat'),
          active: cat.active !== undefined ? cat.active : true,
        };
        const categories = isEdit
          ? prev.categories.map((c) => (c.id === saved.id ? saved : c))
          : [...prev.categories, saved];
        const categoryUniformMap = isEdit
          ? prev.categoryUniformMap
          : { ...prev.categoryUniformMap, [saved.id]: [] };
        return {
          ...prev,
          categories,
          categoryUniformMap,
          activityLogs: withLog(
            prev,
            isEdit ? 'Category Updated' : 'Category Created',
            'Admin Panel',
            `${isEdit ? 'Updated' : 'Created'} category "${saved.name}"`
          ),
        };
      });
      notify(isEdit ? 'Category updated' : 'Category added');
    },
    [notify]
  );

  const deleteCategory = useCallback(
    (catId) => {
      setState((prev) => {
        const target = prev.categories.find((c) => c.id === catId);
        const nextMap = { ...prev.categoryUniformMap };
        delete nextMap[catId];
        return {
          ...prev,
          categories: prev.categories.filter((c) => c.id !== catId),
          categoryUniformMap: nextMap,
          activityLogs: withLog(prev, 'Category Deleted', 'Admin Panel', `Deleted category "${target?.name || ''}"`),
        };
      });
      notify('Category deleted', 'info');
    },
    [notify]
  );

  // ---------------- ADMIN: COMMON UNIFORM ITEMS ----------------
  const saveCommonItem = useCallback(
    (item) => {
      const isEdit = Boolean(item.id);
      setState((prev) => {
        const saved = {
          ...item,
          id: item.id || generateId('ci'),
          code: (item.code || item.name.slice(0, 3)).toUpperCase(),
          active: item.active !== undefined ? item.active : true,
        };
        const commonItems = isEdit
          ? prev.commonItems.map((c) => (c.id === saved.id ? saved : c))
          : [...prev.commonItems, saved];
        return {
          ...prev,
          commonItems,
          activityLogs: withLog(
            prev,
            isEdit ? 'Common Item Updated' : 'Common Item Created',
            'Admin Panel',
            `${isEdit ? 'Updated' : 'Created'} common uniform item "${saved.name}"`
          ),
        };
      });
      notify(isEdit ? 'Common item updated' : 'Common item created');
    },
    [notify]
  );

  const deleteCommonItem = useCallback(
    (commonItemId) => {
      const linked = state.uniformTypes.filter((u) => u.commonItemId === commonItemId).length;
      if (linked > 0) {
        notify(`Cannot delete common item with ${linked} linked uniform type(s). Delete or reassign them first.`, 'error');
        return;
      }
      setState((prev) => {
        const target = prev.commonItems.find((c) => c.id === commonItemId);
        return {
          ...prev,
          commonItems: prev.commonItems.filter((c) => c.id !== commonItemId),
          activityLogs: withLog(prev, 'Common Item Deleted', 'Admin Panel', `Deleted common item "${target?.name || ''}"`),
        };
      });
      notify('Common item deleted', 'info');
    },
    [state.uniformTypes, notify]
  );

  // ---------------- ADMIN: UNIFORM TYPES ----------------
  const saveUniformType = useCallback(
    (uni) => {
      const isEdit = Boolean(uni.id);
      setState((prev) => {
        const saved = {
          ...uni,
          id: uni.id || generateId('ut'),
          commonItemId: uni.commonItemId || prev.commonItems[0]?.id || '',
          purchasePrice: Number(uni.purchasePrice) || 0,
          minStock: Number(uni.minStock) || 0,
          sizeIds: uni.sizeIds || [],
          active: uni.active !== undefined ? uni.active : true,
        };
        const uniformTypes = isEdit
          ? prev.uniformTypes.map((u) => (u.id === saved.id ? saved : u))
          : [...prev.uniformTypes, saved];
        return {
          ...prev,
          uniformTypes,
          activityLogs: withLog(
            prev,
            isEdit ? 'Uniform Type Updated' : 'Uniform Type Created',
            'Admin Panel',
            `${isEdit ? 'Updated' : 'Created'} uniform type "${saved.name}" (₹${saved.purchasePrice}, Min: ${saved.minStock})`
          ),
        };
      });
      notify(isEdit ? 'Uniform type updated' : 'Uniform type added');
    },
    [notify]
  );

  const deleteUniformType = useCallback(
    (uniId) => {
      setState((prev) => {
        const target = prev.uniformTypes.find((u) => u.id === uniId);
        const nextMap = {};
        Object.entries(prev.categoryUniformMap).forEach(([catId, entries]) => {
          nextMap[catId] = normalizeCategoryAssignments(entries).filter(
            (e) => e.uniformTypeId !== uniId
          );
        });
        return {
          ...prev,
          uniformTypes: prev.uniformTypes.filter((u) => u.id !== uniId),
          categoryUniformMap: nextMap,
          activityLogs: withLog(prev, 'Uniform Type Deleted', 'Admin Panel', `Deleted uniform type "${target?.name || ''}"`),
        };
      });
      notify('Uniform type deleted', 'info');
    },
    [notify]
  );

  // ---------------- ADMIN: SIZES ----------------
  const saveSize = useCallback(
    (size) => {
      const isEdit = Boolean(size.id);
      setState((prev) => {
        const saved = {
          ...size,
          id: size.id || generateId('sz'),
          sortOrder: Number(size.sortOrder) || prev.sizes.length + 1,
        };
        const sizes = isEdit
          ? prev.sizes.map((s) => (s.id === saved.id ? saved : s))
          : [...prev.sizes, saved];
        return {
          ...prev,
          sizes,
          activityLogs: withLog(
            prev,
            isEdit ? 'Size Updated' : 'Size Created',
            'Admin Panel',
            `${isEdit ? 'Updated' : 'Created'} size "${saved.label}" (${saved.group})`
          ),
        };
      });
      notify(isEdit ? 'Size updated' : 'Size added');
    },
    [notify]
  );

  const deleteSize = useCallback(
    (sizeId) => {
      setState((prev) => {
        const target = prev.sizes.find((s) => s.id === sizeId);
        return {
          ...prev,
          sizes: prev.sizes.filter((s) => s.id !== sizeId),
          uniformTypes: prev.uniformTypes.map((u) => ({
            ...u,
            sizeIds: (u.sizeIds || []).filter((id) => id !== sizeId),
          })),
          activityLogs: withLog(prev, 'Size Deleted', 'Admin Panel', `Deleted size "${target?.label || ''}"`),
        };
      });
      notify('Size deleted', 'info');
    },
    [notify]
  );

  const updateUniformSizes = useCallback(
    (uniformTypeId, sizeIds) => {
      setState((prev) => {
        const uni = prev.uniformTypes.find((u) => u.id === uniformTypeId);
        return {
          ...prev,
          uniformTypes: prev.uniformTypes.map((u) =>
            u.id === uniformTypeId ? { ...u, sizeIds } : u
          ),
          activityLogs: withLog(
            prev,
            'Sizes Mapped',
            'Admin Panel',
            `Updated ${sizeIds.length} assigned size(s) for ${uni?.name || uniformTypeId}`
          ),
        };
      });
      notify('Uniform type sizes updated');
    },
    [notify]
  );

  // ---------------- ADMIN: CATEGORY → UNIFORM TYPE + QTY PER PERSON ----------------
  const toggleCategoryUniformType = useCallback((categoryId, uniformTypeId, qtyPerPerson = 1) => {
    setState((prev) => {
      const current = normalizeCategoryAssignments(prev.categoryUniformMap[categoryId]);
      const exists = current.some((e) => e.uniformTypeId === uniformTypeId);
      const next = exists
        ? current.filter((e) => e.uniformTypeId !== uniformTypeId)
        : [...current, { uniformTypeId, qtyPerPerson: Math.max(1, Number(qtyPerPerson) || 1) }];
      const catName = prev.categories.find((c) => c.id === categoryId)?.name || categoryId;
      const uniName = prev.uniformTypes.find((u) => u.id === uniformTypeId)?.name || uniformTypeId;
      return {
        ...prev,
        categoryUniformMap: {
          ...prev.categoryUniformMap,
          [categoryId]: next,
        },
        activityLogs: withLog(
          prev,
          'Category Mapping Updated',
          'Admin Panel',
          `${exists ? 'Removed' : 'Assigned'} "${uniName}" ${exists ? 'from' : 'to'} "${catName}"`
        ),
      };
    });
  }, []);

  const updateCategoryQtyPerPerson = useCallback((categoryId, uniformTypeId, qtyPerPerson) => {
    const qty = Math.max(1, Number(qtyPerPerson) || 1);
    setState((prev) => {
      const current = normalizeCategoryAssignments(prev.categoryUniformMap[categoryId]);
      const next = current.map((e) =>
        e.uniformTypeId === uniformTypeId ? { ...e, qtyPerPerson: qty } : e
      );
      return {
        ...prev,
        categoryUniformMap: {
          ...prev.categoryUniformMap,
          [categoryId]: next,
        },
      };
    });
  }, []);

  // ---------------- RESET DEMO DATA ----------------
  const resetDemoData = useCallback(async () => {
    if (IS_API_CONFIGURED && hydratedFromApiRef.current) {
      try {
        const res = await apiService.resetState();
        if (res?.data) {
          skipNextSyncRef.current = true;
          setState(res.data);
          notify('Database & demo data reset to defaults', 'info');
          return;
        }
      } catch (err) {
        console.warn('[Reset] Backend reset unavailable, resetting locally:', err.message);
      }
    }
    const fresh = resetStateToSeed();
    setState(fresh);
    notify('Demo data has been reset to defaults', 'info');
  }, [notify]);

  const value = {
    state,
    dbStatus,
    isAuthenticated,
    login,
    logout,
    canInstallApp: Boolean(installPromptEvent),
    installApp,
    activeUser,
    activeRole,
    can,
    inventoryLedger,
    ledgerMap,
    categoryMap,
    commonItemMap,
    uniformMap,
    sizeMap,
    userMap,
    roleMap,
    toasts,
    notify,
    dismissToast,
    getCategoryAssignments,
    getUniformTypesForCommonItem,
    getSizesForUniform,
    getAvailableStock,
    // Actions
    updateSettings,
    toggleDarkMode,
    toggleSidebar,
    switchActiveUser,
    createIssue,
    updateIssueEmployeeId,
    deleteIssue,
    addStockArrival,
    editStockManual,
    savePlanningScenario,
    deletePlanningScenario,
    saveNote,
    toggleNoteStatus,
    deleteNote,
    saveUser,
    deleteUser,
    resetUserPassword,
    saveRole,
    deleteRole,
    saveCategory,
    deleteCategory,
    saveCommonItem,
    deleteCommonItem,
    saveUniformType,
    deleteUniformType,
    saveSize,
    deleteSize,
    updateUniformSizes,
    toggleCategoryUniformType,
    updateCategoryQtyPerPerson,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
