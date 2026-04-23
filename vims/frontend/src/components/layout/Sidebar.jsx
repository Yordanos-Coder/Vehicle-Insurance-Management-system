import { NavLink, useNavigate } from 'react-router-dom';
import { 
  FaSignOutAlt, 
  FaTachometerAlt, 
  FaCarCrash, 
  FaShieldAlt, 
  FaMoneyBillWave,
  FaCreditCard,
  FaClipboardCheck,
  FaUsers,
  FaFileContract,
  FaTimes,
  FaCog,
  FaUser,
  FaChartLine,
  FaCalculator,
  FaBullhorn
} from 'react-icons/fa';

const Sidebar = ({ 
  user, 
  isOpen, 
  onClose, 
  isMobile,
  logout
}) => {
  const navigate = useNavigate();
  const userRole = user?.role || 'customer';

  const getNavigationStructure = () => {
    const structures = {
      customer: [
        { name: "Dashboard", path: "/customer/dashboard", icon: FaTachometerAlt, exact: true },
        { name: "Docontrat", path: "/customer/contracts/create", icon: FaShieldAlt },
        { name: "My Contracts", path: "/customer/contracts", icon: FaFileContract },
        { name: "Report Accident", path: "/customer/claims/report", icon: FaCarCrash },
        { name: "My Claims", path: "/customer/claims", icon: FaClipboardCheck },
        { name: "Send Complaint", path: "/customer/complaints/new", icon: FaCog },
        { name: "My Complaints", path: "/customer/complaints", icon: FaCog },
        { name: "Profile", path: "/customer/profile", icon: FaUser }
      ],
        staff: [
        { name: "Dashboard", path: "/staff/dashboard", icon: FaTachometerAlt, exact: true },
        { name: "Review Contracts", path: "/staff/contracts", icon: FaFileContract },
        { name: "Payment Management", path: "/staff/payments", icon: FaMoneyBillWave },
        { name: "Notice", path: "/staff/notices", icon: FaBullhorn },
        { name: "Staff Reports", path: "/staff/reports", icon: FaChartLine },
        { name: "Profile", path: "/staff/profile", icon: FaUser }
      ],
      admin: [
        { name: "Dashboard", path: "/admin/dashboard", icon: FaTachometerAlt, exact: true },
        { name: "Available Contracts", path: "/admin/contracts", icon: FaFileContract },
        { name: "User Management", path: "/admin/users", icon: FaUsers },
        { name: "Accident Management", path: "/admin/accidents", icon: FaCarCrash },
        { name: "Customer Complaints", path: "/admin/complaints", icon: FaCog },
        { name: "System Analytics", path: "/admin/analytics", icon: FaChartLine },
        { name: "Post Notices", path: "/admin/notices", icon: FaCog },
        { name: "Profile", path: "/admin/profile", icon: FaUser }
      ]
    };
    return structures[userRole] || structures.customer;
  };

  const navigationStructure = getNavigationStructure();

  const handleLinkClick = () => {
    if (isMobile && onClose) {
      onClose();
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

  const getUserInitials = () => {
    if (user?.fullName) {
      return user.fullName
        .split(' ')
        .filter(name => name && name.length > 0)
        .map(name => name && name.length > 0 ? name.charAt(0) : '')
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return userRole ? userRole.charAt(0).toUpperCase() : 'U';
  };

  return (
    <aside className={`
      ${isOpen ? 'translate-x-0' : '-translate-x-full'} 
      ${isMobile ? 'fixed' : 'fixed'} 
      top-0 left-0 z-50 w-64 h-screen
      bg-gray-800 text-white shadow-lg
      transition-transform duration-300 ease-in-out
      flex flex-col
    `}>
      
      {/* Sidebar Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="font-bold text-white">V</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">VIMS</h1>
              <p className="text-sm text-gray-300 capitalize">
                {userRole} Portal
              </p>
            </div>
          </div>
          {isMobile && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              <FaTimes className="w-4 h-4 text-gray-300" />
            </button>
          )}
        </div>
      </div>

      {/* Navigation Content */}
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="px-4 space-y-1">
          {navigationStructure.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              end={link.exact}
              onClick={handleLinkClick}
              className={({ isActive }) =>
                `flex items-center space-x-3 py-3 px-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`
              }
            >
              <link.icon className="w-5 h-5" />
              <span className="text-sm font-medium">{link.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-gray-700">
        {/* User Profile */}
        <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-700 mb-3">
          <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
            <span className="text-sm font-bold text-white">
              {getUserInitials()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {user?.fullName || `${userRole} User`}
            </p>
            <p className="text-xs text-gray-300 truncate capitalize">
              {userRole} Account
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-lg
            text-gray-300 hover:bg-red-600 hover:text-white transition-colors text-sm"
        >
          <FaSignOutAlt className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
