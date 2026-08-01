import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { FaUser, FaLock, FaBuilding, FaUserTie, FaArrowRight } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get('type');
  const { login, logout, isAuthenticated, userRole } = useAuth();
  const { addToast } = useToast();
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Locked to whichever entry point was chosen on the Home page — not a
  // toggleable UI state, so this screen can't be switched between roles.
  const userType = typeParam === 'employee' ? 'employee' : 'hr';

  useEffect(() => {
    if (isAuthenticated) {
      if (userRole !== userType) {
        logout();
      } else {
        navigate(userRole === 'hr' ? '/hr-dashboard' : '/employee-dashboard');
      }
    }
  }, [isAuthenticated, navigate, userRole, userType, logout]);

  useEffect(() => {
    // Don't allow reaching /login without going through Home's panel choice.
    if (typeParam !== 'employee' && typeParam !== 'hr') {
      navigate('/', { replace: true });
    }
  }, [typeParam, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const userData = await login(formData, userType);
      addToast(`Welcome back, ${userData.name}!`, 'success');
      navigate(userType === 'hr' ? '/hr-dashboard' : '/employee-dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
      addToast(err.message || 'Login failed. Please check credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-600/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-md px-4">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-primary-600 to-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-primary-600/30 animate-glow">
            <FaBuilding className="text-white text-3xl" />
          </div>
          <h1 className="text-3xl font-bold text-white">Facepulse</h1>
          <p className="text-gray-400 mt-2">Facepulse</p>
        </div>

        <div className="card p-8 border-primary-500/20">
          <h2 className="text-center text-lg font-bold text-white mb-6 flex items-center justify-center gap-2">
            {userType === 'hr' ? <><FaUserTie /> HR Admin Sign In</> : <><FaUser /> Employee Sign In</>}
          </h2>

          {error && (
            <div className="bg-red-500/10 text-red-400 p-3 rounded-xl mb-4 text-sm flex items-center gap-2 border border-red-500/30">
              <span className="text-lg">⚠️</span>
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="input-label">
                {userType === 'hr' ? 'HR Username' : 'Employee Username'}
              </label>
              <div className="relative">
                <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="input-field pl-11"
                  placeholder={userType === 'hr' ? 'Enter HR username' : 'Enter employee username'}
                  required
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="input-label">Password</label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field pl-11"
                  placeholder="Enter password"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer hover:text-gray-300 transition-colors">
                <input type="checkbox" className="w-4 h-4 rounded border-dark-border bg-dark-bg text-primary-600 focus:ring-primary-500 focus:ring-offset-dark-bg" />
                Remember me
              </label>
              {userType === 'employee' && (
                <Link to="/forgot-password" id="forgot-password-link" className="text-sm text-primary-400 hover:text-primary-300 font-medium transition-colors">
                  Forgot password?
                </Link>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 text-base py-3"
            >
              {loading ? <Loader size={20} color="white" /> : (
                <>
                  Sign In <FaArrowRight />
                </>
              )}
            </button>

            <div className="mt-4 text-center text-xs text-gray-500 border-t border-dark-border pt-4">
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Demo: {userType === 'hr' ? 'admin / admin123' : 'john.doe / pass1234'}
              </span>
            </div>
            <div className="mt-3 text-center">
              <Link to="/" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
                &larr; Not you? Go back
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
