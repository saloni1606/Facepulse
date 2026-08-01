import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaLock, FaCheckCircle, FaExclamationTriangle, FaArrowRight, FaShieldAlt } from 'react-icons/fa';
import { API } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';

const ChangePassword = () => {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const { addToast } = useToast();

  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New passwords do not match.');
      addToast('New passwords do not match.', 'error');
      return;
    }

    if (passwords.newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      addToast('Password must be at least 6 characters long.', 'error');
      return;
    }

    setLoading(true);
    try {
      await API.changePassword({
        old_password: passwords.oldPassword,
        new_password: passwords.newPassword
      });

      addToast('Password changed successfully!', 'success');

      // Update the local storage state to reflect changed password
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      storedUser.must_change_password = false;
      localStorage.setItem('user', JSON.stringify(storedUser));
      
      // Force page reload / navigation to main page which redirects to proper dashboard
      window.location.href = storedUser.role === 'hr' ? '/hr-dashboard' : '/employee-dashboard';
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.error || 'Failed to change password. Please check your current password.';
      setError(errMsg);
      addToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg relative overflow-hidden text-white p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-600/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-red-600/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }}></div>
      </div>

      <div className="relative w-full max-w-md px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <FaShieldAlt className="text-white text-2xl" />
          </div>
          <h1 className="text-2xl font-extrabold">Security Check</h1>
          <p className="text-gray-400 text-sm mt-1.5 leading-relaxed">
            Hi, <span className="text-primary-400 font-semibold">{user?.name}</span>. You are logging in for the first time or your password was reset. You must update your password to proceed.
          </p>
        </div>

        {/* Form Card */}
        <div className="card p-8 bg-dark-card border border-dark-border rounded-3xl glass">
          {error && (
            <div className="bg-red-500/10 text-red-400 p-3 rounded-xl mb-6 text-sm flex items-center gap-2 border border-red-500/30">
              <FaExclamationTriangle />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="input-label">Current Temporary Password</label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="password"
                  value={passwords.oldPassword}
                  onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })}
                  className="input-field pl-11"
                  placeholder="Enter temporary password"
                  required
                />
              </div>
            </div>

            <div>
              <label className="input-label">New Password</label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="input-field pl-11"
                  placeholder="At least 6 characters"
                  required
                />
              </div>
            </div>

            <div>
              <label className="input-label">Confirm New Password</label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="password"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  className="input-field pl-11"
                  placeholder="Confirm new password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 text-base py-3.5 mt-6 rounded-2xl shadow-xl shadow-primary-600/20 active:scale-95"
            >
              {loading ? (
                <Loader size={20} color="white" />
              ) : (
                <>
                  Update Password <FaArrowRight />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
