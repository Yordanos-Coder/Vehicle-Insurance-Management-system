import { useState, useEffect } from "react";
import axios from "axios";
import { Eye, EyeOff, AlertCircle, CheckCircle, X, Shield, Car, Users, Clock } from "lucide-react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import avimsBadge from "../assets/avims-badge.svg";
import "../styles/Register.css";

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    phoneLocal: ""
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [emailPreFilled, setEmailPreFilled] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    feedback: []
  });

  // Pre-fill email from URL parameters (e.g., when coming from login page)
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const emailParam = urlParams.get('email');
    if (emailParam) {
      setFormData(prev => ({ ...prev, email: emailParam }));
      setEmailPreFilled(true);
    }
  }, [location.search]);
  const validateFullName = (name) => {
    if (!name.trim()) return "Full name is required";
    if (name.trim().length < 2) return "Full name must be at least 2 characters";
    if (name.trim().length > 50) return "Full name must be less than 50 characters";
    if (!/^[a-zA-Z\s]+$/.test(name.trim())) return "Full name can only contain letters and spaces";
    return "";
  };

  const validateEmail = (email) => {
    if (!email.trim()) return "Email is required";
    
    // Check for capital letters anywhere in the email
    if (/[A-Z]/.test(email)) return "Email must not contain capital letters";
    
    // Check if email starts with a letter (lowercase a-z only)
    if (!/^[a-z]/.test(email)) return "Email must start with a letter (a-z)";
    
    // Standard email format validation (lowercase, starts with letter, can contain letters, digits and special chars)
    const emailRegex = /^[a-z][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/;
    if (!emailRegex.test(email)) return "Please enter a valid email address";
    
    if (email.length > 100) return "Email must be less than 100 characters";
    return "";
  };

  const validatePhone = (local) => {
    const value = (local || '').toString().trim();
    if (!value) return "Phone number is required";

    // Must be 9 digits, starting with 7 or 9
    const localRegex = /^[79]\d{8}$/;
    if (!localRegex.test(value)) {
      return "Enter a 9-digit Ethiopian number starting with 7 or 9 (e.g., 911234567)";
    }
    return "";
  };

  const validatePassword = (password) => {
    const errors = [];
    if (!password) {
      return { isValid: false, errors: ["Password is required"] };
    }
    
    if (password.length < 8) errors.push("At least 8 characters");
    if (!/[a-z]/.test(password)) errors.push("At least one lowercase letter");
    if (!/[A-Z]/.test(password)) errors.push("At least one uppercase letter");
    if (!/\d/.test(password)) errors.push("At least one number");
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) errors.push("At least one special character");
    
    const score = 5 - errors.length;
    return {
      isValid: errors.length === 0,
      errors,
      score,
      strength: score <= 2 ? 'weak' : score <= 3 ? 'medium' : score <= 4 ? 'strong' : 'very-strong'
    };
  };

  const validateConfirmPassword = (confirmPassword, password) => {
    if (!confirmPassword) return "Please confirm your password";
    if (confirmPassword !== password) return "Passwords do not match";
    return "";
  };
  const validateField = (name, value) => {
    switch (name) {
      case 'fullName':
        return validateFullName(value);
      case 'email':
        return validateEmail(value);
      case 'phone':
        return validatePhone(value);
      case 'password':
        const passwordValidation = validatePassword(value);
        setPasswordStrength({
          score: passwordValidation.score || 0,
          feedback: passwordValidation.errors || []
        });
        return passwordValidation.isValid ? "" : "Password does not meet requirements";
      case 'confirmPassword':
        return validateConfirmPassword(value, formData.password);
      default:
        return "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Special handling for phone local input
    if (name === 'phoneLocal') {
      // allow only digits, limit to 9
      const digits = value.replace(/\D/g, '').slice(0, 9);
      setFormData(prev => ({ ...prev, phoneLocal: digits }));

      // Real-time validation: show errors as user types (but don't mark touched until they type something)
      if (digits.length === 0) {
        setErrors(prev => ({ ...prev, phone: '' }));
        setTouched(prev => ({ ...prev, phone: false }));
      } else {
        const fieldError = validatePhone(digits);
        setErrors(prev => ({ ...prev, phone: fieldError }));
        setTouched(prev => ({ ...prev, phone: true }));
      }
      return;
    }

    // Special handling for email - convert to lowercase automatically
    if (name === 'email') {
      const lowercaseEmail = value.toLowerCase();
      setFormData({ ...formData, [name]: lowercaseEmail });
      if (error) setError("");
      if (touched[name]) {
        const fieldError = validateField(name, lowercaseEmail);
        setErrors(prev => ({
          ...prev,
          [name]: fieldError
        }));
      }
      return;
    }

    setFormData({ ...formData, [name]: value });
    if (error) setError("");
    if (touched[name]) {
      const fieldError = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: fieldError
      }));
    }
    if (name === 'password' && touched.confirmPassword) {
      const confirmError = validateConfirmPassword(formData.confirmPassword, value);
      setErrors(prev => ({
        ...prev,
        confirmPassword: confirmError
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (name === 'phoneLocal') {
      setTouched(prev => ({ ...prev, phone: true }));
      const fieldError = validatePhone(value.replace(/\D/g, '').slice(0, 9));
      setErrors(prev => ({ ...prev, phone: fieldError }));
      return;
    }

    setTouched(prev => ({ ...prev, [name]: true }));
    const fieldError = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: fieldError
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    newErrors.fullName = validateFullName(formData.fullName);
    newErrors.email = validateEmail(formData.email);
    newErrors.phone = validatePhone(formData.phoneLocal);
    
    const passwordValidation = validatePassword(formData.password);
    newErrors.password = passwordValidation.isValid ? "" : "Password does not meet requirements";
    
    newErrors.confirmPassword = validateConfirmPassword(formData.confirmPassword, formData.password);
    
    setErrors(newErrors);
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true
    });
    
    return Object.values(newErrors).every(error => !error);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    
    console.log('🔍 Form validation starting...');
    console.log('📋 Form data:', { 
      ...formData, 
      password: '[HIDDEN]', 
      confirmPassword: '[HIDDEN]',
      phoneLocal: formData.phoneLocal 
    });
    
    if (!validateForm()) {
      console.error('❌ Form validation failed');
      setError("Please fix the errors below before submitting");
      return;
    }
    
    console.log('✅ Form validation passed');
    setLoading(true);
    submitForm();
  };

  const submitForm = async () => {
    try {
      // Use proxy in development (relative URL), full URL in production
      const API_BASE = process.env.REACT_APP_API_URL || '/api';
      
      // Combine phone local part into full international phone
      const payload = { ...formData };
      payload.phone = `+251${(formData.phoneLocal || '').toString().replace(/\D/g, '')}`;
      delete payload.phoneLocal;

      console.log('📤 Submitting registration:', { ...payload, password: '[HIDDEN]', confirmPassword: '[HIDDEN]' });
      console.log('🌐 API endpoint:', `${API_BASE}/auth/register`);

      const res = await axios.post(`${API_BASE}/auth/register`, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 30000 // 30 second timeout (increased for email sending)
      });

      console.log('✅ Registration response:', res.data);

      if (res.data.success) {
        setSuccess("🎉 Registration successful! Redirecting to login...");
        // Clear any errors
        setError("");
        // Scroll to top to see success message
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
          navigate('/login');
        }, 2500);
      } else {
        const errorMsg = res.data.message || res.data.error_msg || "Unknown error";
        console.error('❌ Registration failed:', errorMsg);
        setError("Registration failed: " + errorMsg);
      }

    } catch (err) {
      console.error('❌ Registration error:', err);
      console.error('❌ Error response:', err.response?.data);
      console.error('❌ Error status:', err.response?.status);
      
      // Handle different error types
      if (err.code === 'ECONNABORTED') {
        setError("Registration is taking longer than expected. The server might be processing your request. Please wait a moment and check if you can log in, or try again.");
      } else if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
        setError("Cannot connect to server. Please ensure the backend server is running and try again.");
      } else if (err.response) {
        // Server responded with error
        const errorMessage = err.response?.data?.error_msg || 
                            err.response?.data?.message || 
                            err.response?.data?.details ||
                            `Server error (${err.response.status})`;
        setError(errorMessage);
      } else if (err.request) {
        // Request made but no response
        setError("No response from server. Please ensure the backend is running and try again.");
      } else {
        // Something else happened
        setError(err.message || "Registration failed! Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };
  const getFieldStatus = (fieldName) => {
    if (!touched[fieldName]) return 'default';
    return errors[fieldName] ? 'error' : 'success';
  };

  const getFieldClasses = (fieldName) => {
    const status = getFieldStatus(fieldName);
    const baseClasses = "w-full p-3 border rounded-xl focus:outline-none transition-all duration-300";
    
    switch (status) {
      case 'error':
        return `${baseClasses} border-red-300 focus:ring-2 focus:ring-red-200 focus:border-red-500 bg-red-50`;
      case 'success':
        return `${baseClasses} border-green-300 focus:ring-2 focus:ring-green-200 focus:border-green-500 bg-green-50`;
      default:
        return `${baseClasses} border-gray-300 focus:ring-2 focus:ring-blue-200 focus:border-blue-500`;
    }
  };

  const getPasswordStrengthColor = () => {
    if (!formData.password) return 'bg-gray-200';
    switch (passwordStrength.score) {
      case 0:
      case 1:
      case 2:
        return 'bg-red-500';
      case 3:
        return 'bg-yellow-500';
      case 4:
        return 'bg-blue-500';
      case 5:
        return 'bg-green-500';
      default:
        return 'bg-gray-200';
    }
  };

  const getPasswordStrengthText = () => {
    if (!formData.password) return '';
    switch (passwordStrength.score) {
      case 0:
      case 1:
      case 2:
        return 'Weak';
      case 3:
        return 'Medium';
      case 4:
        return 'Strong';
      case 5:
        return 'Very Strong';
      default:
        return '';
    }
  };

  return (
    <div className="register-container">
      <div className="register-card w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2">
        
        {/* Left Side - Branding & Features */}
        <motion.div 
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="register-branding hidden lg:flex flex-col text-white p-12 relative"
        >
          {/* Decorative circles */}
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
                <h2 className="text-3xl font-bold">Join AVIMS</h2>
                <p className="text-blue-100">Your Journey to Protection Starts Here</p>
              </div>
            </div>

            {/* Hero Image/Illustration */}
            <motion.div 
              className="mb-8 relative"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="relative h-64 flex items-center justify-center overflow-hidden rounded-2xl">
                <motion.div
                  animate={{ 
                    y: [0, -10, 0]
                  }}
                  transition={{ 
                    duration: 4, 
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="relative w-full h-full"
                >
                  <img 
                    src="https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=800&h=600&fit=crop&q=80" 
                    alt="Professional Car Insurance" 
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

            {/* Features List */}
            <motion.div 
              className="space-y-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              <h3 className="text-xl font-semibold mb-4">Why Choose AVIMS?</h3>
              
              {[
                { icon: Shield, text: "Comprehensive vehicle protection", delay: 0.8 },
                { icon: Clock, text: "24/7 instant claims support", delay: 0.9 },
                { icon: Users, text: "Trusted by many customers", delay: 1.0 },
                { icon: CheckCircle, text: "Fast Contrat activation", delay: 1.1 }
              ].map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: feature.delay }}
                  className="feature-card flex items-center gap-3 rounded-lg p-3"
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

        {/* Right Side - Registration Form */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="register-form-section p-8 sm:p-12 overflow-y-auto max-h-screen"
        >
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="bg-blue-50 p-2 rounded-lg">
              <img src={avimsBadge} alt="AVIMS" className="h-8 w-8 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Create Account</h2>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:block mb-8">
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Create Your Account</h2>
            <p className="text-gray-600">Join thousands of protected drivers today</p>
          </div>

          {/* Messages */}
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start space-x-2 text-red-600 bg-red-50 border border-red-200 rounded-xl p-4 mb-4"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold mb-1">Registration Error</p>
                <p className="text-sm">{error}</p>
                {process.env.NODE_ENV === 'development' && (
                  <p className="text-xs mt-2 text-red-500">Check browser console for details</p>
                )}
              </div>
            </motion.div>
          )}
          
          {success && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-start space-x-3 text-green-600 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-5 mb-6 shadow-lg"
            >
              <motion.div
                animate={{ 
                  scale: [1, 1.2, 1],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ 
                  duration: 0.5,
                  repeat: Infinity,
                  repeatDelay: 1
                }}
              >
                <CheckCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
              </motion.div>
              <div className="flex-1">
                <p className="text-base font-bold mb-1">Success!</p>
                <p className="text-sm">{success}</p>
                <motion.div 
                  className="mt-3 h-1 bg-green-200 rounded-full overflow-hidden"
                  initial={{ width: "100%" }}
                >
                  <motion.div
                    className="h-full bg-green-500"
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: 2.5, ease: "linear" }}
                  />
                </motion.div>
              </div>
            </motion.div>
          )}

          {emailPreFilled && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center space-x-2 text-blue-600 bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4"
            >
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm">
                We've pre-filled your email address. Complete the form below to create your account.
              </span>
            </motion.div>
          )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Full Name Field */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Full Name *
            </label>
            <div className="relative">
              <input
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`register-input ${getFieldClasses('fullName')} transition-all duration-300`}
              />
              {getFieldStatus('fullName') === 'success' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
              {getFieldStatus('fullName') === 'error' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
            </div>
            {errors.fullName && touched.fullName && (
              <motion.p 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-sm mt-2 flex items-center space-x-1"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{errors.fullName}</span>
              </motion.p>
            )}
          </motion.div>

          {/* Email Field */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Email Address *
            </label>
            <div className="relative">
              <input
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`register-input ${getFieldClasses('email')} transition-all duration-300`}
              />
              {getFieldStatus('email') === 'success' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
              {getFieldStatus('email') === 'error' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
            </div>
            {!errors.email && !touched.email && (
              <p className="text-gray-500 text-xs mt-1">
                Must start with a letter (a-z), no capital letters allowed
              </p>
            )}
            {errors.email && touched.email && (
              <motion.p 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-sm mt-2 flex items-center space-x-1"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{errors.email}</span>
              </motion.p>
            )}
          </motion.div>

          {/* Phone Field */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Phone Number *
            </label>
            <div className="relative flex items-center">
              <span className="inline-flex items-center px-4 py-3 rounded-l-xl border border-r-0 border-gray-300 bg-gray-50 text-gray-700 text-sm font-medium">
                +251
              </span>
              <input
                type="tel"
                name="phoneLocal"
                placeholder="9XXXXXXXX"
                value={formData.phoneLocal}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`register-input ${getFieldClasses('phone')} rounded-l-none flex-1 transition-all duration-300`}
                aria-label="Local phone number (9 digits starting with 7 or 9)"
              />
              {getFieldStatus('phone') === 'success' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
              {getFieldStatus('phone') === 'error' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
            </div>
            {errors.phone && touched.phone && (
              <motion.p 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-sm mt-2 flex items-center space-x-1"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{errors.phone}</span>
              </motion.p>
            )}
          </motion.div>

          {/* Password Field */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Password *
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`register-input ${getFieldClasses('password')} pr-20 transition-all duration-300`}
              />
              <button
                type="button"
                className="absolute right-10 top-3 text-gray-500 hover:text-gray-700 transition-colors"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              {getFieldStatus('password') === 'success' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
              {getFieldStatus('password') === 'error' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
            </div>
            
            {/* Password Strength Indicator */}
            {formData.password && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-3"
              >
                <div className="flex items-center space-x-2 mb-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                    <motion.div 
                      className={`h-2 rounded-full transition-all duration-500 ${getPasswordStrengthColor()}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                    />
                  </div>
                  <span className={`text-xs font-semibold ${
                    passwordStrength.score <= 2 ? 'text-red-600' :
                    passwordStrength.score <= 3 ? 'text-yellow-600' :
                    passwordStrength.score <= 4 ? 'text-blue-600' : 'text-green-600'
                  }`}>
                    {getPasswordStrengthText()}
                  </span>
                </div>
                
                {passwordStrength.feedback.length > 0 && (
                  <div className="text-xs text-gray-600 bg-gray-50 rounded-lg p-3">
                    <p className="font-semibold mb-2">Password must include:</p>
                    <ul className="space-y-1">
                      {passwordStrength.feedback.map((item, index) => (
                        <motion.li 
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-center space-x-2"
                        >
                          <X className="w-3 h-3 text-red-500 flex-shrink-0" />
                          <span>{item}</span>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                )}
              </motion.div>
            )}
            
            {errors.password && touched.password && (
              <motion.p 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-sm mt-2 flex items-center space-x-1"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{errors.password}</span>
              </motion.p>
            )}
          </motion.div>

          {/* Confirm Password Field */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Confirm Password *
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`register-input ${getFieldClasses('confirmPassword')} pr-20 transition-all duration-300`}
              />
              <button
                type="button"
                className="absolute right-10 top-3 text-gray-500 hover:text-gray-700 transition-colors"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              {getFieldStatus('confirmPassword') === 'success' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
              {getFieldStatus('confirmPassword') === 'error' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute right-3 top-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
            </div>
            {errors.confirmPassword && touched.confirmPassword && (
              <motion.p 
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-red-600 text-sm mt-2 flex items-center space-x-1"
              >
                <AlertCircle className="w-4 h-4" />
                <span>{errors.confirmPassword}</span>
              </motion.p>
            )}
          </motion.div>

          <motion.button
            type="submit"
            disabled={loading || Object.values(errors).some(error => error)}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            className="register-button w-full text-white p-4 rounded-xl font-bold text-lg mt-6 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg"
          >
            {loading ? (
              <>
                <motion.div 
                  className="loading-spinner rounded-full h-5 w-5 border-2 border-white border-t-transparent"
                />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <Shield className="w-5 h-5" />
                <span>Create Account</span>
              </>
            )}
          </motion.button>
        </form>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-center"
        >
          <p className="text-gray-600">
            Already have an account?{" "}
            <Link to="/login" className="text-blue-600 hover:text-blue-800 font-semibold hover:underline transition-all">
              Sign in here
            </Link>
          </p>
        </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
