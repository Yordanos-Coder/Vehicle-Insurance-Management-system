import React, { useEffect, useState } from 'react';
import { getAuthHeaders, API_BASE } from '../../api/auth';
import { 
  FaPlusCircle, 
  FaEdit, 
  FaTrash, 
  FaSave, 
  FaTimes, 
  FaShieldAlt,
  FaCar,
  FaMotorcycle,
  FaTruck,
  FaBus,
  FaSearch,
  FaFilter,
  FaDownload,
  FaUpload,
  FaEye,
  FaToggleOn,
  FaToggleOff,
  FaSeedling
} from 'react-icons/fa';

export default function PoliciesAdmin() {
  const [policies, setPolicies] = useState([]);
  const [filteredPolicies, setFilteredPolicies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  
  const [form, setForm] = useState({
    code: '',
    title: '',
    category: '',
    subCategory: '',
    description: '',
    premium: 0,
    premiumRatePercent: 0,
    compensation: {
      death: 0,
      injury: 0,
      propertyDamage: 0
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'comprehensive',
    status: 'active'
  });

  const categories = [
    { value: 'all', label: 'All Categories', icon: FaShieldAlt },
    { value: 'Private Car', label: 'Private Car', icon: FaCar },
    { value: 'Commercial Vehicle', label: 'Commercial Vehicle', icon: FaTruck },
    { value: 'Motorcycle', label: 'Motorcycle', icon: FaMotorcycle },
    { value: 'Third Party', label: 'Third Party', icon: FaShieldAlt },
    { value: 'Special Vehicle', label: 'Special Vehicle', icon: FaBus }
  ];

  const fetchPolicies = async () => {
    setLoading(true); 
    setError('');
    try {
      const resp = await fetch(`${API_BASE}/admin/policies`, { headers: getAuthHeaders() });
      if (!resp.ok) throw new Error(`Failed to load policies (${resp.status})`);
      const data = await resp.json();
      console.log('📊 Policies API response:', data);
      let policyList = [];
      if (Array.isArray(data)) {
        policyList = data;
      } else if (data.success && data.data && Array.isArray(data.data.policies)) {
        policyList = data.data.policies;
      } else if (data.data && Array.isArray(data.data)) {
        policyList = data.data;
      } else {
        console.warn('⚠️ Unexpected policies data structure:', data);
        policyList = [];
      }
      
      console.log('📋 Extracted policies:', policyList);
      setPolicies(policyList);
      setFilteredPolicies(policyList);
    } catch (e) {
      setError(e.message || 'Failed to load policies');
    } finally { 
      setLoading(false); 
    }
  };
  useEffect(() => {
    let filtered = policies;
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(policy => policy.category === selectedCategory);
    }
    if (searchTerm) {
      filtered = filtered.filter(policy =>
        policy.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        policy.subCategory?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredPolicies(filtered);
  }, [policies, searchTerm, selectedCategory]);

  useEffect(() => { 
    fetchPolicies(); 
  }, []);

  const openCreate = () => { 
    setEditing(null); 
    setForm({
      code: '',
      title: '',
      category: '',
      subCategory: '',
      description: '',
      premium: 0,
      premiumRatePercent: 0,
      compensation: {
        death: 0,
        injury: 0,
        propertyDamage: 0
      },
      shortTermRules: {
        upTo1MonthPct: 25,
        upTo2MonthPct: 40,
        upTo3MonthPct: 55
      },
      coverageType: 'comprehensive',
      status: 'active'
    }); 
    setShowForm(true); 
  };

  const openEdit = (p) => { 
    setEditing(p); 
    setForm({
      code: p.code || '',
      title: p.title || '',
      category: p.category || '',
      subCategory: p.subCategory || '',
      description: p.description || '',
      premium: p.premium || 0,
      premiumRatePercent: p.premiumRatePercent || 0,
      compensation: {
        death: p.compensation?.death || 0,
        injury: p.compensation?.injury || 0,
        propertyDamage: p.compensation?.propertyDamage || 0
      },
      shortTermRules: {
        upTo1MonthPct: p.shortTermRules?.upTo1MonthPct || 25,
        upTo2MonthPct: p.shortTermRules?.upTo2MonthPct || 40,
        upTo3MonthPct: p.shortTermRules?.upTo3MonthPct || 55
      },
      coverageType: p.coverageType || 'comprehensive',
      status: p.status || 'active'
    }); 
    setShowForm(true); 
  };

  const savePolicy = async () => {
    setLoading(true); 
    setError('');
    setSuccess('');
    if (!form.code || !form.title || !form.category) {
      setError('Code, title, and category are required');
      setLoading(false);
      return;
    }
    
    try {
      const method = editing ? 'PUT' : 'POST';
      const url = editing ? `${API_BASE}/admin/policies/${editing._id}` : `${API_BASE}/admin/policies`;
      const resp = await fetch(url, { 
        method, 
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }, 
        body: JSON.stringify(form) 
      });
      
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.message || `Failed to ${editing ? 'update' : 'create'} policy`);
      }
      
      setSuccess(`Policy ${editing ? 'updated' : 'created'} successfully!`);
      await fetchPolicies();
      setShowForm(false);
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      setError(e.message || 'Save failed');
    } finally { 
      setLoading(false); 
    }
  };

  const removePolicy = async (p) => {
    if (!window.confirm(`Delete policy "${p.title}"? This cannot be undone.`)) return;
    setLoading(true); 
    setError('');
    try {
      const resp = await fetch(`${API_BASE}/admin/policies/${p._id}`, { 
        method: 'DELETE', 
        headers: getAuthHeaders() 
      });
      if (!resp.ok) throw new Error('Failed to delete policy');
      setSuccess('Policy deleted successfully!');
      await fetchPolicies();
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) { 
      setError(e.message || 'Delete failed'); 
    } finally { 
      setLoading(false); 
    }
  };

  const seedPolicies = async () => {
    if (!window.confirm('This will create sample insurance policies. Continue?')) return;
    setLoading(true);
    setError('');
    try {
      const resp = await fetch(`${API_BASE}/admin/policies/seed`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (!resp.ok) throw new Error('Failed to seed policies');
      setSuccess('Sample policies created successfully!');
      await fetchPolicies();
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      setError(e.message || 'Failed to seed policies');
    } finally {
      setLoading(false);
    }
  };

  const togglePolicyStatus = async (policy) => {
    setLoading(true);
    try {
      const newStatus = policy.status === 'active' ? 'inactive' : 'active';
      const resp = await fetch(`${API_BASE}/admin/policies/${policy._id}`, {
        method: 'PUT',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...policy, status: newStatus })
      });
      if (!resp.ok) throw new Error('Failed to update policy status');
      await fetchPolicies();
    } catch (e) {
      setError(e.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Private Car': return FaCar;
      case 'Commercial Vehicle': return FaTruck;
      case 'Motorcycle': return FaMotorcycle;
      case 'Third Party': return FaShieldAlt;
      case 'Special Vehicle': return FaBus;
      default: return FaShieldAlt;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Insurance Policy Management</h1>
              <p className="text-gray-600">Create and manage insurance policies for your customers</p>
            </div>
            <div className="flex items-center gap-3 mt-4 md:mt-0">
              <button 
                onClick={seedPolicies} 
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <FaSeedling /> Seed Policies
              </button>
              <button 
                onClick={openCreate} 
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                <FaPlusCircle /> New Policy
              </button>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 text-red-700 rounded-lg">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-400 text-green-700 rounded-lg">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm">{success}</p>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search policies..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="md:w-64">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-4 py-2 ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'}`}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2 ${viewMode === 'table' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'}`}
              >
                Table
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                <FaShieldAlt className="w-6 h-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Policies</p>
                <p className="text-2xl font-semibold text-gray-900">{Array.isArray(policies) ? policies.length : 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600">
                <FaToggleOn className="w-6 h-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Policies</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {Array.isArray(policies) ? policies.filter(p => p.status === 'active').length : 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                <FaCar className="w-6 h-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Car Policies</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {Array.isArray(policies) ? policies.filter(p => p.category === 'Private Car').length : 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                <FaTruck className="w-6 h-6" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Commercial</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {Array.isArray(policies) ? policies.filter(p => p.category === 'Commercial Vehicle').length : 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Policies Display */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading policies...</p>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View */
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredPolicies.map(policy => {
              const IconComponent = getCategoryIcon(policy.category);
              return (
                <div key={policy._id} className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center">
                        <div className="p-2 rounded-lg bg-blue-100 text-blue-600 mr-3">
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-gray-900">{policy.title}</h3>
                          <p className="text-sm text-gray-500">{policy.code}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-blue-600">${policy.premium}</p>
                        <p className="text-xs text-gray-500">{policy.premiumRatePercent}%</p>
                      </div>
                    </div>

                    <div className="mb-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {policy.category}
                      </span>
                      {policy.subCategory && (
                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {policy.subCategory}
                        </span>
                      )}
                      <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        policy.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {policy.status}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{policy.description}</p>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openEdit(policy)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Policy"
                        >
                          <FaEdit />
                        </button>
                        <button
                          onClick={() => togglePolicyStatus(policy)}
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                          title="Toggle Status"
                        >
                          {policy.status === 'active' ? <FaToggleOn /> : <FaToggleOff />}
                        </button>
                        <button
                          onClick={() => removePolicy(policy)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Policy"
                        >
                          <FaTrash />
                        </button>
                      </div>
                      <button className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1">
                        <FaEye /> View Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Policy</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Premium</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPolicies.map(policy => (
                    <tr key={policy._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                              {React.createElement(getCategoryIcon(policy.category), { className: "w-5 h-5 text-blue-600" })}
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{policy.title}</div>
                            <div className="text-sm text-gray-500">{policy.code}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{policy.category}</div>
                        <div className="text-sm text-gray-500">{policy.subCategory}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">${policy.premium}</div>
                        <div className="text-sm text-gray-500">{policy.premiumRatePercent}%</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          policy.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {policy.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openEdit(policy)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => togglePolicyStatus(policy)}
                            className="text-gray-600 hover:text-gray-900"
                          >
                            {policy.status === 'active' ? <FaToggleOn /> : <FaToggleOff />}
                          </button>
                          <button
                            onClick={() => removePolicy(policy)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {filteredPolicies.length === 0 && !loading && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <FaShieldAlt className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No policies found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedCategory !== 'all' 
                ? 'Try adjusting your search or filter criteria.' 
                : 'Get started by creating your first insurance policy.'
              }
            </p>
            <div className="mt-6">
              <button
                onClick={openCreate}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                <FaPlusCircle className="mr-2" />
                New Policy
              </button>
            </div>
          </div>
        )}

        {/* Policy Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white w-full max-w-4xl rounded-lg shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900">
                    {editing ? 'Edit Policy' : 'Create New Policy'}
                  </h3>
                  <button 
                    onClick={() => setShowForm(false)} 
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <FaTimes className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Basic Information */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="text-lg font-semibold mb-4">Basic Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Policy Code *</label>
                        <input
                          type="text"
                          placeholder="e.g. PC-1600"
                          value={form.code}
                          onChange={(e) => setForm({...form, code: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Policy Title *</label>
                        <input
                          type="text"
                          placeholder="e.g. Private Car Insurance"
                          value={form.title}
                          onChange={(e) => setForm({...form, title: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm({...form, category: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="">Select Category</option>
                          <option value="Private Car">Private Car</option>
                          <option value="Commercial Vehicle">Commercial Vehicle</option>
                          <option value="Motorcycle">Motorcycle</option>
                          <option value="Third Party">Third Party</option>
                          <option value="Special Vehicle">Special Vehicle</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Sub Category</label>
                        <input
                          type="text"
                          placeholder="e.g. ≤1600cc"
                          value={form.subCategory}
                          onChange={(e) => setForm({...form, subCategory: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Coverage Type</label>
                        <select
                          value={form.coverageType}
                          onChange={(e) => setForm({...form, coverageType: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="comprehensive">Comprehensive</option>
                          <option value="third-party">Third Party</option>
                          <option value="collision">Collision</option>
                          <option value="commercial">Commercial</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                        <select
                          value={form.status}
                          onChange={(e) => setForm({...form, status: e.target.value})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <textarea
                        placeholder="Policy description..."
                        value={form.description}
                        onChange={(e) => setForm({...form, description: e.target.value})}
                        rows="3"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="text-lg font-semibold mb-4">Pricing</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Premium Amount ($)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.premium}
                          onChange={(e) => setForm({...form, premium: Number(e.target.value)})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Premium Rate (%)</label>
                        <input
                          type="number"
                          placeholder="0"
                          step="0.1"
                          value={form.premiumRatePercent}
                          onChange={(e) => setForm({...form, premiumRatePercent: Number(e.target.value)})}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Compensation Limits */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="text-lg font-semibold mb-4">Compensation Limits</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Death ($)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.compensation.death}
                          onChange={(e) => setForm({
                            ...form, 
                            compensation: {...form.compensation, death: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Injury ($)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.compensation.injury}
                          onChange={(e) => setForm({
                            ...form, 
                            compensation: {...form.compensation, injury: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Property Damage ($)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={form.compensation.propertyDamage}
                          onChange={(e) => setForm({
                            ...form, 
                            compensation: {...form.compensation, propertyDamage: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Short Term Rules */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="text-lg font-semibold mb-4">Short Term Premium Percentages</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Up to 1 Month (%)</label>
                        <input
                          type="number"
                          placeholder="25"
                          value={form.shortTermRules.upTo1MonthPct}
                          onChange={(e) => setForm({
                            ...form, 
                            shortTermRules: {...form.shortTermRules, upTo1MonthPct: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Up to 2 Months (%)</label>
                        <input
                          type="number"
                          placeholder="40"
                          value={form.shortTermRules.upTo2MonthPct}
                          onChange={(e) => setForm({
                            ...form, 
                            shortTermRules: {...form.shortTermRules, upTo2MonthPct: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Up to 3 Months (%)</label>
                        <input
                          type="number"
                          placeholder="55"
                          value={form.shortTermRules.upTo3MonthPct}
                          onChange={(e) => setForm({
                            ...form, 
                            shortTermRules: {...form.shortTermRules, upTo3MonthPct: Number(e.target.value)}
                          })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-4">
                  <button 
                    onClick={() => setShowForm(false)} 
                    className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={savePolicy} 
                    disabled={loading}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <FaSave /> Save Policy
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
