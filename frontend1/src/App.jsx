import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Loader from './components/Loader';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import HRDashboard from './pages/HRDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import RegisterEmployee from './pages/RegisterEmployee';
import MarkAttendance from './pages/MarkAttendance';
import AttendanceHistory from './pages/AttendanceHistory';
import LeaveManagement from './pages/LeaveManagement';
import Regularization from './pages/Regularization';
import Reports from './pages/Reports';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import ForgotPassword from './pages/ForgotPassword';

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, userRole } = useAuth();

  const getPageTitle = () => {
    const path = window.location.pathname;
    const titles = {
      '/hr-dashboard': 'HR Dashboard',
      '/employee-dashboard': 'Employee Dashboard',
      '/register-employee': 'Register Employee',
      '/attendance-history': 'Attendance History',
      '/leave-management': 'Leave Management',
      '/regularization': 'Regularization',
      '/reports': 'Reports',
      '/analytics': 'Analytics',
      '/settings': 'Settings',
    };
    return titles[path] || 'Dashboard';
  };

  return (
    <div className="flex min-h-screen bg-dark-bg">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <div className="flex-1 flex flex-col md:ml-64">
        <Navbar 
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          title={getPageTitle()}
          subtitle={userRole === 'hr' ? 'HR Admin Panel' : 'Employee Portal'}
        />
        
        <main className="flex-1 p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Routes>
              <Route path="/hr-dashboard" element={<HRDashboard />} />
              <Route path="/employee-dashboard" element={<EmployeeDashboard />} />
              <Route path="/register-employee" element={<RegisterEmployee />} />
              <Route path="/attendance-history" element={<AttendanceHistory />} />
              <Route path="/leave-management" element={<LeaveManagement />} />
              <Route path="/regularization" element={<Regularization />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
};

import ChangePassword from './pages/ChangePassword';

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/attendance" element={<MarkAttendance />} />
            <Route 
              path="/change-password" 
              element={
                <ProtectedRoute>
                  <ChangePassword />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/*" 
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;