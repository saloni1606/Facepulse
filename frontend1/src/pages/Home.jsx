import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUser, FaUserTie, FaCamera, FaBuilding } from 'react-icons/fa';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-dark-bg relative overflow-hidden text-white p-4">
      {/* Background gradients */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-600/15 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative w-full max-w-5xl z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="w-24 h-24 bg-gradient-to-br from-primary-600 to-indigo-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-primary-600/30 animate-glow">
            <FaBuilding className="text-white text-4xl" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            Facepulse
          </h1>
          <p className="text-gray-400 mt-4 text-lg max-w-md mx-auto">
            Smart AI Face Recognition Attendance and Employee Management System
          </p>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Face Attendance Kiosk */}
          <div
            onClick={() => navigate('/attendance')}
            className="group relative cursor-pointer card bg-dark-card hover:bg-dark-hover p-8 border border-primary-500/10 hover:border-primary-500/40 rounded-3xl flex flex-col items-center justify-between text-center transition-all duration-500 transform hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary-500/10"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-primary-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl"></div>
            <div className="mb-6 w-20 h-20 rounded-2xl bg-primary-600/10 group-hover:bg-primary-600/20 text-primary-400 flex items-center justify-center transition-colors duration-300">
              <FaCamera className="text-3xl" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-3 group-hover:text-primary-400 transition-colors duration-300">Face Attendance</h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Scan your face to quickly check in or check out. Designed for dedicated tablet/kiosk displays.
              </p>
            </div>
            <div className="mt-8 px-6 py-2 bg-primary-600 hover:bg-primary-505 text-white text-sm font-semibold rounded-xl shadow-lg shadow-primary-600/25 group-hover:scale-105 transition-all duration-300">
              Open Kiosk
            </div>
          </div>

          {/* Employee Login */}
          <div
            onClick={() => navigate('/login?type=employee')}
            className="group relative cursor-pointer card bg-dark-card hover:bg-dark-hover p-8 border border-white/5 hover:border-indigo-500/40 rounded-3xl flex flex-col items-center justify-between text-center transition-all duration-500 transform hover:-translate-y-2 hover:shadow-2xl hover:shadow-indigo-500/10"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl"></div>
            <div className="mb-6 w-20 h-20 rounded-2xl bg-indigo-600/10 group-hover:bg-indigo-600/20 text-indigo-400 flex items-center justify-center transition-colors duration-300">
              <FaUser className="text-3xl" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-3 group-hover:text-indigo-400 transition-colors duration-300">Employee Portal</h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Access your personalized workspace, check history logs, submit leave requests, or manage profile info.
              </p>
            </div>
            <div className="mt-8 px-6 py-2 bg-indigo-600 hover:bg-indigo-505 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/25 group-hover:scale-105 transition-all duration-300">
              Employee Sign In
            </div>
          </div>

          {/* HR Login */}
          <div
            onClick={() => navigate('/login?type=hr')}
            className="group relative cursor-pointer card bg-dark-card hover:bg-dark-hover p-8 border border-white/5 hover:border-purple-500/40 rounded-3xl flex flex-col items-center justify-between text-center transition-all duration-500 transform hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-500/10"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl"></div>
            <div className="mb-6 w-20 h-20 rounded-2xl bg-purple-600/10 group-hover:bg-purple-600/20 text-purple-400 flex items-center justify-center transition-colors duration-300">
              <FaUserTie className="text-3xl" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-3 group-hover:text-purple-400 transition-colors duration-300">HR Admin Panel</h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                Access company records, register new employee profiles, approve leaves, review analytics, and print reports.
              </p>
            </div>
            <div className="mt-8 px-6 py-2 bg-purple-600 hover:bg-purple-505 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-600/25 group-hover:scale-105 transition-all duration-300">
              Admin Sign In
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
