import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const DashboardLayout = ({ user, children, logout }) => {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile) {
        setIsSidebarOpen(false);
      }
    };

    checkScreenSize();
    const resizeHandler = () => checkScreenSize();
    window.addEventListener('resize', resizeHandler);
    return () => window.removeEventListener('resize', resizeHandler);
  }, []);

  useEffect(() => {
    if (isMobile) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname, isMobile]);

  const handleSidebarToggle = () => {
    setIsSidebarOpen(prev => !prev);
  };

  const handleSidebarClose = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      
      {/* Mobile Overlay */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={handleSidebarClose}
        />
      )}

      {/* Sidebar */}
      <Sidebar
        user={user}
        isOpen={isSidebarOpen || !isMobile}
        onClose={handleSidebarClose}
        isMobile={isMobile}
        logout={logout}
      />

      {/* Main Content Area - Add left margin to account for sidebar */}
      <div className={`flex flex-col min-h-screen transition-all duration-300 ${
        isMobile 
          ? 'ml-0' 
          : 'ml-64' // 256px left margin to match sidebar width (w-64)
      }`}>
        
        {/* Header */}
        <Header
          user={user}
          onSidebarToggle={handleSidebarToggle}
          logout={logout}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-auto bg-gray-100 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
