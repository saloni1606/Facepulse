import React, { useState, useEffect } from 'react';
import { FaBars, FaBell, FaUserCircle, FaSignOutAlt, FaCog } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { API } from '../services/api';

const Navbar = ({ onMenuClick, title = 'Dashboard', subtitle = '' }) => {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = async () => {
    try {
      const res = await API.getNotifications();
      const data = res.data.results || res.data || [];
      setNotifications(data);
    } catch (e) {
      console.error("Failed to load notifications:", e);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const timer = setInterval(fetchNotifications, 10000);
      return () => clearInterval(timer);
    }
  }, [user]);

  const handleMarkAllRead = async () => {
    try {
      await API.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await API.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="sticky top-0 z-30 bg-dark-sidebar/80 backdrop-blur-md border-b border-dark-border py-4 px-6 flex items-center justify-between">
      {/* Title & Menu Toggle */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden text-gray-400 hover:text-white p-1 hover:bg-dark-hover rounded-lg transition-colors"
        >
          <FaBars className="text-xl" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setDropdownOpen(false);
            }}
            className="relative p-2.5 bg-dark-card border border-dark-border rounded-xl text-gray-400 hover:text-white transition-all duration-200 hover:border-primary-500/30"
          >
            <FaBell className="text-lg" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full animate-pulse"></span>
            )}
          </button>

          {/* Notifications Dropdown */}
          <AnimatePresence>
            {notificationsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotificationsOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-3 w-80 bg-dark-card border border-dark-border rounded-2xl shadow-2xl p-4 z-50 glass"
                >
                  <div className="flex items-center justify-between border-b border-dark-border pb-2 mb-2">
                    <span className="font-semibold text-white text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <span onClick={handleMarkAllRead} className="text-xs text-primary-400 cursor-pointer hover:underline">Mark all read</span>
                    )}
                  </div>
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-gray-500 text-center py-4">No notifications</p>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => !n.is_read && handleMarkRead(n.id)}
                          className={`p-2 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-white/5 ${n.is_read ? 'opacity-60' : 'bg-primary-500/5'}`}
                        >
                          <p className="text-xs text-gray-300">{n.message}</p>
                          <span className="text-[10px] text-gray-500 mt-1 block">
                            {new Date(n.created_at).toLocaleDateString()} {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setDropdownOpen(!dropdownOpen);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-3 p-1.5 pr-3 bg-dark-card border border-dark-border rounded-xl hover:border-primary-500/30 transition-all duration-200"
          >
            <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center font-bold text-sm">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-semibold text-white truncate max-w-[120px]">{user?.name || 'User'}</p>
              <p className="text-[10px] text-gray-500 font-medium capitalize">{user?.role || 'Member'}</p>
            </div>
          </button>

          {/* Profile Menu */}
          <AnimatePresence>
            {dropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-3 w-56 bg-dark-card border border-dark-border rounded-2xl shadow-2xl p-2 z-50 glass"
                >
                  <div className="px-3 py-2 border-b border-dark-border mb-1.5">
                    <p className="text-xs text-gray-400 font-medium">Logged in as</p>
                    <p className="text-sm font-bold text-white truncate">{user?.email || 'user@company.com'}</p>
                  </div>
                  
                  <button 
                    onClick={() => {
                      setDropdownOpen(false);
                      window.location.href = '/settings';
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-dark-hover transition-colors text-sm"
                  >
                    <FaCog className="text-base" />
                    Settings
                  </button>

                  <div className="border-t border-dark-border my-1.5"></div>

                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2.5 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors text-sm"
                  >
                    <FaSignOutAlt className="text-base" />
                    Logout
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
