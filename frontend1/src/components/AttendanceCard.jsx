import React from 'react';
import { motion } from 'framer-motion';
import { FaClock, FaCalendar, FaUser, FaBuilding } from 'react-icons/fa';

const AttendanceCard = ({ 
  employee, 
  status, 
  time, 
  date, 
  confidence,
  onMarkAttendance,
  loading 
}) => {
  const statusColors = {
    present: 'border-green-500/30 bg-green-500/10',
    absent: 'border-red-500/30 bg-red-500/10',
    late: 'border-yellow-500/30 bg-yellow-500/10',
    pending: 'border-orange-500/30 bg-orange-500/10',
  };

  const statusTextColors = {
    present: 'text-green-400',
    absent: 'text-red-400',
    late: 'text-yellow-400',
    pending: 'text-orange-400',
  };

  if (!employee) {
    return (
      <div className="card text-center py-12">
        <FaUser className="text-6xl mx-auto mb-4 text-gray-600" />
        <p className="text-gray-400">Waiting for face recognition...</p>
        <p className="text-sm text-gray-500 mt-1">Start the camera to begin</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`card border-2 ${statusColors[status] || 'border-dark-border'}`}
    >
      <div className="flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-primary-600/20 text-primary-400 flex items-center justify-center text-3xl font-bold border-2 border-primary-500/30">
          {employee.name?.charAt(0) || 'E'}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white">{employee.name}</h3>
              <p className="text-gray-400 text-sm">{employee.employeeId} · {employee.department}</p>
            </div>
            <div className="text-right">
              <span className={`text-sm font-semibold ${statusTextColors[status] || 'text-gray-400'}`}>
                {status?.toUpperCase() || 'PENDING'}
              </span>
              {confidence && (
                <p className="text-xs text-gray-500">Confidence: {confidence}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-400">
            <span className="flex items-center gap-1">
              <FaClock className="text-primary-400" /> {time || '--:--'}
            </span>
            <span className="flex items-center gap-1">
              <FaCalendar className="text-primary-400" /> {date || '--/--/----'}
            </span>
            <span className="flex items-center gap-1">
              <FaBuilding className="text-primary-400" /> {employee.department}
            </span>
          </div>
        </div>
      </div>
      {status !== 'present' && (
        <div className="mt-4 pt-4 border-t border-dark-border">
          <button 
            onClick={onMarkAttendance} 
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? 'Processing...' : '✓ Mark Attendance'}
          </button>
        </div>
      )}
      {status === 'present' && (
        <div className="mt-4 pt-4 border-t border-green-500/20">
          <div className="bg-green-500/10 text-green-400 p-3 rounded-xl text-center border border-green-500/30">
            ✓ Attendance marked successfully at {time}
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default AttendanceCard;