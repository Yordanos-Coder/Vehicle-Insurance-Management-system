import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, Car, Lock, Mail, Eye, EyeOff, CheckCircle, AlertCircle, Clock, Users, TrendingUp } from "lucide-react";
import { API_BASE } from "../api/auth";
import avimsBadge from "../assets/avims-badge.svg";

/* Modern Login Page - Professional Design */



export default function Login({ setAuth }) {
  const [formData, setFormData] = useState(() => {
    const rememberedEmail = localStorage.getItem("rememberedEmail") || "";
    const wasRemembered = localStorage.getItem("rememberMe") === "true";
    return { email: wasRemembered ? rememberedEmail : "", password: "" };
  });

  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem("rememberMe") === "true");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [message, setMessage] = useState("");
  const [emailNotFound, setEmailNotFound] = useState(false);
  const navigate = useNavigate();

  // Helper for dashboard routing
  const getDashboardPath = (user) => {
    if (!user) return '/';
    if (user.role === 'staff') return '/staff/dashboard';
    return '/customer/dashboard';
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (message) {
      setMessage("");
      // Clear email not found state if user changes email
      if (e.target.name === 'email') {
        setEmailNotFound(false);
      }
    }
  };

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) return setMessage("Please fill in all fields");
    if (!formData.email.includes("@")) return setMessage("Please enter a valid email address");

    setLoading(true);
    setMessage("");
    setEmailNotFound(false);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, rememberMe }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        // Handle specific error cases
        if (data.emailNotFound) {
          setMessage(data.error_msg);
          setEmailNotFound(true);
        } else if (data.incorrectPassword) {
          setMessage(data.error_msg);
        } else {
          setMessage(data.details || data.error_msg || data.message || "Login failed");
        }
        return;
      }

      if (data.success && data.data) {
        const user = data.data.user;
        const token = data.data.access_token;
        localStorage.setItem("token", token || "");
        localStorage.setItem("user", JSON.stringify(user || {}));
        localStorage.setItem("rememberMe", rememberMe ? "true" : "false");
        if (rememberMe && formData.email) localStorage.setItem("rememberedEmail", formData.email);
        if (typeof setAuth === "function") setAuth(user);
        
        // Show success message
        setMessage(`✅ ${data.message || 'Login successful'}`);
        
        const dashboardPath = getDashboardPath(user);
        setTimeout(() => navigate(dashboardPath), 1000);
      }
    } catch (err) {
      console.error(err);
      setMessage("❌ Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black p-4 sm:p-6">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .decorative-circle {
          position: absolute;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(10px);
        }
        .decorative-circle-1 {
          width: 300px;
          height: 300px;
          top: -100px;
          right: -100px;
        }
        .decorative-circle-2 {
          width: 200px;
          height: 200px;
          bottom: -50px;
          left: -50px;
        }
        .decorative-circle-3 {
          width: 150px;
          height: 150px;
          top: 50%;
          left: 10%;
        }
      `}</style>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-6xl rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-white"
      >
        {/* Left Side - Branding & Visual */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="hidden lg:flex flex-col bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white p-12 relative overflow-hidden"
        >
          {/* Decorative Elements */}
          <div className="decorative-circle decorative-circle-1"></div>
          <div className="decorative-circle decorative-circle-2"></div>
          <div className="decorative-circle decorative-circle-3"></div>

          {/* Logo & Welcome */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="relative z-10"
          >
            <div className="flex items-center gap-4 mb-8">
              <motion.div 
                className="bg-white/20 backdrop-blur-sm p-3 rounded-xl"
                whileHover={{ scale: 1.1, rotate: 360 }}
                transition={{ duration: 0.5 }}
              >
                <img src={avimsBadge} alt="AVIMS" className="h-12 w-12 object-contain" />
              </motion.div>
              <div>
                <h2 className="text-3xl font-bold">Sign In To Access Your Dashboard!</h2>
                <p className="text-blue-100">Reliable and fast access</p>
              </div>
            </div>

            {/* Hero Image */}
            <motion.div 
              className="mb-8 relative"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="relative h-64 flex items-center justify-center overflow-hidden rounded-2xl">
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  className="relative w-full h-full"
                >
                  <img 
                    src="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&h=600&fit=crop&q=80" 
                    alt="Professional Vehicle Insurance" 
                    className="w-full h-full object-cover rounded-2xl shadow-2xl"
                    style={{ filter: 'brightness(1.1) contrast(1.05)' }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 via-transparent to-transparent rounded-2xl"></div>
                  <motion.div
                    className="absolute top-4 right-4"
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <div className="bg-white/95 backdrop-blur-sm p-3 rounded-xl shadow-lg">
                      <Shield className="w-10 h-10 text-blue-600" />
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>

            {/* Features */}
            <motion.div 
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              <h3 className="text-xl font-semibold mb-4">Quick Access To:</h3>
              
              {[
                { icon: Shield, text: "Manage your insurance contracts", delay: 0.8 },
                { icon: TrendingUp, text: "Track claims and payments", delay: 0.9 },
                { icon: Clock, text: "24/7 customer support", delay: 1.0 },
                { icon: Users, text: "Trusted by 15,000+ customers", delay: 1.1 }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: feature.delay }}
                  className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg p-3"
                >
                  <div className="bg-white/20 p-2 rounded-lg">
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <span className="text-sm">{feature.text}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Right Side - Login Form */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="bg-white p-8 sm:p-12 flex flex-col justify-center"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="bg-blue-50 p-2 rounded-lg">
              <img src={avimsBadge} alt="AVIMS" className="h-8 w-8 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Sign In</h2>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:block mb-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Sign In</h2>
            <p className="text-gray-600">Sign In To Access Your Dashbored</p>
          </div>

          {/* Messages */}
          {message && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-6 p-4 rounded-xl flex items-start space-x-3 ${
                message.includes("✅") 
                  ? "bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 text-green-700" 
                  : "bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-300 text-red-700"
              }`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {message.includes("✅") ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <AlertCircle className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{message}</p>
                {emailNotFound && (
                  <div className="mt-3">
                    <Link
                      to={`/register?email=${encodeURIComponent(formData.email)}`}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                    >
                      Create Account Now
                    </Link>
                    <p className="mt-2 text-xs text-red-600">
                      Don't have an account? Click above to register with this email.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input 
                  name="email" 
                  value={formData.email} 
                  onChange={handleChange} 
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300" 
                  placeholder="you@example.com" 
                  type="email" 
                  autoComplete="email"
                  disabled={loading}
                />
              </div>
            </motion.div>

            {/* Password Field */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input 
                  name="password" 
                  value={formData.password} 
                  onChange={handleChange} 
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300" 
                  placeholder="Enter your password" 
                  type={showPassword ? "text" : "password"} 
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button 
                  type="button" 
                  onClick={togglePasswordVisibility} 
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 transition-colors"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </motion.div>

            {/* Remember Me & Forgot Password */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex items-center justify-between"
            >
              <label className="flex items-center text-sm cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={(e) => setRememberMe(e.target.checked)} 
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                  disabled={loading}
                />
                <span className="text-gray-700">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-sm text-blue-600 hover:text-blue-800 font-medium hover:underline transition-all">
                Forgot Password?
              </Link>
            </motion.div>

            {/* Submit Button */}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              whileHover={{ scale: loading ? 1 : 1.02 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              disabled={loading} 
              type="submit" 
              className={`w-full py-4 px-4 rounded-xl font-bold text-lg transition-all duration-300 shadow-lg ${
                loading
                  ? "bg-blue-400 cursor-not-allowed text-white"
                  : "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 hover:shadow-xl"
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="rounded-full h-5 w-5 border-2 border-white border-t-transparent"
                  />
                  <span>Signing in...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center space-x-2">
                  <Shield className="w-5 h-5" />
                  <span>Sign In</span>
                </div>
              )}
            </motion.button>
          </form>

          {/* Register Link */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-center"
          >
            <p className="text-gray-600">
              Don't have an account?{" "}
              <Link to="/register" className="text-blue-600 hover:text-blue-800 font-semibold hover:underline transition-all">
                Create one now
              </Link>
            </p>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}
