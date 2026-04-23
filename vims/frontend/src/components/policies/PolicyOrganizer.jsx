import React, { useState, useMemo } from 'react';
import { 
  FaShieldAlt, 
  FaCar, 
  FaCalendarAlt, 
  FaMoneyBillWave, 
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock,
  FaFileDownload,
  FaEye,
  FaPlus,
  FaFilter,
  FaSort,
  FaSearch,
  FaTimesCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const PolicyOrganizer = ({ policies = [], onRefresh }) => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('expiryDate');
  const [viewMode, setViewMode] = useState('grid');
  const categorizedPolicies = useMemo(() => {
    let filtered = policies;
    if (searchTerm) {
      filtered = filtered.filter(policy => 
        policy.policyNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.vehicle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.vehicleInfo?.make?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.vehicleInfo?.model?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (filterStatus !== 'all') {
      filtered = filtered.filter(policy => {
        const status = policy.status?.toLowerCase();
        switch (filterStatus) {
          case 'active': return status === 'active';
          case 'expiring': {
            const expiryDate = new Date(policy.expiryDate || policy.endDate);
            const today = new Date();
            const daysToExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));
            return daysToExpiry <= 30 && daysToExpiry > 0;
          }
          case 'expired': {
            const expiryDate = new Date(policy.expiryDate || policy.endDate);
            const today = new Date();
            return expiryDate < today;
          }
          case 'pending': return status === 'pending' || status === 'pending_payment';
          default: return true;
        }
      });
    }
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'expiryDate': {
          const dateA = new Date(a.expiryDate || a.endDate || 0);
          const dateB = new Date(b.expiryDate || b.endDate || 0);
          return dateA - dateB;
        }
        case 'premium': {
          const premiumA = a.premium || a.premiumAmount || 0;
          const premiumB = b.premium || b.premiumAmount || 0;
          return premiumB - premiumA;
        }
        case 'policyNumber':
          return (a.policyNumber || '').localeCompare(b.policyNumber || '');
        case 'vehicle':
          return (a.vehicle || a.vehicleInfo?.model || '').localeCompare(b.vehicle || b.vehicleInfo?.model || '');
        default:
          return 0;
      }
    });
    const categories = {
      active: [],
      expiring: [],
      expired: [],
      pending: []
    };

    filtered.forEach(policy => {
      const status = policy.status?.toLowerCase();
      const expiryDate = new Date(policy.expiryDate || policy.endDate);
      const today = new Date();
      const daysToExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

      if (status === 'pending' || status === 'pending_payment') {
        categories.pending.push(policy);
      } else if (daysToExpiry < 0) {
        categories.expired.push(policy);
      } else if (daysToExpiry <= 30) {
        categories.expiring.push(policy);
      } else if (status === 'active') {
        categories.active.push(policy);
      }
    });

    return { filtered, categories };
  }, [policies, searchTerm, filterStatus, sortBy]);

  const getStatusInfo = (policy) => {
    const status = policy.status?.toLowerCase();
    const expiryDate = new Date(policy.expiryDate || policy.endDate);
    const today = new Date();
    const daysToExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

    if (status === 'pending' || status === 'pending_payment') {
      return {
        label: 'Pending',
        color: 'bg-yellow-100 text-yellow-800',
        icon: <FaClock className="text-yellow-600" />,
        priority: 'medium'
      };
    } else if (daysToExpiry < 0) {
      return {
        label: 'Expired',
        color: 'bg-red-100 text-red-800',
        icon: <FaTimesCircle className="text-red-600" />,
        priority: 'high'
      };
    } else if (daysToExpiry <= 30) {
      return {
        label: `Expires in ${daysToExpiry} days`,
        color: 'bg-orange-100 text-orange-800',
        icon: <FaExclamationTriangle className="text-orange-600" />,
        priority: 'medium'
      };
    } else {
      return {
        label: 'Active',
        color: 'bg-green-100 text-green-800',
        icon: <FaCheckCircle className="text-green-600" />,
        priority: 'low'
      };
    }
  };

  const PolicyCard = ({ policy, compact = false }) => {
    const statusInfo = getStatusInfo(policy);
    const premium = policy.premium || policy.premiumAmount || 0;
    const vehicleInfo = policy.vehicle || 
      (policy.vehicleInfo ? `${policy.vehicleInfo.make} ${policy.vehicleInfo.model}` : 'Vehicle');

    return (
      <div className={`bg-white rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-300 ${compact ? 'p-4' : 'p-6'}`}>
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className={`font-bold text-gray-900 ${compact ? 'text-lg' : 'text-xl'}`}>
              {policy.policyNumber || `Policy #${policy._id?.slice(-8)}`}
            </h3>
            <p className="text-gray-600 flex items-center gap-2 mt-1">
              <FaCar className="text-blue-500" />
              {vehicleInfo}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusInfo.color} flex items-center gap-1`}>
              {statusInfo.icon}
              {statusInfo.label}
            </span>
          </div>
        </div>

        {/* Policy Details */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-500">Coverage Type</p>
            <p className="font-medium text-gray-900">{policy.coverage || policy.coverageType || 'Comprehensive'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Premium</p>
            <p className="font-medium text-gray-900">${premium.toFixed ? premium.toFixed(2) : premium}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Start Date</p>
            <p className="font-medium text-gray-900">
              {policy.startDate ? new Date(policy.startDate).toLocaleDateString() : '—'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Expiry Date</p>
            <p className="font-medium text-gray-900">
              {policy.expiryDate || policy.endDate ? 
                new Date(policy.expiryDate || policy.endDate).toLocaleDateString() : '—'}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        {policy.startDate && (policy.expiryDate || policy.endDate) && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Policy Term Progress</span>
              <span>{Math.round(getPolicyProgress(policy))}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-300 ${
                  statusInfo.priority === 'high' ? 'bg-red-500' :
                  statusInfo.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${getPolicyProgress(policy)}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/customer/policies/${policy._id}`)}
            className="flex-1 bg-blue-600 text-white py-2 px-3 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center justify-center gap-1"
          >
            <FaEye />
            View Details
          </button>
          <button
            onClick={() => navigate(`/customer/claims/report?policyId=${policy._id}`)}
            className="bg-orange-600 text-white py-2 px-3 rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium flex items-center justify-center gap-1"
          >
            <FaPlus />
            File Claim
          </button>
          {policy.documentUrl && (
            <button
              onClick={() => window.open(policy.documentUrl, '_blank')}
              className="bg-gray-600 text-white py-2 px-3 rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
            >
              <FaFileDownload />
            </button>
          )}
        </div>
      </div>
    );
  };

  const getPolicyProgress = (policy) => {
    const start = new Date(policy.startDate);
    const end = new Date(policy.expiryDate || policy.endDate);
    const now = new Date();
    
    if (now < start) return 0;
    if (now > end) return 100;
    
    const total = end - start;
    const elapsed = now - start;
    return Math.max(0, Math.min(100, (elapsed / total) * 100));
  };

  const CategorySection = ({ title, policies, icon, color }) => {
    if (policies.length === 0) return null;

    return (
      <div className="mb-8">
        <div className={`flex items-center gap-3 mb-4 p-3 rounded-lg ${color}`}>
          {icon}
          <h3 className="text-lg font-bold">{title} ({policies.length})</h3>
        </div>
        <div className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
          {policies.map(policy => (
            <PolicyCard key={policy._id} policy={policy} compact={viewMode === 'list'} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search policies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filters and Controls */}
          <div className="flex gap-3 items-center">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Policies</option>
              <option value="active">Active</option>
              <option value="expiring">Expiring Soon</option>
              <option value="expired">Expired</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="expiryDate">Sort by Expiry</option>
              <option value="premium">Sort by Premium</option>
              <option value="policyNumber">Sort by Policy Number</option>
              <option value="vehicle">Sort by Vehicle</option>
            </select>

            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 text-sm font-medium ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 text-sm font-medium ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                List
              </button>
            </div>

            <button
              onClick={onRefresh}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <p className="text-2xl font-bold text-green-600">{categorizedPolicies.categories.active.length}</p>
            <p className="text-sm text-green-700">Active</p>
          </div>
          <div className="text-center p-3 bg-orange-50 rounded-lg">
            <p className="text-2xl font-bold text-orange-600">{categorizedPolicies.categories.expiring.length}</p>
            <p className="text-sm text-orange-700">Expiring Soon</p>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <p className="text-2xl font-bold text-red-600">{categorizedPolicies.categories.expired.length}</p>
            <p className="text-sm text-red-700">Expired</p>
          </div>
          <div className="text-center p-3 bg-yellow-50 rounded-lg">
            <p className="text-2xl font-bold text-yellow-600">{categorizedPolicies.categories.pending.length}</p>
            <p className="text-sm text-yellow-700">Pending</p>
          </div>
        </div>
      </div>

      {/* Policy Categories */}
      {categorizedPolicies.filtered.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-lg border border-gray-100 text-center">
          <FaShieldAlt className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Policies Found</h3>
          <p className="text-gray-600 mb-6">
            {searchTerm || filterStatus !== 'all' 
              ? 'Try adjusting your search or filter criteria.' 
              : 'You don\'t have any insurance policies yet.'}
          </p>
          <button
            onClick={() => navigate('/customer/policies/new')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Get New Policy
          </button>
        </div>
      ) : (
        <div>
          <CategorySection
            title="Expired Policies"
            policies={categorizedPolicies.categories.expired}
            icon={<FaTimesCircle className="text-red-600" />}
            color="bg-red-50 text-red-800"
          />
          <CategorySection
            title="Expiring Soon"
            policies={categorizedPolicies.categories.expiring}
            icon={<FaExclamationTriangle className="text-orange-600" />}
            color="bg-orange-50 text-orange-800"
          />
          <CategorySection
            title="Pending Policies"
            policies={categorizedPolicies.categories.pending}
            icon={<FaClock className="text-yellow-600" />}
            color="bg-yellow-50 text-yellow-800"
          />
          <CategorySection
            title="Active Policies"
            policies={categorizedPolicies.categories.active}
            icon={<FaCheckCircle className="text-green-600" />}
            color="bg-green-50 text-green-800"
          />
        </div>
      )}
    </div>
  );
};

export default PolicyOrganizer;
