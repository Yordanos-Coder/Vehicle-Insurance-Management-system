import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaUser, 
  FaCog, 
  FaSignOutAlt, 
  FaChevronDown,
  FaEnvelope,
  FaPhone,
  FaUserCircle
} from 'react-icons/fa';

const ProfileDropdown = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, right: 0 });

  // Safety check for user data
  const safeUser = user || {};
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) && 
          buttonRef.current && !buttonRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const updatePosition = () => {
      if (buttonRef.current && isOpen) {
        const rect = buttonRef.current.getBoundingClientRect();
        const dropdownWidth = 320;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        let rightPos = viewportWidth - rect.right;
        if (rightPos < 0) {
          rightPos = 16;
        }
        let topPos = rect.bottom + 8;
        const dropdownHeight = 400;
        if (topPos + dropdownHeight > viewportHeight) {
          topPos = rect.top - dropdownHeight - 8;
          if (topPos < 0) {
            topPos = 16;
          }
        }
        
        setDropdownPosition({
          top: topPos,
          right: rightPos
        });
      }
    };

    if (isOpen) {
      updatePosition();
      window.addEventListener('scroll', updatePosition);
      window.addEventListener('resize', updatePosition);
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const handleProfileClick = () => {
    setIsOpen(false);
    navigate('/customer/profile');
  };

  const handleLogout = () => {
    setIsOpen(false);
    onLogout();
  };

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'U';
    
    try {
      return name
        .trim()
        .split(' ')
        .filter(word => word.length > 0) // Filter out empty strings
        .map(word => word.charAt(0))
        .join('')
        .toUpperCase()
        .slice(0, 2);
    } catch (error) {
      console.warn('Error generating initials:', error);
      return 'U';
    }
  };

  return (
    <>
      {/* Profile Button */}
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 relative z-20"
      >
        {/* Profile Avatar */}
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
          {safeUser?.profileImage ? (
            <img 
              src={safeUser.profileImage} 
              alt="Profile" 
              className="w-full h-full object-cover rounded-full" 
            />
          ) : (
            getInitials(safeUser?.fullName || '')
          )}
        </div>
        
        {/* User Name and Chevron */}
        <div className="hidden md:flex items-center space-x-1">
          <span className="text-sm font-medium text-gray-700">
            {(safeUser?.fullName || 'User').split(' ')[0]}
          </span>
          <FaChevronDown 
            className={`text-xs text-gray-500 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`} 
          />
        </div>
      </button>

      {/* Backdrop overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-[9998]" 
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Dropdown Menu - Fixed positioning to ensure it appears above everything */}
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="fixed w-80 bg-white rounded-lg shadow-2xl border border-gray-200 z-[9999] animate-in fade-in slide-in-from-top-2 duration-200"
          style={{
            top: `${dropdownPosition.top}px`,
            right: `${dropdownPosition.right}px`,
            maxHeight: 'calc(100vh - 100px)',
            overflowY: 'auto'
          }}
        >
          {/* User Info Section */}
          <div className="p-4 border-b border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white text-lg font-medium">
                {safeUser?.profileImage ? (
                  <img 
                    src={safeUser.profileImage} 
                    alt="Profile" 
                    className="w-full h-full object-cover rounded-full" 
                  />
                ) : (
                  getInitials(safeUser?.fullName || '')
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {safeUser?.fullName || 'User Name'}
                </h3>
                <p className="text-sm text-gray-500 capitalize">
                  {safeUser?.role || 'Customer'}
                </p>
              </div>
            </div>
            
            {/* Contact Info */}
            <div className="mt-3 space-y-2">
              {safeUser?.email && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <FaEnvelope className="text-xs" />
                  <span className="truncate">{safeUser.email}</span>
                </div>
              )}
              {safeUser?.phone && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <FaPhone className="text-xs" />
                  <span>{safeUser.phone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <button
              onClick={handleProfileClick}
              className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <FaUser className="text-gray-500" />
              <span>My Profile</span>
            </button>
            
            <button
              onClick={handleProfileClick}
              className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <FaCog className="text-gray-500" />
              <span>Account Settings</span>
            </button>
          </div>

          {/* Logout Section */}
          <div className="border-t border-gray-100 py-2">
            <button
              onClick={handleLogout}
              className="w-full flex items-center space-x-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
            >
              <FaSignOutAlt className="text-red-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ProfileDropdown;
