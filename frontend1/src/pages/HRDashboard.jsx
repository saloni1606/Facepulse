import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaUsers, FaCheckCircle, FaTimesCircle, FaUserClock, 
  FaBuilding, FaPlus, FaEdit, FaTrash, FaEye, FaSearch, 
  FaUserPlus, FaClipboardList, FaChartPie, 
  FaRegClock, FaClock, FaPercent, FaBriefcase, FaEnvelope, FaPhone, FaKey
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line 
} from 'recharts';
import DashboardCard from '../components/DashboardCard';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API } from '../services/api';

const HRDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]); // real Department objects {id, name, ...}
  const [resetRequests, setResetRequests] = useState([]);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);
  const [attendanceToday, setAttendanceToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);
  
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    onLeave: 0,
    attendanceRate: '0%',
    avgHours: '0h'
  });

  const [deptChartData, setDeptChartData] = useState([]);
  const [trendChartData, setTrendChartData] = useState([]);
  const [ratioChartData, setRatioChartData] = useState([]);

  // formData keys now match what the backend's EmployeeCreateSerializer /
  // EmployeeSerializer actually expect (see api/serializers.py).
  const emptyFormData = {
    name: '',
    employee_id: '',
    department: '',   // Department PK (id), not a name string
    email: '',
    phone: '',
    designation: '',
    gender: 'Male',
    date_of_joining: '',
    address: '',
  };
  const [formData, setFormData] = useState(emptyFormData);

  const fetchDashboardData = async () => {
    setLoading(true);
    // Each section is fetched independently — one section failing must
    // never prevent the others (e.g. Reset Requests) from loading.
    try {
      const empRes = await API.getEmployees();
      setEmployees(empRes.data.results || empRes.data);
    } catch (err) { console.error('employees:', err); }

    try {
      const deptListRes = await API.getDepartments();
      setDepartments(deptListRes.data.results || deptListRes.data);
    } catch (err) { console.error('departments:', err); }

    try {
      const statsRes = await API.getAttendanceStats();
      const statsData = statsRes.data;
      setStats(statsData);
      setRatioChartData([
        { name: 'Present', value: statsData.present },
        { name: 'Absent', value: statsData.absent },
        { name: 'On Leave', value: statsData.onLeave },
      ]);
    } catch (err) { console.error('stats:', err); }

    try {
      const attRes = await API.getTodayAttendance();
      setAttendanceToday(attRes.data.records || []);
    } catch (err) { console.error('today attendance:', err); }

    try {
      const deptRes = await API.getDepartmentStats();
      setDeptChartData(deptRes.data);
    } catch (err) { console.error('dept stats:', err); }

    try {
      const trendRes = await API.getAttendanceTrend();
      setTrendChartData(trendRes.data);
    } catch (err) { console.error('trend:', err); }

    try {
      const resetRes = await API.getResetRequests();
      setResetRequests(resetRes.data);
    } catch (err) {
      console.error('reset requests:', err);
      addToast('Failed to load password reset requests.', 'error');
    }

    setLoading(false);
  };

  const handleResetPassword = async (employeeDbId, employeeName) => {
    try {
      const response = await API.resetPassword(employeeDbId, {});
      const tempPass = response.data.temporary_password;
      setTempPasswordInfo({ employeeName, tempPassword: tempPass });
      addToast(`Password reset successful for ${employeeName}`, 'success');
      const resetRes = await API.getResetRequests();
      setResetRequests(resetRes.data);
    } catch (err) {
      console.error(err);
      addToast('Failed to reset password.', 'error');
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const filteredEmployees = employees.filter(emp =>
    emp.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    emp.department_name?.toLowerCase().includes(search.toLowerCase()) ||
    emp.employee_id?.toLowerCase().includes(search.toLowerCase()) ||
    emp.email?.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = () => {
    navigate('/register-employee');
  };

  const handleEdit = (emp) => {
    setEditingEmployee(emp);
    setFormData({
      name: emp.full_name || '',
      employee_id: emp.employee_id || '',
      department: emp.department || '', // this is already the Department id from the API
      email: emp.email || '',
      phone: emp.phone || '',
      designation: emp.designation || '',
      gender: emp.gender || 'Male',
      date_of_joining: emp.date_of_joining || '',
      address: emp.address || '',
    });
    setShowAddModal(true);
  };

  const handleViewDetails = (emp) => {
    setSelectedEmployee(emp);
    setShowDetailModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this employee record?')) {
      try {
        await API.deleteEmployee(id);
        addToast('Employee deleted successfully.', 'success');
        fetchDashboardData();
      } catch (err) {
        addToast('Delete failed: ' + err.message, 'error');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingEmployee) {
        await API.updateEmployee(editingEmployee.id, formData);
        addToast('Employee updated successfully.', 'success');
      }
      setShowAddModal(false);
      fetchDashboardData();
    } catch (err) {
      setLoading(false);
      addToast(err.message || 'Action failed.', 'error');
    }
  };

  const COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6'];

  if (loading) return <Loader fullScreen text="Booting HR Panel modules..." />;

  return (
    <div className="space-y-6 fade-in">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">HR Control Dashboard</h1>
          <p className="text-gray-400 text-sm">Welcome back, {user?.name || 'HR Admin'}! Here's today's overview.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleAdd} className="btn-primary flex items-center gap-2 font-semibold">
            <FaUserPlus /> Register Employee
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <DashboardCard icon={FaUsers} label="Total Employees" value={stats.total} color="blue" />
        <DashboardCard icon={FaCheckCircle} label="Present Today" value={stats.present} color="green" />
        <DashboardCard icon={FaTimesCircle} label="Absent Today" value={stats.absent} color="red" />
        <DashboardCard icon={FaClock} label="Late Arrivals" value={stats.late} color="orange" />
        <DashboardCard icon={FaUserClock} label="On Leave" value={stats.onLeave} color="purple" />
        <DashboardCard icon={FaPercent} label="Attendance %" value={stats.attendanceRate} color="cyan" />
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: FaUserPlus, label: 'Add Employee', path: '/register-employee', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
          { icon: FaClipboardList, label: 'Leave Approvals', path: '/leave-management', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
          { icon: FaRegClock, label: 'Regularizations', path: '/regularization', color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
        ].map((item, index) => (
          <button
            key={index}
            onClick={() => navigate(item.path)}
            className="card flex items-center gap-4 bg-dark-card/40 border border-dark-border hover:border-primary-500/35 transition-all text-left p-4 p-5 hover:shadow-2xl"
          >
            <div className={`p-3 rounded-xl border ${item.color}`}>
              <item.icon className="text-xl" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">{item.label}</p>
              <p className="text-[10px] text-gray-500">Launch Module</p>
            </div>
          </button>
        ))}
      </div>

      {/* Recharts Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Present vs Absent Ratio (Pie/Donut) */}
        <div className="card lg:col-span-4 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaChartPie className="text-primary-500" /> Attendance Ratio
          </h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ratioChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {ratioChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Distribution (Bar) */}
        <div className="card lg:col-span-4 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaBuilding className="text-primary-500" /> Headcount by Department
          </h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={8} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={8} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]}>
                  {deptChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 1) % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Trend (Line) */}
        <div className="card lg:col-span-4 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaRegClock className="text-primary-500" /> Attendance Trends
          </h3>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={9} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={9} tickLine={false} domain={[50, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="present" name="Present %" stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recent Attendance (Check-ins table) */}
        <div className="card lg:col-span-5 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaRegClock className="text-primary-500" /> Recent Attendance Logs
          </h3>
          <div className="overflow-y-auto max-h-[350px] pr-1">
            {attendanceToday.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No clock-ins recorded today.</p>
            ) : (
              <div className="space-y-3">
                {attendanceToday.map((log) => (
                  <div key={log.id} className="p-3 bg-dark-bg/60 rounded-xl border border-dark-border/40 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">{log.employee}</p>
                      <p className="text-[10px] text-gray-500">{log.employeeId} · {log.department}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-300">In: {log.timeIn}</p>
                      <p className="text-[10px] text-gray-500">Out: {log.timeOut || '--:--'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Employee Directory Table */}
        <div className="card lg:col-span-7 bg-dark-card/40 glass border border-dark-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 border-b border-dark-border pb-3">
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <FaUsers className="text-primary-500" /> Employee Directory
            </h3>
            <SearchBar 
              value={search} 
              onChange={setSearch} 
              placeholder="Search..." 
              className="w-full sm:w-60"
              onClear={() => setSearch('')}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50">
                  <th className="pb-3">Employee</th>
                  <th className="pb-3">ID</th>
                  <th className="pb-3">Department</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-dark-hover/30 transition-colors">
                    <td className="py-2.5 font-medium text-white flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-primary-600/10 text-primary-400 flex items-center justify-center font-bold text-xs border border-primary-500/20">
                        {emp.full_name?.charAt(0)}
                      </div>
                      <span>{emp.full_name}</span>
                    </td>
                    <td className="py-2.5 text-gray-400">{emp.employee_id}</td>
                    <td className="py-2.5">
                      <span className="bg-primary-950/80 border border-primary-500/20 text-primary-400 px-2 py-0.5 rounded-full text-[10px]">
                        {emp.department_name}
                      </span>
                    </td>
                    <td className="py-2.5 text-gray-400">{emp.designation}</td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => handleViewDetails(emp)}
                          className="p-1 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20 rounded text-blue-400 transition-all"
                          title="View Profile"
                        >
                          <FaEye />
                        </button>
                        <button 
                          onClick={() => handleEdit(emp)}
                          className="p-1 hover:bg-yellow-500/10 border border-transparent hover:border-yellow-500/20 rounded text-yellow-400 transition-all"
                          title="Edit Details"
                        >
                          <FaEdit />
                        </button>
                        <button 
                          onClick={() => handleDelete(emp.id)}
                          className="p-1 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded text-red-400 transition-all"
                          title="Delete Record"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Password Reset Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <div className="card lg:col-span-12 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-sm text-white mb-4 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaKey className="text-orange-500" /> Password Reset Requests
          </h3>
          
          <div className="overflow-x-auto">
            {resetRequests.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">No pending password reset requests.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-gray-400 border-b border-dark-border/50 uppercase text-[10px] tracking-wider font-semibold">
                    <th className="pb-3">Employee Name</th>
                    <th className="pb-3">Employee ID</th>
                    <th className="pb-3">Requested At</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resetRequests.map((req) => (
                    <tr key={req.id} className="border-b border-dark-border/30 hover:bg-dark-hover/30 transition-colors">
                      <td className="py-3 font-semibold text-white">{req.employee_name}</td>
                      <td className="py-3 text-gray-300">{req.employee_id}</td>
                      <td className="py-3 text-gray-400">{new Date(req.requested_at).toLocaleString()}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleResetPassword(req.employee_db_id, req.employee_name)}
                          className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white font-semibold rounded-lg transition-colors shadow-md text-[11px]"
                        >
                          Reset & Show Temp Pass
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Profile Dialog */}
      <Modal 
        isOpen={showAddModal} 
        onClose={() => setShowAddModal(false)} 
        title={editingEmployee ? 'Modify Employee Profile' : 'Register New Employee'}
        size="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="input-label">Full Name</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                className="input-field py-2" 
                required 
              />
            </div>
            <div>
              <label className="input-label">Employee ID</label>
              <input 
                type="text" 
                value={formData.employee_id} 
                onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })} 
                className="input-field py-2" 
                disabled={!!editingEmployee}
                required 
              />
            </div>
            <div>
              <label className="input-label">Department</label>
              <select 
                value={formData.department} 
                onChange={(e) => setFormData({ ...formData, department: e.target.value })} 
                className="input-field py-2" 
                required
              >
                <option value="">Select Department</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Designation</label>
              <input 
                type="text" 
                value={formData.designation} 
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })} 
                className="input-field py-2" 
                placeholder="e.g., Software Architect"
              />
            </div>
            <div>
              <label className="input-label">Email</label>
              <input 
                type="email" 
                value={formData.email} 
                onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                className="input-field py-2" 
                required 
              />
            </div>
            <div>
              <label className="input-label">Phone</label>
              <input 
                type="tel" 
                value={formData.phone} 
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                className="input-field py-2" 
              />
            </div>
            <div>
              <label className="input-label">Gender</label>
              <select 
                value={formData.gender} 
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })} 
                className="input-field py-2"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="input-label">Date of Joining</label>
              <input 
                type="date" 
                value={formData.date_of_joining} 
                onChange={(e) => setFormData({ ...formData, date_of_joining: e.target.value })} 
                className="input-field py-2"
                required
              />
            </div>
          </div>
          <div>
            <label className="input-label">Residential Address</label>
            <textarea 
              value={formData.address} 
              onChange={(e) => setFormData({ ...formData, address: e.target.value })} 
              className="input-field resize-none py-2"
              rows="2"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 py-2 rounded-xl font-bold">
              {editingEmployee ? 'Apply Changes' : 'Enroll Employee'}
            </button>
            <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary py-2 rounded-xl font-bold text-gray-400 hover:text-white border border-dark-border">
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* Employee Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Employee File Details"
        size="max-w-md"
      >
        {selectedEmployee && (
          <div className="space-y-4 text-xs text-gray-300">
            <div className="flex items-center gap-4 border-b border-dark-border pb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-600 to-blue-700 flex items-center justify-center font-bold text-white text-lg">
                {selectedEmployee.full_name?.charAt(0)}
              </div>
              <div>
                <h4 className="text-base font-bold text-white">{selectedEmployee.full_name}</h4>
                <p className="text-gray-400 text-xs">{selectedEmployee.designation} · {selectedEmployee.employee_id}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Joined: {selectedEmployee.date_of_joining || 'N/A'}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="flex items-center gap-2"><FaBuilding className="text-primary-400 text-sm" /> <strong>Dept:</strong> {selectedEmployee.department_name}</p>
              <p className="flex items-center gap-2"><FaEnvelope className="text-primary-400 text-sm" /> <strong>Email:</strong> {selectedEmployee.email}</p>
              <p className="flex items-center gap-2"><FaPhone className="text-primary-400 text-sm" /> <strong>Phone:</strong> {selectedEmployee.phone || 'N/A'}</p>
              <p className="flex items-center gap-2"><FaUserClock className="text-primary-400 text-sm" /> <strong>Gender:</strong> {selectedEmployee.gender || 'Male'}</p>
              <p className="flex items-start gap-2"><FaClipboardList className="text-primary-400 text-sm mt-0.5" /> <strong>Address:</strong> {selectedEmployee.address || 'No address specified.'}</p>
            </div>
            
            <div className="pt-3 border-t border-dark-border flex justify-end">
              <button 
                type="button" 
                onClick={() => setShowDetailModal(false)} 
                className="btn-secondary py-1.5 px-4 rounded-xl border border-dark-border text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Temporary Password Success Modal */}
      {tempPasswordInfo && (
        <div className="fixed inset-0 bg-[#0B1120]/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-dark-card border border-orange-500/30 rounded-3xl p-8 max-w-sm w-full text-center glass shadow-2xl">
            <div className="w-16 h-16 bg-orange-500/10 border-2 border-orange-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaKey className="text-orange-400 text-3xl" />
            </div>
            <h3 className="text-2xl font-extrabold text-white">Temporary Password</h3>
            <p className="text-gray-400 text-sm mt-3 leading-relaxed">
              The password for <strong className="text-white">{tempPasswordInfo.employeeName}</strong> has been reset.
            </p>
            <div className="mt-4 p-4 bg-dark-bg border border-dark-border rounded-2xl flex flex-col items-center justify-center">
              <span className="text-xs text-gray-500 mb-1 uppercase font-bold tracking-wider">Temporary Password</span>
              <span className="text-2xl font-mono font-extrabold text-orange-400 select-all tracking-widest">{tempPasswordInfo.tempPassword}</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-2">Double-click or drag to copy. Share this temporary password securely with the employee. They will be forced to change it upon login.</p>
            <button
              onClick={() => setTempPasswordInfo(null)}
              className="btn-primary mt-6 w-full py-3 rounded-xl font-bold tracking-wider"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRDashboard;
