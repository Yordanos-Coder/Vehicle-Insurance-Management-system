import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaShieldAlt, FaFileContract, FaCalendarAlt, FaMoneyBillWave, FaInfoCircle,
  FaEye, FaDownload, FaPrint, FaSearch, FaFilter, FaSortAmountDown,
  FaCheckCircle, FaClock, FaExclamationTriangle, FaTimes, FaExpand,
  FaBookmark, FaShare, FaAward, FaStar, FaChartLine, FaHistory,
  FaLock, FaUserShield, FaCar, FaBuilding, FaPhone, FaEnvelope,
  FaMapMarkerAlt, FaGavel, FaHandshake, FaClipboardList, FaCalculator,
  FaPercentage, FaCoins, FaWallet, FaCreditCard, FaRegClock
} from 'react-icons/fa';
import api from "../../api";
import { formatCurrency } from '../../utils/currency";
import PolicyApplicationForm from "../../components/customer/PolicyApplicationForm";
import QuoteRequestForm from "../../components/customer/QuoteRequestForm";

const ProfessionalPolicyList = () => {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('premium_low');
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonPolicies, setComparisonPolicies] = useState([]);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [applicationPolicy, setApplicationPolicy] = useState(null);

  useEffect(() => {
    loadPolicies();
  }, []);

  const loadPolicies = async () => {
    try {
      const response = await api.get('/customers/policies');
      const policiesData = response.data?.data || [];
      const enhancedPolicies = policiesData.map(policy => ({
        ...policy,
        rating: Math.floor(Math.random() * 2) + 4,
        popularity: Math.floor(Math.random() * 100) + 1,
        features: generatePolicyFeatures(policy),
        terms: generatePolicyTerms(policy),
        exclusions: generatePolicyExclusions(policy),
        benefits: generatePolicyBenefits(policy),
        claimProcess: generateClaimProcess(policy),
        contactInfo: generateContactInfo(),
        legalInfo: generateLegalInfo(policy)
      }));
      
      setPolicies(enhancedPolicies);
    } catch (error) {
      console.error('Failed to load policies:', error);
      setError('Failed to load insurance policies. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const generatePolicyFeatures = (policy) => {
    const baseFeatures = [
      '24/7 Emergency Roadside Assistance',
      'Nationwide Coverage',
      'Online Claim Processing',
      'Mobile App Support',
      'Flexible Payment Options'
    ];
    
    const categoryFeatures = {
      'Private Car': [
        'Personal Accident Cover',
        'Third Party Liability',
        'Theft Protection',
        'Fire & Natural Disasters',
        'Windscreen Cover'
      ],
      'Commercial Vehicle': [
        'Goods in Transit Cover',
        'Public Liability',
        'Employer Liability',
        'Business Interruption',
        'Fleet Management'
      ],
      'Motorcycle': [
        'Helmet & Gear Protection',
        'Passenger Cover',
        'Accessories Cover',
        'Medical Expenses',
        'Legal Protection'
      ]
    };
    
    return [...baseFeatures, ...(categoryFeatures[policy.category] || [])];
  };

  const generatePolicyTerms = (policy) => ({
    policyTerm: '12 months',
    renewalNotice: '30 days before expiry',
    gracePeriod: '15 days',
    claimNotification: 'Within 7 days of incident',
    documentSubmission: 'Within 30 days of claim',
    settlementTime: '15-30 working days',
    minimumAge: policy.category === 'Motorcycle' ? '18 years' : '21 years',
    maximumAge: '70 years',
    drivingExperience: policy.category === 'Commercial Vehicle' ? '3 years minimum' : '1 year minimum'
  });

  const generatePolicyExclusions = (policy) => [
    'Driving under influence of alcohol/drugs',
    'Use for racing or competitions',
    'War, terrorism, and nuclear risks',
    'Consequential losses',
    'Mechanical or electrical breakdown',
    'Normal wear and tear',
    'Driving without valid license',
    'Overloading beyond manufacturer limits'
  ];

  const generatePolicyBenefits = (policy) => ({
    noClaimBonus: 'Up to 50% discount',
    loyaltyRewards: 'Annual cashback program',
    multiPolicy: '15% discount on additional policies',
    onlineDiscount: '5% discount for online purchases',
    earlyRenewal: '10% discount for 60-day early renewal',
    safeDriver: 'Additional 20% for clean driving record',
    antiTheft: '10% discount for approved security devices',
    garageParking: '5% discount for secure parking'
  });

  const generateClaimProcess = (policy) => [
    {
      step: 1,
      title: 'Report Incident',
      description: 'Call our 24/7 hotline or use mobile app',
      timeframe: 'Immediately'
    },
    {
      step: 2,
      title: 'Document Evidence',
      description: 'Take photos, gather witness information',
      timeframe: 'At scene'
    },
    {
      step: 3,
      title: 'Submit Claim',
      description: 'Complete claim form with required documents',
      timeframe: 'Within 7 days'
    },
    {
      step: 4,
      title: 'Assessment',
      description: 'Our adjuster will inspect and evaluate',
      timeframe: '3-5 working days'
    },
    {
      step: 5,
      title: 'Settlement',
      description: 'Claim approved and payment processed',
      timeframe: '15-30 working days'
    }
  ];

  const generateContactInfo = () => ({
    customerService: '+251-11-123-4567',
    claimsHotline: '+251-11-999-8888',
    email: 'support@ethiopianinsurance.com',
    website: 'www.ethiopianinsurance.com',
    address: 'Bole Road, Addis Ababa, Ethiopia',
    workingHours: 'Mon-Fri: 8:00 AM - 6:00 PM, Sat: 9:00 AM - 1:00 PM'
  });

  const generateLegalInfo = (policy) => ({
    regulatedBy: 'National Bank of Ethiopia',
    licenseNumber: 'INS-2024-001',
    registrationNumber: 'RC-12345-ET',
    taxId: 'TIN-0012345678',
    establishedYear: '1994',
    authorizedCapital: 'ETB 500,000,000',
    paidUpCapital: 'ETB 350,000,000'
  });

  const filteredAndSortedPolicies = policies
    .filter(policy => {
      const matchesCategory = filterCategory === 'all' || policy.category === filterCategory;
      const matchesSearch = policy.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           policy.description.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'premium_low': return a.premium - b.premium;
        case 'premium_high': return b.premium - a.premium;
        case 'rating': return b.rating - a.rating;
        case 'popularity': return b.popularity - a.popularity;
        case 'alphabetical': return a.title.localeCompare(b.title);
        default: return 0;
      }
    });

  const addToComparison = (policy) => {
    if (comparisonPolicies.length < 3 && !comparisonPolicies.find(p => p._id === policy._id)) {
      setComparisonPolicies([...comparisonPolicies, policy]);
    }
  };

  const removeFromComparison = (policyId) => {
    setComparisonPolicies(comparisonPolicies.filter(p => p._id !== policyId));
  };

  const PolicyCard = ({ policy }) => (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 group"
    >
      {/* Policy Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-16 -mt-16"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white bg-opacity-20 p-3 rounded-xl">
                <FaShieldAlt className="text-2xl" />
              </div>
              <div>
                <h3 className="text-xl font-bold">{policy.title}</h3>
                <p className="text-blue-100">{policy.category}</p>
                {policy.subCategory && (
                  <span className="inline-block bg-white bg-opacity-20 px-2 py-1 rounded-full text-xs mt-1">
                    {policy.subCategory}
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 mb-1">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className={i < policy.rating ? 'text-yellow-300' : 'text-white opacity-30'} />
                ))}
                <span className="ml-1 text-sm">({policy.rating}.0)</span>
              </div>
              <p className="text-xs text-blue-100">#{policy.popularity} Most Popular</p>
            </div>
          </div>
          
          <div className="flex justify-between items-end">
            <div>
              <p className="text-3xl font-bold">{formatCurrency(policy.premium)}</p>
              <p className="text-blue-100 text-sm">Annual Premium</p>
            </div>
            <div className="text-right">
              {policy.premiumRatePercent && (
                <p className="text-sm text-blue-100">Rate: {policy.premiumRatePercent}%</p>
              )}
              <p className="text-xs text-blue-200">Starting from</p>
            </div>
          </div>
        </div>
      </div>

      {/* Policy Content */}
      <div className="p-6">
        {/* Description */}
        <p className="text-gray-600 mb-4 leading-relaxed">{policy.description}</p>

        {/* Key Features */}
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <FaCheckCircle className="text-green-500" />
            Key Features
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {policy.features.slice(0, 4).map((feature, index) => (
              <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                {feature}
              </div>
            ))}
          </div>
        </div>

        {/* Coverage Details */}
        <div className="bg-gray-50 rounded-xl p-4 mb-6">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <FaUserShield className="text-blue-500" />
            Coverage Limits
          </h4>
          <div className="grid grid-cols-1 gap-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Death Compensation</span>
              <span className="font-semibold text-gray-900">
                {formatCurrency(policy.compensation?.death || 0)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Injury Compensation</span>
              <span className="font-semibold text-gray-900">
                {formatCurrency(policy.compensation?.injury || 0)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Property Damage</span>
              <span className="font-semibold text-gray-900">
                {formatCurrency(policy.compensation?.propertyDamage || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Benefits */}
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <FaAward className="text-yellow-500" />
            Special Benefits
          </h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <FaPercentage className="text-green-500 text-xs" />
              No Claim Bonus: {policy.benefits.noClaimBonus}
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <FaCoins className="text-yellow-500 text-xs" />
              Multi-Policy: {policy.benefits.multiPolicy}
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <FaWallet className="text-blue-500 text-xs" />
              Online Discount: {policy.benefits.onlineDiscount}
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <FaRegClock className="text-purple-500 text-xs" />
              Early Renewal: {policy.benefits.earlyRenewal}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setApplicationPolicy(policy);
                setShowApplicationForm(true);
              }}
              className="bg-green-600 text-white py-3 px-4 rounded-xl font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
            >
              <FaFileContract />
              Apply Now
            </button>
            <button
              onClick={() => {
                setApplicationPolicy(policy);
                setShowQuoteForm(true);
              }}
              className="bg-blue-600 text-white py-3 px-4 rounded-xl font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <FaCalculator />
              Get Quote
            </button>
          </div>
          
          {/* Secondary Actions */}
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedPolicy(policy)}
              className="flex-1 bg-gray-100 text-gray-700 py-2 px-3 rounded-lg font-medium hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              <FaEye />
              Details
            </button>
            <button
              onClick={() => addToComparison(policy)}
              disabled={comparisonPolicies.length >= 3 || comparisonPolicies.find(p => p._id === policy._id)}
              className="bg-gray-100 text-gray-700 py-2 px-3 rounded-lg font-medium hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Compare"
            >
              <FaChartLine />
            </button>
            <button 
              className="bg-gray-100 text-gray-700 py-2 px-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              title="Save"
            >
              <FaBookmark />
            </button>
            <button 
              className="bg-gray-100 text-gray-700 py-2 px-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              title="Share"
            >
              <FaShare />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const PolicyDetailModal = ({ policy, onClose }) => (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">{policy.title}</h2>
              <p className="text-blue-100">{policy.category} • {policy.subCategory}</p>
            </div>
            <div className="flex gap-3">
              <button className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors">
                <FaDownload />
              </button>
              <button className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors">
                <FaPrint />
              </button>
              <button className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors">
                <FaShare />
              </button>
              <button
                onClick={onClose}
                className="bg-white bg-opacity-20 p-2 rounded-lg hover:bg-opacity-30 transition-colors"
              >
                <FaTimes />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Policy Overview */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FaInfoCircle className="text-blue-500" />
                  Policy Overview
                </h3>
                <p className="text-gray-600 leading-relaxed mb-4">{policy.description}</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Annual Premium</p>
                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(policy.premium)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Premium Rate</p>
                    <p className="text-xl font-semibold">{policy.premiumRatePercent}%</p>
                  </div>
                </div>
              </div>

              {/* Coverage Details */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FaShieldAlt className="text-green-500" />
                  Coverage Details
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b border-gray-100">
                    <span className="font-medium">Death Compensation</span>
                    <span className="text-lg font-bold text-green-600">
                      {formatCurrency(policy.compensation?.death || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-gray-100">
                    <span className="font-medium">Injury Compensation</span>
                    <span className="text-lg font-bold text-blue-600">
                      {formatCurrency(policy.compensation?.injury || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="font-medium">Property Damage</span>
                    <span className="text-lg font-bold text-purple-600">
                      {formatCurrency(policy.compensation?.propertyDamage || 0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Features */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FaCheckCircle className="text-green-500" />
                  Policy Features
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {policy.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <FaCheckCircle className="text-green-500 text-sm" />
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FaFileContract className="text-blue-500" />
                  Terms & Conditions
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(policy.terms).map(([key, value]) => (
                    <div key={key} className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="font-medium">{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Exclusions */}
              <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-red-700">
                  <FaExclamationTriangle className="text-red-500" />
                  Policy Exclusions
                </h3>
                <div className="space-y-2">
                  {policy.exclusions.map((exclusion, index) => (
                    <div key={index} className="flex items-center gap-3 text-red-700">
                      <FaTimes className="text-red-500 text-sm" />
                      <span>{exclusion}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Claim Process */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FaClipboardList className="text-purple-500" />
                  Claim Process
                </h3>
                <div className="space-y-4">
                  {policy.claimProcess.map((step, index) => (
                    <div key={index} className="flex gap-4">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                        {step.step}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{step.title}</h4>
                        <p className="text-gray-600 text-sm">{step.description}</p>
                        <p className="text-blue-600 text-xs font-medium mt-1">{step.timeframe}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-bold mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                    To Do Contract
                  </button>
                  <button className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-200 transition-colors">
                    Get Quote
                  </button>
                  <button className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg font-semibold hover:bg-gray-200 transition-colors">
                    Download Brochure
                  </button>
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <FaPhone className="text-green-500" />
                  Contact Information
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3">
                    <FaPhone className="text-blue-500" />
                    <span>{policy.contactInfo.customerService}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaExclamationTriangle className="text-red-500" />
                    <span>{policy.contactInfo.claimsHotline}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaEnvelope className="text-purple-500" />
                    <span>{policy.contactInfo.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaMapMarkerAlt className="text-green-500" />
                    <span>{policy.contactInfo.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <FaClock className="text-orange-500" />
                    <span>{policy.contactInfo.workingHours}</span>
                  </div>
                </div>
              </div>

              {/* Legal Information */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <FaGavel className="text-gray-600" />
                  Legal Information
                </h3>
                <div className="space-y-2 text-xs text-gray-600">
                  <p><strong>Regulated by:</strong> {policy.legalInfo.regulatedBy}</p>
                  <p><strong>License No:</strong> {policy.legalInfo.licenseNumber}</p>
                  <p><strong>Registration:</strong> {policy.legalInfo.registrationNumber}</p>
                  <p><strong>Tax ID:</strong> {policy.legalInfo.taxId}</p>
                  <p><strong>Established:</strong> {policy.legalInfo.establishedYear}</p>
                  <p><strong>Authorized Capital:</strong> {policy.legalInfo.authorizedCapital}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading insurance policies...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Insurance Policies</h1>
              <p className="text-gray-600 mt-1">
                Comprehensive vehicle insurance coverage for your peace of mind
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search policies..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                <option value="Private Car">Private Car</option>
                <option value="Commercial Vehicle">Commercial Vehicle</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="Third Party">Third Party</option>
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="premium_low">Price: Low to High</option>
                <option value="premium_high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="popularity">Most Popular</option>
                <option value="alphabetical">Alphabetical</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <div className="flex items-center gap-3 text-red-700">
              <FaExclamationTriangle className="text-xl" />
              <div>
                <p className="font-medium">Error Loading Policies</p>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Bar */}
      {comparisonPolicies.length > 0 && (
        <div className="bg-blue-600 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="font-medium">Compare Policies ({comparisonPolicies.length}/3):</span>
                <div className="flex gap-2">
                  {comparisonPolicies.map(policy => (
                    <div key={policy._id} className="bg-white bg-opacity-20 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      {policy.title}
                      <button
                        onClick={() => removeFromComparison(policy._id)}
                        className="hover:bg-white hover:bg-opacity-20 rounded-full p-1"
                      >
                        <FaTimes className="text-xs" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setShowComparison(true)}
                className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Compare Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Policies Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredAndSortedPolicies.length === 0 ? (
          <div className="text-center py-12">
            <FaSearch className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No policies found</h3>
            <p className="text-gray-600">Try adjusting your search criteria or filters.</p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence>
              {filteredAndSortedPolicies.map(policy => (
                <PolicyCard key={policy._id} policy={policy} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Policy Detail Modal */}
      <AnimatePresence>
        {selectedPolicy && (
          <PolicyDetailModal
            policy={selectedPolicy}
            onClose={() => setSelectedPolicy(null)}
          />
        )}
      </AnimatePresence>

      {/* Policy Application Form */}
      <AnimatePresence>
        {showApplicationForm && applicationPolicy && (
          <PolicyApplicationForm
            policy={applicationPolicy}
            onClose={() => {
              setShowApplicationForm(false);
              setApplicationPolicy(null);
            }}
            onSuccess={(application) => {
              setShowApplicationForm(false);
              setApplicationPolicy(null);

              alert('Application submitted successfully! We will contact you soon.');
            }}
          />
        )}
      </AnimatePresence>

      {/* Quote Request Form */}
      <AnimatePresence>
        {showQuoteForm && applicationPolicy && (
          <QuoteRequestForm
            policy={applicationPolicy}
            onClose={() => {
              setShowQuoteForm(false);
              setApplicationPolicy(null);
            }}
            onSuccess={(quote) => {
              setShowQuoteForm(false);
              setApplicationPolicy(null);

            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfessionalPolicyList;
