import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaTachometerAlt, FaArrowLeft, FaHome } from 'react-icons/fa';

const FloatingBackButton = ({ user, showOnDashboard = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const userRole = user?.role || 'customer';
  
  const getDashboardPath = (role) => {
    const paths = {
      customer: '/customer/dashboard',
      staff: '/staff/dashboard',
      admin: '/admin/dashboard'
    };
    return paths[role] || paths.customer;
  };

  const getRoleConfig = (role) => {
    const configs = {
      customer: {
        gradient: "from-blue-600 to-blue-700",
        bgColor: "bg-blue-600",
        hoverColor: "hover:bg-blue-700"
      },
      staff: {
        gradient: "from-emerald-600 to-emerald-700",
        bgColor: "bg-emerald-600",
        hoverColor: "hover:bg-emerald-700"
      },
      admin: {
        gradient: "from-purple-600 to-purple-700",
        bgColor: "bg-purple-600",
        hoverColor: "hover:bg-purple-700"
      }
    };
    return configs[role] || configs.customer;
  };

  const roleConfig = getRoleConfig(userRole);
  const dashboardPath = getDashboardPath(userRole);
  const isDashboardPage = location.pathname === dashboardPath;

  useEffect(() => {
    // Show the button if not on dashboard page, or if showOnDashboard is true
    setIsVisible(!isDashboardPage || showOnDashboard);
  }, [location.pathname, isDashboardPage, showOnDashboard]);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="relative">
        {/* Main Floating Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          onMouseEnter={() => setIsExpanded(true)}
          onMouseLeave={() => setIsExpanded(false)}
          className={`flex items-center space-x-3 px-4 py-3 bg-gradient-to-r ${roleConfig.gradient} text-white rounded-full shadow-lg ${roleConfig.hoverColor} transition-all duration-300 transform hover:scale-110 hover:shadow-xl`}
        >
          <FaTachometerAlt className="w-5 h-5" />
          <span className={`font-medium transition-all duration-300 ${isExpanded ? 'opacity-100 max-w-xs' : 'opacity-0 max-w-0 overflow-hidden'}`}>
            Quick Nav
          </span>
        </button>

        {/* Expanded Options */}
        {isExpanded && (
          <div className="absolute bottom-16 right-0 bg-white rounded-lg shadow-xl border border-gray-200 py-2 min-w-48 transform transition-all duration-300 opacity-100 translate-y-0">
            {/* Back to Dashboard */}
            {!isDashboardPage && (
              <button
                onClick={() => {
                  navigate(dashboardPath);
                  setIsExpanded(false);
                }}
                className="flex items-center space-x-3 w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200"
              >
                <div className={`w-8 h-8 bg-gradient-to-r ${roleConfig.gradient} rounded-lg flex items-center justify-center`}>
                  <FaTachometerAlt className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Dashboard</p>
                  <p className="text-xs text-gray-500 capitalize">{userRole} Portal</p>
                </div>
              </button>
            )}

            {/* Back Button (Browser Back) */}
            <button
              onClick={() => {
                window.history.back();
                setIsExpanded(false);
              }}
              className="flex items-center space-x-3 w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="w-8 h-8 bg-gray-500 rounded-lg flex items-center justify-center">
                <FaArrowLeft className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Go Back</p>
                <p className="text-xs text-gray-500">Previous Page</p>
              </div>
            </button>

            {/* Home Button */}
            <button
              onClick={() => {
                navigate('/');
                setIsExpanded(false);
              }}
              className="flex items-center space-x-3 w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="w-8 h-8 bg-gray-600 rounded-lg flex items-center justify-center">
                <FaHome className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Home</p>
                <p className="text-xs text-gray-500">Main Site</p>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingBackButton;
