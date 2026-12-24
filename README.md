# UniformVault — Uniform Store Management System (Production)

Enterprise-grade **Uniform Store Management Web Application** connected end-to-end with **MongoDB Atlas (`Uniform_Management`)**, **Render**, and **Vercel**.

## Live Deployment URLs
- **Frontend (Vercel)**: https://uniform-management-59rc.vercel.app
- **Backend API (Render)**: https://uniform-management-fk6n.onrender.com
- **API Health Check**: https://uniform-management-fk6n.onrender.com/api/health
- **Dynamic PWA Manifest**: https://uniform-management-fk6n.onrender.com/api/manifest.webmanifest

---

## Tech Stack
- **Frontend**: React 18 + Vite 6 + Tailwind CSS + Recharts + ExcelJS + PptxGenJS + PWA (Chrome installable)
- **Backend**: Node.js + Express + MongoDB Atlas (Mongoose) + JWT Auth + bcryptjs + Helmet + CORS + Rate Limiting
- **Database**: MongoDB Atlas (`Uniform_Management` — case-sensitive)

---

## Environment Variables

### Backend (Render — `backend/.env.example`)
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://<username>:<password>@multimedia.elanjfe.mongodb.net/Uniform_Management?retryWrites=true&w=majority
CORS_ORIGIN=https://uniform-management-59rc.vercel.app,https://uniform-management-fk6n.onrender.com
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=7d
AUTO_SEED=false
```

### Frontend (Vercel — `frontend/.env.example`)
```env
VITE_API_BASE_URL=https://uniform-management-fk6n.onrender.com/api
```

---

## Default Super Admin Login
- **Username**: `superadmin`
- **Password**: `superadmin123`
- **Role**: `Super Admin` (full access across all 8 modules — create categories, common items, uniform types, sizes, stock, users, and customize site name / logo / app icon / favicon from **Admin Panel**)

---

## Deployment Configs
- **Vercel** (`vercel.json`): `installCommand: npm --prefix frontend ci --include=dev`, `buildCommand: npm run build`, `outputDirectory: frontend/dist`, SPA rewrite `/(.*) → /index.html`, `VITE_API_BASE_URL` preconfigured to Render API.
- **Render** (`render.yaml`): `buildCommand: npm install && npm run build`, `startCommand: npm start`, `healthCheckPath: /api/health`, `CORS_ORIGIN` preconfigured for Vercel + Render.

## Key API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server & MongoDB connection health |
| `GET` | `/api/public-branding` | Public branding for Login Page |
| `GET` | `/api/manifest.webmanifest` | Dynamic PWA manifest for Chrome install |
| `POST` | `/api/auth/login` | Login (returns JWT) |
| `GET` | `/api/auth/me` | Current authenticated user |
| `GET` | `/api/bootstrap` | Load full `v3` app state from MongoDB |
| `PUT` | `/api/state/sync` | Sync state changes to MongoDB |
| `POST` | `/api/state/reset` | Reset DB to clean Super Admin state |
| `CRUD` | `/api/categories`, `/api/common-items`, `/api/uniform-types`, `/api/sizes` | Uniform hierarchy |
| `GET/PUT` | `/api/category-mappings` | Category → Uniform Type & qty/person |
| `CRUD` | `/api/issues`, `PATCH /api/issues/:id/assign-id` | Issues & Pending ID updates |
| `CRUD` | `/api/stock/arrivals`, `POST /api/stock/edit`, `CRUD /api/stock/manual-edits` | Stock management |
| `CRUD` | `/api/plans`, `/api/notes`, `/api/users`, `/api/roles`, `/api/activity-logs` | Planning, notes, RBAC & logs |
| `GET/PUT` | `/api/settings` | Site name, app name, logo, app icon, favicon & theme |
