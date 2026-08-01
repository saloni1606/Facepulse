import React, { useState, useEffect } from 'react';
import { FaSearch, FaCalendarAlt, FaFilter, FaDownload, FaHistory } from 'react-icons/fa';
import { motion } from 'framer-motion';
import SearchBar from '../components/SearchBar';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { API } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

// Formats an ISO datetime string (or null) into a HH:MM AM/PM display string.
const formatTime = (isoString) => {
  if (!isoString) return '--:--';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Maps backend status values ('present', 'absent', 'late', 'half_day', 'on_leave')
// to a display label.
const STATUS_LABELS = {
  present: 'Present',
  absent: 'Absent',
  late: 'Late',
  half_day: 'Half Day',
  on_leave: 'On Leave',
};

const AttendanceHistory = () => {
  const { user, userRole } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState({ month: '', status: '' });
  const [attendanceData, setAttendanceData] = useState([]);

  const fetchHistory = async () => {
    try {
      const response = await API.getAttendance();
      const attList = response.data.results || response.data;
      if (userRole === 'employee') {
        // Filter personal logs
        const personalLogs = attList.filter(log => log.employee_id_str === user?.employeeId);
        setAttendanceData(personalLogs);
      } else {
        setAttendanceData(attList);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      addToast('Failed to pull historical logs.', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [userRole, user]);

  const filteredData = attendanceData.filter(record => {
    // If HR, allow searching employee names / ID. If Employee, search date
    const matchesSearch = userRole === 'hr'
      ? (record.employee_name?.toLowerCase().includes(search.toLowerCase()) || record.employee_id_str?.toLowerCase().includes(search.toLowerCase()))
      : record.date?.includes(search);
      
    const matchesStatus = !filter.status || record.status === filter.status;
    const matchesMonth = !filter.month || record.date?.startsWith(filter.month);
    return matchesSearch && matchesStatus && matchesMonth;
  });

  const getStatusColor = (status) => {
    const colors = {
      'present': 'status-present',
      'absent': 'status-absent',
      'on_leave': 'status-leave',
      'late': 'status-pending',
      'half_day': 'status-pending',
    };
    return colors[status] || 'status-pending';
  };

  const handleExportCSV = () => {
    try {
      let csv = "Employee,ID,Date,Time In,Time Out,Hours,Status\n";
      filteredData.forEach(r => {
        csv += `"${r.employee_name || user?.name}","${r.employee_id_str || user?.employeeId}","${r.date}","${formatTime(r.check_in)}","${formatTime(r.check_out)}","${r.hours_worked}","${STATUS_LABELS[r.status] || r.status}"\n`;
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `attendance_history_${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('History exported to CSV successfully.', 'success');
    } catch (err) {
      addToast('Export failed.', 'error');
    }
  };

  if (loading) return <Loader fullScreen text="Reconciling clock ledgers..." />;

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Clock History</h1>
        <p className="text-gray-400 text-sm">
          {userRole === 'hr' ? 'Browse through the clock logs of all employees.' : 'Review your historical clock-in and clock-out details.'}
        </p>
      </div>

      {/* Filters Form */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <SearchBar 
            value={search} 
            onChange={setSearch} 
            placeholder={userRole === 'hr' ? "Search employee name or ID..." : "Search by date (YYYY-MM-DD)..."} 
            className="flex-1"
            onClear={() => setSearch('')}
          />
          <div className="flex flex-wrap gap-3 text-xs">
            <select 
              className="input-field w-auto min-w-[130px] py-2"
              value={filter.month}
              onChange={(e) => setFilter({ ...filter, month: e.target.value })}
            >
              <option value="">All Months</option>
              <option value="2026-07">July 2026</option>
              <option value="2026-06">June 2026</option>
              <option value="2026-05">May 2026</option>
            </select>
            <select 
              className="input-field w-auto min-w-[130px] py-2"
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="half_day">Half Day</option>
              <option value="on_leave">On Leave</option>
            </select>
            <button onClick={handleExportCSV} className="btn-secondary py-2 px-4 rounded-xl border border-dark-border text-gray-300 hover:text-white flex items-center gap-2">
              <FaDownload /> Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* History logs Table */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border pb-3">
          <h3 className="font-bold text-sm text-white">Clock Audit Records</h3>
          <span className="text-xs text-gray-500 font-medium">{filteredData.length} records found</span>
        </div>

        {filteredData.length === 0 ? (
          <EmptyState 
            icon="📋"
            title="No clock audit files matching search criteria" 
            description="Adjust your search key, selected month, or status values and search again."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50">
                  {userRole === 'hr' && <th className="pb-3">Employee</th>}
                  <th className="pb-3">Log Date</th>
                  <th className="pb-3">Clock-In Time</th>
                  <th className="pb-3">Clock-Out Time</th>
                  <th className="pb-3">Working Hours</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30">
                {filteredData.map((record, index) => (
                  <tr key={record.id || index} className="hover:bg-dark-hover/30 transition-colors">
                    {userRole === 'hr' && (
                      <td className="py-2.5 font-medium text-white flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-600/10 text-primary-400 flex items-center justify-center font-bold text-xs">
                          {record.employee_name?.charAt(0) || 'E'}
                        </div>
                        <div>
                          <p className="font-semibold text-white text-xs">{record.employee_name}</p>
                          <p className="text-[10px] text-gray-500">{record.employee_id_str}</p>
                        </div>
                      </td>
                    )}
                    <td className="py-2.5 text-gray-300 font-medium">{record.date}</td>
                    <td className="py-2.5 text-gray-400">{formatTime(record.check_in)}</td>
                    <td className="py-2.5 text-gray-400">{formatTime(record.check_out)}</td>
                    <td className="py-2.5 text-gray-400">{record.hours_worked} hours</td>
                    <td className="py-2.5">
                      <span className={`status-badge ${getStatusColor(record.status)}`}>
                        {STATUS_LABELS[record.status] || record.status}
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

export default AttendanceHistory;
