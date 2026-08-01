import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Mock data store for offline demo mode
const mockDataStore = {
  employees: [
    { id: 1, name: 'John Doe', employeeId: 'EMP001', department: 'Information Technology', email: 'john@company.com', phone: '123-456-7890', designation: 'Senior Developer', status: 'active', dateOfJoining: '2024-01-15', gender: 'Male', address: '123 Tech Lane' },
    { id: 2, name: 'Jane Smith', employeeId: 'EMP002', department: 'Human Resources', email: 'jane@company.com', phone: '123-456-7891', designation: 'HR Manager', status: 'active', dateOfJoining: '2023-06-10', gender: 'Female', address: '456 HR Blvd' },
    { id: 3, name: 'Bob Johnson', employeeId: 'EMP003', department: 'Marketing', email: 'bob@company.com', phone: '123-456-7892', designation: 'Marketing Lead', status: 'on_leave', dateOfJoining: '2024-03-01', gender: 'Male', address: '789 Market St' },
    { id: 4, name: 'Alice Brown', employeeId: 'EMP004', department: 'Information Technology', email: 'alice@company.com', phone: '123-456-7893', designation: 'Developer', status: 'active', dateOfJoining: '2025-01-10', gender: 'Female', address: '101 Dev Road' },
    { id: 5, name: 'Charlie Wilson', employeeId: 'EMP005', department: 'Sales', email: 'charlie@company.com', phone: '123-456-7894', designation: 'Sales Manager', status: 'active', dateOfJoining: '2024-11-20', gender: 'Male', address: '202 Sales Way' },
    { id: 6, name: 'Diana Prince', employeeId: 'EMP006', department: 'Finance', email: 'diana@company.com', phone: '123-456-7895', designation: 'Finance Analyst', status: 'inactive', dateOfJoining: '2022-09-05', gender: 'Female', address: '303 Wealth Ave' },
    { id: 7, name: 'Ethan Hunt', employeeId: 'EMP007', department: 'Operations', email: 'ethan@company.com', phone: '123-456-7896', designation: 'Operations Manager', status: 'active', dateOfJoining: '2023-10-12', gender: 'Male', address: '404 Mission Rd' },
    { id: 8, name: 'Fiona Gallagher', employeeId: 'EMP008', department: 'Customer Support', email: 'fiona@company.com', phone: '123-456-7897', designation: 'Support Lead', status: 'active', dateOfJoining: '2024-05-18', gender: 'Female', address: '505 Care Sq' },
  ],
  attendance: [
    { id: 1, employee: 'John Doe', employeeId: 'EMP001', department: 'Information Technology', date: '2026-07-19', timeIn: '09:05 AM', timeOut: '06:30 PM', hours: '9.4', status: 'Present' },
    { id: 2, employee: 'Jane Smith', employeeId: 'EMP002', department: 'Human Resources', date: '2026-07-19', timeIn: '08:55 AM', timeOut: '05:30 PM', hours: '8.6', status: 'Present' },
    { id: 3, employee: 'Bob Johnson', employeeId: 'EMP003', department: 'Marketing', date: '2026-07-19', timeIn: '-', timeOut: '-', hours: '-', status: 'Leave' },
    { id: 4, employee: 'Alice Brown', employeeId: 'EMP004', department: 'Information Technology', date: '2026-07-19', timeIn: '09:12 AM', timeOut: '06:05 PM', hours: '8.9', status: 'Present' },
    { id: 5, employee: 'Charlie Wilson', employeeId: 'EMP005', department: 'Sales', date: '2026-07-19', timeIn: '-', timeOut: '-', hours: '-', status: 'Absent' },
  ],
  leaves: [
    { id: 1, employee: 'John Doe', employeeId: 'EMP001', type: 'Annual', startDate: '2026-07-24', endDate: '2026-07-26', days: 3, reason: 'Family vacation', status: 'pending' },
    { id: 2, employee: 'Jane Smith', employeeId: 'EMP002', type: 'Sick', startDate: '2026-07-05', endDate: '2026-07-06', days: 2, reason: 'Fever', status: 'approved' },
    { id: 3, employee: 'Bob Johnson', employeeId: 'EMP003', type: 'Annual', startDate: '2026-07-15', endDate: '2026-07-19', days: 5, reason: 'Travel', status: 'pending' },
    { id: 4, employee: 'Alice Brown', employeeId: 'EMP004', type: 'Sick', startDate: '2026-07-01', endDate: '2026-07-01', days: 1, reason: 'Doctor appointment', status: 'rejected' },
  ],
  regularizations: [
    { id: 1, employee: 'John Doe', employeeId: 'EMP001', date: '2026-07-15', missingCheckOut: '06:00 PM', requestedTime: '06:30 PM', approvedTime: '06:30 PM', reason: 'Forgot to check out', status: 'approved' },
    { id: 2, employee: 'Jane Smith', employeeId: 'EMP002', date: '2026-07-18', missingCheckOut: '06:00 PM', requestedTime: '06:15 PM', approvedTime: '-', reason: 'System crash', status: 'pending' },
    { id: 3, employee: 'Bob Johnson', employeeId: 'EMP003', date: '2026-07-17', missingCheckOut: '05:30 PM', requestedTime: '05:45 PM', approvedTime: '-', reason: 'Forgot check out', status: 'pending' },
  ]
};

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If authorization issue, clean tokens and redirect
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      localStorage.removeItem('user_role');
      window.location.href = '/login';
      return Promise.reject(error);
    }

    if (import.meta.env.VITE_DEMO_MODE === 'true') {
      // Network connection errors or 404s (e.g. backend is not running)
      const config = error.config;
      const url = config?.url || '';
      const method = config?.method || 'get';

      console.warn(`Backend connection failed. Intercepting ${method.toUpperCase()} ${url} with mockup data.`);

      // Mock responses matching endpoints
      if (url.includes('/auth/login/')) {
        const body = JSON.parse(config.data || '{}');
        const role = body.username?.includes('admin') || body.username === 'hr' ? 'hr' : 'employee';
        const user = {
          id: role === 'hr' ? 99 : 1,
          username: body.username,
          role: role,
          name: role === 'hr' ? 'HR Admin' : 'John Doe',
          email: `${body.username}@company.com`,
          employeeId: role === 'hr' ? 'HR001' : 'EMP001',
          designation: role === 'hr' ? 'HR Specialist' : 'Senior Developer',
          department: role === 'hr' ? 'Human Resources' : 'Information Technology',
          phone: '123-456-7890'
        };
        return Promise.resolve({ data: { access_token: 'mock_token_' + Date.now(), user, user_role: role } });
      }

      if (url.includes('/auth/change-password/')) {
        return Promise.resolve({ data: { message: 'Password changed successfully.' } });
      }

      if (url.includes('/auth/request-password-reset/')) {
        return Promise.resolve({ data: { message: 'If this account exists, HR has been notified.' } });
      }

      if (url.includes('/employees/reset-requests/')) {
        return Promise.resolve({ data: [
          { id: 1, employee_id: 'EMP001', employee_name: 'John Doe', requested_at: new Date().toISOString() }
        ] });
      }

      if (url.includes('/reset-password/')) {
        return Promise.resolve({ data: { message: 'Password reset successful.', temporary_password: 'temp_' + Math.floor(1000 + Math.random() * 9000) } });
      }

      if (url.includes('/employees/')) {
        if (method === 'post') {
          const body = JSON.parse(config.data || '{}');
          const newEmp = { id: Date.now(), ...body, status: body.status || 'active' };
          mockDataStore.employees.push(newEmp);
          return Promise.resolve({ data: newEmp });
        }
        if (method === 'put' || method === 'patch') {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 2]);
          const body = JSON.parse(config.data || '{}');
          mockDataStore.employees = mockDataStore.employees.map(e => e.id === id ? { ...e, ...body } : e);
          return Promise.resolve({ data: mockDataStore.employees.find(e => e.id === id) });
        }
        if (method === 'delete') {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 2]);
          mockDataStore.employees = mockDataStore.employees.filter(e => e.id !== id);
          return Promise.resolve({ data: { success: true } });
        }
        // Get single employee
        const parts = url.split('/');
        const lastPart = parts[parts.length - 2];
        if (lastPart && !isNaN(lastPart)) {
          const id = parseInt(lastPart);
          const emp = mockDataStore.employees.find(e => e.id === id);
          return Promise.resolve({ data: emp });
        }
        return Promise.resolve({ data: mockDataStore.employees });
      }

      if (url.includes('/attendance/')) {
        if (url.includes('/attendance/face-mark/')) {
          if (method === 'post') {
            const body = JSON.parse(config.data || '{}');
            const emp = mockDataStore.employees[0];
            const newAtt = {
              id: Date.now(),
              employee: emp.name,
              employeeId: emp.employeeId,
              department: emp.department,
              date: new Date().toISOString().split('T')[0],
              timeIn: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              timeOut: '-',
              hours: '0.0',
              status: 'Present'
            };
            return Promise.resolve({
              data: {
                message: `Check In successful for ${emp.name} at ${newAtt.timeIn}`,
                employee_name: emp.name,
                employee_id: emp.employeeId,
                action: 'check_in',
                confidence: 0.98,
                record: newAtt
              }
            });
          }
        }
        if (url.includes('/attendance/stats/')) {
          const stats = {
            total: mockDataStore.employees.length,
            present: mockDataStore.attendance.filter(a => a.status === 'Present').length,
            absent: mockDataStore.attendance.filter(a => a.status === 'Absent').length,
            late: 1,
            onLeave: mockDataStore.attendance.filter(a => a.status === 'Leave').length,
            attendanceRate: '88%',
            avgHours: '7.8h'
          };
          return Promise.resolve({ data: stats });
        }
        if (url.includes('/attendance/today/')) {
          return Promise.resolve({ data: mockDataStore.attendance });
        }
        if (method === 'post') {
          const body = JSON.parse(config.data || '{}');
          const emp = mockDataStore.employees.find(e => e.employeeId === body.employeeId || e.id === parseInt(body.employeeId)) || mockDataStore.employees[0];
          const newAtt = {
            id: Date.now(),
            employee: emp.name,
            employeeId: emp.employeeId,
            department: emp.department,
            date: new Date().toISOString().split('T')[0],
            timeIn: body.type === 'check_in' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:05 AM',
            timeOut: body.type === 'check_out' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
            hours: body.type === 'check_out' ? '8.5' : '-',
            status: 'Present'
          };
          
          // Update mock store
          const existingIdx = mockDataStore.attendance.findIndex(a => a.employeeId === emp.employeeId);
          if (existingIdx >= 0) {
            mockDataStore.attendance[existingIdx] = { ...mockDataStore.attendance[existingIdx], ...newAtt };
          } else {
            mockDataStore.attendance.push(newAtt);
          }
          return Promise.resolve({ data: newAtt });
        }
        return Promise.resolve({ data: mockDataStore.attendance });
      }

      if (url.includes('/leaves/')) {
        if (method === 'post') {
          const body = JSON.parse(config.data || '{}');
          const newLeave = {
            id: Date.now(),
            employee: 'John Doe',
            employeeId: 'EMP001',
            days: 3,
            status: 'pending',
            ...body
          };
          mockDataStore.leaves.push(newLeave);
          return Promise.resolve({ data: newLeave });
        }
        if (url.includes('/approve/')) {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 3]);
          mockDataStore.leaves = mockDataStore.leaves.map(l => l.id === id ? { ...l, status: 'approved' } : l);
          return Promise.resolve({ data: mockDataStore.leaves.find(l => l.id === id) });
        }
        if (url.includes('/reject/')) {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 3]);
          mockDataStore.leaves = mockDataStore.leaves.map(l => l.id === id ? { ...l, status: 'rejected' } : l);
          return Promise.resolve({ data: mockDataStore.leaves.find(l => l.id === id) });
        }
        return Promise.resolve({ data: mockDataStore.leaves });
      }

      if (url.includes('/regularization/')) {
        if (method === 'post') {
          const body = JSON.parse(config.data || '{}');
          const newReg = {
            id: Date.now(),
            employee: 'John Doe',
            employeeId: 'EMP001',
            missingCheckOut: '06:00 PM',
            approvedTime: '-',
            status: 'pending',
            ...body
          };
          mockDataStore.regularizations.push(newReg);
          return Promise.resolve({ data: newReg });
        }
        if (url.includes('/approve/')) {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 3]);
          mockDataStore.regularizations = mockDataStore.regularizations.map(r => r.id === id ? { ...r, status: 'approved', approvedTime: r.requestedTime } : r);
          return Promise.resolve({ data: mockDataStore.regularizations.find(r => r.id === id) });
        }
        if (url.includes('/reject/')) {
          const parts = url.split('/');
          const id = parseInt(parts[parts.length - 3]);
          mockDataStore.regularizations = mockDataStore.regularizations.map(r => r.id === id ? { ...r, status: 'rejected' } : r);
          return Promise.resolve({ data: mockDataStore.regularizations.find(r => r.id === id) });
        }
        return Promise.resolve({ data: mockDataStore.regularizations });
      }

      if (url.includes('/reports/')) {
        return Promise.resolve({ data: mockDataStore.attendance });
      }

      if (url.includes('/analytics/')) {
        if (url.includes('/departments/')) {
          return Promise.resolve({ data: [
            { name: 'IT', count: 12 },
            { name: 'HR', count: 8 },
            { name: 'Marketing', count: 6 },
            { name: 'Sales', count: 5 },
            { name: 'Finance', count: 7 },
            { name: 'Operations', count: 7 }
          ]});
        }
        if (url.includes('/trend/')) {
          return Promise.resolve({ data: [
            { date: 'Week 1', present: 85, absent: 10, leave: 5 },
            { date: 'Week 2', present: 92, absent: 5, leave: 3 },
            { date: 'Week 3', present: 89, absent: 8, leave: 3 },
            { date: 'Week 4', present: 94, absent: 4, leave: 2 }
          ]});
        }
        return Promise.resolve({ data: {
          attendanceRate: '88%',
          dailyTrend: [
            { date: 'Mon', Present: 35, Absent: 5, Late: 5 },
            { date: 'Tue', Present: 38, Absent: 4, Late: 3 },
            { date: 'Wed', Present: 40, Absent: 2, Late: 3 },
            { date: 'Thu', Present: 37, Absent: 5, Late: 3 },
            { date: 'Fri', Present: 39, Absent: 3, Late: 3 },
          ]
        }});
      }
    }

    return Promise.reject(error);
  }
);

export const API = {
  // Auth
  login: (credentials) => api.post('/auth/login/', credentials),
  logout: () => api.post('/auth/logout/'),
  changePassword: (data) => api.post('/auth/change-password/', data),
  
  // Password Reset
  requestPasswordReset: (data) => api.post('/auth/request-password-reset/', data),
  getResetRequests: () => api.get('/employees/reset-requests/'),
  resetPassword: (id, data) => api.post(`/employees/${id}/reset-password/`, data),
  
  // Employees
  getEmployees: (params) => api.get('/employees/', { params }),
  getEmployee: (id) => api.get(`/employees/${id}/`),
  createEmployee: (data) => api.post('/employees/', data),
  updateEmployee: (id, data) => api.put(`/employees/${id}/`, data),
  deleteEmployee: (id) => api.delete(`/employees/${id}/`),
  
  // Attendance
  getAttendance: (params) => api.get('/attendance/', { params }),
  markAttendance: (data) => api.post('/attendance/', data),
  faceMarkAttendance: (data) => api.post('/attendance/face-mark/', data),
  getTodayAttendance: () => api.get('/attendance/today/'),
  getAttendanceStats: () => api.get('/attendance/stats/'),
  
  // Leave Management
  getLeaves: (params) => api.get('/leaves/', { params }),
  createLeave: (data) => api.post('/leaves/', data),
  updateLeave: (id, data) => api.put(`/leaves/${id}/`, data),
  deleteLeave: (id) => api.delete(`/leaves/${id}/`),
  approveLeave: (id) => api.post(`/leaves/${id}/approve/`),
  rejectLeave: (id) => api.post(`/leaves/${id}/reject/`),
  
  // Regularization
  getRegularizations: (params) => api.get('/regularization/', { params }),
  createRegularization: (data) => api.post('/regularization/', data),
  approveRegularization: (id, data) => api.post(`/regularization/${id}/approve/`, data),
  rejectRegularization: (id) => api.post(`/regularization/${id}/reject/`),
  
  // Reports
  getReports: (params) => api.get('/reports/', { params }),
  exportReport: (format, params) => api.get(`/reports/export/${format}/`, { 
    params, 
    responseType: 'blob' 
  }),
  
  // Analytics
  getAnalytics: () => api.get('/analytics/'),
  getDepartmentStats: () => api.get('/attendance/departments/'),
  getAttendanceTrend: (params) => api.get('/attendance/trend/', { params }),

  // Departments
  getDepartments: () => api.get('/departments/'),

  // Notifications
  getNotifications: () => api.get('/notifications/'),
  markNotificationRead: (id) => api.post(`/notifications/${id}/mark-read/`),
  markAllNotificationsRead: () => api.post('/notifications/mark-all-read/'),
};

export default api;