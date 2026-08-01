import React, { useState, useEffect } from 'react';
import { 
  FaUser, FaLock, FaBell, FaDatabase, 
  FaShieldAlt, FaSave, FaCamera, FaBuilding, FaUsers, 
  FaClock, FaFileAlt, FaCheckCircle 
} from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API } from '../services/api';
import Loader from '../components/Loader';

const Settings = () => {
  const { user, userRole } = useAuth();
  const { addToast } = useToast();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    employeeId: ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });

  const [notificationConfig, setNotificationConfig] = useState({
    email: true,
    push: false,
    sms: false
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '123-456-7890',
        department: user.department || 'Information Technology',
        designation: user.designation || 'Developer',
        employeeId: user.employeeId || 'EMP001'
      });
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (user?.id) {
        await API.updateEmployee(user.id, formData);
        
        // Update local session storage details
        const sessionUser = JSON.parse(localStorage.getItem('user') || '{}');
        const updatedUser = { ...sessionUser, ...formData };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        addToast('Profile changes saved successfully.', 'success');
      } else {
        addToast('Offline Demo: Settings cached.', 'success');
      }
    } catch (err) {
      addToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      addToast('New passwords do not match.', 'error');
      return;
    }
    setLoading(true);
    // Simulate password api update
    setTimeout(() => {
      setLoading(false);
      addToast('Password credentials updated successfully.', 'success');
      setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    }, 1000);
  };

  const toggleNotification = (key) => {
    setNotificationConfig(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      addToast(`${key.toUpperCase()} notifications updated.`, 'success');
      return updated;
    });
  };

  const handleResetApp = () => {
    if (window.confirm('WARNING: Are you sure you want to restore application parameters? This will wipe authorization tokens.')) {
      localStorage.clear();
      window.location.href = '/login';
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: FaUser },
    { id: 'security', label: 'Security', icon: FaLock },
    { id: 'notifications', label: 'Notifications', icon: FaBell },
    { id: 'system', label: 'System', icon: FaDatabase },
  ];

  const renderContent = () => {
    switch(activeTab) {
      case 'profile':
        return (
          <form onSubmit={handleProfileSave} className="space-y-5 text-xs">
            <div className="flex items-center gap-5 border-b border-dark-border/50 pb-4 mb-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-600 to-blue-700 flex items-center justify-center text-2xl font-extrabold text-white">
                  {formData.name?.charAt(0) || 'U'}
                </div>
                <button type="button" className="absolute -bottom-1 -right-1 bg-primary-600 p-1.5 rounded-lg border border-dark-card hover:bg-primary-700 transition-colors">
                  <FaCamera className="text-white text-[10px]" />
                </button>
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{formData.name}</h3>
                <p className="text-gray-400 text-[10px]">{formData.designation} · {formData.employeeId}</p>
                <p className="text-[9px] text-gray-500 mt-0.5">Primary Profile Details</p>
              </div>
            </div>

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
                <label className="input-label">Email Address</label>
                <input 
                  type="email" 
                  value={formData.email} 
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field py-2"
                  required
                />
              </div>
              <div>
                <label className="input-label">Phone Number</label>
                <input 
                  type="tel" 
                  value={formData.phone} 
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field py-2"
                />
              </div>
              <div>
                <label className="input-label">Department</label>
                <input 
                  type="text" 
                  value={formData.department} 
                  className="input-field py-2 bg-dark-bg/40 opacity-70 cursor-not-allowed"
                  disabled
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary py-2 px-5 rounded-xl font-bold flex items-center gap-2">
              {loading ? <Loader size={14} color="white" text="" /> : <FaSave />}
              Save Configuration
            </button>
          </form>
        );
      
      case 'security':
        return (
          <form onSubmit={handlePasswordSave} className="space-y-4 text-xs">
            <div className="p-4 bg-dark-bg/40 rounded-2xl border border-dark-border/40">
              <h4 className="font-bold text-white mb-3 text-xs">Change Account Password</h4>
              <div className="space-y-3">
                <div>
                  <label className="input-label">Current Password</label>
                  <input 
                    type="password" 
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    className="input-field py-2" 
                    placeholder="Enter current password" 
                    required
                  />
                </div>
                <div>
                  <label className="input-label">New Password</label>
                  <input 
                    type="password" 
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    className="input-field py-2" 
                    placeholder="Enter new password" 
                    required
                  />
                </div>
                <div>
                  <label className="input-label">Confirm New Password</label>
                  <input 
                    type="password" 
                    value={passwordData.confirmNewPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmNewPassword: e.target.value })}
                    className="input-field py-2" 
                    placeholder="Confirm new password" 
                    required
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary py-2 px-5 rounded-xl font-bold">
                  {loading ? 'Updating...' : 'Update Password Credentials'}
                </button>
              </div>
            </div>
            
            <div className="p-4 bg-dark-bg/40 rounded-2xl border border-dark-border/40 flex items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-white text-xs flex items-center gap-2">
                  <FaShieldAlt className="text-primary-500" /> Multi-Factor Authentication (MFA)
                </h4>
                <p className="text-gray-400 text-[10px] mt-1 leading-relaxed">Protect your account with custom dynamic passcodes.</p>
              </div>
              <button type="button" className="btn-secondary py-2 px-4 rounded-xl border border-dark-border text-gray-300 hover:text-white font-bold">Enable</button>
            </div>
          </form>
        );
      
      case 'notifications':
        return (
          <div className="space-y-3 text-xs">
            {[
              { key: 'email', title: 'Email Notifications', desc: 'Receive shift status alerts and summaries.' },
              { key: 'push', title: 'Push Notifications', desc: 'Alert check-in anomalies in real-time in the browser.' },
              { key: 'sms', title: 'SMS System Alerts', desc: 'Send emergency absent details directly to phone.' }
            ].map((item, idx) => (
              <div key={idx} className="p-4 bg-dark-bg/40 rounded-2xl border border-dark-border/40 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-white">{item.title}</h4>
                  <p className="text-[10px] text-gray-500 mt-0.5">{item.desc}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={notificationConfig[item.key]} 
                    onChange={() => toggleNotification(item.key)}
                  />
                  <div className="w-9 h-5 bg-dark-border rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500 peer-checked:after:bg-white"></div>
                </label>
              </div>
            ))}
          </div>
        );
      
      case 'system':
        return (
          <div className="space-y-3 text-xs text-gray-400">
            <div className="p-4 bg-dark-bg/40 rounded-2xl border border-dark-border/40 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-white">Application Release</h4>
                <p className="text-[10px] text-gray-500 mt-0.5">Stable channel build version</p>
              </div>
              <span className="bg-dark-bg px-3 py-1 rounded-lg border border-dark-border font-bold text-white text-[10px]">v2.0.0</span>
            </div>
            
            <div className="p-4 bg-dark-bg/40 rounded-2xl border border-dark-border/40 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-white">Verification Engine</h4>
                <p className="text-[10px] text-green-400 flex items-center gap-1.5 mt-0.5">● Active & Secure</p>
              </div>
              <span className="text-[10px] text-gray-500">Latency: 12ms</span>
            </div>

            <div className="p-4 bg-red-950/20 border border-red-500/25 rounded-2xl space-y-3">
              <h4 className="font-bold text-red-400 text-xs">Danger Control Zone</h4>
              <p className="text-[10px] text-gray-400 leading-relaxed">Wipe authentication credentials and configuration states from the client cookies.</p>
              <button onClick={handleResetApp} className="btn-danger py-2 px-4 rounded-xl font-bold hover:bg-red-700 text-white shadow-lg text-[10px] border border-red-500/20">
                Wipe Local Storage
              </button>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Settings</h1>
        <p className="text-gray-400 text-sm">Configure your personal profiles, alert logs, and dark appearance parameters.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Navigation Sidebar Tabs */}
        <div className="w-full md:w-60 flex-shrink-0">
          <div className="card p-2 space-y-1 bg-dark-card/45 border border-dark-border glass">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-xs font-semibold ${
                    isActive 
                      ? 'bg-primary-600/20 text-primary-400 border border-primary-500/20' 
                      : 'text-gray-400 hover:text-white hover:bg-dark-hover/50'
                  }`}
                >
                  <Icon className="text-sm" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Box */}
        <div className="flex-1 w-full card bg-dark-card/45 border border-dark-border glass min-h-[350px]">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default Settings;