import React, { useState, useEffect } from 'react';
import { 
  FaUser, FaCalendarCheck, FaClock, FaChartLine, 
  FaCalendarAlt, FaBriefcase, FaEnvelope, FaPhone,
  FaBuilding, FaUserTie, FaCheckCircle, FaTimesCircle,
  FaHistory 
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import DashboardCard from '../components/DashboardCard';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API } from '../services/api';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [attendanceData, setAttendanceData] = useState([]);
  const [stats, setStats] = useState({
    attendance: '0%',
    todayStatus: 'Absent',
    workingHours: '0h',
    leaveBalance: 12,
    pendingRequests: 0,
    presentDays: 0,
    absentDays: 0,
    leaveDays: 0
  });

  const formatTime = (isoString) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '-';
    }
  };

  const loadPersonalData = async () => {
    try {
      // 1. Fetch all attendance logs and filter for this employee
      const attRes = await API.getAttendance();
      const attList = attRes.data.results || attRes.data;
      const myLogs = attList.filter(log => log.employee_id_str === user?.employeeId || log.employee_id_str === 'EMP001');
      setAttendanceData(myLogs.slice(0, 6)); // Show last 6 logs

      // 2. Fetch all leave requests and filter for this employee
      const leaveRes = await API.getLeaves();
      const leaveList = leaveRes.data.results || leaveRes.data;
      const myPendingLeaves = leaveList.filter(l => (l.employee_id === user?.employeeId || l.employee_id === 'EMP001') && l.status?.toLowerCase() === 'pending').length;

      // 3. Fetch all regularization requests and filter for this employee
      const regRes = await API.getRegularizations();
      const regList = regRes.data.results || regRes.data || [];
      const myPendingRegs = regList.filter(r => (r.employee_id === user?.employeeId || r.employee_id === 'EMP001') && r.status?.toLowerCase() === 'pending').length;

      // Calculate stats based on logs
      const presentDays = myLogs.filter(l => ['present', 'late', 'half_day'].includes(l.status?.toLowerCase())).length;
      const absentDays = myLogs.filter(l => l.status?.toLowerCase() === 'absent').length;
      const leaveDays = myLogs.filter(l => l.status?.toLowerCase() === 'on_leave').length;
      const totalCount = myLogs.length || 1;
      const rate = `${Math.round((presentDays / totalCount) * 100)}%`;
      
      // Check today's status
      const today = new Date().toISOString().split('T')[0];
      const todayLog = myLogs.find(l => l.date === today);
      const todayStatus = todayLog ? (todayLog.status?.charAt(0).toUpperCase() + todayLog.status?.slice(1).replace('_', ' ')) : 'Absent';
      const workingHours = todayLog && todayLog.check_out ? `${todayLog.hours_worked}h` : '0h';

      setStats({
        attendance: rate,
        todayStatus,
        workingHours,
        leaveBalance: 12 - leaveDays,
        pendingRequests: myPendingLeaves + myPendingRegs,
        presentDays,
        absentDays,
        leaveDays
      });

      setLoading(false);
    } catch (err) {
      console.error(err);
      addToast('Failed to sync personal dashboard data.', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPersonalData();
  }, [user]);

  if (loading) return <Loader fullScreen text="Syncing personal terminal..." />;

  return (
    <div className="space-y-6 fade-in">
      {/* Header banner */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Employee Hub</h1>
        <p className="text-gray-400 text-sm">Welcome back, {user?.name || 'Employee'}! Access your shift logs and requests.</p>
      </div>

      {/* Profile Detail Card */}
      <div className="card bg-dark-card/45 border border-primary-500/10 glass">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-600 to-blue-700 text-white flex items-center justify-center text-2xl font-extrabold shadow-lg shadow-primary-600/35">
              {user?.name?.charAt(0) || 'E'}
            </div>
            <div>
              <div className="text-lg font-bold text-white tracking-tight">{user?.name || 'John Doe'}</div>
              <div className="text-gray-400 text-xs font-semibold">{user?.designation || 'Software Engineer'} · {user?.employeeId || 'EMP001'}</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500 font-medium">
                <span className="flex items-center gap-1">
                  <FaBuilding className="text-primary-400" /> {user?.department || 'Information Technology'}
                </span>
                <span className="flex items-center gap-1">
                  <FaEnvelope className="text-primary-400" /> {user?.email || 'john@company.com'}
                </span>
                <span className="flex items-center gap-1">
                  <FaPhone className="text-primary-400" /> {user?.phone || '123-456-7890'}
                </span>
              </div>
            </div>
          </div>
          
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full md:w-auto">
            <div className="text-center p-3 bg-dark-bg/60 rounded-xl border border-dark-border/40 min-w-[100px]">
              <div className="text-lg font-extrabold text-green-400">{stats.attendance}</div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Attendance</div>
            </div>
            <div className="text-center p-3 bg-dark-bg/60 rounded-xl border border-dark-border/40 min-w-[100px]">
              <div className="text-lg font-extrabold text-blue-400">{stats.workingHours}</div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Today's Hours</div>
            </div>
            <div className="text-center p-3 bg-dark-bg/60 rounded-xl border border-dark-border/40 min-w-[100px]">
              <div className="text-lg font-extrabold text-purple-400">{stats.leaveBalance}</div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Leave Balance</div>
            </div>
            <div className="text-center p-3 bg-dark-bg/60 rounded-xl border border-dark-border/40 min-w-[100px]">
              <div className="text-lg font-extrabold text-orange-400">{stats.pendingRequests}</div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Pending Requests</div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard 
          icon={FaCheckCircle} 
          label="Present Days" 
          value={stats.presentDays} 
          color="green"
          subtext="This month"
        />
        <DashboardCard 
          icon={FaTimesCircle} 
          label="Absent Days" 
          value={stats.absentDays} 
          color="red"
          subtext="This month"
        />
        <DashboardCard 
          icon={FaCalendarAlt} 
          label="Leave Days" 
          value={stats.leaveDays} 
          color="orange"
          subtext="This month"
        />
        <DashboardCard 
          icon={FaChartLine} 
          label="Attendance rate" 
          value={stats.attendance} 
          color="blue"
          subtext="Net rate"
        />
      </div>

      {/* Attendance History logs */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border pb-3">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <FaHistory className="text-primary-500" /> Recent Shift Clockings
          </h3>
          <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Last 6 records</span>
        </div>
        
        {attendanceData.length === 0 ? (
          <p className="text-xs text-gray-500 py-8 text-center">No clocking records detected.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50">
                  <th className="pb-3">Log Date</th>
                  <th className="pb-3">Clock-In Time</th>
                  <th className="pb-3">Clock-Out Time</th>
                  <th className="pb-3">Duration</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30">
                {attendanceData.map((record, index) => (
                  <tr key={index} className="hover:bg-dark-hover/30 transition-colors">
                    <td className="py-2.5 font-medium text-white">{record.date}</td>
                    <td className="py-2.5 text-gray-400">{record.check_in ? formatTime(record.check_in) : '-'}</td>
                    <td className="py-2.5 text-gray-400">{record.check_out ? formatTime(record.check_out) : '-'}</td>
                    <td className="py-2.5 text-gray-400">{record.hours_worked} hours</td>
                    <td className="py-2.5">
                      <span className={`status-badge ${
                        ['present', 'late', 'half_day'].includes(record.status?.toLowerCase()) ? 'status-present' :
                        record.status?.toLowerCase() === 'on_leave' ? 'status-leave' : 'status-absent'
                      }`}>
                        {record.status ? record.status.charAt(0).toUpperCase() + record.status.slice(1).replace('_', ' ') : 'Absent'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeDashboard;