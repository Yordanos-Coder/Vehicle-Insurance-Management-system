import { 
  FaPhone, 
  FaEnvelope, 
  FaShieldAlt,
  FaCar,
  FaUsers,
  FaArrowUp,
  FaCopyright,
  FaLock,
  FaCode,
  FaHeart,
  FaGlobe,
  FaRocket
} from "react-icons/fa";
import { Link } from "react-router-dom";

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-black text-white">
      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Brand & System Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <FaShieldAlt className="text-white text-lg" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">AVIMS Ethiopia</h3>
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
                <span>Advanced Web-based Platform</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">Quick Access</h4>
            <div className="grid grid-cols-2 gap-2">
              <Link 
                to="/" 
                className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200 flex items-center space-x-2"
              >
                <FaCar className="text-xs" />
                <span>Home</span>
              </Link>
              <Link 
                to="/about" 
                className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
              >
                About Us
              </Link>
              <Link 
                to="/contact" 
                className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
              >
                Contact
              </Link>
              <Link 
                to="/login" 
                className="text-xs text-gray-400 hover:text-blue-400 transition-colors duration-200"
              >
                Login
              </Link>
            </div>
          </div>

          {/* Services */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">Our Services</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-300">Vehicle Insurance</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-300">Accident Reporting</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-300">Claims Processing</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-300">Premium Calculations</span>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-200 uppercase tracking-wider">Contact Info</h4>
            <div className="space-y-3">
              <div className="text-xs">
                <p className="text-gray-400">Head Office</p>
                <p className="text-white font-medium">Bole Road, Addis Ababa</p>
                <p className="text-gray-500">Ethiopia, 1000</p>
              </div>
              
              <div className="text-xs">
                <div className="flex items-center space-x-2 text-gray-400 mb-1">
                  <FaPhone className="text-xs" />
                  <span>Phone</span>
                </div>
                <p className="text-white font-mono">+251-92-472-6177</p>
              </div>
              
              <div className="text-xs">
                <div className="flex items-center space-x-2 text-gray-400 mb-1">
                  <FaEnvelope className="text-xs" />
                  <span>Email</span>
                </div>
                <p className="text-white">yordanosenawgaw@gmail.com</p>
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

export default Footer;
