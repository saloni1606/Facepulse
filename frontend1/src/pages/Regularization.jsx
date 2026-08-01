import React, { useState, useEffect } from 'react';
import { 
  FaClock, FaCheckCircle, FaTimesCircle, FaPlus,
  FaSearch, FaFilter, FaUser, FaCalendarAlt, FaEdit,
  FaChevronRight, FaCheck, FaTimes, FaHistory
} from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../components/Modal';
import Loader from '../components/Loader';
import SearchBar from '../components/SearchBar';
import DashboardCard from '../components/DashboardCard';
import { API } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Regularization = () => {
  const { user, userRole } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState({ status: '' });
  const [regularizations, setRegularizations] = useState([]);
  const [selectedReq, setSelectedReq] = useState(null);

  const [formData, setFormData] = useState({
    date: '',
    checkOutTime: '',
    reason: ''
  });

  const [editTimeData, setEditTimeData] = useState({
    checkOutTime: ''
  });

  const fetchRequests = async () => {
    try {
      const response = await API.getRegularizations();
      const regList = response.data.results || response.data;
      const listToSet = Array.isArray(regList) ? regList : [];
      if (userRole === 'employee') {
        const personalReqs = listToSet.filter(r => r.employee_id === user?.employeeId || r.employee_id === 'EMP001');
        setRegularizations(personalReqs);
      } else {
        setRegularizations(listToSet);
      }
    } catch (err) {
      console.error('Regularization fetch failed:', err);
      addToast('Failed to pull regularization list.', 'error');
      setRegularizations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [userRole, user]);

  const filteredRequests = regularizations.filter(req => {
    const matchesSearch = userRole === 'hr'
      ? (req.employee_name?.toLowerCase().includes(search.toLowerCase()) || req.employee_id?.toLowerCase().includes(search.toLowerCase()))
      : true;
    const matchesStatus = !filter.status || req.status === filter.status;
    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: filteredRequests.length,
    pending: filteredRequests.filter(r => r.status === 'pending').length,
    approved: filteredRequests.filter(r => r.status === 'approved').length,
    rejected: filteredRequests.filter(r => r.status === 'rejected').length,
  };

  const handleApprove = async (id) => {
    try {
      await API.approveRegularization(id);
      addToast('Request approved successfully.', 'success');
      fetchRequests();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.detail || err.message;
      addToast('Approval failed: ' + errorMsg, 'error');
    }
  };

  const handleReject = async (id) => {
    try {
      await API.rejectRegularization(id);
      addToast('Request rejected.', 'success');
      fetchRequests();
    } catch (err) {
      addToast('Rejection failed: ' + err.message, 'error');
    }
  };

  const handleOpenEdit = (req) => {
    setSelectedReq(req);
    setEditTimeData({ checkOutTime: req.requested_check_out || '18:30' });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;
    setLoading(true);
    try {
      // Simulate edit backend callback by calling approve with customized time details
      // In a real application we would call an update API first, then approve
      await API.approveRegularization(selectedReq.id, { approved_check_out: editTimeData.checkOutTime });
      
      // Update locally for visual consistency
      setRegularizations(prev => prev.map(r => 
        r.id === selectedReq.id 
          ? { ...r, status: 'approved', requested_check_out: editTimeData.checkOutTime, approved_check_out: editTimeData.checkOutTime } 
          : r
      ));
      
      setLoading(false);
      setShowEditModal(false);
      addToast('Check-out time updated and request approved.', 'success');
    } catch (err) {
      setLoading(false);
      const errorMsg = err.response?.data?.error || err.response?.data?.detail || err.message;
      addToast('Edit failed: ' + errorMsg, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        date: formData.date,
        requested_check_out: formData.checkOutTime,
        reason: formData.reason
      };

      await API.createRegularization(payload);
      addToast('Regularization request submitted.', 'success');
      setShowRequestModal(false);
      setFormData({ date: '', checkOutTime: '', reason: '' });
      fetchRequests();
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
    return colors[status] || 'status-pending';
  };

  if (loading) return <Loader fullScreen text="Reconciling clock logs..." />;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Time Regularization</h1>
          <p className="text-gray-400 text-sm">
            {userRole === 'hr' ? 'Manage attendance log correction requests and adjust hours.' : 'Submit request to correct missing clock-out logs.'}
          </p>
        </div>
        {userRole === 'employee' && (
          <button 
            onClick={() => setShowRequestModal(true)} 
            className="btn-primary flex items-center gap-2 font-semibold"
          >
            <FaPlus /> Request Correction
          </button>
        )}
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard icon={FaClock} label="Total Correction requests" value={stats.total} color="blue" />
        <DashboardCard icon={FaClock} label="Pending Review" value={stats.pending} color="orange" />
        <DashboardCard icon={FaCheckCircle} label="Approved" value={stats.approved} color="green" />
        <DashboardCard icon={FaTimesCircle} label="Rejected" value={stats.rejected} color="red" />
      </div>

      {/* Filter Options */}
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
          <select 
            className="input-field w-auto min-w-[140px] py-2"
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Requests table */}
      <div className="card bg-dark-card/40 glass border border-dark-border">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border pb-3">
          <h3 className="font-bold text-sm text-white">Correction Audits</h3>
          <span className="text-xs text-gray-500 font-medium">{filteredRequests.length} requests</span>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <FaHistory className="text-4xl mx-auto mb-3 text-gray-600 animate-pulse" />
            <p className="font-semibold text-white text-sm">No regularization requests found</p>
            <p className="text-xs text-gray-500 mt-1">Logs are in sync. No corrections pending.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50">
                  <th className="pb-3">Employee</th>
                  <th className="pb-3">Log Date</th>
                  <th className="pb-3">Standard Check-out</th>
                  <th className="pb-3">Requested Correction</th>
                  <th className="pb-3">Approved Value</th>
                  <th className="pb-3">Reason</th>
                  <th className="pb-3">Status</th>
                  {userRole === 'hr' && <th className="pb-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-dark-hover/30 transition-colors">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary-600/10 text-primary-400 flex items-center justify-center font-bold text-xs">
                          {req.employee_name?.charAt(0) || 'E'}
                        </div>
                        <div>
                          <p className="font-medium text-white">{req.employee_name || 'John Doe'}</p>
                          <p className="text-[10px] text-gray-500">{req.employee_id || 'EMP001'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-gray-400">{req.date}</td>
                    <td className="py-3 text-gray-500">{req.missingCheckOut || '06:00 PM'}</td>
                    <td className="py-3 text-gray-300 font-medium">{req.requested_check_out}</td>
                    <td className="py-3 text-gray-400 font-semibold">{req.approved_check_out || '-'}</td>
                    <td className="py-3 text-gray-500 max-w-[150px] truncate" title={req.reason}>{req.reason}</td>
                    <td className="py-3">
                      <span className={`status-badge ${getStatusColor(req.status)}`}>
                        {req.status}
                      </span>
                    </td>
                    {userRole === 'hr' && (
                      <td className="py-3 text-right">
                        {req.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button 
                              onClick={() => handleApprove(req.id)}
                              className="p-1.5 hover:bg-green-500/10 border border-transparent hover:border-green-500/20 rounded text-green-400 transition-all"
                              title="Approve"
                            >
                              <FaCheck />
                            </button>
                            <button 
                              onClick={() => handleReject(req.id)}
                              className="p-1.5 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded text-red-400 transition-all"
                              title="Reject"
                            >
                              <FaTimes />
                            </button>
                            <button 
                              onClick={() => handleOpenEdit(req)}
                              className="p-1.5 hover:bg-yellow-500/10 border border-transparent hover:border-yellow-500/20 rounded text-yellow-400 transition-all"
                              title="Edit Time & Approve"
                            >
                              <FaEdit />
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

      {/* Request Correction Modal (Employee) */}
      <Modal 
        isOpen={showRequestModal} 
        onClose={() => setShowRequestModal(false)} 
        title="File Attendance Correction Request"
        size="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="input-label">Date of Discrepancy</label>
            <input 
              type="date" 
              value={formData.date} 
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="input-field py-2"
              required
            />
          </div>
          <div>
            <label className="input-label">Requested Clock-Out Time</label>
            <input 
              type="time" 
              value={formData.checkOutTime} 
              onChange={(e) => setFormData({ ...formData, checkOutTime: e.target.value })}
              className="input-field py-2"
              required
            />
          </div>
          <div>
            <label className="input-label">Explanation / Justification</label>
            <textarea 
              value={formData.reason} 
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="input-field resize-none py-2"
              rows="3"
              placeholder="e.g., System failed to sync on checkout / Meeting ran late..."
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 py-2 rounded-xl font-bold">Submit Request</button>
            <button type="button" onClick={() => setShowRequestModal(false)} className="btn-secondary py-2 rounded-xl border border-dark-border text-gray-400 hover:text-white">Cancel</button>
          </div>
        </form>
      </Modal>

      {/* Edit Checkout Time Modal (HR) */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Adjust & Approve Clock-Out Time"
        size="max-w-sm"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="input-label">Employee</label>
            <div className="p-3 bg-dark-bg/60 border border-dark-border rounded-xl font-semibold text-white">
              {selectedReq?.employee_name} ({selectedReq?.employee_id})
            </div>
          </div>
          <div>
            <label className="input-label font-bold text-gray-300">Override Checkout Time</label>
            <input 
              type="time" 
              value={editTimeData.checkOutTime}
              onChange={(e) => setEditTimeData({ checkOutTime: e.target.value })}
              className="input-field py-2"
              required
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-primary flex-1 py-2 rounded-xl font-bold">Override & Approve</button>
            <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary py-2 rounded-xl border border-dark-border text-gray-400 hover:text-white">Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Regularization;