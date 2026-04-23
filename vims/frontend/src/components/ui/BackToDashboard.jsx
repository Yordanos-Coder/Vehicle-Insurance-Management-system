import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaTachometerAlt, FaHome } from 'react-icons/fa';

const BackToDashboard = ({ user, className = "", showHomeOption = true }) => {
  const navigate = useNavigate();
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
        bgColor: "bg-blue-500",
        hoverColor: "hover:bg-blue-600",
        textColor: "text-blue-600",
        borderColor: "border-blue-200"
      },
      staff: {
        gradient: "from-emerald-600 to-emerald-700",
        bgColor: "bg-emerald-500",
        hoverColor: "hover:bg-emerald-600",
        textColor: "text-emerald-600",
        borderColor: "border-emerald-200"
      },
      admin: {
        gradient: "from-purple-600 to-purple-700",
        bgColor: "bg-purple-500",
        hoverColor: "hover:bg-purple-600",
        textColor: "text-purple-600",
        borderColor: "border-purple-200"
      }
    };
    return configs[role] || configs.customer;
  };

  const roleConfig = getRoleConfig(userRole);
  const dashboardPath = getDashboardPath(userRole);

  return (
    <div className={`flex items-center justify-between bg-white rounded-lg shadow-sm border ${roleConfig.borderColor} p-4 mb-6 ${className}`}>
      <div className="flex items-center space-x-4">
        {/* Back to Dashboard Button */}
        <button
          onClick={() => navigate(dashboardPath)}
          className={`flex items-center space-x-3 px-4 py-2 bg-gradient-to-r ${roleConfig.gradient} text-white rounded-lg ${roleConfig.hoverColor} transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105`}
        >
          <FaArrowLeft className="w-4 h-4" />
          <FaTachometerAlt className="w-4 h-4" />
          <span className="font-medium">Back to Dashboard</span>
        </button>

        {/* Home Button (optional) */}
        {showHomeOption && (
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200 border border-gray-200"
          >
            <FaHome className="w-4 h-4" />
            <span className="font-medium">Home</span>
          </button>
        )}
      </div>

      {/* Current Page Indicator */}
      <div className="flex items-center space-x-2 text-sm text-gray-500">
        <div className={`w-2 h-2 bg-gradient-to-r ${roleConfig.gradient} rounded-full`} />
        <span className="capitalize">{userRole} Portal</span>
      </div>
    </div>
  );
};

export default BackToDashboard;
