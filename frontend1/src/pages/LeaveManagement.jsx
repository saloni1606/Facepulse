import React, { useState, useEffect } from 'react';
import { 
  FaCalendarPlus, FaCheckCircle, FaTimesCircle, FaClock,
  FaUser, FaCalendarAlt, FaFilter, FaSearch, FaPlus,
  FaFileAlt, FaCheck, FaTimes, FaCalendarDay
} from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import SearchBar from '../components/SearchBar';
import DashboardCard from '../components/DashboardCard';
import { API } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const LeaveManagement = () => {
  const { user, userRole } = useAuth();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState({ status: '', type: '' });
  const [leaves, setLeaves] = useState([]);
  
  // Employee Balances
  const [leaveBalances, setLeaveBalances] = useState({
    annual: 12,
    sick: 8,
    casual: 6,
    unpaid: 15
  });

  const [formData, setFormData] = useState({
    type: 'casual',
    startDate: '',
    endDate: '',
    reason: ''
  });

  const fetchLeaves = async () => {
    try {
      const response = await API.getLeaves();
      const leaveList = response.data.results || response.data;
      const listToSet = Array.isArray(leaveList) ? leaveList : [];
      if (userRole === 'employee') {
        const personalLeaves = listToSet.filter(l => l.employee_id === user?.employeeId || l.employee_id === 'EMP001');
        setLeaves(personalLeaves);
      } else {
        setLeaves(listToSet);
      }
    } catch (err) {
      console.error('Leave fetch failed:', err);
      addToast('Failed to pull leave records.', 'error');
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [userRole, user]);

  const filteredLeaves = leaves.filter(leave => {
    const matchesSearch = userRole === 'hr' 
      ? (leave.employee_name?.toLowerCase().includes(search.toLowerCase()) || leave.employee_id?.toLowerCase().includes(search.toLowerCase()))
      : true;
    const matchesStatus = !filter.status || leave.status?.toLowerCase() === filter.status?.toLowerCase();
    const matchesType = !filter.type || leave.leave_type?.toLowerCase() === filter.type?.toLowerCase();
    return matchesSearch && matchesStatus && matchesType;
  });

  const stats = {
    total: filteredLeaves.length,
    pending: filteredLeaves.filter(l => l.status?.toLowerCase() === 'pending').length,
    approved: filteredLeaves.filter(l => l.status?.toLowerCase() === 'approved').length,
    rejected: filteredLeaves.filter(l => l.status?.toLowerCase() === 'rejected').length,
  };

  const handleApprove = async (id) => {
    try {
      await API.approveLeave(id);
      addToast('Leave request approved.', 'success');
      fetchLeaves();
    } catch (err) {
      addToast('Approval failed: ' + err.message, 'error');
    }
  };

  const handleReject = async (id) => {
    try {
      await API.rejectLeave(id);
      addToast('Leave request rejected.', 'success');
      fetchLeaves();
    } catch (err) {
      addToast('Rejection failed: ' + err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        leave_type: formData.type,
        start_date: formData.startDate,
        end_date: formData.endDate,
        reason: formData.reason,
      };

      await API.createLeave(payload);
      addToast('Leave application submitted.', 'success');
      setShowApplyModal(false);
      
      // Deduct balance locally for demo consistency
      const days = Math.ceil((new Date(formData.endDate) - new Date(formData.startDate)) / (1000 * 60 * 60 * 24)) + 1;
      const typeKey = formData.type === 'earned' ? 'annual' : formData.type;
      if (leaveBalances[typeKey] !== undefined) {
        setLeaveBalances(prev => ({
          ...prev,
          [typeKey]: Math.max(0, prev[typeKey] - days)
        }));
      }

      setFormData({ type: 'casual', startDate: '', endDate: '', reason: '' });
      fetchLeaves();
    } catch (err) {
      setLoading(false);
      addToast(err.message || 'Submission failed.', 'error');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'status-pending',
      approved: 'status-approved',
      rejected: 'status-rejected',
    };
    return colors[status?.toLowerCase()] || 'status-pending';
  };

  if (loading) return <Loader fullScreen text="Syncing leave catalog..." />;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Leave Management</h1>
          <p className="text-gray-400 text-sm">
            {userRole === 'hr' ? 'Review employee leave requests and adjust quotas.' : 'Track leave status, history, and apply for leaves.'}
          </p>
        </div>
        {userRole === 'employee' && (
          <button 
            onClick={() => setShowApplyModal(true)} 
            className="btn-primary flex items-center gap-2 font-semibold"
          >
            <FaPlus /> Apply Leave
          </button>
        )}
      </div>

      {/* Leave Balances Grid (Employee Portal only) */}
      {userRole === 'employee' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Annual Leave', value: leaveBalances.annual, color: 'border-blue-500/20 text-blue-400 bg-blue-500/5' },
            { label: 'Sick Leave', value: leaveBalances.sick, color: 'border-green-500/20 text-green-400 bg-green-500/5' },
            { label: 'Casual Leave', value: leaveBalances.casual, color: 'border-yellow-500/20 text-yellow-400 bg-yellow-500/5' },
            { label: 'Unpaid Leave', value: leaveBalances.unpaid, color: 'border-red-500/20 text-red-400 bg-red-500/5' }
          ].map((bal, idx) => (
            <div key={idx} className={`card text-center border p-4 p-5 ${bal.color}`}>
              <p className="text-[10px] uppercase font-semibold text-gray-500 tracking-wider">{bal.label}</p>
              <h3 className="text-3xl font-extrabold text-white mt-2">{bal.value}</h3>
              <p className="text-[10px] text-gray-400 mt-1">Days remaining</p>
            </div>
          ))}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard icon={FaCalendarPlus} label="Total Requests" value={stats.total} color="blue" />
        <DashboardCard icon={FaClock} label="Pending Review" value={stats.pending} color="orange" />
        <DashboardCard icon={FaCheckCircle} label="Approved" value={stats.approved} color="green" />
        <DashboardCard icon={FaTimesCircle} label="Rejected" value={stats.rejected} color="red" />
      </div>

      {/* Filters */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          {userRole === 'hr' && (
            <SearchBar 
              value={search} 
              onChange={setSearch} 
              placeholder="Search by employee..." 
              className="flex-1"
              onClear={() => setSearch('')}
            />
          )}
          <div className="flex flex-wrap gap-3">
            <select 
              className="input-field w-auto min-w-[130px] py-2"
              value={filter.status}
              onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select 
              className="input-field w-auto min-w-[130px] py-2"
              value={filter.type}
              onChange={(e) => setFilter({ ...filter, type: e.target.value })}
            >
              <option value="">All Types</option>
              <option value="earned">Annual</option>
              <option value="sick">Sick</option>
              <option value="casual">Casual</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Leave Logs Table */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border pb-3">
          <h3 className="font-bold text-sm text-white">Leave Audit Trail</h3>
          <span className="text-xs text-gray-500 font-medium">{filteredLeaves.length} records</span>
        </div>

        {filteredLeaves.length === 0 ? (
          <div className="text-center py-12">
            <FaCalendarDay className="text-4xl mx-auto mb-3 text-gray-600 animate-pulse" />
            <p className="font-semibold text-white text-sm">No leave requests found</p>
            <p className="text-xs text-gray-500 mt-1">Try adjusting the search criteria or file a new application.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50">
                  <th className="pb-3">Employee</th>
                  <th className="pb-3">Leave Type</th>
                  <th className="pb-3">Duration</th>
                  <th className="pb-3">Days</th>
                  <th className="pb-3">Reason</th>
                  <th className="pb-3">Status</th>
                  {userRole === 'hr' && <th className="pb-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30">
                {filteredLeaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-dark-hover/30 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-600/10 text-primary-400 flex items-center justify-center font-bold text-xs">
                          {leave.employee_name?.charAt(0) || 'E'}
                        </div>
                        <div>
                          <p className="font-medium text-white">{leave.employee_name || 'John Doe'}</p>
                          <p className="text-[10px] text-gray-500">{leave.employee_id || 'EMP001'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="text-gray-300 font-medium">
                        {leave.leave_type ? leave.leave_type.charAt(0).toUpperCase() + leave.leave_type.slice(1) : ''}
                      </span>
                    </td>
                    <td className="py-3 text-gray-400">
                      {leave.start_date} to {leave.end_date}
                    </td>
                    <td className="py-3 text-gray-400 font-semibold">
                      {leave.start_date && leave.end_date ? Math.ceil((new Date(leave.end_date) - new Date(leave.start_date)) / (1000 * 60 * 60 * 24)) + 1 : 0} days
                    </td>
                    <td className="py-3 text-gray-400 max-w-[150px] truncate" title={leave.reason}>{leave.reason}</td>
                    <td className="py-3">
                      <span className={`status-badge ${getStatusColor(leave.status)}`}>
                        {leave.status}
                      </span>
                    </td>
                    {userRole === 'hr' && (
                      <td className="py-3 text-right">
                        {leave.status?.toLowerCase() === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button 
                              onClick={() => handleApprove(leave.id)}
                              className="p-1.5 hover:bg-green-500/10 border border-transparent hover:border-green-500/20 rounded text-green-400 transition-all"
                              title="Approve"
                            >
                              <FaCheck />
                            </button>
                            <button 
                              onClick={() => handleReject(leave.id)}
                              className="p-1.5 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded text-red-400 transition-all"
                              title="Reject"
                            >
                              <FaTimes />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-500">Processed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal 
        isOpen={showApplyModal} 
        onClose={() => setShowApplyModal(false)} 
        title="Apply for Leave Absence"
        size="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="input-label">Leave Category</label>
            <select 
              value={formData.type} 
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="input-field py-2.5"
              required
            >
              <option value="earned">Annual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="casual">Casual Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Start Date</label>
              <input 
                type="date" 
                value={formData.startDate} 
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="input-field py-2"
                required
              />
            </div>
            <div>
              <label className="input-label">End Date</label>
              <input 
                type="date" 
                value={formData.endDate} 
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="input-field py-2"
                min={formData.startDate}
                required
              />
            </div>
          </div>
          <div>
            <label className="input-label">Reason for Absence</label>
            <textarea 
              value={formData.reason} 
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="input-field resize-none py-2"
              rows="3"
              placeholder="State a concise reason..."
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 py-2 rounded-xl font-bold">Submit Request</button>
            <button type="button" onClick={() => setShowApplyModal(false)} className="btn-secondary py-2 rounded-xl border border-dark-border text-gray-400 hover:text-white">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LeaveManagement;