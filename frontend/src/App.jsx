import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './layouts/AppLayout';
import { ToastContainer } from './components/ui/Feedback';
import { DashboardPage } from './pages/Dashboard';
import { UniformDashboardPage } from './pages/UniformDashboard';
import { IssuePage } from './pages/Issue';
import { ReportsPage } from './pages/Reports';
import { StockPage } from './pages/Stock';
import { PlansBudgetPage } from './pages/PlansBudget';
import { NotesPage } from './pages/Notes';
import { AdminPanelPage } from './pages/AdminPanel';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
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
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
