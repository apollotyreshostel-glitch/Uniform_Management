# UniformVault — Uniform Store Management System

Enterprise-grade **Uniform Store Management Web Application** built with **React + Vite + Tailwind CSS** (Phase 1: complete interactive frontend with centralized `localStorage` persistence) and a **Node.js + Express** starter backend (ready for Phase 2 MongoDB integration).

## Features Overview

1. **Dashboard**
   - 8 Live KPI cards: Total Categories, Total Uniform Types, Total Available Stock, Total Uniforms Issued, Total Stock Arrived, Low Stock Items, Pending Requirements, Total Stock Value.
   - 6 Interactive Recharts charts: Category-wise stock, Uniform-wise issues, Monthly issue trends, Stock arrival trends, Available vs Issued ratio, Size-wise inventory distribution.
   - Operational panels: Recent Issues, Recent Stock Arrivals, Low Stock Alerts, Recent Activities.
   - Global filters: Financial Year, Date Range, Category, Uniform Type.
   - **Download PPT** (`PptxGenJS`): Exports a 9-slide branded executive PowerPoint reflecting the currently active dashboard filters and live data.

2. **Issue Module**
   - Dynamic category-to-uniform loading driven directly by the Admin Panel mapping.
   - Multi-row uniform transaction builder with independent uniform dropdown, uniform-specific size dropdown, quantity input, and real-time available stock indicator.
   - Strict validation against negative stock and over-issuing across duplicate SKU rows.
   - Automatic unique reference generation (`ISS-YYYY-XXXX`), instant stock deduction, searchable/filterable issue history, and **Printable / Downloadable Issue Slip**.

3. **Reports Module**
   - Separate tabbed reports: **Issue Report**, **Stock Report**, and **Arrived Stock Report**.
   - Search, Category, Uniform, and Date filters with pagination.
   - **Excel Export** (`ExcelJS`): Professionally formatted `.xlsx` download exporting only the currently filtered data with summary totals.

4. **Stock Module**
   - Real-time stock ledger formula:
     `Available Stock = Opening Stock + Arrived Stock + Returned Stock - Issued Stock - Damaged Stock (+ Adjustments)`
   - Size-wise Stock, Category-wise Stock, and unified Movement History.
   - Modals for Add Arrival, Returned Stock, Damaged Entry, Stock Adjustment, and SKU Minimum Stock thresholds.

5. **Plans & Budget Module**
   - Demand forecasting scenarios pulling live store inventory automatically.
   - Dynamic calculation of Total Expected Employees, Uniform Requirements, Additional Purchase Qty, Unit Cost, and Total Projected Budget.
   - Full CRUD for scenarios, side-by-side **Compare Scenarios** view, and Recharts cost breakdowns.

6. **Notes Module (To-Do)**
   - Create, edit, delete, complete/reopen tasks with Priority (`High`/`Medium`/`Low`), Due Date, Assigned User, Overdue alerts, search, and filters.

7. **Admin Panel & Activity Logs**
   - **Appearance Settings**: App name, subtitle, logo upload, primary/secondary color pickers, theme presets, light/dark mode, sidebar configuration, customizable nav labels, Reset Demo Data.
   - **User Management**: Create/edit/delete users, activate/deactivate, assign roles, reset passwords.
   - **Role & Permission Management**: Custom roles with granular View/Create/Edit/Delete/Export permissions across all 7 modules (switch demo session user in top-right menu to test permissions immediately).
   - **Category, Uniform, Size & Category-to-Uniform Mapping**: Dynamically controls Issue, Stock, Reports, Dashboard, and Plans.
   - **Activity Logs**: Full audit trail across all modules.

## Project Structure

```text
uniform-store-management/
  frontend/
    src/
      components/
        admin/        # Appearance, Users/Roles, Catalog/Mapping, Activity Logs
        shared/       # IssueSlipModal
        ui/           # Reusable Badges, Modals, Pagination, KPI cards, Toasts
      context/        # Centralized AppContext with localStorage persistence
      hooks/          # usePermissions hook
      layouts/        # Responsive AppLayout (Sidebar + Topbar)
      pages/          # Dashboard, Issue, Reports, Stock, PlansBudget, Notes, AdminPanel
      services/       # seedData, storageService, apiService (stub), excelService, pptService
      styles/         # Tailwind + CSS theme variables + Print styles
      utils/          # formatters, inventory ledger calculator, theme helpers
      App.jsx
      main.jsx
    package.json
  backend/
    src/
      config/         # Env & future MongoDB connector
      controllers/    # Starter health controller
      middleware/     # Error & 404 handlers
      models/         # Future Mongoose schema registry
      routes/         # Express router starter
      server.js       # Express entry point
    .env.example
    package.json
  package.json
  README.md
```

## Getting Started

### Prerequisites
- Node.js v18+ and npm

### 1. Install Dependencies
```bash
npm run install:all
```
(Or install inside `frontend/` and `backend/` individually with `npm install`.)

### 2. Run the Frontend
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Build Frontend for Production
```bash
npm run build
```

### 4. Run Backend Starter (Optional)
```bash
npm run dev:backend
```
Health check: `http://localhost:5000/api/health`

## Data Persistence & Reset
- All frontend data and transactions persist in browser `localStorage` under key `usms_enterprise_state_v1`.
- Use **Admin Panel → Appearance → Reset Demo Data** anytime to restore the initial realistic dataset.

## Phase 2 Ready
- API calls can be plugged into `frontend/src/services/apiService.js` without modifying UI components.
- Backend folder structure (`models/`, `controllers/`, `routes/`, `config/db.js`) is ready for MongoDB + JWT authentication.
