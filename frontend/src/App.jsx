import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './layouts/AppLayout';
import { ToastContainer } from './components/ui/Feedback';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/Dashboard';
import { UniformDashboardPage } from './pages/UniformDashboard';
import { IssuePage } from './pages/Issue';
import { ReportsPage } from './pages/Reports';
import { StockPage } from './pages/Stock';
import { PlansBudgetPage } from './pages/PlansBudget';
import { NotesPage } from './pages/Notes';
import { AdminPanelPage } from './pages/AdminPanel';

function AppRoutes() {
  const { isAuthenticated } = useApp();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/" element={<DashboardPage />} />
        <Route path="/uniform-dashboard" element={<UniformDashboardPage />} />
        <Route path="/issue" element={<IssuePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/plans" element={<PlansBudgetPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/admin" element={<AdminPanelPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
