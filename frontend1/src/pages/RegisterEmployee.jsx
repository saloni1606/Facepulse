import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaUserPlus, FaIdCard, FaEnvelope, FaPhone, FaBuilding, 
  FaUserTie, FaCalendarAlt, FaMapMarkerAlt, FaVenusMars,
  FaCheckCircle, FaCamera, FaTrashAlt
} from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import WebcamCapture from '../components/WebcamCapture';
import Loader from '../components/Loader';
import { API } from '../services/api';
import { useToast } from '../context/ToastContext';

const RegisterEmployee = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [formData, setFormData] = useState({
    employeeId: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    dateOfJoining: '',
    gender: 'Male',
    address: '',
    status: 'active'
  });

  React.useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await API.getDepartments();
        const data = res.data.results || res.data;
        setDepartments(data);
      } catch (err) {
        console.error('Failed to fetch departments:', err);
        addToast('Failed to load departments from database.', 'error');
      }
    };
    fetchDepartments();
  }, []);

  const handleCapture = (imageData) => {
    if (capturedImages.length >= 5) {
      addToast('Maximum 5 images reached.', 'warning');
      return;
    }
    const newImages = [...capturedImages, imageData];
    setCapturedImages(newImages);
    addToast(`Face image ${newImages.length} captured!`, 'info');
    
    if (newImages.length === 5) {
      setIsCameraActive(false); // Automatically stop camera
      addToast('All 5 face images captured successfully!', 'success');
    }
  };

  const removeImage = (index) => {
    setCapturedImages(prev => prev.filter((_, i) => i !== index));
  };

  const clearImages = () => {
    setCapturedImages([]);
    addToast('All captured images cleared.', 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (capturedImages.length < 5) {
      addToast('Please capture exactly 5 face images for high recognition accuracy.', 'warning');
      return;
    }
    
    setLoading(true);
    try {
      // Map camelCase and department ID to backend serializer structure
      const payload = {
        employee_id: formData.employeeId,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        department: formData.department ? parseInt(formData.department, 10) : null,
        designation: formData.designation,
        date_of_joining: formData.dateOfJoining,
        gender: formData.gender,
        address: formData.address,
        status: formData.status,
        face_images: capturedImages
      };
      
      await API.createEmployee(payload);
      
      setLoading(false);
      setShowSuccessOverlay(true);
      addToast('Employee registered successfully!', 'success');
      
      // Delay redirection so success animation is visible
      setTimeout(() => {
        navigate('/hr-dashboard');
      }, 2500);
    } catch (err) {
      setLoading(false);
      let errMsg = 'Registration failed.';
      if (err.response?.data) {
        if (typeof err.response.data === 'object') {
          errMsg = Object.entries(err.response.data)
            .map(([field, msgs]) => {
              const fieldName = field.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
              return `${fieldName}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`;
            })
            .join(' | ');
        } else if (typeof err.response.data === 'string') {
          errMsg = err.response.data;
        }
      } else {
        errMsg = err.message || errMsg;
      }
      addToast(errMsg, 'error');
    }
  };

  return (
    <div className="space-y-6 fade-in relative">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Register Employee</h1>
        <p className="text-gray-400 text-sm">Capture biometric face images and enter contract details for onboarding.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Details Section */}
        <div className="card lg:col-span-7 border border-dark-border bg-dark-card/50 glass">
          <h3 className="font-bold text-lg text-white mb-6 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaUserPlus className="text-primary-500" /> Employee Profile Form
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Employee ID</label>
                <div className="relative">
                  <FaIdCard className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    className="input-field pl-11"
                    placeholder="e.g., EMP101"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="input-label">Full Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                  placeholder="Enter full name"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Email</label>
                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field pl-11"
                    placeholder="email@company.com"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="input-label">Phone</label>
                <div className="relative">
                  <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input-field pl-11"
                    placeholder="10-digit phone number"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Department</label>
                <div className="relative">
                  <FaBuilding className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="input-field pl-11"
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="input-label">Designation</label>
                <div className="relative">
                  <FaUserTie className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    className="input-field pl-11"
                    placeholder="e.g., Software Architect"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Gender</label>
                <div className="relative">
                  <FaVenusMars className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="input-field pl-11"
                    required
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="input-label">Joining Date</label>
                <div className="relative">
                  <FaCalendarAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="date"
                    value={formData.dateOfJoining}
                    onChange={(e) => setFormData({ ...formData, dateOfJoining: e.target.value })}
                    className="input-field pl-11 animate-none"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="input-label">Address</label>
              <div className="relative">
                <FaMapMarkerAlt className="absolute left-4 top-3 text-gray-500" />
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field pl-11 resize-none"
                  rows="2"
                  placeholder="Enter employee residential address..."
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading || capturedImages.length < 5} 
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-6 text-base tracking-wide font-bold"
            >
              {loading ? (
                <Loader size={20} color="white" text="" />
              ) : (
                <>
                  <FaUserPlus /> Onboard Employee ({capturedImages.length}/5+ Photos)
                </>
              )}
            </button>
          </form>
        </div>

        {/* Webcam Capture Biometrics Section */}
        <div className="card lg:col-span-5 border border-dark-border bg-dark-card/50 glass">
          <div className="flex items-center justify-between border-b border-dark-border pb-3 mb-4">
            <h3 className="font-bold text-lg text-white flex items-center gap-2">
              <FaCamera className="text-primary-500" /> Face Biometrics Capture
            </h3>
            {capturedImages.length > 0 && (
              <button 
                onClick={clearImages} 
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-lg transition-all"
              >
                <FaTrashAlt /> Reset
              </button>
            )}
          </div>
          
          <WebcamCapture 
            onCapture={handleCapture}
            onStop={() => setIsCameraActive(false)}
            isActive={isCameraActive}
            maxCaptures={5}
            capturedImages={capturedImages}
            onRemoveImage={removeImage}
            onRetake={clearImages}
          />

          {/* Progress Tracker */}
          {capturedImages.length > 0 && (
            <div className="mt-6 p-4 bg-dark-bg/60 rounded-2xl border border-dark-border">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-gray-300">Biometric Scan Progress</span>
                <span className="text-xs text-gray-400 font-bold">
                  {capturedImages.length}/5 images
                </span>
              </div>
              <div className="w-full bg-dark-border rounded-full h-2 mt-2.5 overflow-hidden">
                <motion.div 
                  className="bg-primary-500 h-full shadow-lg shadow-primary-500/35"
                  initial={{ width: 0 }}
                  animate={{ width: `${(capturedImages.length / 5) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-2.5 leading-relaxed">
                {capturedImages.length < 5 
                  ? `Need ${5 - capturedImages.length} more images to complete the requirement.` 
                  : '✅ All 5 images captured. Ready to onboard employee!'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Success Registration Screen Animation */}
      <AnimatePresence>
        {showSuccessOverlay && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0B1120]/90 backdrop-blur-md flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="bg-dark-card border border-green-500/30 shadow-2xl rounded-3xl p-8 max-w-sm w-full text-center glass"
            >
              <div className="w-20 h-20 bg-green-500/10 border-2 border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-5">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                >
                  <FaCheckCircle className="text-5xl text-green-400" />
                </motion.div>
              </div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Onboarding Completed</h3>
              <p className="text-gray-400 text-sm mt-2 leading-relaxed">
                {formData.name} is now registered in Facepulse database. Generating employee ID and biometric certificates.
              </p>
              <div className="mt-6 flex justify-center">
                <Loader size={16} text="Saving details..." color="#10B981" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RegisterEmployee;