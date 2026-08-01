import React from 'react';
import { FaEdit, FaTrash, FaUserCircle } from 'react-icons/fa';
import { motion } from 'framer-motion';

const EmployeeCard = ({ employee, onEdit, onDelete, onView }) => {
  const statusColors = {
    active: 'bg-green-500/20 text-green-400 border-green-500/30',
    inactive: 'bg-red-500/20 text-red-400 border-red-500/30',
    on_leave: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    pending: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-dark-card rounded-xl p-4 border border-dark-border hover:border-primary-500/30 transition-all duration-300 hover:shadow-xl"
    >
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-primary-600/20 text-primary-400 flex items-center justify-center text-xl font-bold border border-primary-500/30">
          {employee.name?.charAt(0) || <FaUserCircle />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-white truncate">{employee.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColors[employee.status] || statusColors.active}`}>
              {employee.status || 'Active'}
            </span>
          </div>
          <p className="text-sm text-gray-400 truncate">
            {employee.employeeId} · {employee.department}
          </p>
          <p className="text-xs text-gray-500 truncate">{employee.email}</p>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => onView && onView(employee)} 
            className="p-2 hover:bg-blue-500/20 rounded-lg text-blue-400 hover:text-blue-300 transition-colors"
            title="View Details"
          >
            <FaUserCircle />
          </button>
          <button 
            onClick={() => onEdit && onEdit(employee)} 
            className="p-2 hover:bg-yellow-500/20 rounded-lg text-yellow-400 hover:text-yellow-300 transition-colors"
            title="Edit Employee"
          >
            <FaEdit />
          </button>
          <button 
            onClick={() => onDelete && onDelete(employee.id)} 
            className="p-2 hover:bg-red-500/20 rounded-lg text-red-400 hover:text-red-300 transition-colors"
            title="Delete Employee"
          >
            <FaTrash />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default EmployeeCard;