import React, { useRef, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaCamera, FaClock, FaCheckCircle, FaUserCheck, 
  FaExclamationTriangle, FaArrowLeft, FaBuilding, FaUser
} from 'react-icons/fa';
import { API } from '../services/api';
import { useToast } from '../context/ToastContext';
import Loader from '../components/Loader';

const MarkAttendance = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recognizedEmployee, setRecognizedEmployee] = useState(null);
  const [actionType, setActionType] = useState('check_in'); // 'check_in' or 'check_out'
  const [confidence, setConfidence] = useState(null);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successTime, setSuccessTime] = useState('');

  const startCamera = async () => {
    setRecognizedEmployee(null);
    setConfidence(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user', 
          width: { ideal: 640 },
          height: { ideal: 480 }
        } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play()
            .then(() => {
              setIsCameraActive(true);
            })
            .catch(err => console.error("Video play error:", err));
        };
      }
    } catch (err) {
      console.error('Error opening camera:', err);
      addToast('Camera access blocked. Please grant permissions.', 'error');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  // Perform face registration & mark attendance in one click
  const handleMarkAttendance = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext('2d');
    
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    // Capture mirrored selfie frame
    context.save();
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    context.restore();
    
    const base64Frame = canvas.toDataURL('image/jpeg', 0.9);

    setLoading(true);
    try {
      // Call public endpoint
      const response = await API.faceMarkAttendance({
        face_image: base64Frame
      });
      
      const { message, employee_name, employee_id, action, confidence: conf } = response.data;
      
      const displayTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setRecognizedEmployee({
        name: employee_name,
        employeeId: employee_id
      });
      setActionType(action);
      setConfidence(`${(conf * 100).toFixed(1)}%`);
      setSuccessTime(displayTime);
      setShowSuccessOverlay(true);
      
      addToast(message || 'Attendance registered successfully!', 'success');
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.error || 'Face not recognized. Please align your face properly.';
      addToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto start camera on kiosk load
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="min-h-screen bg-dark-bg text-white p-6 relative flex flex-col justify-between">
      {/* Top Bar / Exit */}
      <div className="flex items-center justify-between w-full max-w-7xl mx-auto mb-6">
        <Link 
          to="/" 
          onClick={stopCamera}
          className="flex items-center gap-2 px-4 py-2 bg-dark-card hover:bg-dark-hover border border-dark-border rounded-xl text-gray-400 hover:text-white transition-colors"
        >
          <FaArrowLeft /> Exit Kiosk
        </Link>
        <div className="text-right">
          <h2 className="text-xl font-bold tracking-wider text-primary-400">FACEPULSE KIOSK</h2>
          <p className="text-xs text-gray-500">Kiosk Mode Active</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Camera Feed */}
        <div className="lg:col-span-8 flex flex-col items-center">
          <div className="w-full max-w-2xl bg-dark-card border border-dark-border rounded-3xl overflow-hidden aspect-video flex items-center justify-center relative shadow-2xl">
            <video 
              ref={videoRef} 
              className="w-full h-full object-cover transform -scale-x-100"
              style={{ display: isCameraActive ? 'block' : 'none' }}
              muted
              playsInline
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Custom Overlay indicators */}
            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
                {/* Scanner bounds */}
                <div className="w-64 h-64 border-2 border-dashed border-primary-500/40 rounded-full animate-spin-slow"></div>
                <div className="absolute w-72 h-72 border-2 border-transparent">
                  <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary-500"></div>
                  <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary-500"></div>
                  <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary-500"></div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary-500"></div>
                </div>
                
                {/* Horizontal scanner guide line */}
                <motion.div 
                  className="w-full h-0.5 bg-gradient-to-r from-transparent via-primary-500/70 to-transparent shadow-[0_0_10px_#3b82f6]"
                  animate={{ y: ['-120px', '120px', '-120px'] }}
                  transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                  style={{ position: 'absolute' }}
                />

                <div className="absolute top-4 left-4 bg-dark-bg/85 backdrop-blur px-3 py-1.5 rounded-xl border border-primary-500/20 text-xs text-primary-400 font-bold tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-ping"></span>
                  CAMERA ONLINE
                </div>
              </div>
            )}

            {!isCameraActive && (
              <div className="text-center p-8 flex flex-col items-center">
                <FaCamera className="text-5xl text-gray-600 mb-4 animate-pulse" />
                <p className="font-semibold text-white">Camera loading...</p>
                <p className="text-xs text-gray-500 mt-2">Please ensure camera permissions are allowed.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="lg:col-span-4 flex flex-col justify-center space-y-6">
          <div className="card p-6 bg-dark-card border border-dark-border rounded-3xl">
            <h3 className="text-2xl font-bold mb-2">Punch Attendance</h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-6">
              Align your face with the camera frame, look directly into the lens, and press the button below. The system will automatically detect your identity and perform the proper check-in/check-out punch.
            </p>

            {isCameraActive ? (
              <button
                onClick={handleMarkAttendance}
                disabled={loading}
                className="w-full btn-primary py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary-600/25 flex items-center justify-center gap-3 transition-transform active:scale-95 disabled:opacity-50"
              >
                {loading ? (
                  <Loader size={24} color="white" />
                ) : (
                  <>
                    <FaCamera className="text-xl" /> Mark Attendance
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={startCamera}
                className="w-full btn-outline py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3"
              >
                <FaCamera /> Start Camera
              </button>
            )}
          </div>

          <div className="text-center text-xs text-gray-500">
            <p>© FACEPULSE Kiosk terminal. Authorized employees only.</p>
          </div>
        </div>
      </div>

      <div className="w-full py-4 text-center text-xs text-gray-600 border-t border-dark-border mt-6">
        System date: {new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
      </div>

      {/* Success Notification overlay */}
      <AnimatePresence>
        {showSuccessOverlay && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0B1120]/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-dark-card border border-green-500/30 rounded-3xl p-8 max-w-sm w-full text-center glass shadow-2xl"
            >
              <div className="w-16 h-16 bg-green-500/10 border-2 border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaCheckCircle className="text-4xl text-green-400" />
              </div>
              <h3 className="text-2xl font-extrabold text-white">Punch Registered</h3>
              <p className="text-gray-400 text-sm mt-3 leading-relaxed">
                Welcome, <strong className="text-white">{recognizedEmployee?.name}</strong>!
                <br />
                Your <strong className="text-primary-400">{actionType === 'check_in' ? 'Check-In' : 'Check-Out'}</strong> was successfully recorded at {successTime} (Match Confidence: {confidence}).
              </p>
              <button
                onClick={() => {
                  setShowSuccessOverlay(false);
                  setRecognizedEmployee(null);
                }}
                className="btn-primary mt-6 w-full py-3 rounded-xl font-bold tracking-wider"
              >
                Back to Scanner
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MarkAttendance;