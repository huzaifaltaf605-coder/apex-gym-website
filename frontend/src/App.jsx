import React, { useState } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

import LandingPage from './landing/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterMemberPage from './pages/RegisterMemberPage';
import BmiCalculatorPage from './pages/BmiCalculatorPage';
import CalorieScannerPage from './pages/CalorieScannerPage';
import FoodDiaryPage from './pages/FoodDiaryPage';
import EditProfilePage from './pages/EditProfilePage';
import AdminSetupPage from './pages/AdminSetupPage';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminManagementPage from './pages/admin/AdminManagementPage';
import MembersPage from './pages/admin/MembersPage';
import PaymentsPage from './pages/admin/PaymentsPage';
import RedListPage from './pages/admin/RedListPage';

import MemberHomePage from './pages/member/MemberHomePage';
import AttendanceHistoryPage from './pages/member/AttendanceHistoryPage';
import RenewalPage from './pages/member/RenewalPage';
import AddonsPage from './pages/member/AddonsPage';
import AskCoachPage from './pages/member/AskCoachPage';

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-100">
      <Navbar
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        isSidebarOpen={sidebarOpen}
      />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="lg:ml-64 p-4 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}

function ProtectedRoute({ role }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <div className="p-8">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role === 'admin' && !isAdmin) return <Navigate to="/member/home" replace />;
  if (role === 'member' && isAdmin) return <Navigate to="/admin/dashboard" replace />;
  return <AppLayout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin-setup" element={<AdminSetupPage />} />

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/members" element={<MembersPage />} />
        <Route path="/admin/red-list" element={<RedListPage />} />
        <Route path="/admin/payments" element={<PaymentsPage />} />
        <Route path="/admin/admins" element={<AdminManagementPage />} />
        <Route path="/register-member" element={<RegisterMemberPage />} />
      </Route>

      <Route element={<ProtectedRoute role="member" />}>
        <Route path="/member/home" element={<MemberHomePage />} />
        <Route path="/member/attendance" element={<AttendanceHistoryPage />} />
        <Route path="/member/renew" element={<RenewalPage />} />
        <Route path="/member/addons" element={<AddonsPage />} />
        <Route path="/member/coach" element={<AskCoachPage />} />
        <Route path="/calorie-scanner" element={<CalorieScannerPage />} />
        <Route path="/food-diary" element={<FoodDiaryPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/bmi-calculator" element={<BmiCalculatorPage />} />
        <Route path="/edit-profile" element={<EditProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}