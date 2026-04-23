import React, { useState, useCallback, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaBars,
  FaTimes,
  FaSignInAlt,
  FaUserPlus,
  FaChevronDown,
  FaTachometerAlt,
  FaCog,
  FaUser,
  FaHome,
  FaInfoCircle,
  FaUsers,
  FaFileContract,
  FaClipboardList,
  FaChartBar,
  FaShieldAlt,
  FaPhone,
  FaQuestionCircle,
  FaSearch,
  FaGlobe,
  FaSignOutAlt,
  FaUserCircle,
  FaCaretDown,
  FaExternalLinkAlt,
  FaLightbulb,
  FaHeadset,
  FaCalculator,
  FaFileAlt
} from "react-icons/fa";
import { HiSparkles, HiLightningBolt } from "react-icons/hi";

const ModernNavbar = ({ user, logout }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isServicesDropdownOpen, setIsServicesDropdownOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  
  const location = useLocation();
  const navigate = useNavigate();
  const isUpdatingRef = useRef(false);
  const scrollTimeoutRef = useRef(null);
  
  const MAIN_NAVIGATION = [
    { 
      name: "Home", 
      path: "/", 
      icon: FaHome,
      description: "Return to homepage"
    },
    { 
      name: "About", 
      path: "/about", 
      icon: FaInfoCircle,
      description: "Learn about our company"
    },
    {
      name: "Services",
      path: "/services",
      icon: FaFileContract,
      description: "Explore our services"
    },
    { 
      name: "Contact", 
      path: "/contact", 
      icon: FaPhone,
      description: "Get in touch with us"
    },
  ];

  const SERVICES_MENU = {
    title: "Our Services",
    subtitle: "Everything you need for vehicle insurance",
    categories: [
      {
        name: "Insurance Services",
        items: [
          { 
            name: "Get Quote", 
            path: "/get-quote", 
            icon: FaCalculator, 
            description: "Get instant insurance quotes",
            badge: "Popular",
            badgeColor: "bg-green-100 text-green-800"
          },
          { 
            name: "View Policies", 
            path: "/policies", 
            icon: FaShieldAlt, 
            description: "Browse available insurance policies",
            badge: "New",
            badgeColor: "bg-blue-100 text-blue-800"
          },
          { 
            name: "Renew Policy", 
            path: "/renew", 
            icon: HiLightningBolt, 
            description: "Quick policy renewal"
          },
        ]
      },
      {
        name: "Claims & Support",
        items: [
          { 
            name: "File Claim", 
            path: "/claims/new", 
            icon: FaClipboardList, 
            description: "Submit and track insurance claims"
          },
          { 
            name: "Track Claims", 
            path: "/claims", 
            icon: FaFileAlt, 
            description: "Monitor your claim status"
          },
          { 
            name: "Get Support", 
            path: "/support", 
            icon: FaHeadset, 
            description: "24/7 customer support"
          },
        ]
      }
    ]
  };

  const ROLE_BASED_NAVIGATION = {
    admin: [
      { name: "Dashboard", path: "/admin/dashboard", icon: FaTachometerAlt, badge: "Admin" },
      { name: "User Management", path: "/admin/users", icon: FaUsers },
      { name: "Policy Management", path: "/admin/policies", icon: FaShieldAlt },
      { name: "Analytics", path: "/admin/reports", icon: FaChartBar },
    ],
    staff: [
      { name: "Dashboard", path: "/staff/dashboard", icon: FaTachometerAlt, badge: "Staff" },
      { name: "Contracts", path: "/staff/contracts", icon: FaFileContract },
      { name: "Calculate Premium", path: "/staff/contracts-browser", icon: FaCalculator },
      { name: "Claims Review", path: "/staff/claims", icon: FaClipboardList },
      { name: "Customer Support", path: "/staff/customers", icon: FaUsers },
    ],
    customer: [
      { name: "Dashboard", path: "/customer/dashboard", icon: FaTachometerAlt },
      { name: "Contract Workflow", path: "/customer/contract-workflow", icon: FaFileContract },
      { name: "My Claims", path: "/customer/claims", icon: FaClipboardList },
      { name: "Documents", path: "/customer/documents", icon: FaFileContract },
    ]
  };
  useEffect(() => {
    const handleScroll = () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      
      scrollTimeoutRef.current = setTimeout(() => {
        const scrollTop = window.scrollY;
        setIsScrolled(scrollTop > 20);
      }, 10);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);
  const toggleMobileMenu = useCallback(() => {
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    
    setIsMobileMenuOpen(prev => !prev);
    setIsUserDropdownOpen(false);
    setIsServicesDropdownOpen(false);
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, []);

  const toggleUserDropdown = useCallback((e) => {
    e?.stopPropagation?.();
    
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    
    setIsUserDropdownOpen(prev => !prev);
    setIsServicesDropdownOpen(false);
    setIsMobileMenuOpen(false);
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, []);

  const toggleServicesDropdown = useCallback((e) => {
    e?.stopPropagation?.();
    
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;
    
    setIsServicesDropdownOpen(prev => !prev);
    setIsUserDropdownOpen(false);
    setIsMobileMenuOpen(false);
    
    setTimeout(() => {
      isUpdatingRef.current = false;
    }, 100);
  }, []);

  const handleLogout = useCallback(() => {
    logout();
    setIsMobileMenuOpen(false);
    setIsUserDropdownOpen(false);
    setIsServicesDropdownOpen(false);
  }, [logout]);

  const closeAllMenus = useCallback(() => {
    if (isUpdatingRef.current) return;
    
    setIsMobileMenuOpen(false);
    setIsUserDropdownOpen(false);
    setIsServicesDropdownOpen(false);
  }, []);

  
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!isUserDropdownOpen && !isMobileMenuOpen && !isServicesDropdownOpen) return;
      
      const target = e.target;
      const isDropdown = target.closest('[data-dropdown]');
      const isMobileMenu = target.closest('[data-mobile-menu]');
      const isMenuButton = target.closest('[data-menu-button]');
      
      if (!isDropdown && !isMobileMenu && !isMenuButton) {
        closeAllMenus();
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isUserDropdownOpen, isMobileMenuOpen, isServicesDropdownOpen, closeAllMenus]);
  useEffect(() => {
    closeAllMenus();
  }, [location.pathname, closeAllMenus]);
  const getDashboardPath = useCallback((role) => {
    const paths = {
      admin: "/admin/dashboard",
      staff: "/staff/dashboard", 
      customer: "/customer/dashboard"
    };
    return paths[role] || "/dashboard";
  }, []);

  const getUserDisplayName = useCallback(() => {
    return user?.fullName || user?.name || "User";
  }, [user]);

  const getUserInitials = useCallback(() => {
    const displayName = getUserDisplayName();
    if (displayName && displayName.trim()) {
      return displayName
        .split(' ')
        .filter(name => name && name.length > 0)
        .map(name => name && name.length > 0 ? name.charAt(0) : '')
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return 'U';
  }, [getUserDisplayName]);

  const getAvatarUrl = useCallback(() => {
    if (user?.avatar) return user.avatar;
    if (user?.avatarUrl) return user.avatarUrl;
    if (user?.profileImage) return user.profileImage;
    return null;
  }, [user]);

  const getRoleBadgeColor = useCallback((role) => {
    const colors = {
      admin: "bg-purple-100 text-purple-800 border-purple-200",
      staff: "bg-blue-100 text-blue-800 border-blue-200",
      customer: "bg-green-100 text-green-800 border-green-200"
    };
    return colors[role] || "bg-gray-100 text-gray-800 border-gray-200";
  }, []);
  const ModernLogo = () => (
    <Link
      to="/"
      className="flex items-center space-x-3 group"
      onClick={closeAllMenus}
    >
      <div className="relative">
        <div className="w-12 h-12 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
          <span className="text-white font-bold text-lg">V</span>
        </div>
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <HiSparkles className="w-3 h-3 text-white m-0.5" />
        </div>
      </div>
      <div className="flex flex-col">
        <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 bg-clip-text text-transparent group-hover:from-blue-700 group-hover:via-indigo-700 group-hover:to-purple-800 transition-all duration-300">
          VIMS
        </span>
        <span className="text-xs text-gray-500 font-medium group-hover:text-gray-600 transition-colors">
          Insurance Management
        </span>
      </div>
    </Link>
  );

  

  const ModernServicesDropdown = () => (
    <div className="relative">
      <button
        data-menu-button
        onClick={toggleServicesDropdown}
        className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-medium transition-all duration-200 ${
          isServicesDropdownOpen 
            ? 'bg-blue-50 text-blue-700 shadow-md' 
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
        }`}
      >
        <span>Services</span>
        <FaCaretDown className={`w-3 h-3 transition-transform duration-200 ${isServicesDropdownOpen ? "rotate-180" : ""}`} />
      </button>

      {isServicesDropdownOpen && (
        <div 
          data-dropdown
          className="absolute left-0 top-full mt-3 w-[600px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-200"
        >
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">{SERVICES_MENU.title}</h3>
            <p className="text-sm text-gray-600 mt-1">{SERVICES_MENU.subtitle}</p>
          </div>

          {/* Services Grid */}
          <div className="p-4">
            <div className="grid grid-cols-2 gap-6">
              {SERVICES_MENU.categories.map((category, categoryIndex) => (
                <div key={categoryIndex} className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-900 px-2">{category.name}</h4>
                  <div className="space-y-1">
                    {category.items.map((service, serviceIndex) => {
                      const Icon = service.icon;
                      return (
                        <Link
                          key={serviceIndex}
                          to={service.path}
                          onClick={closeAllMenus}
                          className="flex items-start space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-all duration-200 group"
                        >
                          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 group-hover:scale-110 transition-all duration-200">
                            <Icon className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium text-gray-900 group-hover:text-blue-700 transition-colors">
                                {service.name}
                              </span>
                              {service.badge && (
                                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${service.badgeColor}`}>
                                  {service.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-sm text-gray-500 block mt-0.5">{service.description}</span>
                          </div>
                          <FaExternalLinkAlt className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-gray-50 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <FaLightbulb className="w-4 h-4 text-yellow-500" />
                <span>Need help choosing? Contact our experts</span>
              </div>
              <Link
                to="/contact"
                onClick={closeAllMenus}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                Get Help →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const NavigationLinks = ({ mobile = false, onLinkClick }) => (
    <>
      {MAIN_NAVIGATION.map((link) => {
        const Icon = link.icon;
        const isActive = location.pathname === link.path;
        
        return (
          <Link
            key={link.name}
            to={link.path}
            onClick={onLinkClick}
            className={`
              relative flex items-center space-x-2 font-medium transition-all duration-200 group
              ${mobile 
                ? "px-6 py-4 text-gray-700 hover:bg-blue-50 hover:text-blue-600 border-b border-gray-100 last:border-b-0" 
                : "px-4 py-2.5 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-50"
              }
              ${isActive 
                ? mobile 
                  ? "bg-blue-50 text-blue-600 border-r-4 border-blue-500" 
                  : "text-blue-600 bg-blue-50 shadow-sm" 
                : ""
              }
            `}
          >
            <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-600'}`} />
            <span>{link.name}</span>
            {!mobile && isActive && (
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-blue-500 rounded-full"></div>
            )}
          </Link>
        );
      })}
    </>
  );

  const ModernAuthButtons = ({ mobile = false, onLinkClick }) => {
    if (user) return null;

    if (mobile) {
      return (
        <div className="mt-6 pt-6 border-t border-gray-200 space-y-4 px-6">
          <Link
            to="/login"
            onClick={onLinkClick}
            className="flex items-center justify-center space-x-2 w-full py-3 px-4 border-2 border-blue-600 text-blue-600 rounded-xl font-semibold hover:bg-blue-50 transition-all duration-200"
          >
            <FaSignInAlt className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
          <Link
            to="/register"
            onClick={onLinkClick}
            className="flex items-center justify-center space-x-2 w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <FaUserPlus className="w-4 h-4" />
            <span>Get Started</span>
          </Link>
        </div>
      );
    }

    return (
      <div className="flex items-center space-x-3">
        <Link
          to="/login"
          className="flex items-center space-x-2 px-4 py-2.5 text-blue-600 font-semibold hover:bg-blue-50 rounded-xl transition-all duration-200"
        >
          <FaSignInAlt className="w-4 h-4" />
          <span>Sign In</span>
        </Link>
        <Link
          to="/register"
          className="flex items-center space-x-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 transform hover:scale-105"
        >
          <FaUserPlus className="w-4 h-4" />
          <span>Get Started</span>
        </Link>
      </div>
    );
  };

  const ModernUserDropdown = () => (
    <div 
      data-dropdown
      className="absolute right-0 top-full mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-top-2 duration-200"
    >
      {/* User Info Header */}
      <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg">
              {(() => {
                const url = getAvatarUrl();
                if (url) return <img src={url} alt="avatar" className="w-full h-full object-cover" />;
                return <span className="text-white font-bold text-lg">{getUserInitials()}</span>;
              })()}
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white"></div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate text-lg">
              {getUserDisplayName()}
            </h3>
            <div className="flex items-center space-x-2 mt-1">
              <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getRoleBadgeColor(user.role)}`}>
                {user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User'}
              </span>
              <span className="text-sm text-gray-500">Account</span>
            </div>
          </div>
        </div>
      </div>

      {/* Role-based Quick Actions (hidden for staff) */}
      {user.role !== 'staff' && ROLE_BASED_NAVIGATION[user.role] && (
        <div className="p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h4>
          <div className="space-y-1">
            {ROLE_BASED_NAVIGATION[user.role]?.map((item, index) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={index}
                  to={item.path}
                  onClick={closeAllMenus}
                  className={`flex items-center space-x-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
                    isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
                    isActive ? 'bg-blue-100' : 'bg-gray-100 group-hover:bg-gray-200'
                  }`}>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-gray-600'}`} />
                  </div>
                  <div className="flex-1">
                    <span className="font-medium">{item.name}</span>
                    {item.badge && (
                      <span className="ml-2 px-2 py-0.5 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {isActive && <div className="w-2 h-2 bg-blue-500 rounded-full"></div>}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Profile & Settings */}
      <div className="p-4 border-t border-gray-100">
        <div className="space-y-1">
          <Link
            to="/profile"
            onClick={closeAllMenus}
            className="flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-all duration-200 group"
          >
            <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors">
              <FaUserCircle className="w-4 h-4 text-purple-600" />
            </div>
            <span className="font-medium">My Profile</span>
          </Link>

          <Link
            to="/settings"
            onClick={closeAllMenus}
            className="flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-all duration-200 group"
          >
            <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center group-hover:bg-gray-200 transition-colors">
              <FaCog className="w-4 h-4 text-gray-600" />
            </div>
            <span className="font-medium">Settings</span>
          </Link>

              {user?.role === 'staff' && (
                <Link
                  to="/staff/dashboard"
                  onClick={closeAllMenus}
                  className="flex items-center space-x-3 px-3 py-3 text-gray-700 hover:bg-gray-50 rounded-xl transition-all duration-200 group"
                >
                  <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                    <FaTachometerAlt className="w-4 h-4 text-gray-600" />
                  </div>
                  <span className="font-medium">Dashboard</span>
                </Link>
              )}
        </div>
      </div>

      {/* Logout Section */}
      <div className="p-4 border-t border-gray-100 bg-gray-50">
        <button
          onClick={handleLogout}
          className="flex items-center justify-center space-x-2 w-full px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl font-medium transition-all duration-200 group"
        >
          <FaSignOutAlt className="w-4 h-4 group-hover:scale-110 transition-transform" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  const ModernUserMenu = () => {
    if (!user) return null;

    return (
      <div className="relative flex items-center space-x-4">
        {/* User Profile Button */}
        <button
          data-menu-button
          onClick={toggleUserDropdown}
          className={`flex items-center space-x-3 p-2 rounded-xl border-2 transition-all duration-200 ${
            isUserDropdownOpen 
              ? 'border-blue-200 bg-blue-50 shadow-lg' 
              : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
          }`}
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 shadow-md">
            {(() => {
              const url = getAvatarUrl();
              if (url) return <img src={url} alt="avatar" className="w-full h-full object-cover" />;
              return <span className="text-white font-semibold text-sm">{getUserInitials()}</span>;
            })()}
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-sm font-medium text-gray-900 truncate max-w-32">
              {getUserDisplayName()}
            </p>
            <p className="text-xs text-gray-500 capitalize">{user.role}</p>
          </div>
          <FaCaretDown className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${isUserDropdownOpen ? "rotate-180" : ""}`} />
        </button>

        {isUserDropdownOpen && <ModernUserDropdown />}
      </div>
    );
  };

  const MobileMenuButton = () => (
    <button
      data-menu-button
      onClick={toggleMobileMenu}
      className="p-2.5 rounded-xl hover:bg-gray-100 transition-all duration-200 md:hidden group"
    >
      <div className="relative w-5 h-5">
        <span className={`absolute block h-0.5 w-5 bg-gray-600 transform transition-all duration-300 ${
          isMobileMenuOpen ? 'rotate-45 translate-y-2' : 'translate-y-0'
        }`}></span>
        <span className={`absolute block h-0.5 w-5 bg-gray-600 transform transition-all duration-300 ${
          isMobileMenuOpen ? 'opacity-0' : 'translate-y-2'
        }`}></span>
        <span className={`absolute block h-0.5 w-5 bg-gray-600 transform transition-all duration-300 ${
          isMobileMenuOpen ? '-rotate-45 translate-y-2' : 'translate-y-4'
        }`}></span>
      </div>
    </button>
  );

  return (
    <nav 
      className={`fixed w-full top-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-white/95 backdrop-blur-lg shadow-lg border-b border-gray-200/50' 
          : 'bg-white/90 backdrop-blur-sm border-b border-gray-200/30'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-18">
          {/* Logo */}
          <ModernLogo />

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-2">
            <NavigationLinks onLinkClick={closeAllMenus} />
          </div>

          

          {/* Desktop Auth/User Section */}
          <div className="hidden md:flex items-center space-x-4">
            {!user ? (
              <ModernAuthButtons onLinkClick={closeAllMenus} />
            ) : (
              <ModernUserMenu />
            )}
          </div>

          {/* Mobile Menu Button */}
          <MobileMenuButton />
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div 
            data-mobile-menu 
            className="md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200/50 shadow-2xl animate-in slide-in-from-top-2 duration-300"
          >
            <div className="py-2">
              <NavigationLinks mobile onLinkClick={closeAllMenus} />
            </div>
            
            {!user ? (
              <ModernAuthButtons mobile onLinkClick={closeAllMenus} />
            ) : (
              <div className="mt-2 pt-4 border-t border-gray-200 pb-6">
                <div className="px-6">
                  <ModernUserMenu />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default ModernNavbar;
