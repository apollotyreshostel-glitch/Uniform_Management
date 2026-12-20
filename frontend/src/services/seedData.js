// Realistic v2 demo seed data using Common Uniform Item → Uniform Type → Size hierarchy

function monthsAgoISO(monthsAgo, day = 12) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.min(day, 28));
  return d.toISOString().slice(0, 10);
}

function daysFromTodayISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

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
    {
      id: 'role_store_manager',
      name: 'Store Manager',
      description: 'Manages inventory, issues, reports, plans, and notes without admin config',
      system: false,
      permissions: {
        dashboard: { view: true, create: false, edit: false, delete: false, export: true },
        uniformDashboard: { view: true, create: false, edit: false, delete: false, export: true },
        issue: { view: true, create: true, edit: true, delete: false, export: true },
        reports: { view: true, create: false, edit: false, delete: false, export: true },
        stock: { view: true, create: true, edit: true, delete: false, export: true },
        plans: { view: true, create: true, edit: true, delete: true, export: true },
        notes: { view: true, create: true, edit: true, delete: true, export: false },
        admin: { view: false, create: false, edit: false, delete: false, export: false },
      },
    },
    {
      id: 'role_issue_operator',
      name: 'Issue Operator',
      description: 'Issues uniforms to employees and manages daily notes',
      system: false,
      permissions: {
        dashboard: { view: true, create: false, edit: false, delete: false, export: false },
        uniformDashboard: { view: true, create: false, edit: false, delete: false, export: false },
        issue: { view: true, create: true, edit: true, delete: false, export: true },
        reports: { view: true, create: false, edit: false, delete: false, export: false },
        stock: { view: true, create: false, edit: false, delete: false, export: false },
        plans: { view: false, create: false, edit: false, delete: false, export: false },
        notes: { view: true, create: true, edit: true, delete: false, export: false },
        admin: { view: false, create: false, edit: false, delete: false, export: false },
      },
    },
    {
      id: 'role_auditor',
      name: 'Auditor',
      description: 'Read-only access to dashboards, reports, stock, and budget plans',
      system: false,
      permissions: {
        dashboard: { view: true, create: false, edit: false, delete: false, export: true },
        uniformDashboard: { view: true, create: false, edit: false, delete: false, export: true },
        issue: { view: true, create: false, edit: false, delete: false, export: true },
        reports: { view: true, create: false, edit: false, delete: false, export: true },
        stock: { view: true, create: false, edit: false, delete: false, export: true },
        plans: { view: true, create: false, edit: false, delete: false, export: true },
        notes: { view: true, create: false, edit: false, delete: false, export: false },
        admin: { view: false, create: false, edit: false, delete: false, export: false },
      },
    },
  ];

  const users = [
    {
      id: 'usr_admin',
      name: 'Arjun Mehta',
      username: 'arjun.admin',
      email: 'arjun.mehta@uniformvault.in',
      password: 'Password@123',
      roleId: 'role_super_admin',
      department: 'Administration',
      active: true,
      lastLogin: daysFromTodayISO(0) + 'T09:15:00',
    },
    {
      id: 'usr_priya',
      name: 'Priya Nair',
      username: 'priya.store',
      email: 'priya.nair@uniformvault.in',
      password: 'Password@123',
      roleId: 'role_store_manager',
      department: 'Central Store',
      active: true,
      lastLogin: daysFromTodayISO(-1) + 'T14:40:00',
    },
    {
      id: 'usr_ravi',
      name: 'Ravi Kumar',
      username: 'ravi.issue',
      email: 'ravi.kumar@uniformvault.in',
      password: 'Password@123',
      roleId: 'role_issue_operator',
      department: 'Central Store',
      active: true,
      lastLogin: daysFromTodayISO(0) + 'T08:50:00',
    },
    {
      id: 'usr_sneha',
      name: 'Sneha Iyer',
      username: 'sneha.audit',
      email: 'sneha.iyer@uniformvault.in',
      password: 'Password@123',
      roleId: 'role_auditor',
      department: 'Finance & Audit',
      active: true,
      lastLogin: daysFromTodayISO(-3) + 'T11:20:00',
    },
  ];

  const categories = [
    { id: 'cat_trainee', name: 'Trainee', code: 'TRN', description: 'New joinees & plant trainees', active: true },
    { id: 'cat_sec', name: 'Security', code: 'SEC', description: 'Plant and gate security personnel', active: true },
    { id: 'cat_prod', name: 'Production', code: 'PRD', description: 'Shop-floor and assembly line staff', active: true },
    { id: 'cat_hk', name: 'Housekeeping', code: 'HSK', description: 'Facility sanitation and upkeep staff', active: true },
    { id: 'cat_maint', name: 'Maintenance', code: 'MNT', description: 'Electrical, mechanical & utility technicians', active: true },
  ];

  const sizes = [
    // T-Shirt / General Alpha
    { id: 'sz_s', label: 'S', group: 'T-Shirt', sortOrder: 1 },
    { id: 'sz_m', label: 'M', group: 'T-Shirt', sortOrder: 2 },
    { id: 'sz_l', label: 'L', group: 'T-Shirt', sortOrder: 3 },
    { id: 'sz_xl', label: 'XL', group: 'T-Shirt', sortOrder: 4 },
    { id: 'sz_xxl', label: 'XXL', group: 'T-Shirt', sortOrder: 5 },
    // Shirt numeric
    { id: 'sz_36', label: '36', group: 'Shirt', sortOrder: 10 },
    { id: 'sz_38', label: '38', group: 'Shirt', sortOrder: 11 },
    { id: 'sz_40', label: '40', group: 'Shirt', sortOrder: 12 },
    { id: 'sz_42', label: '42', group: 'Shirt', sortOrder: 13 },
    { id: 'sz_44', label: '44', group: 'Shirt', sortOrder: 14 },
    // Pant numeric
    { id: 'sz_28', label: '28', group: 'Pant', sortOrder: 20 },
    { id: 'sz_30', label: '30', group: 'Pant', sortOrder: 21 },
    { id: 'sz_32', label: '32', group: 'Pant', sortOrder: 22 },
    { id: 'sz_34', label: '34', group: 'Pant', sortOrder: 23 },
    { id: 'sz_36p', label: '36W', group: 'Pant', sortOrder: 24 },
    // Footwear
    { id: 'sz_f6', label: '6', group: 'Footwear', sortOrder: 30 },
    { id: 'sz_f7', label: '7', group: 'Footwear', sortOrder: 31 },
    { id: 'sz_f8', label: '8', group: 'Footwear', sortOrder: 32 },
    { id: 'sz_f9', label: '9', group: 'Footwear', sortOrder: 33 },
    { id: 'sz_f10', label: '10', group: 'Footwear', sortOrder: 34 },
    // Free size
    { id: 'sz_free', label: 'Free Size', group: 'Accessory', sortOrder: 40 },
  ];

  // NEW HIERARCHY: Level 1 = Common Uniform Items
  const commonItems = [
    { id: 'ci_tshirt', name: 'T-Shirt', code: 'TSH', description: 'Knitted cotton and polo uniform tees', active: true },
    { id: 'ci_pant', name: 'Pant', code: 'PNT', description: 'Formal, cargo and work trousers', active: true },
    { id: 'ci_shoes', name: 'Shoes', code: 'SHO', description: 'Sports, formal duty and safety footwear', active: true },
    { id: 'ci_jacket', name: 'Jacket', code: 'JKT', description: 'Protective and reflective outer jackets', active: true },
    { id: 'ci_belt', name: 'Belt', code: 'BLT', description: 'Uniform waist belts', active: true },
    { id: 'ci_apron', name: 'Apron', code: 'APR', description: 'Washable sanitation & kitchen aprons', active: true },
    { id: 'ci_cap', name: 'Cap', code: 'CAP', description: 'Embroidered staff & hygiene caps', active: true },
  ];

  // NEW HIERARCHY: Level 2 = Uniform Types (linked to commonItemId, each with its own sizes, price, minStock)
  const uniformTypes = [
    {
      id: 'ut_round_tshirt',
      commonItemId: 'ci_tshirt',
      name: 'Round Neck T-Shirt',
      code: 'RNTS',
      purchasePrice: 260,
      minStock: 15,
      unit: 'Pcs',
      description: 'Soft cotton round-neck trainee T-shirt',
      sizeIds: ['sz_s', 'sz_m', 'sz_l', 'sz_xl', 'sz_xxl'],
      active: true,
    },
    {
      id: 'ut_collar_tshirt',
      commonItemId: 'ci_tshirt',
      name: 'Collar T-Shirt',
      code: 'CLTS',
      purchasePrice: 320,
      minStock: 15,
      unit: 'Pcs',
      description: 'Structured collar tee for production lines',
      sizeIds: ['sz_s', 'sz_m', 'sz_l', 'sz_xl', 'sz_xxl'],
      active: true,
    },
    {
      id: 'ut_polo_tshirt',
      commonItemId: 'ci_tshirt',
      name: 'Polo T-Shirt',
      code: 'PLTS',
      purchasePrice: 340,
      minStock: 12,
      unit: 'Pcs',
      description: 'Pique knit polo for security & housekeeping',
      sizeIds: ['sz_s', 'sz_m', 'sz_l', 'sz_xl', 'sz_xxl'],
      active: true,
    },
    {
      id: 'ut_formal_pant',
      commonItemId: 'ci_pant',
      name: 'Formal Pant',
      code: 'FPNT',
      purchasePrice: 450,
      minStock: 12,
      unit: 'Pcs',
      description: 'Navy twill straight-fit uniform trouser',
      sizeIds: ['sz_28', 'sz_30', 'sz_32', 'sz_34', 'sz_36p'],
      active: true,
    },
    {
      id: 'ut_cargo_pant',
      commonItemId: 'ci_pant',
      name: 'Cargo Pant',
      code: 'CPNT',
      purchasePrice: 520,
      minStock: 12,
      unit: 'Pcs',
      description: 'Multi-pocket heavy-duty industrial cargo pant',
      sizeIds: ['sz_28', 'sz_30', 'sz_32', 'sz_34', 'sz_36p'],
      active: true,
    },
    {
      id: 'ut_sports_shoes',
      commonItemId: 'ci_shoes',
      name: 'Sports Shoes',
      code: 'SSHO',
      purchasePrice: 680,
      minStock: 10,
      unit: 'Pairs',
      description: 'Lightweight cushioned trainee sports shoes',
      sizeIds: ['sz_f6', 'sz_f7', 'sz_f8', 'sz_f9', 'sz_f10'],
      active: true,
    },
    {
      id: 'ut_safety_shoes',
      commonItemId: 'ci_shoes',
      name: 'Safety Shoes',
      code: 'SFSH',
      purchasePrice: 1150,
      minStock: 10,
      unit: 'Pairs',
      description: 'Steel-toe anti-slip industrial safety boots',
      sizeIds: ['sz_f6', 'sz_f7', 'sz_f8', 'sz_f9', 'sz_f10'],
      active: true,
    },
    {
      id: 'ut_highvis_jacket',
      commonItemId: 'ci_jacket',
      name: 'High-Vis Jacket',
      code: 'HVJK',
      purchasePrice: 690,
      minStock: 8,
      unit: 'Pcs',
      description: 'Reflective outdoor & shop-floor utility jacket',
      sizeIds: ['sz_s', 'sz_m', 'sz_l', 'sz_xl'],
      active: true,
    },
    {
      id: 'ut_uniform_belt',
      commonItemId: 'ci_belt',
      name: 'Uniform Belt',
      code: 'UBLT',
      purchasePrice: 180,
      minStock: 15,
      unit: 'Pcs',
      description: 'Adjustable nylon uniform duty belt',
      sizeIds: ['sz_free'],
      active: true,
    },
    {
      id: 'ut_hygiene_apron',
      commonItemId: 'ci_apron',
      name: 'Hygiene Apron',
      code: 'HAPR',
      purchasePrice: 220,
      minStock: 14,
      unit: 'Pcs',
      description: 'Washable protective apron',
      sizeIds: ['sz_free'],
      active: true,
    },
    {
      id: 'ut_staff_cap',
      commonItemId: 'ci_cap',
      name: 'Staff Cap',
      code: 'SCAP',
      purchasePrice: 120,
      minStock: 16,
      unit: 'Pcs',
      description: 'Embroidered staff cap',
      sizeIds: ['sz_free'],
      active: true,
    },
  ];

  // Category -> Uniform Type assignments WITH default qtyPerPerson
  const categoryUniformMap = {
    cat_trainee: [
      { uniformTypeId: 'ut_round_tshirt', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_formal_pant', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_sports_shoes', qtyPerPerson: 1 },
    ],
    cat_sec: [
      { uniformTypeId: 'ut_polo_tshirt', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_formal_pant', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_safety_shoes', qtyPerPerson: 1 },
      { uniformTypeId: 'ut_uniform_belt', qtyPerPerson: 1 },
      { uniformTypeId: 'ut_staff_cap', qtyPerPerson: 1 },
    ],
    cat_prod: [
      { uniformTypeId: 'ut_collar_tshirt', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_cargo_pant', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_safety_shoes', qtyPerPerson: 1 },
      { uniformTypeId: 'ut_highvis_jacket', qtyPerPerson: 1 },
    ],
    cat_hk: [
      { uniformTypeId: 'ut_polo_tshirt', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_formal_pant', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_hygiene_apron', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_sports_shoes', qtyPerPerson: 1 },
    ],
    cat_maint: [
      { uniformTypeId: 'ut_collar_tshirt', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_cargo_pant', qtyPerPerson: 2 },
      { uniformTypeId: 'ut_safety_shoes', qtyPerPerson: 1 },
      { uniformTypeId: 'ut_highvis_jacket', qtyPerPerson: 1 },
      { uniformTypeId: 'ut_uniform_belt', qtyPerPerson: 1 },
    ],
  };

  // Global opening stock per (uniformTypeId, sizeId)
  const stockOpening = [];
  let seed = 11;
  uniformTypes.forEach((uni) => {
    uni.sizeIds.forEach((sId) => {
      seed = (seed * 17 + 23) % 43;
      let openingStock = 22 + seed;
      // Intentional realistic low-stock SKUs
      if (uni.id === 'ut_safety_shoes' && sId === 'sz_f9') openingStock = 7;
      if (uni.id === 'ut_sports_shoes' && sId === 'sz_f8') openingStock = 8;
      if (uni.id === 'ut_highvis_jacket' && sId === 'sz_xl') openingStock = 5;
      if (uni.id === 'ut_hygiene_apron' && sId === 'sz_free') openingStock = 11;
      if (uni.id === 'ut_staff_cap' && sId === 'sz_free') openingStock = 13;
      stockOpening.push({
        uniformTypeId: uni.id,
        sizeId: sId,
        openingStock,
      });
    });
  });

  // Stock arrivals (NO supplier field per requirements)
  const stockArrivals = [
    { id: 'arr_1', refNo: 'ARR-2026-0001', commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_m', quantity: 60, date: monthsAgoISO(12, 10), receivedBy: 'Priya Nair', remarks: 'Previous year intake lot' },
    { id: 'arr_2', refNo: 'ARR-2026-0002', commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_32', quantity: 55, date: monthsAgoISO(11, 14), receivedBy: 'Priya Nair', remarks: 'Annual replenishment' },
    { id: 'arr_3', refNo: 'ARR-2026-0003', commonItemId: 'ci_tshirt', uniformTypeId: 'ut_collar_tshirt', sizeId: 'sz_l', quantity: 45, date: monthsAgoISO(5, 8), receivedBy: 'Priya Nair', remarks: 'Production floor batch' },
    { id: 'arr_4', refNo: 'ARR-2026-0004', commonItemId: 'ci_pant', uniformTypeId: 'ut_cargo_pant', sizeId: 'sz_34', quantity: 40, date: monthsAgoISO(4, 15), receivedBy: 'Arjun Mehta', remarks: 'Cargo trouser restock' },
    { id: 'arr_5', refNo: 'ARR-2026-0005', commonItemId: 'ci_shoes', uniformTypeId: 'ut_safety_shoes', sizeId: 'sz_f8', quantity: 32, date: monthsAgoISO(3, 11), receivedBy: 'Priya Nair', remarks: 'Steel-toe certified lot' },
    { id: 'arr_6', refNo: 'ARR-2026-0006', commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_m', quantity: 50, date: monthsAgoISO(2, 19), receivedBy: 'Priya Nair', remarks: 'Security & housekeeping refill' },
    { id: 'arr_7', refNo: 'ARR-2026-0007', commonItemId: 'ci_shoes', uniformTypeId: 'ut_sports_shoes', sizeId: 'sz_f9', quantity: 28, date: monthsAgoISO(1, 6), receivedBy: 'Arjun Mehta', remarks: 'Trainee onboarding shoes' },
    { id: 'arr_8', refNo: 'ARR-2026-0008', commonItemId: 'ci_jacket', uniformTypeId: 'ut_highvis_jacket', sizeId: 'sz_l', quantity: 25, date: monthsAgoISO(1, 18), receivedBy: 'Priya Nair', remarks: 'Reflective winter batch' },
    { id: 'arr_9', refNo: 'ARR-2026-0009', commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_l', quantity: 40, date: daysFromTodayISO(-8), receivedBy: 'Priya Nair', remarks: 'Latest trainee delivery' },
    { id: 'arr_10', refNo: 'ARR-2026-0010', commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_30', quantity: 30, date: daysFromTodayISO(-3), receivedBy: 'Arjun Mehta', remarks: 'Standard stock refill' },
  ];

  const manualStockEdits = [
    {
      id: 'mse_1',
      uniformTypeId: 'ut_uniform_belt',
      sizeId: 'sz_free',
      previousAvailable: 28,
      newAvailable: 26,
      previousMinStock: 15,
      newMinStock: 15,
      editedBy: 'Arjun Mehta',
      editedAt: daysFromTodayISO(-12) + 'T14:20:00',
    },
  ];

  // Rich issue history spanning previous year & current year for forecasting & comparison
  const issues = [
    // Previous year (12-13 months ago) for YoY & same-month-last-year comparisons
    {
      id: 'iss_py1', refNo: 'ISS-2025-0101', employeeId: 'TR-0912', idStatus: 'ID Assigned', employeeName: 'Kiran Rao',
      categoryId: 'cat_trainee', issueDate: monthsAgoISO(12, 11), issuedBy: 'Ravi Kumar', remarks: 'Annual trainee batch',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_32', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_sports_shoes', sizeId: 'sz_f8', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_py2', refNo: 'ISS-2025-0102', employeeId: 'EMP-0884', idStatus: 'ID Assigned', employeeName: 'Mohan Das',
      categoryId: 'cat_prod', issueDate: monthsAgoISO(12, 20), issuedBy: 'Priya Nair', remarks: 'Production line shift A',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_collar_tshirt', sizeId: 'sz_l', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_cargo_pant', sizeId: 'sz_34', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_safety_shoes', sizeId: 'sz_f9', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_py3', refNo: 'ISS-2025-0103', employeeId: 'EMP-0915', idStatus: 'ID Assigned', employeeName: 'Ganesh Kulkarni',
      categoryId: 'cat_sec', issueDate: monthsAgoISO(11, 16), issuedBy: 'Ravi Kumar', remarks: 'Gate security renewal',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_32', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_belt', uniformTypeId: 'ut_uniform_belt', sizeId: 'sz_free', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_py4', refNo: 'ISS-2025-0104', employeeId: 'EMP-0942', idStatus: 'ID Assigned', employeeName: 'Lakshmi Devi',
      categoryId: 'cat_hk', issueDate: monthsAgoISO(10, 9), issuedBy: 'Priya Nair', remarks: 'Facility team kit',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_s', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_apron', uniformTypeId: 'ut_hygiene_apron', sizeId: 'sz_free', quantity: 2, isSpecial: false },
      ],
    },
    // Recent 6 months
    {
      id: 'iss_1', refNo: 'ISS-2026-0001', employeeId: 'TR-1001', idStatus: 'ID Assigned', employeeName: 'Arun Kumar',
      categoryId: 'cat_trainee', issueDate: monthsAgoISO(5, 14), issuedBy: 'Ravi Kumar', remarks: 'New trainee intake',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_32', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_sports_shoes', sizeId: 'sz_f9', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_2', refNo: 'ISS-2026-0002', employeeId: 'EMP-1044', idStatus: 'ID Assigned', employeeName: 'Deepak Sharma',
      categoryId: 'cat_prod', issueDate: monthsAgoISO(4, 22), issuedBy: 'Ravi Kumar', remarks: 'Assembly line kit',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_collar_tshirt', sizeId: 'sz_l', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_cargo_pant', sizeId: 'sz_34', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_safety_shoes', sizeId: 'sz_f8', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_3', refNo: 'ISS-2026-0003', employeeId: 'EMP-1089', idStatus: 'ID Assigned', employeeName: 'Kavita Rao',
      categoryId: 'cat_hk', issueDate: monthsAgoISO(3, 9), issuedBy: 'Priya Nair', remarks: 'Quarterly hygiene kit',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_apron', uniformTypeId: 'ut_hygiene_apron', sizeId: 'sz_free', quantity: 2, isSpecial: false },
      ],
    },
    {
      id: 'iss_4', refNo: 'ISS-2026-0004', employeeId: 'EMP-1112', idStatus: 'ID Assigned', employeeName: 'Manoj Tiwari',
      categoryId: 'cat_maint', issueDate: monthsAgoISO(2, 24), issuedBy: 'Ravi Kumar', remarks: 'Maintenance issue + special cap',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_collar_tshirt', sizeId: 'sz_xl', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_jacket', uniformTypeId: 'ut_highvis_jacket', sizeId: 'sz_xl', quantity: 1, isSpecial: false },
        { commonItemId: 'ci_cap', uniformTypeId: 'ut_staff_cap', sizeId: 'sz_free', quantity: 1, isSpecial: true },
      ],
    },
    {
      id: 'iss_5', refNo: 'ISS-2026-0005', employeeId: 'EMP-1156', idStatus: 'ID Assigned', employeeName: 'Ramesh Patel',
      categoryId: 'cat_sec', issueDate: monthsAgoISO(1, 12), issuedBy: 'Ravi Kumar', remarks: 'Security replacement set',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_l', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_32', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_belt', uniformTypeId: 'ut_uniform_belt', sizeId: 'sz_free', quantity: 1, isSpecial: false },
        { commonItemId: 'ci_cap', uniformTypeId: 'ut_staff_cap', sizeId: 'sz_free', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_6', refNo: 'ISS-2026-0006', employeeId: 'EMP-1208', idStatus: 'ID Assigned', employeeName: 'Suresh Verma',
      categoryId: 'cat_prod', issueDate: monthsAgoISO(1, 21), issuedBy: 'Priya Nair', remarks: 'Shop floor uniform issue',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_collar_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_cargo_pant', sizeId: 'sz_32', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_safety_shoes', sizeId: 'sz_f8', quantity: 1, isSpecial: false },
      ],
    },
    // Pending ID entries (new joinees without ID yet!)
    {
      id: 'iss_p1', refNo: 'ISS-2026-0007', employeeId: '', idStatus: 'Pending ID', employeeName: 'Karthik Reddy',
      categoryId: 'cat_trainee', issueDate: daysFromTodayISO(-2), issuedBy: 'Ravi Kumar', remarks: 'Day-1 trainee joining kit (ID awaited)',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_m', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_30', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_shoes', uniformTypeId: 'ut_sports_shoes', sizeId: 'sz_f8', quantity: 1, isSpecial: false },
      ],
    },
    {
      id: 'iss_p2', refNo: 'ISS-2026-0008', employeeId: '', idStatus: 'Pending ID', employeeName: 'Divya Menon',
      categoryId: 'cat_trainee', issueDate: daysFromTodayISO(-1), issuedBy: 'Ravi Kumar', remarks: 'Joined shift B — ID pending HR',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_round_tshirt', sizeId: 'sz_s', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_28', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_jacket', uniformTypeId: 'ut_highvis_jacket', sizeId: 'sz_s', quantity: 1, isSpecial: true },
      ],
    },
    {
      id: 'iss_p3', refNo: 'ISS-2026-0009', employeeId: '', idStatus: 'Pending ID', employeeName: 'Santosh Yadav',
      categoryId: 'cat_sec', issueDate: daysFromTodayISO(0), issuedBy: 'Arjun Mehta', remarks: 'Temp gate onboarding',
      items: [
        { commonItemId: 'ci_tshirt', uniformTypeId: 'ut_polo_tshirt', sizeId: 'sz_l', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_pant', uniformTypeId: 'ut_formal_pant', sizeId: 'sz_34', quantity: 2, isSpecial: false },
        { commonItemId: 'ci_belt', uniformTypeId: 'ut_uniform_belt', sizeId: 'sz_free', quantity: 1, isSpecial: false },
      ],
    },
  ];

  const planningScenarios = [
    {
      id: 'plan_fy26_expand',
      name: 'FY 2026-27 Hiring & Expansion',
      financialYear: '2026-27',
      categoryHeadcounts: {
        cat_trainee: 150,
        cat_sec: 20,
        cat_prod: 100,
        cat_hk: 15,
        cat_maint: 18,
      },
      safetyStockMode: 'percentage',
      safetyStockValue: 15,
      notes: 'Annual procurement forecast aligned with Q2–Q4 plant onboarding.',
      createdAt: monthsAgoISO(1, 5),
      updatedAt: daysFromTodayISO(-2),
    },
    {
      id: 'plan_q1_lean',
      name: 'Next Quarter Intake (Lean)',
      financialYear: '2026-27',
      categoryHeadcounts: {
        cat_trainee: 60,
        cat_sec: 8,
        cat_prod: 35,
        cat_hk: 5,
        cat_maint: 6,
      },
      safetyStockMode: 'fixed',
      safetyStockValue: 10,
      notes: 'Conservative quarterly requirement with fixed 10-unit safety buffer per uniform type.',
      createdAt: daysFromTodayISO(-14),
      updatedAt: daysFromTodayISO(-1),
    },
  ];

  const notes = [
    {
      id: 'note_1',
      title: 'Follow up pending Trainee IDs with HR',
      description: 'Collect permanent IDs for Karthik Reddy, Divya Menon, and Santosh Yadav from HR desk.',
      priority: 'High',
      dueDate: daysFromTodayISO(1),
      assignedUserId: 'usr_ravi',
      status: 'Pending',
      createdAt: daysFromTodayISO(-2),
      updatedAt: daysFromTodayISO(-1),
    },
    {
      id: 'note_2',
      title: 'Reorder Safety Shoes (Size 9) & Sports Shoes (Size 8)',
      description: 'Both footwear SKUs are at or below minimum stock thresholds.',
      priority: 'High',
      dueDate: daysFromTodayISO(3),
      assignedUserId: 'usr_priya',
      status: 'Pending',
      createdAt: daysFromTodayISO(-3),
      updatedAt: daysFromTodayISO(-1),
    },
    {
      id: 'note_3',
      title: 'Review FY 2026-27 Hiring Forecast',
      description: 'Finalize safety stock % and share Excel/PPT planning report with management.',
      priority: 'Medium',
      dueDate: daysFromTodayISO(7),
      assignedUserId: 'usr_admin',
      status: 'Pending',
      createdAt: daysFromTodayISO(-4),
      updatedAt: daysFromTodayISO(-4),
    },
    {
      id: 'note_4',
      title: 'Monthly Shelf Verification — T-Shirts',
      description: 'Completed physical count for Round Neck, Collar, and Polo tees.',
      priority: 'Low',
      dueDate: daysFromTodayISO(-6),
      assignedUserId: 'usr_priya',
      status: 'Completed',
      createdAt: daysFromTodayISO(-10),
      updatedAt: daysFromTodayISO(-7),
    },
  ];

  const activityLogs = [
    { id: 'act_1', user: 'Arjun Mehta', action: 'Uniform Issued', module: 'Issue', timestamp: daysFromTodayISO(0) + 'T10:15:00', description: 'Issued 5 pcs (ISS-2026-0009) to Santosh Yadav — Pending ID' },
    { id: 'act_2', user: 'Ravi Kumar', action: 'Uniform Issued', module: 'Issue', timestamp: daysFromTodayISO(-1) + 'T11:40:00', description: 'Issued 5 pcs incl. 1 special (ISS-2026-0008) to Divya Menon — Pending ID' },
    { id: 'act_3', user: 'Arjun Mehta', action: 'Stock Arrival', module: 'Stock', timestamp: daysFromTodayISO(-3) + 'T16:10:00', description: 'Received 30 pcs Formal Pant (Size 30) via ARR-2026-0010' },
    { id: 'act_4', user: 'Priya Nair', action: 'Stock Arrival', module: 'Stock', timestamp: daysFromTodayISO(-8) + 'T13:05:00', description: 'Received 40 pcs Round Neck T-Shirt (Size L) via ARR-2026-0009' },
    { id: 'act_5', user: 'Arjun Mehta', action: 'Manual Stock Edit', module: 'Stock', timestamp: daysFromTodayISO(-12) + 'T14:20:00', description: 'Updated Uniform Belt (Free Size) available stock: 28 → 26' },
  ];

  const settings = {
    appName: 'UniformVault',
    appSubtitle: 'Store Management System',
    logoUrl: null,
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
    version: 2,
    activeUserId: 'usr_admin',
    settings,
    roles,
    users,
    categories,
    sizes,
    commonItems,
    uniformTypes,
    categoryUniformMap,
    stockOpening,
    stockArrivals,
    manualStockEdits,
    issues,
    planningScenarios,
    notes,
    activityLogs,
  };
}
