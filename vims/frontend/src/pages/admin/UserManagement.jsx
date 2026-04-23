import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaUsers,
  FaSearch,
  FaFilter,
  FaPlus,
  FaEdit,
  FaTrash,
  FaEye,
  FaUserCheck,
  FaUserTimes,
  FaUserTag,
  FaSync,
  FaDownload,
  FaSort,
  FaSortUp,
  FaSortDown,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaExclamationTriangle
} from 'react-icons/fa';
import axios from 'axios';
import { API_BASE } from '../../api/auth';

const UserManagement = ({ user }) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage] = useState(10);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'customer',
    password: ''
  });
  const [authStatus, setAuthStatus] = useState('checking');

  const checkAuthStatus = () => {
    const token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.token;
    
    if (token) {
      setAuthStatus('authenticated');
    } else {
      setAuthStatus('unauthenticated');
    }
  };

  useEffect(() => {
    checkAuthStatus();
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {

      let token = null;
      token = localStorage.getItem('token');
      if (!token) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const userObj = JSON.parse(userStr);
            token = userObj?.access_token || userObj?.token;
          } catch (e) {
            console.warn('Failed to parse user object from localStorage');
          }
        }
      }
      if (!token) {
        const userInfoStr = localStorage.getItem('userInfo');
        if (userInfoStr) {
          try {
            const userInfo = JSON.parse(userInfoStr);
            token = userInfo?.access_token || userInfo?.token;
          } catch (e) {
            console.warn('Failed to parse userInfo from localStorage');
          }
        }
      }

      console.log('Token found:', token ? 'Yes' : 'No');
      console.log('Fetching users from:', `${API_BASE}/api/users`);
      
      if (!token) {
        console.warn('No authentication token found, using demo data');
        setUsers(getMockUsers());
        setError('Please log in to access user management. Using demo data for now.');
        return;
      }
      
      const response = await axios.get(`${API_BASE}/admin/users`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Users API response:', response.data);
      
      if (response.data.success) {
        const userData = response.data.data;
        const usersList = userData.users || userData || [];
        console.log('Parsed users:', usersList);
        setUsers(usersList);
        setError('');
        setSuccess('Users loaded successfully');
      } else {
        console.warn('API returned success: false');
        setUsers(getMockUsers());
        setError('API returned unsuccessful response. Using demo data.');
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status
      });
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again. Using demo data.');
      } else if (err.response?.status === 403) {
        setError('Access denied. Admin privileges required. Using demo data.');
      } else if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error')) {
        setError('Backend server is not running. Please start the server. Using demo data.');
      } else {
        setError(`API Error: ${err.response?.data?.message || err.message}. Using demo data.`);
      }
      setUsers(getMockUsers());
    } finally {
      setLoading(false);
    }
  };

  const getMockUsers = () => [
    {
      _id: '1',
      fullName: 'John Admin',
      email: 'admin@example.com',
      phone: '+251911234567',
      role: 'admin',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      _id: '2',
      fullName: 'Jane Staff',
      email: 'staff@example.com',
      phone: '+251911234568',
      role: 'staff',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString()
    },
    {
      _id: '3',
      fullName: 'Bob Customer',
      email: 'customer@example.com',
      phone: '+251911234569',
      role: 'customer',
      isActive: false,
      createdAt: new Date(Date.now() - 172800000).toISOString(),
      updatedAt: new Date(Date.now() - 172800000).toISOString()
    }
  ];

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return <FaSort className="text-gray-400" />;
    return sortDirection === 'asc' ? <FaSortUp className="text-blue-600" /> : <FaSortDown className="text-blue-600" />;
  };

  const filteredAndSortedUsers = users
    .filter(user => {
      const matchesSearch = 
        user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.phone?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      const userStatus = user.status || (user.isActive ? 'active' : 'inactive');
      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'active' && userStatus === 'active') ||
        (statusFilter === 'inactive' && userStatus === 'inactive') ||
        (statusFilter === 'pending' && userStatus === 'pending') ||
        (statusFilter === 'suspended' && userStatus === 'suspended');
      
      return matchesSearch && matchesRole && matchesStatus;
    })
    .sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];
      
      if (sortField === 'createdAt') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }
      
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      
      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredAndSortedUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredAndSortedUsers.length / usersPerPage);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {

      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (!token) {
        setError('Please log in to add users');
        return;
      }

      const response = await axios.post(`${API_BASE}/auth/register`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data.success) {
        setSuccess('User created successfully');
        setShowAddModal(false);
        setFormData({ fullName: '', email: '', phone: '', role: 'customer', password: '' });
        fetchUsers();
      } else {
        throw new Error(response.data.message || 'Failed to create user');
      }
    } catch (err) {
      console.error('Add user error:', err);
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else {
        const errorMessage = err.response?.data?.message || err.response?.data?.error_msg || err.message || 'Failed to create user';
        setError(errorMessage);
      }
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (!token) {
        setError('Please log in to update users');
        return;
      }

      const response = await axios.put(`${API_BASE}/admin/users/${selectedUser._id}`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data.success) {
        setSuccess('User updated successfully');
        setShowEditModal(false);
        fetchUsers();
      } else {
        throw new Error(response.data.message || 'Failed to update user');
      }
    } catch (err) {
      console.error('Update user error:', err);
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else {
        const errorMessage = err.response?.data?.message || err.response?.data?.error_msg || err.message || 'Failed to update user';
        setError(errorMessage);
      }
    }
  };

  const handleDeleteUser = async () => {
    setError('');
    setSuccess('');
    
    try {
      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (!token) {
        setError('Please log in to delete users');
        return;
      }

      const response = await axios.delete(`${API_BASE}/admin/users/${selectedUser._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.status === 200 || response.status === 204) {
        setSuccess('User deleted successfully');
        setShowDeleteModal(false);
        fetchUsers();
      } else {
        throw new Error('Failed to delete user');
      }
    } catch (err) {
      console.error('Delete user error:', err);
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else {
        const errorMessage = err.response?.data?.message || err.response?.data?.error_msg || err.message || 'Failed to delete user';
        setError(errorMessage);
      }
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    setError('');
    setSuccess('');
    
    try {
      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (!token) {
        setError('Please log in to update user status');
        return;
      }

      const endpoint = currentStatus ? 'suspend' : 'reactivate';
      await axios.put(`${API_BASE}/admin/users/${userId}/${endpoint}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess(`User ${currentStatus ? 'suspended' : 'reactivated'} successfully`);
      fetchUsers();
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else {
        setError(err.response?.data?.message || 'Failed to update user status');
      }
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    setError('');
    setSuccess('');
    
    try {
      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (!token) {
        setError('Please log in to update user roles');
        return;
      }

      await axios.put(`${API_BASE}/admin/users/${userId}/role`, { role: newRole }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setSuccess('User role updated successfully');
      fetchUsers();
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Authentication failed. Please log in again.');
      } else {
        setError(err.response?.data?.message || 'Failed to update user role');
      }
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      fullName: user.fullName || '',
      email: user.email || '',
      phone: user.phone || '',
      role: user.role || 'customer',
      password: ''
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const openViewModal = async (user) => {
    setSelectedUser(user);
    setShowViewModal(true);
    try {
      let token = localStorage.getItem('token') || 
                  JSON.parse(localStorage.getItem('user') || '{}')?.access_token ||
                  JSON.parse(localStorage.getItem('userInfo') || '{}')?.access_token;
      
      if (token) {
        console.log('Fetching detailed user data for:', user._id);
        const response = await axios.get(`${API_BASE}/admin/users/${user._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data.success) {
          console.log('Detailed user data:', response.data.data.user);
          setSelectedUser(response.data.data.user);
        } else {
          console.warn('Failed to fetch detailed user data:', response.data.error_msg);
        }
      }
    } catch (err) {
      console.error('Error fetching detailed user data:', err.message);

    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'staff': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'customer': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (user) => {
    const status = user.status || (user.isActive ? 'active' : 'inactive');
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'suspended': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (user) => {
    const status = user.status || (user.isActive ? 'active' : 'inactive');
    switch (status) {
      case 'active': return <FaCheckCircle className="text-green-500" />;
      case 'pending': return <FaClock className="text-yellow-500" />;
      case 'suspended': return <FaTimesCircle className="text-red-500" />;
      default: return <FaTimesCircle className="text-gray-500" />;
    }
  };

  const getStatusText = (user) => {
    return user.status || (user.isActive ? 'Active' : 'Inactive');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-3 text-sm">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
              <p className="text-gray-600 mt-1">
                Manage system users, roles, and permissions
                {authStatus === 'unauthenticated' && (
                  <span className="text-red-600 font-medium"> - Login Required</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Authentication Status */}
              <div className="flex items-center gap-2 text-sm">
                {authStatus === 'authenticated' ? (
                  <div className="flex items-center gap-1 text-green-600">
                    <FaCheckCircle className="text-xs" />
                    <span>Authenticated</span>
                  </div>
                ) : authStatus === 'unauthenticated' ? (
                  <div className="flex items-center gap-1 text-red-600">
                    <FaTimesCircle className="text-xs" />
                    <span>Not Logged In</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-gray-500">
                    <FaClock className="text-xs" />
                    <span>Checking...</span>
                  </div>
                )}
              </div>
              
              <button
                onClick={() => {
                  checkAuthStatus();
                  fetchUsers();
                }}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                <FaSync className={loading ? "animate-spin" : ""} />
                <span className="text-sm">Refresh</span>
              </button>
              <button
                onClick={() => setShowAddModal(true)}
                disabled={authStatus !== 'authenticated'}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FaPlus className="inline mr-2" />
                Add User
              </button>
            </div>
          </div>
        </div>

        {/* Alert Messages */}
        {error && (
          <div className="mb-6 p-4 rounded-xl border bg-red-50 border-red-200 text-red-700">
            <div className="flex items-center gap-2">
              <FaExclamationTriangle />
              <div>
                <span className="font-medium">{error}</span>
                {error.includes('Please log in') && (
                  <div className="mt-2 text-sm">
                    <button
                      onClick={() => navigate('/login')}
                      className="text-blue-600 hover:text-blue-800 underline"
                    >
                      Go to Login Page
                    </button>
                  </div>
                )}
                {error.includes('Backend server is not running') && (
                  <div className="mt-2 text-sm">
                    <p>To start the backend server:</p>
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                      cd vims/backend && npm start
                    </code>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-xl border bg-green-50 border-green-200 text-green-700">
            <div className="flex items-center gap-2">
              <FaCheckCircle />
              <span className="font-medium">{success}</span>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="customer">Customer</option>
            </select>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
              <option value="inactive">Inactive</option>
            </select>
            
            <button
              onClick={() => {
                setSearchTerm('');
                setRoleFilter('all');
                setStatusFilter('all');
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('fullName')}
                  >
                    <div className="flex items-center gap-2">
                      User {getSortIcon('fullName')}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('email')}
                  >
                    <div className="flex items-center gap-2">
                      Contact {getSortIcon('email')}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('role')}
                  >
                    <div className="flex items-center gap-2">
                      Role {getSortIcon('role')}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('isActive')}
                  >
                    <div className="flex items-center gap-2">
                      Status {getSortIcon('isActive')}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={() => handleSort('createdAt')}
                  >
                    <div className="flex items-center gap-2">
                      Joined {getSortIcon('createdAt')}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-medium text-sm">
                            {user.fullName && user.fullName.length > 0 ? user.fullName.charAt(0).toUpperCase() : 'U'}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.fullName || 'Unknown User'}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {user._id?.slice(-8)?.toUpperCase()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{user.email}</div>
                      {user.phone && (
                        <div className="text-sm text-gray-500">{user.phone}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user._id, e.target.value)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getRoleColor(user.role)}`}
                      >
                        <option value="customer">Customer</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleStatus(user._id, user.status === 'active' || user.isActive)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${getStatusColor(user)}`}
                      >
                        {getStatusIcon(user)}
                        {getStatusText(user)}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end items-center gap-2">
                        <button
                          onClick={() => openViewModal(user)}
                          className="text-blue-600 hover:text-blue-900 p-1 rounded transition-colors"
                          title="View Details"
                        >
                          <FaEye />
                        </button>
                        {/* Edit action removed from action column as requested */}
                        <button
                          onClick={() => openDeleteModal(user)}
                          className="text-red-600 hover:text-red-900 p-1 rounded transition-colors"
                          title="Delete User"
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing <span className="font-medium">{indexOfFirstUser + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(indexOfLastUser, filteredAndSortedUsers.length)}</span> of{' '}
                    <span className="font-medium">{filteredAndSortedUsers.length}</span> results
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          page === currentPage
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </nav>
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {currentUsers.length === 0 && (
            <div className="text-center py-12">
              <FaUsers className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                {authStatus === 'unauthenticated' ? 'Authentication Required' : 'No users found'}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {authStatus === 'unauthenticated' 
                  ? 'Please log in to access user management features'
                  : searchTerm || roleFilter !== 'all' || statusFilter !== 'all'
                    ? 'Try adjusting your search or filter criteria'
                    : 'Get started by adding a new user'
                }
              </p>
              {authStatus === 'unauthenticated' && (
                <div className="mt-4 space-y-3">
                  <button
                    onClick={() => navigate('/login')}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium mr-3"
                  >
                    Go to Login
                  </button>
                  <div className="text-xs text-gray-500 mt-2">
                    <p><strong>Test Admin Account:</strong></p>
                    <p>Email: yordanosenawgaw@gmail.com</p>
                    <p>Password: [Contact system administrator]</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Add New User</h2>
            </div>
            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="customer">Customer</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Add User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Edit User</h2>
            </div>
            <form onSubmit={handleUpdateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="customer">Customer</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Password (leave blank to keep current)</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Update User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-red-600">Delete User</h2>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">
                Are you sure you want to delete <strong>{selectedUser.fullName}</strong>? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteUser}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced View User Modal */}
      {showViewModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0 h-12 w-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-medium text-lg">
                      {selectedUser.fullName && selectedUser.fullName.length > 0 ? selectedUser.fullName.charAt(0).toUpperCase() : 'U'}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{selectedUser.fullName || 'Unknown User'}</h2>
                    <p className="text-gray-600">{selectedUser.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedUser)}`}>
                    {getStatusIcon(selectedUser)}
                    {getStatusText(selectedUser)}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="p-6">
              {/* Basic Information */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaUsers className="text-blue-600" />
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Full Name</label>
                    <p className="text-gray-900 mt-1">{selectedUser.fullName || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Email Address</label>
                    <p className="text-gray-900 mt-1">{selectedUser.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Phone Number</label>
                    <p className="text-gray-900 mt-1">{selectedUser.phone || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">User Role</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${getRoleColor(selectedUser.role)}`}>
                      {selectedUser.role?.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">User ID</label>
                    <p className="text-gray-900 font-mono text-sm mt-1">{selectedUser._id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">User Code</label>
                    <p className="text-gray-900 font-mono text-sm mt-1">{selectedUser.userId || selectedUser._id?.slice(-8)?.toUpperCase()}</p>
                  </div>
                </div>
              </div>

              {/* Account Status & Verification */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaCheckCircle className="text-green-600" />
                  Account Status & Verification
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Account Status</label>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedUser)}`}>
                        {getStatusIcon(selectedUser)}
                        {getStatusText(selectedUser)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Email Verified</label>
                    <div className="flex items-center gap-2 mt-1">
                      {selectedUser.isEmailVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <FaCheckCircle className="text-green-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <FaTimesCircle className="text-red-600" />
                          Not Verified
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Account Verified</label>
                    <div className="flex items-center gap-2 mt-1">
                      {selectedUser.isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <FaCheckCircle className="text-green-600" />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          <FaClock className="text-yellow-600" />
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Vehicle & Insurance Information */}
              {(selectedUser.plateNumber || selectedUser.vehicleModel || selectedUser.vehicleYear) && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaUserTag className="text-purple-600" />
                    Vehicle Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {selectedUser.plateNumber && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Plate Number</label>
                        <p className="text-gray-900 mt-1 font-mono">{selectedUser.plateNumber}</p>
                      </div>
                    )}
                    {selectedUser.vehicleModel && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Vehicle Model</label>
                        <p className="text-gray-900 mt-1">{selectedUser.vehicleModel}</p>
                      </div>
                    )}
                    {selectedUser.vehicleYear && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Vehicle Year</label>
                        <p className="text-gray-900 mt-1">{selectedUser.vehicleYear}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Address Information */}
              {selectedUser.address && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaUserTag className="text-indigo-600" />
                    Address Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {selectedUser.address.city && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">City</label>
                        <p className="text-gray-900 mt-1">{selectedUser.address.city}</p>
                      </div>
                    )}
                    {selectedUser.address.region && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Region</label>
                        <p className="text-gray-900 mt-1">{selectedUser.address.region}</p>
                      </div>
                    )}
                    {selectedUser.address.street && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Street Address</label>
                        <p className="text-gray-900 mt-1">{selectedUser.address.street}</p>
                      </div>
                    )}
                    {selectedUser.address.postalCode && (
                      <div>
                        <label className="text-sm font-medium text-gray-500">Postal Code</label>
                        <p className="text-gray-900 mt-1">{selectedUser.address.postalCode}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Account Timestamps */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <FaClock className="text-gray-600" />
                  Account Timeline
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Account Created</label>
                    <p className="text-gray-900 mt-1">{new Date(selectedUser.createdAt).toLocaleString()}</p>
                    <p className="text-gray-500 text-sm">{new Date(selectedUser.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Last Updated</label>
                    <p className="text-gray-900 mt-1">{new Date(selectedUser.updatedAt || selectedUser.createdAt).toLocaleString()}</p>
                    <p className="text-gray-500 text-sm">{new Date(selectedUser.updatedAt || selectedUser.createdAt).toLocaleDateString()}</p>
                  </div>
                  {selectedUser.lastLogin && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Last Login</label>
                      <p className="text-gray-900 mt-1">{new Date(selectedUser.lastLogin).toLocaleString()}</p>
                      <p className="text-gray-500 text-sm">{new Date(selectedUser.lastLogin).toLocaleDateString()}</p>
                    </div>
                  )}
                  {selectedUser.approvedAt && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Account Approved</label>
                      <p className="text-gray-900 mt-1">{new Date(selectedUser.approvedAt).toLocaleString()}</p>
                      <p className="text-gray-500 text-sm">By: {selectedUser.approvedBy || 'System'}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Additional Information removed from details view */}

              {/* User Statistics */}
              {selectedUser.statistics && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaSync className="text-blue-600" />
                    User Statistics
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Policies Stats */}
                    <div className="bg-blue-50 rounded-lg p-4">
                      <h4 className="font-medium text-blue-900 mb-2">Policies</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-blue-700">Total:</span>
                          <span className="font-medium text-blue-900">{selectedUser.statistics.policies?.total || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-700">Active:</span>
                          <span className="font-medium text-green-600">{selectedUser.statistics.policies?.active || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-700">Expired:</span>
                          <span className="font-medium text-red-600">{selectedUser.statistics.policies?.expired || 0}</span>
                        </div>
                      </div>
                    </div>

                    {/* Claims Stats */}
                    <div className="bg-orange-50 rounded-lg p-4">
                      <h4 className="font-medium text-orange-900 mb-2">Claims</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-orange-700">Total:</span>
                          <span className="font-medium text-orange-900">{selectedUser.statistics.claims?.total || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-orange-700">Pending:</span>
                          <span className="font-medium text-yellow-600">{selectedUser.statistics.claims?.pending || 0}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-orange-700">Paid:</span>
                          <span className="font-medium text-green-600">{selectedUser.statistics.claims?.paid || 0}</span>
                        </div>
                      </div>
                    </div>

                    {/* Financial Stats */}
                    <div className="bg-green-50 rounded-lg p-4">
                      <h4 className="font-medium text-green-900 mb-2">Financial</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-green-700">Premiums:</span>
                          <span className="font-medium text-green-900">
                            {selectedUser.statistics.financial?.totalPremiums?.toLocaleString() || '0'} ETB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-700">Claims:</span>
                          <span className="font-medium text-red-600">
                            {selectedUser.statistics.financial?.totalClaims?.toLocaleString() || '0'} ETB
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-green-700">Net:</span>
                          <span className={`font-medium ${(selectedUser.statistics.financial?.netRevenue || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {selectedUser.statistics.financial?.netRevenue?.toLocaleString() || '0'} ETB
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Recent Activities */}
              {selectedUser.recentActivities && selectedUser.recentActivities.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FaClock className="text-purple-600" />
                    Recent Activities
                  </h3>
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                    <div className="max-h-60 overflow-y-auto">
                      {selectedUser.recentActivities.map((activity, index) => (
                        <div key={index} className="flex items-center gap-3 p-4 border-b border-gray-100 last:border-b-0">
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
                            activity.type === 'policy' ? 'bg-blue-100 text-blue-600' :
                            activity.type === 'claim' ? 'bg-orange-100 text-orange-600' :
                            'bg-purple-100 text-purple-600'
                          }`}>
                            {activity.type === 'policy' ? 'P' : activity.type === 'claim' ? 'C' : 'T'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">{activity.action}</p>
                            <p className="text-sm text-gray-500 truncate">{activity.description}</p>
                          </div>
                          <div className="flex-shrink-0 text-xs text-gray-500">
                            {new Date(activity.date).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Raw user JSON removed from details view */}

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setShowViewModal(false)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
