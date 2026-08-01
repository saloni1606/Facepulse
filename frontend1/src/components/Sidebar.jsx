import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  MdDashboard, MdOutlinePeople, MdOutlineReport,
  MdAnalytics, MdSettings
} from 'react-icons/md';
import { 
  FaUserPlus, FaCamera, FaHistory, FaCalendarCheck,
  FaClipboardList, FaRegClock, FaBuilding
} from 'react-icons/fa';
import { FiLogOut } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const location = useLocation();
  const { logout, userRole } = useAuth();

  const navItems = [
    { 
      path: userRole === 'hr' ? '/hr-dashboard' : '/employee-dashboard', 
      icon: MdDashboard, 
      label: 'Dashboard' 
    },
    { path: '/register-employee', icon: FaUserPlus, label: 'Register Employee', hrOnly: true },
    { path: '/attendance-history', icon: FaHistory, label: 'Attendance History' },
    { path: '/reports', icon: MdOutlineReport, label: 'Reports', hrOnly: true },
    { path: '/leave-management', icon: FaCalendarCheck, label: 'Leave Management' },
    { path: '/regularization', icon: FaRegClock, label: 'Regularization' },
    { path: '/analytics', icon: MdAnalytics, label: 'Analytics', hrOnly: true },
    { path: '/settings', icon: MdSettings, label: 'Settings' },
  ];

  const filteredNav = navItems.filter(item => !item.hrOnly || userRole === 'hr');

  const handleLogout = () => {
    logout();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-dark-sidebar border-r border-dark-border z-50
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}>
        {/* Brand */}
        <div className="p-6 border-b border-dark-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-600/25">
              <FaBuilding className="text-white text-lg" />
            </div>
            <div>
              <div className="font-bold text-lg text-white">Facepulse</div>
              <div className="text-xs text-gray-500">v2.0.0</div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100%-80px)]">
          {filteredNav.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setIsOpen(false)}
              >
                <Icon className="text-xl" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="border-t border-dark-border my-4"></div>
          
          <button 
            onClick={handleLogout} 
            className="sidebar-link w-full text-red-400 hover:text-red-300 hover:bg-red-500/10"
          >
            <FiLogOut className="text-xl" />
            <span>Logout</span>
          </button>

          <div className="mt-4 p-3 bg-dark-bg rounded-xl border border-dark-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-600/20 text-primary-400 flex items-center justify-center text-sm font-bold">
                {userRole === 'hr' ? 'HR' : 'E'}
              </div>
              <div>
                <p className="text-sm text-white font-medium">
                  {userRole === 'hr' ? 'HR Admin' : 'Employee'}
                </p>
                <p className="text-xs text-gray-500">
                  {userRole === 'hr' ? 'Full Access' : 'Limited Access'}
                </p>
              </div>
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;