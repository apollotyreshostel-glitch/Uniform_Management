// Clean initial state — NO dummy data.
// Only a single Super Admin role & user are seeded so you can configure everything fresh.

function allPerms(val = true) {
  return { view: val, create: val, edit: val, delete: val, export: val };
}

export function createSeedData() {
  const roles = [
    {
      id: 'role_super_admin',
      name: 'Super Admin',
      description: 'Full unrestricted access across all modules and system settings',
      system: true,
      permissions: {
        dashboard: allPerms(true),
        uniformDashboard: allPerms(true),
        issue: allPerms(true),
        reports: allPerms(true),
        stock: allPerms(true),
        plans: allPerms(true),
        notes: allPerms(true),
        admin: allPerms(true),
      },
    },
  ];

  const users = [
    {
      id: 'usr_superadmin',
      name: 'Super Admin',
      username: 'superadmin',
      email: 'superadmin@uniformvault.local',
      password: 'superadmin123',
      roleId: 'role_super_admin',
      department: 'Administration',
      active: true,
      lastLogin: null,
    },
  ];

  const settings = {
    siteName: 'UniformVault — Store Management System',
    appName: 'UniformVault',
    appSubtitle: 'Store Management System',
    logoUrl: null,
    appIconUrl: null,
    faviconUrl: null,
    primaryColor: '#7c3aed',
    secondaryColor: '#a78bfa',
    themePreset: 'violet',
    darkMode: false,
    sidebarCollapsed: false,
    sidebarCompact: false,
    currencySymbol: '₹',
    labels: {
      dashboard: 'Dashboard',
      uniformDashboard: 'Uniform Dashboard',
      issue: 'Issue',
      reports: 'Reports',
      stock: 'Stock',
      plans: 'Plans & Budget',
      notes: 'Notes',
      admin: 'Admin Panel',
    },
  };

  return {
    version: 3,
    activeUserId: 'usr_superadmin',
    settings,
    roles,
    users,
    categories: [],
    sizes: [],
    commonItems: [],
    uniformTypes: [],
    categoryUniformMap: {},
    stockOpening: [],
    stockArrivals: [],
    manualStockEdits: [],
    issues: [],
    planningScenarios: [],
    notes: [],
    activityLogs: [],
  };
}
