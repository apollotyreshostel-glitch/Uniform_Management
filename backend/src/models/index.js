import mongoose from 'mongoose';

const baseOptions = {
  timestamps: true,
  versionKey: false,
  toJSON: {
    transform(_doc, ret) {
      delete ret._id;
      return ret;
    },
  },
};

/* ---------- 1. App Settings (Singleton key: "default") ---------- */
const appSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    siteName: { type: String, default: 'UniformVault — Store Management System' },
    appName: { type: String, default: 'UniformVault' },
    appSubtitle: { type: String, default: 'Store Management System' },
    logoUrl: { type: String, default: null },
    appIconUrl: { type: String, default: null },
    faviconUrl: { type: String, default: null },
    primaryColor: { type: String, default: '#7c3aed' },
    secondaryColor: { type: String, default: '#a78bfa' },
    themePreset: { type: String, default: 'violet' },
    darkMode: { type: Boolean, default: false },
    sidebarCollapsed: { type: Boolean, default: false },
    sidebarCompact: { type: Boolean, default: false },
    currencySymbol: { type: String, default: '₹' },
    labels: { type: mongoose.Schema.Types.Mixed, default: {} },
    activeUserId: { type: String, default: 'usr_superadmin' },
  },
  baseOptions
);

/* ---------- 2. Roles & Permissions ---------- */
const roleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    system: { type: Boolean, default: false },
    permissions: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  baseOptions
);

/* ---------- 3. Users ---------- */
const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    roleId: { type: String, required: true, index: true },
    department: { type: String, default: 'Central Store' },
    active: { type: Boolean, default: true },
    lastLogin: { type: String, default: null },
  },
  {
    ...baseOptions,
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

/* ---------- 4. Categories ---------- */
const categorySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    description: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  baseOptions
);

/* ---------- 5. Sizes ---------- */
const sizeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    label: { type: String, required: true, trim: true },
    group: { type: String, default: 'General' },
    sortOrder: { type: Number, default: 1 },
  },
  baseOptions
);

/* ---------- 6. Common Uniform Items (Hierarchy Level 1) ---------- */
const commonItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    description: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  baseOptions
);

/* ---------- 7. Uniform Types (Hierarchy Level 2) ---------- */
const uniformTypeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    commonItemId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    purchasePrice: { type: Number, default: 0, min: 0 },
    minStock: { type: Number, default: 10, min: 0 },
    unit: { type: String, default: 'Pcs' },
    description: { type: String, default: '' },
    sizeIds: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  baseOptions
);

/* ---------- 8. Category-to-Uniform Mapping (with Qty Per Person) ---------- */
const categoryUniformMapSchema = new mongoose.Schema(
  {
    categoryId: { type: String, required: true, unique: true, index: true },
    assignments: {
      type: [
        {
          _id: false,
          uniformTypeId: { type: String, required: true },
          qtyPerPerson: { type: Number, default: 1, min: 1 },
        },
      ],
      default: [],
    },
  },
  baseOptions
);

/* ---------- 9. Stock Opening Balance & Min Overrides ---------- */
const stockOpeningSchema = new mongoose.Schema(
  {
    uniformTypeId: { type: String, required: true, index: true },
    sizeId: { type: String, required: true, index: true },
    openingStock: { type: Number, default: 0 },
    minStockOverride: { type: Number, default: undefined },
  },
  baseOptions
);
stockOpeningSchema.index({ uniformTypeId: 1, sizeId: 1 }, { unique: true });

/* ---------- 10. Stock Arrivals (No Supplier field) ---------- */
const stockArrivalSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    refNo: { type: String, required: true, unique: true, index: true },
    commonItemId: { type: String, default: '' },
    uniformTypeId: { type: String, required: true, index: true },
    sizeId: { type: String, required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    date: { type: String, required: true, index: true },
    receivedBy: { type: String, required: true },
    remarks: { type: String, default: '' },
  },
  baseOptions
);

/* ---------- 11. Manual Stock Edits (Separate from Arrival History) ---------- */
const manualStockEditSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    uniformTypeId: { type: String, required: true, index: true },
    sizeId: { type: String, required: true, index: true },
    previousAvailable: { type: Number, required: true },
    newAvailable: { type: Number, required: true },
    previousMinStock: { type: Number, required: true },
    newMinStock: { type: Number, required: true },
    editedBy: { type: String, required: true },
    editedAt: { type: String, required: true },
  },
  baseOptions
);

/* ---------- 12. Issue Transactions (Optional ID, Pending ID, Special Items) ---------- */
const issueItemSchema = new mongoose.Schema(
  {
    _id: false,
    commonItemId: { type: String, default: '' },
    uniformTypeId: { type: String, required: true },
    sizeId: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    isSpecial: { type: Boolean, default: false },
  },
  { versionKey: false }
);

const issueSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    refNo: { type: String, required: true, unique: true, index: true },
    employeeId: { type: String, default: '', trim: true, index: true },
    idStatus: {
      type: String,
      enum: ['Pending ID', 'ID Assigned'],
      default: 'Pending ID',
      index: true,
    },
    employeeName: { type: String, required: true, trim: true, index: true },
    categoryId: { type: String, required: true, index: true },
    issueDate: { type: String, required: true, index: true },
    issuedBy: { type: String, default: 'Store Operator' },
    remarks: { type: String, default: '' },
    idAssignedAt: { type: String, default: null },
    items: { type: [issueItemSchema], default: [] },
  },
  baseOptions
);

/* ---------- 13. Planning Scenarios ---------- */
const planningScenarioSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    financialYear: { type: String, default: '2026-27' },
    categoryHeadcounts: { type: mongoose.Schema.Types.Mixed, default: {} },
    safetyStockMode: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
    safetyStockValue: { type: Number, default: 15, min: 0 },
    notes: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    updatedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  baseOptions
);

/* ---------- 14. Notes / To-Do ---------- */
const noteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    dueDate: { type: String, default: '' },
    assignedUserId: { type: String, default: '' },
    status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending' },
    createdAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    updatedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  baseOptions
);

/* ---------- 15. Activity Logs ---------- */
const activityLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    user: { type: String, required: true },
    action: { type: String, required: true },
    module: { type: String, required: true, index: true },
    timestamp: { type: String, required: true, index: true },
    description: { type: String, default: '' },
  },
  baseOptions
);

export const AppSetting = mongoose.models.AppSetting || mongoose.model('AppSetting', appSettingSchema);
export const Role = mongoose.models.Role || mongoose.model('Role', roleSchema);
export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const Size = mongoose.models.Size || mongoose.model('Size', sizeSchema);
export const CommonItem = mongoose.models.CommonItem || mongoose.model('CommonItem', commonItemSchema);
export const UniformType = mongoose.models.UniformType || mongoose.model('UniformType', uniformTypeSchema);
export const CategoryUniformMap = mongoose.models.CategoryUniformMap || mongoose.model('CategoryUniformMap', categoryUniformMapSchema);
export const StockOpening = mongoose.models.StockOpening || mongoose.model('StockOpening', stockOpeningSchema);
export const StockArrival = mongoose.models.StockArrival || mongoose.model('StockArrival', stockArrivalSchema);
export const ManualStockEdit = mongoose.models.ManualStockEdit || mongoose.model('ManualStockEdit', manualStockEditSchema);
export const Issue = mongoose.models.Issue || mongoose.model('Issue', issueSchema);
export const PlanningScenario = mongoose.models.PlanningScenario || mongoose.model('PlanningScenario', planningScenarioSchema);
export const Note = mongoose.models.Note || mongoose.model('Note', noteSchema);
export const ActivityLog = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
