import React, { useState, useEffect } from 'react';
import { 
  FaShieldAlt, 
  FaCopyright, 
  FaHeart, 
  FaGlobe, 
  FaLock, 
  FaChartLine,
  FaClock,
  FaServer,
  FaWifi,
  FaDatabase,
  FaArrowUp,
  FaCode,
  FaUsers,
  FaRocket
} from 'react-icons/fa';
import { Link } from 'react-router-dom';

const DashboardFooter = ({ user, showSystemStatus = true, showQuickLinks = true }) => {

  const shouldShowSystemStatus = showSystemStatus && user?.role === 'admin';
  const [currentTime, setCurrentTime] = useState(new Date());
  const [systemStatus, setSystemStatus] = useState({
    database: 'online',
    api: 'online',
    payments: 'online',
    uptime: '99.9%'
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'offline': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'online': return '●';
      case 'warning': return '◐';
      case 'offline': return '●';
      default: return '○';
    }
  };

  return (
    <footer className="bg-black text-white border-t border-gray-800 mt-auto">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className={`grid grid-cols-1 gap-8 ${shouldShowSystemStatus ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          
          {/* Brand & System Info */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <FaShieldAlt className="text-white text-lg" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">VIMS Ethiopia</h3>
                <p className="text-xs text-gray-400">Insurance Management System</p>
              </div>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex items-center space-x-2 text-gray-300">
                <FaUsers className="text-blue-400 text-xs" />
                <span>Serving 10,000+ Customers</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-300">
                <FaRocket className="text-purple-400 text-xs" />
                <span>Advanced Web-Based Platform</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          {showQuickLinks && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">Quick Access</h4>
              <div className="grid grid-cols-2 gap-2">
                <Link 
                  to="/dashboard" 
                  className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200 flex items-center space-x-2"
                >
                  <FaChartLine className="text-xs" />
                  <span>Dashboard</span>
                </Link>
                <Link 
                  to="/profile" 
                  className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
                >
                  Profile
                </Link>
                <Link 
                  to="/settings" 
                  className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
                >
                  Settings
                </Link>
                <Link 
                  to="/help" 
                  className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
                >
                  Help Center
                </Link>
              </div>
            </div>
          )}

          {/* System Status */}
          {shouldShowSystemStatus && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">System Status</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <FaDatabase className="text-gray-400" />
                    <span className="text-gray-300">Database</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`${getStatusColor(systemStatus.database)} text-xs`}>
                      {getStatusIcon(systemStatus.database)}
                    </span>
                    <span className="text-gray-400 capitalize">{systemStatus.database}</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <FaServer className="text-gray-400" />
                    <span className="text-gray-300">API Services</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`${getStatusColor(systemStatus.api)} text-xs`}>
                      {getStatusIcon(systemStatus.api)}
                    </span>
                    <span className="text-gray-400 capitalize">{systemStatus.api}</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <FaWifi className="text-gray-400" />
                    <span className="text-gray-300">Payments</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`${getStatusColor(systemStatus.payments)} text-xs`}>
                      {getStatusIcon(systemStatus.payments)}
                    </span>
                    <span className="text-gray-400 capitalize">{systemStatus.payments}</span>
                  </div>
                </div>
                
                <div className="pt-2 border-t border-gray-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">System Uptime</span>
                    <span className="text-green-400 font-medium">{systemStatus.uptime}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Info & Time */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">Session Info</h4>
            <div className="space-y-3">
              {user && (
                <div className="text-xs">
                  <p className="text-gray-400">Logged in as</p>
                  <p className="text-white font-medium">{user.fullName || user.email}</p>
                  <p className="text-gray-500 capitalize">{user.role} Account</p>
                </div>
              )}
              
              <div className="text-xs">
                <div className="flex items-center space-x-2 text-gray-400 mb-1">
                  <FaClock className="text-xs" />
                  <span>Current Time</span>
                </div>
                <p className="text-white font-mono">
                  {currentTime.toLocaleTimeString('en-US', { 
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  })}
                </p>
                <p className="text-gray-500">
                  {currentTime.toLocaleDateString('en-US', { 
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-gray-900 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
            
            {/* Copyright & Legal */}
            <div className="flex items-center space-x-4 text-xs text-gray-400">
              <div className="flex items-center space-x-1">
                <FaCopyright className="text-xs" />
                <span>{new Date().getFullYear()} VIMS Ethiopia. All rights reserved.</span>
              </div>
              <span className="hidden md:inline">|</span>
              <Link to="/privacy" className="hover:text-blue-400 transition-colors duration-200">
                Privacy
              </Link>
              <span>•</span>
              <Link to="/terms" className="hover:text-blue-400 transition-colors duration-200">
                Terms
              </Link>
              <span>•</span>
              <div className="flex items-center space-x-1">
                <FaLock className="text-xs" />
                <span>Secure</span>
              </div>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-xs text-gray-400">
                <div className="flex items-center space-x-1">
                  <FaCode className="text-xs" />
                  <span>v2.1.0</span>
                </div>
                <span>•</span>
                <div className="flex items-center space-x-1">
                  <FaHeart className="text-red-400 text-xs" />
                  <span>Made in Ethiopia</span>
                </div>
                <span>•</span>
                <div className="flex items-center space-x-1">
                  <FaGlobe className="text-xs" />
                  <span>Global Ready</span>
                </div>
              </div>
              
              <button
                onClick={scrollToTop}
                className="bg-gray-800 hover:bg-gray-700 p-2 rounded-lg transition-all duration-200 hover:scale-105 group"
                aria-label="Scroll to top"
              >
                <FaArrowUp className="text-gray-400 group-hover:text-white text-xs" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default DashboardFooter;
