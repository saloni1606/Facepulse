import React, { useRef, useState, useEffect } from 'react';
import { FaCamera, FaStop, FaPlay, FaSyncAlt, FaUserCheck, FaTrash } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';

const WebcamCapture = ({ 
  onCapture, 
  onStop, 
  isActive,
  maxCaptures = 10,
  capturedImages = [],
  onRemoveImage,
  onRetake
}) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);

  const startCamera = async () => {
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
        // Make sure play is handled safely
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play()
            .then(() => {
              setIsCameraActive(true);
              // Mock face detection toggle
              setFaceDetected(true);
            })
            .catch(err => console.error("Video play failed:", err));
        };
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      alert('Unable to access camera. Please check permissions and ensure a camera is connected.');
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
    setFaceDetected(false);
    if (onStop) onStop();
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current || capturedImages.length >= maxCaptures) return;
    
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const video = videoRef.current;
    
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    // Draw mirrored for selfie view
    context.save();
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    context.restore();
    
    const imageData = canvas.toDataURL('image/jpeg', 0.95);
    if (onCapture) {
      onCapture(imageData);
    }
  };

  useEffect(() => {
    if (isActive) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isActive]);

  const [countdown, setCountdown] = useState(2.0);

  // Auto-capture when camera is active (biometric scan emulation)
  useEffect(() => {
    if (!isCameraActive || capturedImages.length >= maxCaptures) {
      setCountdown(2.0);
      return;
    }

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 0.1) {
          captureImage();
          return 2.0; // Reset for next image
        }
        return Math.round((prev - 0.1) * 10) / 10;
      });
    }, 100);

    return () => {
      clearInterval(interval);
    };
  }, [isCameraActive, capturedImages.length, maxCaptures]);

  return (
    <div className="space-y-4">
      {/* Video Stream Container */}
      <div className="webcam-frame relative bg-dark-bg border border-dark-border rounded-2xl overflow-hidden aspect-video flex items-center justify-center">
        <video 
          ref={videoRef} 
          className="w-full h-full object-cover transform -scale-x-100"
          style={{ display: isCameraActive ? 'block' : 'none' }}
          muted
          playsInline
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Laser Scanner Overlay (Futuristic UI) */}
        {isCameraActive && capturedImages.length < maxCaptures && (
          <div className="absolute inset-0 pointer-events-none z-10">
            {/* Pulsing scanning frame */}
            <div className="absolute inset-8 border-2 border-primary-500/30 rounded-xl">
              <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary-500"></div>
              <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary-500"></div>
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary-500"></div>
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary-500"></div>
            </div>

            {/* Moving Laser line */}
            <motion.div 
              className="w-full h-0.5 bg-gradient-to-r from-transparent via-primary-500 to-transparent shadow-[0_0_10px_#3b82f6]"
              animate={{ y: ['0%', '400px', '0%'] }}
              transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
              style={{ position: 'absolute', top: 0 }}
            />
          </div>
        )}

        {/* Live Countdown & Progress Overlay */}
        {isCameraActive && capturedImages.length < maxCaptures && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2 rounded-2xl border border-primary-500/20 z-20 flex flex-col items-center shadow-lg">
            <span className="text-[10px] text-primary-400 font-bold uppercase tracking-widest animate-pulse">Scanning Biometrics</span>
            <span className="text-sm text-white font-bold mt-0.5">
              Capturing {capturedImages.length + 1} of {maxCaptures}
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-ping"></div>
              <span className="text-xs text-gray-300 font-medium">
                Hold still... <span className="text-primary-400 font-bold">{countdown.toFixed(1)}s</span>
              </span>
            </div>
          </div>
        )}

        {/* Offline Placeholder */}
        {!isCameraActive && (
          <div className="text-center text-gray-500 p-8 flex flex-col items-center">
            {capturedImages.length === maxCaptures ? (
              <>
                <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20 mb-4">
                  <FaUserCheck className="text-3xl text-green-400" />
                </div>
                <p className="font-semibold text-green-400">5/5 Biometric Images Enrolled</p>
                <p className="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
                  Face biometrics captured successfully. You can now onboard the employee.
                </p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-dark-card/60 flex items-center justify-center border border-white/5 mb-4">
                  <FaCamera className="text-3xl text-gray-600 animate-pulse" />
                </div>
                <p className="font-semibold text-white">Biometric Scanner Off</p>
                <p className="text-xs text-gray-500 max-w-xs mt-1.5 leading-relaxed">
                  Start the device camera to feed face credentials into the encryption parser.
                </p>
              </>
            )}
          </div>
        )}

        {/* Bounding Box Info */}
        {isCameraActive && faceDetected && (
          <div className="absolute bottom-4 left-4 bg-[#1E293B]/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-primary-500/20 flex items-center gap-2.5 z-20 shadow-xl">
            <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-ping"></div>
            <span className="text-xs text-gray-200 font-semibold tracking-wide flex items-center gap-1.5">
              <FaUserCheck className="text-green-400" /> Face Detected
            </span>
          </div>
        )}
      </div>

      {/* Camera Controls */}
      <div className="flex gap-3">
        {!isCameraActive ? (
          <button 
            type="button"
            disabled={capturedImages.length === maxCaptures}
            onClick={startCamera} 
            className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaPlay className="text-sm" /> {capturedImages.length === maxCaptures ? '5/5 Captured' : 'Initialize Camera'}
          </button>
        ) : (
          <>
            <button 
              type="button"
              disabled={true}
              className="btn-primary flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold disabled:opacity-80 disabled:cursor-not-allowed"
            >
              <FaCamera /> Capturing ({capturedImages.length}/{maxCaptures})
            </button>
            <button 
              type="button"
              onClick={stopCamera} 
              className="btn-secondary flex items-center gap-2 px-5 py-3 rounded-xl font-bold border border-dark-border text-gray-400 hover:text-white"
            >
              <FaStop /> Stop
            </button>
          </>
        )}
      </div>

      {/* Snapshots Gallery */}
      {capturedImages.length > 0 && (
        <div className="mt-5 space-y-2">
          <div className="flex justify-between items-center">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Enrolled Face Frames ({capturedImages.length})
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 bg-dark-bg/40 p-3 rounded-2xl border border-dark-border">
            <AnimatePresence>
              {capturedImages.map((img, index) => (
                <motion.div 
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="relative group aspect-square rounded-xl overflow-hidden border border-dark-border hover:border-primary-500/50 transition-all duration-300"
                >
                  <img 
                    src={img} 
                    alt={`Scan ${index + 1}`} 
                    className="w-full h-full object-cover" 
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveImage && onRemoveImage(index)}
                    className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    title="Remove frame"
                  >
                    <FaTrash className="text-sm" />
                  </button>
                  <div className="absolute bottom-1 right-1 bg-primary-500/90 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md leading-none shadow-md">
                    #{index + 1}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebcamCapture;