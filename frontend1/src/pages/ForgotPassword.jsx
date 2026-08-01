import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaUser, FaBuilding, FaArrowRight, FaArrowLeft, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import { API } from '../services/api';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';

const ForgotPassword = () => {
  const { addToast } = useToast();
  const [employeeId, setEmployeeId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!employeeId.trim()) {
      addToast('Employee ID is required.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await API.requestPasswordReset({ employee_id: employeeId });
      setMessage(response.data.message || 'If this account exists, HR has been notified.');
      setSubmitted(true);
      addToast('Request submitted successfully', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to submit request. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg relative overflow-hidden text-white p-4">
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
          <h1 className="text-3xl font-bold text-white">Forgot Password</h1>
          <p className="text-gray-400 mt-2">Facepulse Employee Self Service</p>
        </div>

        <div className="card p-8 border border-primary-500/20 bg-dark-card/60 backdrop-blur rounded-3xl shadow-xl">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <p className="text-gray-300 text-sm leading-relaxed">
                Enter your Employee ID below. A password reset request will be sent to the HR department. They will manually reset your account password.
              </p>

              <div>
                <label className="input-label">Employee ID or Username</label>
                <div className="relative">
                  <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="input-field pl-11"
                    placeholder="e.g. EMP001"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 text-base py-3"
              >
                {loading ? <Loader size={20} color="white" /> : (
                  <>
                    Request Reset <FaArrowRight />
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-green-500/15 border-2 border-green-500/30 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <FaCheckCircle className="text-green-400 text-3xl" />
              </div>
              <h2 className="text-xl font-bold text-white">Request Sent</h2>
              <p className="text-gray-300 text-sm leading-relaxed">
                {message}
              </p>
              <div className="bg-dark-bg p-4 rounded-2xl border border-dark-border text-xs text-gray-400 text-left">
                💡 <span className="font-semibold text-gray-300">Next Steps:</span> Contact your HR representative to receive your new temporary login credentials.
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-dark-border pt-4 text-center">
            <Link to="/login" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
              <FaArrowLeft /> Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
