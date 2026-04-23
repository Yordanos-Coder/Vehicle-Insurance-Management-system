import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import { 
  FaShieldAlt, FaCar, FaHeadset, FaFileContract, FaArrowRight,
  FaStar, FaUsers, FaClock, FaRocket, FaLightbulb, FaSync
} from 'react-icons/fa';
import FloatingActionButton from '../components/ui/FloatingActionButton';
import ScrollToTop from '../components/ui/ScrollToTop';
import Footer from './Footer';
import { API_BASE } from '../api/auth';
// Removed Endo placeholder styles - using simplified hero styling

const AnimatedCounter = ({ end, duration = 2000, prefix = "", suffix = "", decimals = 0 }) => {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [finalValue, setFinalValue] = useState(end);
  
  useEffect(() => {
    const difference = Math.abs(end - finalValue);
    const threshold = finalValue > 1000 ? finalValue * 0.1 : 1;
    
    if (difference > threshold) {
      setFinalValue(end);
      setHasAnimated(false);
      setCount(0);
    }
  }, [end, finalValue]);

  useEffect(() => {
    if (!isVisible || hasAnimated) return;

    let startTime;
    let animationFrame;

    const animate = (currentTime) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const currentCount = Math.floor(easeOutQuart * finalValue);
      
      setCount(currentCount);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        setCount(finalValue);
        setHasAnimated(true);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [finalValue, duration, isVisible, hasAnimated]);

  const formatNumber = (num) => {
    if (decimals > 0) {
      return num.toFixed(decimals);
    }
    return num.toLocaleString();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      onViewportEnter={() => setIsVisible(true)}
      className="inline-block"
    >
      {prefix}{formatNumber(hasAnimated ? finalValue : count)}{suffix}
    </motion.div>
  );
};

const StatisticsCard = React.memo(({ stat, index, isRefreshing }) => {
  const IconComponent = stat.icon === 'FaUsers' ? FaUsers :
                     stat.icon === 'FaFileContract' ? FaFileContract :
                     stat.icon === 'FaClock' ? FaClock : FaHeadset;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotateY: -90 }}
      whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
      transition={{ duration: 0.8, delay: index * 0.2 }}
      whileHover={{ scale: 1.05, rotateY: 5 }}
      className="text-center group relative"
    >
      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 hover:bg-white/20 transition-all duration-300 relative overflow-hidden">
        {/* Refresh indicator */}
        {isRefreshing && (
          <motion.div
            className="absolute top-2 right-2"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <FaSync className="text-white/50 text-sm" />
          </motion.div>
        )}

        {/* Animated background pulse */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-white/5 to-transparent"
          animate={{ 
            x: ["-100%", "100%"],
            opacity: [0, 0.5, 0]
          }}
          transition={{ 
            duration: 3, 
            repeat: Infinity, 
            delay: index * 0.5 
          }}
        />
        
        <motion.div
          className={`w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r ${stat.color} flex items-center justify-center relative`}
          animate={{ 
            rotate: [0, 360],
            scale: [1, 1.1, 1]
          }}
          transition={{ 
            rotate: { duration: 8, repeat: Infinity, ease: "linear" },
            scale: { duration: 2, repeat: Infinity, delay: index * 0.5 }
          }}
        >
          <IconComponent className="text-2xl text-white" />
          
          {/* Pulse effect */}
          <motion.div
            className="absolute inset-0 rounded-full bg-white/20"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, delay: index * 0.3 }}
          />
        </motion.div>
        
        <motion.div
          className="text-4xl font-bold mb-2"
          title={stat.description}
        >
          {stat.formatted.includes('%') ? (
            <AnimatedCounter 
              end={stat.count} 
              suffix="%" 
              decimals={1}
              duration={2000 + index * 500}
            />
          ) : stat.formatted.includes('/') ? (
            stat.formatted
          ) : (
            <AnimatedCounter 
              end={stat.count} 
              suffix={stat.formatted.includes('K') ? 'K+' : stat.formatted.includes('M') ? 'M+' : '+'} 
              duration={2000 + index * 500}
            />
          )}
        </motion.div>
        
        <div className="text-blue-100 font-medium">{stat.label}</div>
        
        {/* Hover tooltip */}
        <motion.div
          className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-black/80 text-white text-xs px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap z-10"
          initial={{ opacity: 0, y: 10 }}
          whileHover={{ opacity: 1, y: 0 }}
        >
          {stat.description}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-black/80"></div>
        </motion.div>
      </div>
    </motion.div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.stat.count === nextProps.stat.count &&
    prevProps.stat.formatted === nextProps.stat.formatted &&
    prevProps.isRefreshing === nextProps.isRefreshing &&
    prevProps.index === nextProps.index
  );
});

const AnimatedLetter = ({ letter, index, isHovered, setHoveredIndex }) => (
  <motion.span
    className="inline-block cursor-pointer relative"
    onMouseEnter={() => setHoveredIndex(index)}
    onMouseLeave={() => setHoveredIndex(null)}
    whileHover={{ 
      scale: 1.2,
      rotateY: 360,
      color: "#60A5FA",
      textShadow: "0 0 20px rgba(96, 165, 250, 0.8)"
    }}
    transition={{ 
      type: "spring", 
      stiffness: 300, 
      damping: 20,
      duration: 0.6
    }}
    style={{
      transformOrigin: "center",
      display: "inline-block",
      transformStyle: "preserve-3d"
    }}
  >
    {letter === " " ? "\u00A0" : letter}
    {isHovered && (
      <motion.div
        className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white px-2 py-1 rounded text-xs whitespace-nowrap"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
      >
        Letter {index + 1}
      </motion.div>
    )}
  </motion.span>
);

const FeatureCard = ({ icon, title, description, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 50 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.6, delay }}
    whileHover={{ 
      scale: 1.05, 
      rotateY: 5,
      boxShadow: "0 20px 40px rgba(0,0,0,0.1)"
    }}
    className="flex flex-col items-center p-6 bg-white rounded-xl shadow-lg border-t-4 border-blue-500 hover:shadow-xl transition duration-300 transform-gpu"
  >
    <motion.div 
      className="text-4xl text-blue-600 mb-4"
      whileHover={{ rotate: 360, scale: 1.2 }}
      transition={{ duration: 0.5 }}
    >
      {icon}
    </motion.div>
    <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
    <p className="text-sm text-gray-600 text-center">{description}</p>
  </motion.div>
);

const Home = () => {
  const [statistics, setStatistics] = useState({
    happyCustomers: {
      count: 15000,
      formatted: "15K+",
      label: "Customers",
      icon: "FaUsers",
      color: "from-pink-400 to-red-400",
      description: "Growing community of satisfied customers"
    },
    uptimeGuarantee: {
      count: 99.9,
      formatted: "99.9%",
      label: "Uptime Guarantee",
      icon: "FaClock",
      color: "from-yellow-400 to-orange-400",
      description: "Reliable service availability"
    },
    expertSupport: {
      count: 24,
      formatted: "24/7",
      label: "Expert Support",
      icon: "FaHeadset",
      color: "from-purple-400 to-pink-400",
      description: "Round-the-clock customer support"
    }
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [error, setError] = useState(null);
  const [lastFetchTime, setLastFetchTime] = useState(0);

  const fetchStatistics = useCallback(async (isRefresh = false) => {
    const now = Date.now();
    if (now - lastFetchTime < 30000) {
      console.log('🚫 Fetch BLOCKED - minimum 3600 seconds between calls');
      return;
    }
    
    try {
      setLastFetchTime(now);
      
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setStatsLoading(true);
      }
      
      setError(null);
      
      console.log('📊 Fetching statistics...', isRefresh ? '(refresh)' : '(initial)', 'at', new Date().toLocaleTimeString());
      
      const response = await fetch(`${API_BASE}/stats/public`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-cache'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setStatistics(data.data.statistics);
        setLastUpdated(new Date(data.data.lastUpdated));
        console.log('✅ Statistics loaded successfully at', new Date().toLocaleTimeString());
        if (isRefresh) {
          console.log('🔄 Statistics refreshed successfully');
        }
      } else {
        throw new Error(data.message || 'Failed to fetch statistics');
      }
    } catch (error) {
      console.error('❌ Error fetching statistics:', error);
      setError(error.message);
      if (!statistics) {
        setStatistics({
          happyCustomers: {
            count: 15000,
            formatted: "15K+",
            label: "Happy Customers",
            icon: "FaUsers",
            color: "from-pink-400 to-red-400",
            description: "Growing community of satisfied customers"
          },
          policiesManaged: {
            count: 75000,
            formatted: "75K+",
            label: "Policies Managed",
            icon: "FaFileContract",
            color: "from-green-400 to-blue-400",
            description: "Comprehensive policy management"
          },
          uptimeGuarantee: {
            count: 99.9,
            formatted: "99.9%",
            label: "Uptime Guarantee",
            icon: "FaClock",
            color: "from-yellow-400 to-orange-400",
            description: "Reliable service availability"
          },
          expertSupport: {
            count: 24,
            formatted: "24/7",
            label: "Expert Support",
            icon: "FaHeadset",
            color: "from-purple-400 to-pink-400",
            description: "Round-the-clock customer support"
          }
        });
      }
    } finally {
      setStatsLoading(false);
      setIsRefreshing(false);
    }
  }, [lastFetchTime, statistics]);

  const [displayTime, setDisplayTime] = useState('');
  
  useEffect(() => {
    const updateDisplayTime = () => {
      if (!lastUpdated) {
        setDisplayTime('');
        return;
      }
      
      const now = new Date();
      const diffMs = now - lastUpdated;
      const diffSeconds = Math.floor(diffMs / 1000);
      const diffMinutes = Math.floor(diffSeconds / 60);
      const diffHours = Math.floor(diffMinutes / 60);
      
      if (diffSeconds < 10) {
        setDisplayTime('Updated just now');
      } else if (diffSeconds < 60) {
        const roundedSeconds = Math.floor(diffSeconds / 10) * 10;
        setDisplayTime(`Updated ${roundedSeconds}s ago`);
      } else if (diffMinutes < 60) {
        setDisplayTime(`Updated ${diffMinutes}m ago`);
      } else if (diffHours < 24) {
        setDisplayTime(`Updated ${diffHours}h ago`);
      } else {
        setDisplayTime(`Updated ${lastUpdated.toLocaleDateString()}`);
      }
    };
    
    updateDisplayTime();
    const interval = setInterval(updateDisplayTime, 10000);
    
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const handleManualRefresh = () => {
    const now = Date.now();
    if (now - lastFetchTime < 30000) {
      console.log('🚫 Manual refresh BLOCKED - please wait 30 seconds between refreshes');
      alert('Please wait 30 seconds between refreshes to prevent server overload');
      return;
    }
    console.log('🔄 Manual refresh triggered at', new Date().toLocaleTimeString());
    fetchStatistics(true);
  };

  return (
    <div className="min-h-screen pt-16 overflow-x-hidden">
      
      {/* 1. Hero Section - Clean Professional Design */}
      <section className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-900 via-blue-700 to-sky-700 py-16">
        {/* Background Image (subtle) */}
        <div className="absolute inset-0 w-full h-full">
          <div 
            className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: `url('/images/endo-ethiopia-bg.jpg')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'brightness(0.6) saturate(1.05)',
              zIndex: 1
            }}
          />
          {/* Subtle overlay to keep hero bright but readable */}
          <div className="absolute inset-0 bg-black/20 z-10"></div>
        </div>

        {/* Main Content Container */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          
          {/* Bold Headline */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-8"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 leading-tight tracking-tight">
              <motion.span
                className="block"
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                ABAY VEHICLE INSURANCE MANAGEMENT(AVIMS)
              </motion.span>
              <motion.span
                className="block bg-gradient-to-r from-sky-300 via-blue-200 to-white bg-clip-text text-transparent"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.4 }}
              >
                Drive with Confidence In Abay Insurance.
              </motion.span>
            </h1>
          </motion.div>

          {/* Subtitle removed per request */}

          {/* Call-to-Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8"
          >
            {/* Primary CTA - Get Insurance */}
            <motion.div
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="group"
            >
              <Link
                to="/register"
                className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-500 via-blue-400 to-sky-400 text-white px-6 py-3 rounded-full font-semibold text-base shadow-xl hover:shadow-blue-400/30 transition-all duration-300"
              >
                <FaShieldAlt className="text-xl" />
                <span>Get Insurance</span>
                <FaArrowRight className="text-lg" />
              </Link>
            </motion.div>

            {/* Secondary CTA - View Plans */}
            <motion.div
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="group"
            >
              <Link
                to="/services"
                className="inline-flex items-center gap-3 bg-transparent border border-white/20 text-white px-8 py-3 rounded-full font-semibold text-base hover:bg-white/5 hover:border-white/30 transition-all duration-300"
              >
                <FaFileContract className="text-xl" />
                <span>View Our sevice </span>
                <FaArrowRight className="text-lg" />
              </Link>
            </motion.div>
          </motion.div>

          {/* Trust indicators and scroll hint removed for a cleaner hero */}
        </div>
      </section>

      {/* 2. Car Showcase Section with Hover Effects */}
      <section className="py-20 bg-gradient-to-br from-gray-900 to-blue-900 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }} />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Protect Every Type of Vehicle
            </h2>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              From luxury cars to commercial vehicles, we provide comprehensive insurance coverage for all your automotive needs
            </p>
          </motion.div>

          {/* Car Images Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                id: 1,
                name: "Toyota Corolla",
                type: "Most Popular in Ethiopia",
                image: "https://images.unsplash.com/photo-1623869675781-80aa31012a5a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
                price: "Starting from ETB 2,200/month",
                features: ["Comprehensive Coverage", "24/7 Roadside Assistance", "Spare Parts Coverage"],
                location: "Addis Ababa, Dire Dawa, Mekelle"
              },
              {
                id: 2,
                name: "Toyota Land Cruiser",
                type: "Ethiopian Terrain Ready",
                image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
                price: "Starting from ETB 4,800/month",
                features: ["Off-road Coverage", "Highland Protection", "Emergency Rescue"],
                location: "Nationwide Coverage"
              },
              {
                id: 3,
                name: "Isuzu Truck",
                type: "Ethiopian Commerce",
                image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2026&q=80",
                price: "Starting from ETB 3,500/month",
                features: ["Cargo Protection", "Route Coverage", "Driver Benefits"],
                location: "Addis-Djibouti Corridor"
              },
              {
                id: 4,
                name: "Suzuki Alto",
                type: "City Commuter",
                image: "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
                price: "Starting from ETB 1,800/month",
                features: ["City Coverage", "Fuel Efficient", "Affordable Premium"],
                location: "Urban Areas"
              },
              {
                id: 5,
                name: "Hyundai Elantra",
                type: "Modern Ethiopian Choice",
                image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80",
                price: "Starting from ETB 2,600/month",
                features: ["Modern Features", "Safety Coverage", "Technology Protection"],
                location: "Major Cities"
              },
              {
                id: 6,
                name: "Bajaj Three-Wheeler",
                type: "Ethiopian Urban Transport",
                image: "https://images.unsplash.com/https://www.google.com/imgres?q=bajaj%20price%20in%20ethiopia&imgurl=https%3A%2F%2Fmekinazone.com%2Fstorage%2Fcarimages%2F410%2FwxIhZWjiHaLpoojuhJwWw4YwL2IZGVg3wnI9p50a.jpeg&imgrefurl=https%3A%2F%2Fmekinazone.com%2Fcar%2FTVS.-King-Bajaj-410&docid=_dA0K71A13OiyM&tbnid=AzSNxknDkqRUlM&vet=12ahUKEwiJluD48ZSSAxVsSvEDHfcENF0QM3oECCIQAA..i&w=1038&h=867&hcb=2&ved=2ahUKEwiJluD48ZSSAxVsSvEDHfcENF0QM3oECCIQAA-1578662996442-48f60103fc96?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
                price: "Starting from ETB 650/month",
                features: ["Two-Wheeler Coverage", "Rider Protection", "Theft Insurance"],
                location: "All Ethiopian Regions"
              }
            ].map((vehicle, index) => (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="group relative"
              >
                {/* Car Card */}
                <motion.div
                  whileHover={{ y: -10, rotateY: 5 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl overflow-hidden border border-white/20 hover:border-blue-400/50 transition-all duration-300"
                >
                  {/* Image Container */}
                  <div className="relative h-64 overflow-hidden">
                    <motion.img
                      src={vehicle.image}
                      alt={vehicle.name}
                      className="w-full h-full object-cover"
                      whileHover={{ scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                    />
                    
                    {/* Hover Overlay */}
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      initial={{ opacity: 0 }}
                      whileHover={{ opacity: 1 }}
                    >
                      <div className="absolute bottom-4 left-4 right-4">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-semibold transition-colors"
                        >
                          Get Quote
                        </motion.button>
                      </div>
                    </motion.div>

                    {/* Vehicle Type Badge */}
                    <div className="absolute top-4 left-4">
                      <span className="bg-blue-600/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-medium">
                        {vehicle.type}
                      </span>
                    </div>

                    {/* Floating Elements */}
                    <motion.div
                      className="absolute top-4 right-4 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <FaShieldAlt className="text-white text-sm" />
                    </motion.div>
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-white mb-2">{vehicle.name}</h3>
                    <p className="text-blue-300 font-semibold mb-4">{vehicle.price}</p>
                    
                    {/* Features List */}
                    <ul className="space-y-2 mb-4">
                      {vehicle.features.map((feature, idx) => (
                        <motion.li
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: idx * 0.1 }}
                          className="flex items-center text-gray-300 text-sm"
                        >
                          {feature}
                        </motion.li>
                      ))}
                    </ul>

                    {/* Coverage Area */}
                    <div className="border-t border-white/10 pt-3">
                      <p className="text-xs text-blue-200 mb-1">Coverage Area:</p>
                      <p className="text-sm text-white font-medium">{vehicle.location}</p>
                    </div>
                  </div>

                  {/* Animated Border */}
                  <motion.div
                    className="absolute inset-0 rounded-2xl border-2 border-transparent bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{
                      background: 'linear-gradient(45deg, #3B82F6, #8B5CF6, #EC4899)',
                      mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                      maskComposite: 'xor',
                      WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                      WebkitMaskComposite: 'xor',
                      padding: '2px'
                    }}
                  />
                </motion.div>

                {/* Floating action removed per design request */}
              </motion.div>
            ))}
          </div>

          {/* Bottom CTA removed per request */}
        </div>

        {/* Decorative floating elements removed for a cleaner hero */}
      </section>

      {/* Ethiopian Vehicles in Action Section removed */}

          {/* Ethiopian Vehicle Statistics removed */}

      {/* 4. Feature/Value Proposition Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-blue-50 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto">
          <motion.h2 
            className="text-4xl font-bold text-center text-gray-800 mb-4"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Choose VIMS FOR
          </motion.h2>
          
          <motion.p
            className="text-lg text-gray-600 text-center mb-12 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Experience the future of vehicle insurance management with our comprehensive platform
          </motion.p>
            
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard
              icon={<FaFileContract />}
              title="Easy Registration"
              description="Register your vehicle and insurance details in minutes with our guided process."
              delay={0.1}
            />
            <FeatureCard
              icon={<FaShieldAlt />}
              title="Secure Records"
              description="Access your policy documents and vehicle history securely, anytime, anywhere."
              delay={0.2}
            />
            <FeatureCard
              icon={<FaCar />}
              title="Quick Claims"
              description="Submit accident reports and claims instantly, speeding up the approval process."
              delay={0.3}
            />
            <FeatureCard
              icon={<FaHeadset />}
              title="Dedicated Support"
              description="Get quick assistance through our dedicated comment and feedback channels."
              delay={0.4}
            />
          </div>
        </div>
      </section>

      {/* 5. Statistics Section with Real-time Data */}
      <section className="py-20 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 text-white relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute top-0 left-0 w-full h-full opacity-10"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
            animate={{
              backgroundPosition: ["0% 0%", "100% 100%"]
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-4 mb-4">
              <h2 className="text-4xl font-bold">Trusted by Thousands</h2>
              
              {/* Real-time indicator */}
              <motion.div
                className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-sm"
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  className="w-2 h-2 bg-green-400 rounded-full"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                />
                <span>Live Data</span>
              </motion.div>
              
              <motion.button
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm p-2 rounded-full transition-colors disabled:opacity-50"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                title="Refresh statistics (30 second cooldown)"
              >
                <motion.div
                  animate={isRefreshing ? { rotate: 360 } : {}}
                  transition={{ duration: 1, repeat: isRefreshing ? Infinity : 0, ease: "linear" }}
                >
                  <FaSync className="w-4 h-4" />
                </motion.div>
              </motion.button>
            </div>
            
            <p className="text-xl text-blue-100">Join our growing community of satisfied customers</p>
            
            {/* Last updated indicator */}
            {lastUpdated && displayTime && (
              <motion.p
                className="text-sm text-blue-200 mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                key={displayTime}
              >
                {displayTime}
              </motion.p>
            )}
            
            {/* Error indicator */}
            {error && (
              <motion.div
                className="mt-2 text-sm text-red-300 bg-red-500/20 px-3 py-1 rounded-full inline-block"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                ⚠️ Using cached data - {error}
              </motion.div>
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {statsLoading && !statistics ? (
              [...Array(4)].map((_, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.8, delay: index * 0.2 }}
                  className="text-center group"
                >
                  <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                    <motion.div 
                      className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/20"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                    <motion.div 
                      className="h-8 bg-white/20 rounded mb-2"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.div 
                      className="h-4 bg-white/20 rounded"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
                    />
                  </div>
                </motion.div>
              ))
            ) : statistics ? (
              Object.values(statistics).map((stat, index) => (
                <StatisticsCard
                  key={stat.label}
                  stat={stat}
                  index={index}
                  isRefreshing={isRefreshing}
                />
              ))
            ) : (
              <motion.div
                className="col-span-full text-center py-12"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="text-white/60">
                  <FaClock className="w-12 h-12 mx-auto mb-4" />
                  <p>Statistics temporarily unavailable</p>
                  <button
                    onClick={handleManualRefresh}
                    className="mt-4 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Real-time data features */}
          <motion.div
            className="mt-12 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
          >
            <div className="flex flex-wrap justify-center items-center gap-6 text-blue-200 text-sm">
              <div className="flex items-center gap-2">
                <motion.div
                  className="w-2 h-2 bg-green-400 rounded-full"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <span>Real-time Updates</span>
              </div>
              <div className="flex items-center gap-2">
                <FaSync className="w-3 h-3" />
                <span>Manual refresh only</span>
              </div>
              <div className="flex items-center gap-2">
                <span>Live Database Connection</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6. Testimonials Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">What Our Customers Say</h2>
            <p className="text-xl text-gray-600">Real experiences from real people</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                name: "Yordanos Enawgaw",
                role: "Business Owner",
                content: "VIMS made managing my fleet insurance incredibly simple. The claims process is lightning fast!",
                rating: 5,
                avatar: "YE"
              },
              {
                name: "Amanuel Bewket",
                role: "Individual Customer",
                content: "Best insurance platform I've used. The mobile app is intuitive and customer service is excellent.",
                rating: 5,
                avatar: "AB"
              },
              {
                name: "Lakachew ferede",
                role: "marketing  Manager",
                content: "The analytics dashboard helps me track everything. Highly recommend for any business with vehicles.",
                rating: 5,
                avatar: "LF"
              },
              {
                name: "Hevean Mandefro",
                role: "Investigator",
                content: "Best of the best! The investigation tools are incredibly helpful.",
                rating: 4,
                avatar: "HM"
              },
              {
                name: "Selome Zenebe",
                role: "Engineer",
                content: "Best all-time insurance platform I've used. Highly recommended!",
                rating: 4,
                avatar: "SZ"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                whileHover={{ scale: 1.02, rotateY: 2 }}
                className="bg-gradient-to-br from-gray-50 to-blue-50 p-6 rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300"
              >
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold mr-4">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-800">{testimonial.name}</h4>
                    <p className="text-gray-600 text-sm">{testimonial.role}</p>
                  </div>
                </div>
                
                <div className="flex mb-4">
                  {[...Array(Math.floor(testimonial.rating))].map((_, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <FaStar className="text-yellow-400" />
                    </motion.div>
                  ))}
                  {testimonial.rating % 1 !== 0 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: Math.floor(testimonial.rating) * 0.1 }}
                    >
                      <FaStar className="text-yellow-200" />
                    </motion.div>
                  )}
                </div>
                
                <p className="text-gray-700 italic">"{testimonial.content}"</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Call to Action Section with Enhanced Design */}
      <section className="py-20 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 text-white relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute inset-0 opacity-20"
            animate={{
              background: [
                "radial-gradient(circle at 20% 50%, #3B82F6 0%, transparent 50%)",
                "radial-gradient(circle at 80% 50%, #8B5CF6 0%, transparent 50%)",
                "radial-gradient(circle at 40% 50%, #EC4899 0%, transparent 50%)"
              ]
            }}
            transition={{ duration: 8, repeat: Infinity }}
          />
        </div>

        <div className="max-w-6xl mx-auto text-center px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="mb-8"
          >
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              className="w-24 h-24 mx-auto mb-6 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center"
            >
              <FaRocket className="text-3xl text-white" />
            </motion.div>
          </motion.div>

          <motion.h2
            className="text-5xl md:text-6xl font-extrabold mb-6 bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            Ready to Transform Your Insurance Experience?
          </motion.h2>
          
          <motion.p
            className="text-2xl text-blue-100 mb-12 max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Join over 15,000 satisfied customers who trust VIMS for seamless vehicle insurance management
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row justify-center items-center gap-6 mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/register"
                className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white px-12 py-4 rounded-full font-bold text-xl shadow-2xl hover:shadow-3xl transition duration-300 inline-flex items-center gap-3 group relative overflow-hidden"
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <FaRocket className="group-hover:rotate-12 transition-transform" />
                Start Your Journey Today
                <motion.div
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <FaArrowRight />
                </motion.div>
              </Link>
            </motion.div>
            
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Link
                to="/about"
                className="bg-white/10 backdrop-blur-sm border-2 border-white/30 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-white/20 transition duration-300 inline-flex items-center gap-2"
              >
                <FaLightbulb />
                Learn More
              </Link>
            </motion.div>
          </motion.div>

          {/* Trust Indicators */}
          <motion.div
            className="flex flex-wrap justify-center items-center gap-8 text-blue-200"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            <div>
              <span>Free to Start</span>
            </div>
            <div>
              <span>No Setup Fees</span>
            </div>
            <div>
              <span>24/7 Support</span>
            </div>
            <div>
              <span>Secure & Reliable</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Unified Footer Component */}
      <Footer />

      {/* Floating Action Button */}
      <FloatingActionButton />
      
      {/* Scroll to Top Button */}
      <ScrollToTop />
    </div>
  );
};

export default Home;