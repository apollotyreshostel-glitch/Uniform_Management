# UniformVault — Uniform Store Management System (Full-Stack)

Enterprise-grade **Uniform Store Management Web Application** with:
- **Frontend**: React 18 + Vite + Tailwind CSS + Recharts + ExcelJS + PptxGenJS
- **Backend**: Node.js + Express + MongoDB (Mongoose) + JWT Auth + Helmet + CORS + Rate Limiting
- **Hybrid Persistence**: Connects to MongoDB automatically when `VITE_API_BASE_URL` is set and reachable, with seamless `localStorage` fallback when running offline.

---

## 1. Local Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas free cluster)

### Install Dependencies
```bash
npm run install:all
```

### Environment Files
Local `.env` files are gitignored (never commit real secrets):
- `backend/.env` (copy from `backend/.env.example`)
- `frontend/.env` (copy from `frontend/.env.example`)

### Run Locally
```bash
# Terminal 1 — Backend (Express + MongoDB)
npm run dev:backend

# Terminal 2 — Frontend (Vite)
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/health`
- Optional manual seed: `npm run seed` (auto-seeds on first start if `AUTO_SEED=true` and database is empty)

---

## 2. Production Deployment Guide

### Step 1: MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write access.
3. Under **Network Access**, allow `0.0.0.0/0` (required for Render/Railway dynamic IPs).
4. Copy the connection string:
   ```text
   mongodb+srv://<USER>:<PASSWORD>@<CLUSTER>.mongodb.net/uniform_store_db?retryWrites=true&w=majority
   ```

### Step 2: Deploy Backend (Render — `render.yaml` included)
1. Push this repository to GitHub.
2. In [Render](https://render.com), choose **New → Blueprint** (or **Web Service** with Root Directory `backend`, Build `npm ci`, Start `npm start`).
3. Set Environment Variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `CORS_ORIGIN=https://<your-vercel-app>.vercel.app` (supports comma-separated origins)
   - `JWT_SECRET=<long random string>`
   - `JWT_EXPIRES_IN=7d`
   - `AUTO_SEED=true`
4. Verify `https://<your-backend>.onrender.com/api/health` returns `"connected": true`.

### Step 3: Deploy Frontend (Vercel — `vercel.json` included)
1. Import repository **`apollotyreshostel-glitch/Uniform_Management`**, branch **`main`**.
2. Keep Build Settings:
   - **Root Directory**: *(empty / `.`)*
   - **Framework**: `Vite`
   - **Install Command**: `npm --prefix frontend ci --include=dev`
   - **Build Command**: `npm run build`
   - **Output Directory**: `frontend/dist`
3. Add Environment Variable in Vercel:
   - `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`
4. Redeploy. All frontend changes now persist to MongoDB automatically.

---

## 3. Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server & MongoDB connection health |
| `POST` | `/api/auth/login` | Email/username login (returns JWT) |
| `GET` | `/api/auth/me` | Current user info (Bearer JWT) |
| `GET` | `/api/bootstrap` | Load full `v2` app state from MongoDB |
| `PUT` | `/api/state/sync` | Sync full `v2` state snapshot to MongoDB |
| `POST` | `/api/state/reset` | Reset DB & re-seed demo data |
| `CRUD` | `/api/categories` | Categories |
| `CRUD` | `/api/common-items` | Common Uniform Items |
| `CRUD` | `/api/uniform-types` | Uniform Types |
| `CRUD` | `/api/sizes` | Sizes |
| `GET/PUT` | `/api/category-mappings` | Category → Uniform Type & qty/person |
| `CRUD` | `/api/issues` | Uniform Issues (optional ID, special items) |
| `PATCH` | `/api/issues/:id/assign-id` | Assign Trainee ID to Pending ID issue |
| `CRUD` | `/api/stock/arrivals` | Stock Arrivals (no supplier) |
| `POST` | `/api/stock/edit` | Manual Stock Edit (separate log) |
| `CRUD` | `/api/stock/manual-edits` | Manual Stock Edit history |
| `GET` | `/api/stock/opening` | Opening balances & min overrides |
| `CRUD` | `/api/plans` | Planning & Budget scenarios |
| `CRUD` | `/api/notes` | To-Do tasks |
| `CRUD` | `/api/users` | Users (bcrypt hashed passwords) |
| `CRUD` | `/api/roles` | Roles & Permissions |
| `GET/PUT` | `/api/settings` | Branding & Appearance settings |
| `CRUD` | `/api/activity-logs` | Audit trail logs |

### Demo Accounts (Seeded)
- Super Admin: `arjun.mehta@uniformvault.in` / `Password@123`
- Store Manager: `priya.nair@uniformvault.in` / `Password@123`
- Issue Operator: `ravi.kumar@uniformvault.in` / `Password@123`
- Auditor: `sneha.iyer@uniformvault.in` / `Password@123`
