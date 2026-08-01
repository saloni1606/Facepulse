import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaHome, FaArrowLeft } from 'react-icons/fa';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-dark-bg p-4">
      <div className="text-center">
        <div className="text-8xl font-bold text-primary-600 mb-4">404</div>
        <div className="text-6xl mb-6">🔍</div>
        <h1 className="text-3xl font-bold text-white mb-2">Page Not Found</h1>
        <p className="text-gray-400 mb-8 max-w-md">
          Oops! The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button 
            onClick={() => navigate(-1)} 
            className="btn-secondary flex items-center gap-2"
          >
            <FaArrowLeft /> Go Back
          </button>
          <button 
            onClick={() => navigate('/hr-dashboard')} 
            className="btn-primary flex items-center gap-2"
          >
            <FaHome /> Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;