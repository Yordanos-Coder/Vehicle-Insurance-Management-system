import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FaBars,
  FaUser,
  FaCog,
  FaSignOutAlt,
  FaChevronDown,
  FaHome,
  FaShieldAlt,
  FaFileContract,
  FaCarCrash,
  FaUsers,
  FaChartBar,
  FaEnvelope,
  FaPhone,
  FaGlobe,
  FaTimes,
  FaInfoCircle,
  FaTachometerAlt
} from 'react-icons/fa';

const Header = ({ 
  user, 
  onSidebarToggle, 
  logout
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const userRole = user?.role || 'customer';
  const getRoleConfig = (role) => {
    const configs = {
      customer: {
        gradient: "from-blue-600 to-blue-700",
        accent: "blue",
        bgColor: "bg-blue-500",
        textColor: "text-blue-600"
      },
      staff: {
        gradient: "from-emerald-600 to-emerald-700",
        accent: "emerald",
        bgColor: "bg-emerald-500",
        textColor: "text-emerald-600"
      },
      admin: {
        gradient: "from-purple-600 to-purple-700",
        accent: "purple",
        bgColor: "bg-purple-500",
        textColor: "text-purple-600"
      }
    };
    return configs[role] || configs.customer;
  };

  const roleConfig = getRoleConfig(userRole);
  const getCurrentPageTitle = () => {
    const path = location.pathname;
    const titles = {

      '/customer/dashboard': 'Dashboard Overview',
      '/customer/contracts': 'My Insurance Contracts',
      '/customer/contracts/create': 'Apply for Insurance',
      '/customer/policies': 'Available Policies',
      '/customer/claims': 'My Claims',
      '/customer/claims/report': 'Report Accident',
      '/customer/payments': 'Premium Payments',
      '/customer/profile': 'My Profile',
      '/customer/documents': 'My Documents',
      '/staff/dashboard': 'Staff Dashboard',
      '/staff/contracts': 'Contract Management',
      '/staff/contracts-browser': 'Contract Browser',
      '/staff/customers': 'Customer Management',
      '/staff/claims': 'Claims Review',
      '/staff/reports': 'Reports & Analytics',
      '/admin/dashboard': 'Admin Dashboard',
      '/admin/users': 'User Management',
      '/admin/policies': 'Policy Management',
      '/admin/notices': 'System Notices',
      '/admin/analytics': 'System Analytics',
      '/admin/accidents': 'Accident Management',
      '/': 'Home',
      '/about': 'About Us',
      '/contact': 'Contact',
      '/services': 'Our Services'
    };
    
    return titles[path] || 'VIMS Portal';
  };
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };
  const getUserInitials = () => {
    if (user?.fullName) {
      return user.fullName
        .split(' ')
        .map(name => name.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return userRole.charAt(0).toUpperCase();
  };
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {

      console.log('Searching for:', searchQuery);

    }
  };
  const handleLogout = () => {
    if (typeof logout === 'function') {
      logout();
      return;
    }
    try {
      localStorage.removeItem('userInfo');
      localStorage.removeItem('token');
    } catch (e) {}
    window.location.href = '/login';
  };
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container')) {
        setIsProfileOpen(false);
        setIsNotifOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [location.pathname]);
  const getQuickActions = () => {
    const actions = {
      customer: [
        { name: 'New Contract', path: '/customer/contracts/create', icon: FaFileContract },
        { name: 'Report Accident', path: '/customer/claims/report', icon: FaCarCrash },
        { name: 'View Policies', path: '/customer/policies', icon: FaShieldAlt }
      ],
      staff: [
        { name: 'Contract Review', path: '/staff/contracts', icon: FaFileContract },
        { name: 'Customer List', path: '/staff/customers', icon: FaUsers },
        { name: 'Contract Browser', path: '/staff/contracts-browser', icon: FaShieldAlt }
      ],
      admin: [
        { name: 'User Management', path: '/admin/users', icon: FaUsers },
        { name: 'System Analytics', path: '/admin/analytics', icon: FaChartBar },
        { name: 'Policy Management', path: '/admin/policies', icon: FaShieldAlt }
      ]
    };
    return actions[userRole] || actions.customer;
  };

  const quickActions = getQuickActions();

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm backdrop-blur-sm bg-white/95">
      <div className="max-w-7xl mx-auto w-full flex items-center justify-between px-6 py-4">
        
        {/* Left Section */}
        <div className="flex items-center space-x-6">
          {/* Mobile Menu Button */}
          <button
            onClick={onSidebarToggle}
            className="p-2 rounded-xl hover:bg-gray-100 lg:hidden transition-colors duration-200"
          >
            <FaBars className="w-5 h-5 text-gray-600" />
          </button>
          
          {/* VIMS Logo */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">V</span>
            </div>
            <span className="text-xl font-bold text-gray-900 hidden sm:block">VIMS</span>
          </div>

          {/* Main Navigation Links */}
          <nav className="hidden md:flex items-center space-x-2">
            <button
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaHome className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button
              onClick={() => navigate('/about')}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaGlobe className="w-4 h-4" />
              <span>About</span>
            </button>
            <button
              onClick={() => navigate('/contact')}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaPhone className="w-4 h-4" />
              <span>Contact</span>
            </button>
          </nav>
          
          {/* Page Title & Breadcrumb */}
          <div className="hidden lg:flex items-center space-x-4 ml-6 pl-6 border-l border-gray-200">
              <div className="flex items-center gap-4">
                <div className={`w-1 h-12 bg-gradient-to-b ${roleConfig.gradient} rounded-full`} />
                <div>
                  <h1 className="text-lg font-semibold text-gray-900">
                    {getCurrentPageTitle()}
                  </h1>
                </div>
              </div>
          </div>

          {/* Back to Dashboard Button */}
          <div className="hidden lg:flex items-center ml-4">
            <button
              onClick={() => {
                const dashboardPaths = {
                  customer: '/customer/dashboard',
                  staff: '/staff/dashboard',
                  admin: '/admin/dashboard'
                };
                navigate(dashboardPaths[userRole] || dashboardPaths.customer);
              }}
              className={`flex items-center space-x-2 px-4 py-2 bg-gradient-to-r ${roleConfig.gradient} text-white rounded-lg hover:shadow-md transition-all duration-200 transform hover:scale-105`}
            >
              <FaTachometerAlt className="w-4 h-4" />
              <span className="font-medium">Dashboard</span>
            </button>
          </div>
        </div>

        {/* Center Section - Search removed per request */}

        {/* Right Section */}
        <div className="flex items-center space-x-4">
          
          {/* Mobile Navigation Toggle */}
          <button
            onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
            className="md:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
          >
            {isMobileNavOpen ? (
              <FaTimes className="w-5 h-5 text-gray-600" />
            ) : (
              <FaGlobe className="w-5 h-5 text-gray-600" />
            )}
          </button>
          
          {/* Quick Actions removed for clarity */}

          {/* Notifications removed */}

          {/* User Profile Dropdown */}
          <div className="dropdown-container relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-100 transition-colors duration-200"
            >
              <div className={`w-10 h-10 bg-gradient-to-br ${roleConfig.gradient} rounded-xl flex items-center justify-center text-white font-semibold shadow-sm`}>
                {getUserInitials()}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-semibold text-gray-900">
                  {user?.fullName || `${userRole} User`}
                </p>
                <p className="text-xs text-gray-500 capitalize">{userRole}</p>
              </div>
              <FaChevronDown className="w-3 h-3 text-gray-400" />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                
                {/* Profile Header */}
                <div className="px-4 py-3 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 bg-gradient-to-br ${roleConfig.gradient} rounded-xl flex items-center justify-center text-white font-bold`}>
                      {getUserInitials()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        {user?.fullName || `${userRole} User`}
                      </p>
                      <p className="text-xs text-gray-500">{user?.email}</p>
                      <p className="text-xs text-gray-400 capitalize">{userRole} Account</p>
                    </div>
                  </div>
                </div>

                {/* Profile Actions */}
                <div className="py-2">
                  <button
                    onClick={() => {
                      navigate('/profile');
                      setIsProfileOpen(false);
                    }}
                    className="flex items-center space-x-3 w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors duration-200"
                  >
                    <FaUser className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-700">My Profile</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      navigate('/settings');
                      setIsProfileOpen(false);
                    }}
                    className="flex items-center space-x-3 w-full px-4 py-2 text-left hover:bg-gray-50 transition-colors duration-200"
                  >
                    <FaCog className="w-4 h-4 text-gray-500" />
                    <span className="text-sm text-gray-700">Settings</span>
                  </button>

                  <div className="border-t border-gray-100 my-2"></div>
                  
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsProfileOpen(false);
                    }}
                    className="flex items-center space-x-3 w-full px-4 py-2 text-left hover:bg-red-50 text-red-600 transition-colors duration-200"
                  >
                    <FaSignOutAlt className="w-4 h-4" />
                    <span className="text-sm">Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMobileNavOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 shadow-lg">
          <nav className="px-6 py-4 space-y-2">
            {/* Back to Dashboard - Mobile */}
            <button
              onClick={() => {
                const dashboardPaths = {
                  customer: '/customer/dashboard',
                  staff: '/staff/dashboard',
                  admin: '/admin/dashboard'
                };
                navigate(dashboardPaths[userRole] || dashboardPaths.customer);
                setIsMobileNavOpen(false);
              }}
              className={`flex items-center space-x-3 w-full px-4 py-3 bg-gradient-to-r ${roleConfig.gradient} text-white rounded-lg transition-all duration-200 shadow-sm mb-3`}
            >
              <FaTachometerAlt className="w-4 h-4" />
              <span className="font-medium">Back to Dashboard</span>
            </button>
            
            <button
              onClick={() => {
                navigate('/');
                setIsMobileNavOpen(false);
              }}
              className="flex items-center space-x-3 w-full px-3 py-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaHome className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button
              onClick={() => {
                navigate('/about');
                setIsMobileNavOpen(false);
              }}
              className="flex items-center space-x-3 w-full px-3 py-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaInfoCircle className="w-4 h-4" />
              <span>About Us</span>
            </button>
            <button
              onClick={() => {
                navigate('/contact');
                setIsMobileNavOpen(false);
              }}
              className="flex items-center space-x-3 w-full px-3 py-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <FaPhone className="w-4 h-4" />
              <span>Contact</span>
            </button>
            
            {/* Dashboard Indicator for Mobile */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center space-x-3 px-3 py-2 bg-blue-100 text-blue-800 rounded-lg">
                <div className={`w-2 h-2 bg-gradient-to-br ${roleConfig.gradient} rounded-full`} />
                <span className="text-sm font-medium capitalize">{userRole} Dashboard</span>
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
