import { useState, useEffect } from 'react';
import api from '../../api';
import {
  FaDownload,
  FaPlus,
  FaSearch,
  FaCalendarAlt,
  FaEnvelope,
  FaEye,
  FaEdit,
  FaShareAlt,
  FaExclamationTriangle,
  FaCheck,
  FaFileInvoiceDollar,
  FaSpinner
} from 'react-icons/fa';

const PaymentManagement = () => {
  const [paymentReminders, setPaymentReminders] = useState([]);
  const [filteredReminders, setFilteredReminders] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictReminders, setConflictReminders] = useState([]);
  const [selectedContract, setSelectedContract] = useState('');
  const [selectedReminder, setSelectedReminder] = useState(null);
  const [statistics, setStatistics] = useState({});
  const [sortField, setSortField] = useState('createdAt');
  const [sortDirection, setSortDirection] = useState('desc');
  const [viewMode, setViewMode] = useState('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => {
    fetchPaymentReminders();
    fetchApprovedContracts();
  }, [filter]);

  useEffect(() => {

    if (paymentReminders.length >= 0) {
      fetchStatistics();
    }
  }, [paymentReminders]);

  useEffect(() => {
    filterAndSortReminders();
  }, [paymentReminders, filter, searchTerm, sortField, sortDirection]);

  const filterAndSortReminders = () => {
    let filtered = [...paymentReminders];

    if (filter !== 'all') {
      if (filter === 'overdue') {
        filtered = filtered.filter(r => 
          new Date(r.dueDate) < new Date() && r.status !== 'paid'
        );
      } else if (filter === 'sent') {

        filtered = filtered.filter(r => ['sent', 'viewed'].includes(r.status));
      } else {
        filtered = filtered.filter(r => r.status === filter);
      }
    }

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.reminderNumber?.toLowerCase().includes(search) ||
        r.customerId?.fullName?.toLowerCase().includes(search) ||
        r.customerId?.email?.toLowerCase().includes(search) ||
        r.contractId?.contractNumber?.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortField) {
        case 'amount':
          aVal = a.paymentAmount || 0;
          bVal = b.paymentAmount || 0;
          break;
        case 'dueDate':
          aVal = new Date(a.dueDate);
          bVal = new Date(b.dueDate);
          break;
        case 'customer':
          aVal = a.customerId?.fullName || '';
          bVal = b.customerId?.fullName || '';
          break;
        case 'status':
          aVal = a.status || '';
          bVal = b.status || '';
          break;
        default:
          aVal = new Date(a.createdAt);
          bVal = new Date(b.createdAt);
      }

      if (sortDirection === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setFilteredReminders(filtered);
  };
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return <span className="text-gray-400">↕</span>;
    return sortDirection === 'asc' ? 
      <span className="text-blue-600">↑</span> : 
      <span className="text-blue-600">↓</span>;
  };

  const fetchPaymentReminders = async () => {
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') {
        if (filter === 'overdue') {
          params.append('overdue', 'true');
        } else {
          params.append('status', filter);
        }
      }

      const response = await api.get(`/payment-reminders/staff?${params}`);
      setPaymentReminders(response.data.data || []);
    } catch (error) {
      console.error('Error fetching payment reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedContracts = async () => {
    try {
      console.log('🔍 Fetching contracts for payment reminders...');
      let response = await api.get('/staff/contracts?status=premium_calculated');
      let contracts = response.data.data || [];
      
      console.log('📊 Premium calculated contracts:', contracts.length);
      if (contracts.length === 0) {
        console.log('🔄 No premium_calculated contracts, trying payment_pending...');
        response = await api.get('/staff/contracts?status=payment_pending');
        contracts = response.data.data || [];
        console.log('📊 Payment pending contracts:', contracts.length);
      }
      if (contracts.length === 0) {
        console.log('🔄 No payment_pending contracts, trying approved...');
        response = await api.get('/staff/contracts?status=approved');
        contracts = response.data.data || [];
        console.log('📊 Approved contracts:', contracts.length);
      }
      if (contracts.length === 0) {
        console.log('🔄 No specific status contracts, fetching all contracts...');
        response = await api.get('/staff/contracts');
        contracts = (response.data.data || []).filter(contract => 
          contract.customerId && 
          contract.customerId.fullName &&
          !['rejected', 'expired'].includes(contract.status)
        );
        console.log('📊 All valid contracts:', contracts.length);
      }
      const validContracts = contracts.filter(contract => {
        const hasCustomer = contract.customerId && (
          contract.customerId.fullName || 
          contract.customerId.name ||
          contract.customerId.email
        );
        const hasContractNumber = contract.contractNumber || contract._id;
        return hasCustomer && hasContractNumber;
      });
      
      console.log('✅ Valid contracts for reminders:', validContracts.length);
      console.log('📋 Sample contract:', validContracts[0]);
      
      setContracts(validContracts);
    } catch (error) {
      console.error('❌ Error fetching contracts for payment reminders:', error);
      console.error('Error details:', error.response?.data);
      try {
        console.log('🔄 Trying fallback contract endpoint...');
        const fallbackResponse = await api.get('/contracts/all');
        const fallbackContracts = (fallbackResponse.data.contracts || []).filter(contract => 
          contract.customerId && 
          contract.customerId.fullName &&
          !['rejected', 'expired'].includes(contract.status)
        );
        console.log('📊 Fallback contracts:', fallbackContracts.length);
        setContracts(fallbackContracts);
      } catch (fallbackError) {
        console.error('❌ Fallback also failed:', fallbackError);
        setContracts([]);
      }
    }
  };

  const fetchStatistics = async () => {
    try {
      console.log('📊 Fetching payment reminder statistics...');
      let response;
      try {
        response = await api.get('/payment-reminders/admin/statistics');
      } catch (adminError) {
        console.log('Admin endpoint failed, trying staff endpoint...');
        response = await api.get('/payment-reminders/staff/statistics');
      }
      
      const data = response.data.data || response.data || {};
      console.log('📊 Statistics data received:', data);
      if (!data.statusStats || data.statusStats.length === 0) {
        console.log('📊 No statistics from API, calculating from current data...');
        const calculatedStats = calculateStatisticsFromReminders(paymentReminders);
        setStatistics(calculatedStats);
      } else {
        setStatistics(data);
      }
    } catch (error) {
      console.error('❌ Error fetching statistics:', error);
      const fallbackStats = calculateStatisticsFromReminders(paymentReminders);
      setStatistics(fallbackStats);
    }
  };

  const calculateStatisticsFromReminders = (reminders) => {
    const statusCounts = reminders.reduce((acc, reminder) => {
      const status = reminder.status || 'sent';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    const overdueCount = reminders.filter(r => 
      new Date(r.dueDate) < new Date() && r.status !== 'paid'
    ).length;

    return {
      statusStats: Object.entries(statusCounts).map(([status, count]) => ({
        _id: status,
        count
      })),
      overdueCount,
      totalAmount: reminders.reduce((sum, r) => sum + (r.paymentAmount || 0), 0)
    };
  };

  const handleStatCardClick = (cardType) => {
    switch (cardType) {
      case 'total':
        setFilter('all');
        break;
      case 'paid':
        setFilter('paid');
        break;
      case 'pending':
        setFilter('sent');
        break;
      case 'overdue':
        setFilter('overdue');
        break;
      default:
        setFilter('all');
    }

    setSearchTerm('');
    setCurrentPage(1);
  };
  const handleCreateReminder = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const paymentDetails = {
        amount: parseFloat(formData.get('amount')),
        dueDate: formData.get('dueDate'),
        notes: formData.get('notes')
      };

      await api.post('/payment-reminders/create', {
        contractId: selectedContract,
        paymentDetails
      });

      alert('Payment reminder created and sent successfully!');
      setShowCreateModal(false);
      fetchPaymentReminders();
      fetchStatistics();
    } catch (error) {
      console.error('Error creating payment reminder:', error);
      const msg = error.response?.data?.message || error.message || '';
      if (msg.toLowerCase().includes('active payment reminder') || msg.toLowerCase().includes('already exists')) {
        try {

          const r = await api.get(`/payment-reminders/contract/${selectedContract}`);
          const existing = r.data?.data || r.data || [];
          setConflictReminders(Array.isArray(existing) ? existing : [existing]);
        } catch (fetchErr) {
          console.error('Failed to fetch existing reminders for contract:', fetchErr);
          setConflictReminders([]);
        }
        setShowConflictModal(true);
        return;
      }

      alert('Failed to create payment reminder: ' + msg);
    }
  };

  const createReminderForce = async (paymentDetails) => {
    try {
      await api.post('/payment-reminders/create', {
        contractId: selectedContract,
        paymentDetails,
        force: true
      });
      alert('Payment reminder force-created and sent successfully!');
      setShowConflictModal(false);
      setShowCreateModal(false);
      fetchPaymentReminders();
      fetchStatistics();
    } catch (err) {
      console.error('Force create failed:', err);
      alert('Force create failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleResendReminder = async (reminderId) => {
    try {
      await api.post(`/payment-reminders/${reminderId}/resend`);
      alert('Payment reminder resent successfully!');
      fetchPaymentReminders();
    } catch (error) {
      console.error('Error resending reminder:', error);
      alert('Failed to resend reminder: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEditReminder = (reminder) => {
    setSelectedReminder(reminder);
    setShowEditModal(true);
  };

  const handleUpdateReminder = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const updateData = {
        paymentAmount: parseFloat(formData.get('amount')),
        dueDate: formData.get('dueDate'),
        notes: formData.get('notes')
      };

      await api.put(`/payment-reminders/${selectedReminder._id}`, updateData);
      alert('Payment reminder updated successfully!');
      setShowEditModal(false);
      setSelectedReminder(null);
      fetchPaymentReminders();
    } catch (error) {
      console.error('Error updating payment reminder:', error);
      alert('Failed to update payment reminder: ' + (error.response?.data?.message || error.message));
    }
  };
  const handleDeleteReminder = async (reminderId) => {
    if (!window.confirm('Are you sure you want to delete this payment reminder?')) {
      return;
    }

    try {
      await api.delete(`/payment-reminders/${reminderId}`);
      alert('Payment reminder deleted successfully!');
      fetchPaymentReminders();
      fetchStatistics();
    } catch (error) {
      console.error('Error deleting payment reminder:', error);
      alert('Failed to delete payment reminder: ' + (error.response?.data?.message || error.message));
    }
  };

  const exportReminders = () => {
    const csvContent = [
      ['Reminder #', 'Customer', 'Email', 'Contract', 'Amount', 'Due Date', 'Status', 'Created'],
      ...filteredReminders.map(r => [
        r.reminderNumber,
        r.customerId?.fullName || '',
        r.customerId?.email || '',
        r.contractId?.contractNumber || '',
        r.paymentAmount || 0,
        new Date(r.dueDate).toLocaleDateString(),
        r.status,
        new Date(r.createdAt).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment-reminders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getStatusColor = (status) => {
    const colors = {
      sent: 'text-blue-600 bg-blue-100',
      viewed: 'text-yellow-600 bg-yellow-100',
      paid: 'text-green-600 bg-green-100',
      overdue: 'text-red-600 bg-red-100',
      cancelled: 'text-gray-600 bg-gray-100'
    };
    return colors[status] || 'text-gray-600 bg-gray-100';
  };

  const getStatusIcon = (status) => {
    const icons = {
      sent: <span>📧</span>,
      viewed: <span>👁</span>,
      paid: <span>✅</span>,
      overdue: <span>⚠️</span>,
      cancelled: <span>🕐</span>
    };
    return icons[status] || <span>🕐</span>;
  };

  const totalPages = Math.ceil(filteredReminders.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentReminders = filteredReminders.slice(startIndex, endIndex);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Payment Management</h1>
              <p className="text-gray-600 mt-1">Manage customer payment reminders and track payments</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <button
                onClick={exportReminders}
                className="w-full sm:w-auto bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center justify-center space-x-2 transition-colors"
              >
                <FaDownload />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2 transition-colors"
              >
                <FaPlus />
                <span>Create Reminder</span>
              </button>
            </div>
          </div>
        </div>
        {/* Statistics Cards - Enhanced Responsive Design with Clickable Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <div 
            onClick={() => handleStatCardClick('total')}
            className={`bg-white p-4 sm:p-6 rounded-xl shadow-sm border-2 transition-all cursor-pointer ${
              filter === 'all' 
                ? 'border-blue-500 shadow-lg ring-2 ring-blue-200' 
                : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-600 truncate">Total Reminders</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1 sm:mt-2">
                  {statistics.statusStats?.reduce((acc, stat) => acc + stat.count, 0) || paymentReminders.length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Click to view all</p>
              </div>
              <div className="bg-blue-100 p-2 sm:p-3 rounded-lg flex-shrink-0">
                <span className="text-xl sm:text-2xl">💳</span>
              </div>
            </div>
          </div>

          <div 
            onClick={() => handleStatCardClick('paid')}
            className={`bg-white p-4 sm:p-6 rounded-xl shadow-sm border-2 transition-all cursor-pointer ${
              filter === 'paid' 
                ? 'border-green-500 shadow-lg ring-2 ring-green-200' 
                : 'border-gray-200 hover:border-green-300 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-600 truncate">Paid</p>
                <p className="text-2xl sm:text-3xl font-bold text-green-600 mt-1 sm:mt-2">
                  {statistics.statusStats?.find(s => s._id === 'paid')?.count || 
                   paymentReminders.filter(r => r.status === 'paid').length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Click to view paid</p>
              </div>
              <div className="bg-green-100 p-2 sm:p-3 rounded-lg flex-shrink-0">
                <span className="text-xl sm:text-2xl">✅</span>
              </div>
            </div>
          </div>

          <div 
            onClick={() => handleStatCardClick('pending')}
            className={`bg-white p-4 sm:p-6 rounded-xl shadow-sm border-2 transition-all cursor-pointer ${
              filter === 'sent' 
                ? 'border-yellow-500 shadow-lg ring-2 ring-yellow-200' 
                : 'border-gray-200 hover:border-yellow-300 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-600 truncate">Pending</p>
                <p className="text-2xl sm:text-3xl font-bold text-yellow-600 mt-1 sm:mt-2">
                  {statistics.statusStats?.filter(s => ['sent', 'viewed'].includes(s._id))
                    .reduce((acc, stat) => acc + stat.count, 0) || 
                   paymentReminders.filter(r => ['sent', 'viewed'].includes(r.status)).length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Click to view pending</p>
              </div>
              <div className="bg-yellow-100 p-2 sm:p-3 rounded-lg flex-shrink-0">
                <span className="text-xl sm:text-2xl">🕐</span>
              </div>
            </div>
          </div>

          <div 
            onClick={() => handleStatCardClick('overdue')}
            className={`bg-white p-4 sm:p-6 rounded-xl shadow-sm border-2 transition-all cursor-pointer ${
              filter === 'overdue' 
                ? 'border-red-500 shadow-lg ring-2 ring-red-200' 
                : 'border-gray-200 hover:border-red-300 hover:shadow-md'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-600 truncate">Overdue</p>
                <p className="text-2xl sm:text-3xl font-bold text-red-600 mt-1 sm:mt-2">
                  {statistics.overdueCount || 
                   paymentReminders.filter(r => 
                     new Date(r.dueDate) < new Date() && r.status !== 'paid'
                   ).length || 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">Click to view overdue</p>
              </div>
              <div className="bg-red-100 p-2 sm:p-3 rounded-lg flex-shrink-0">
                <span className="text-xl sm:text-2xl">⚠️</span>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters - Enhanced Responsive Design */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
          {/* Active Filter Indicator */}
          {filter !== 'all' && (
            <div className="mb-4 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <span className="text-blue-600">🔍</span>
                <span className="text-sm font-medium text-blue-800">
                  Filtered by: <span className="capitalize">{filter === 'sent' ? 'pending' : filter}</span>
                </span>
              </div>
              <button
                onClick={() => {
                  setFilter('all');
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Clear Filter ✕
              </button>
            </div>
          )}
          
          <div className="flex flex-col space-y-4 lg:space-y-0 lg:flex-row lg:items-center lg:justify-between lg:space-x-4">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">🔍</span>
                <input
                  type="text"
                  placeholder="Search reminders, customers, contracts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                />
              </div>
            </div>

            <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:space-x-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 flex items-center justify-center space-x-2 text-sm"
              >
                <span>🔽</span>
                <span>Filters</span>
              </button>

              <div className={`flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:space-x-3 ${showFilters ? 'block' : 'hidden lg:flex'}`}>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-0 sm:min-w-[120px]"
                >
                  <option value="all">All Status</option>
                  <option value="sent">Pending (Sent/Viewed)</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>

                <div className="flex bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('table')}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      viewMode === 'table' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span className="sm:hidden">☰</span>
                    <span className="hidden sm:inline">Table</span>
                  </button>
                  <button
                    onClick={() => setViewMode('cards')}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      viewMode === 'cards' 
                        ? 'bg-white text-gray-900 shadow-sm' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <span className="sm:hidden">⊞</span>
                    <span className="hidden sm:inline">Cards</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Simple Payment Reminders List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              Remined Payment ({filteredReminders.length})
            </h2>
          </div>
          
          {filteredReminders.length === 0 ? (
            <div className="text-center py-12">
              <FaFileInvoiceDollar className="text-gray-300 text-5xl mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No remined payments found</h3>
              <p className="text-gray-500">
                {searchTerm || filter !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'Create your first payment reminder to get started'
                }
              </p>
            </div>
          ) : (
            <div className="p-6">
              {viewMode === 'table' ? (
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <div className="inline-block min-w-full align-middle">
                    <table className="min-w-full text-left">
                      <thead>
                        <tr className="text-sm text-gray-600 border-b">
                          <th className="px-3 sm:px-4 py-3 font-medium">Reminder #</th>
                          <th className="px-3 sm:px-4 py-3 font-medium">Customer</th>
                          <th className="px-3 sm:px-4 py-3 font-medium hidden sm:table-cell">Contract</th>
                          <th className="px-3 sm:px-4 py-3 font-medium">Amount</th>
                          <th className="px-3 sm:px-4 py-3 font-medium hidden md:table-cell">Due Date</th>
                          <th className="px-3 sm:px-4 py-3 font-medium">Status</th>
                          <th className="px-3 sm:px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentReminders.map((reminder) => (
                          <tr key={reminder._id} className="border-b hover:bg-gray-50">
                            <td className="px-3 sm:px-4 py-3 text-sm font-medium">
                              <div className="truncate max-w-[100px] sm:max-w-none">
                                {reminder.reminderNumber}
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm">
                              <div className="font-medium truncate max-w-[120px] sm:max-w-none">
                                {reminder.customerId?.fullName}
                              </div>
                              <div className="text-xs text-gray-500 truncate max-w-[120px] sm:max-w-none sm:hidden">
                                {reminder.customerId?.email}
                              </div>
                              <div className="text-xs text-gray-500 truncate max-w-[120px] sm:max-w-none hidden sm:block">
                                {reminder.customerId?.email}
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm font-mono hidden sm:table-cell">
                              <div className="truncate max-w-[100px]">
                                {reminder.contractId?.contractNumber}
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm font-semibold">
                              <div className="truncate">
                                {(reminder.paymentAmount || 0).toLocaleString()} 
                                <span className="text-xs text-gray-500 ml-1">ETB</span>
                              </div>
                            </td>
                            <td className={`px-3 sm:px-4 py-3 text-sm hidden md:table-cell ${new Date(reminder.dueDate) < new Date() && reminder.status !== 'paid' ? 'text-red-600 font-medium' : ''}`}>
                              {new Date(reminder.dueDate).toLocaleDateString()}
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm">
                              <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(reminder.status)}`}>
                                <span className="hidden sm:inline">{getStatusIcon(reminder.status)}</span>
                                <span className="capitalize">{reminder.status}</span>
                              </span>
                            </td>
                            <td className="px-3 sm:px-4 py-3 text-sm">
                              <div className="flex flex-col space-y-1 sm:flex-row sm:space-y-0 sm:space-x-2">
                                <button 
                                  onClick={() => window.open(`/staff/payment-reminders/${reminder._id}`, '_blank')} 
                                  className="w-full sm:w-auto px-2 py-1 bg-blue-600 text-white rounded text-xs flex items-center justify-center gap-1 hover:bg-blue-700 transition-colors"
                                >
                                  <FaEye className="text-xs" /> 
                                  <span className="hidden sm:inline">View</span>
                                </button>
                                <button 
                                  onClick={() => handleEditReminder(reminder)} 
                                  className="w-full sm:w-auto px-2 py-1 bg-yellow-600 text-white rounded text-xs flex items-center justify-center gap-1 hover:bg-yellow-700 transition-colors"
                                >
                                  <FaEdit className="text-xs" /> 
                                  <span className="hidden sm:inline">Edit</span>
                                </button>
                                {reminder.status !== 'paid' && (
                                  <button 
                                    onClick={() => handleResendReminder(reminder._id)} 
                                    className="w-full sm:w-auto px-2 py-1 bg-green-600 text-white rounded text-xs flex items-center justify-center gap-1 hover:bg-green-700 transition-colors"
                                  >
                                    <FaEnvelope className="text-xs" /> 
                                    <span className="hidden sm:inline">Send</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {currentReminders.map((reminder) => (
                    <div key={reminder._id} className="bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow border border-gray-200">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="bg-blue-100 rounded-full p-2">
                            <FaFileInvoiceDollar className="text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{reminder.reminderNumber}</h3>
                            <p className="text-sm text-gray-500">Payment Reminder</p>
                          </div>
                        </div>
                        <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(reminder.status)}`}>
                          {getStatusIcon(reminder.status)}
                          <span className="capitalize">{reminder.status}</span>
                        </span>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <FaCheck className="text-gray-400 text-sm" />
                          <div>
                            <p className="font-medium text-gray-900">{reminder.customerId?.fullName}</p>
                            <p className="text-sm text-gray-500">{reminder.customerId?.email}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          <FaFileInvoiceDollar className="text-gray-400 text-sm" />
                          <span className="bg-gray-200 px-2 py-1 rounded text-xs font-mono">
                            {reminder.contractId?.contractNumber}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <FaFileInvoiceDollar className="text-gray-400 text-sm" />
                            <span className="font-semibold text-gray-900">
                              {reminder.paymentAmount?.toLocaleString()} ETB
                            </span>
                          </div>
                          <div className={`flex items-center space-x-1 text-sm ${
                            new Date(reminder.dueDate) < new Date() && reminder.status !== 'paid' 
                              ? 'text-red-600 font-medium' 
                              : 'text-gray-600'
                          }`}>
                            <FaCalendarAlt className="text-xs" />
                            <span>{new Date(reminder.dueDate).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex space-x-2 mt-4 pt-4 border-t border-gray-200">
                        <button
                          onClick={() => window.open(`/staff/payment-reminders/${reminder._id}`, '_blank')}
                          className="w-full sm:flex-1 bg-blue-600 text-white py-2 px-3 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-1 text-sm transition-colors"
                        >
                          <FaEye />
                          <span>View</span>
                        </button>
                        <button
                          onClick={() => handleEditReminder(reminder)}
                          className="w-full sm:flex-1 bg-yellow-600 text-white py-2 px-3 rounded-lg hover:bg-yellow-700 flex items-center justify-center space-x-1 text-sm transition-colors"
                        >
                          <FaEdit />
                          <span>Edit</span>
                        </button>
                        {reminder.status !== 'paid' && (
                          <button
                            onClick={() => handleResendReminder(reminder._id)}
                            className="w-full sm:flex-1 bg-green-600 text-white py-2 px-3 rounded-lg hover:bg-green-700 flex items-center justify-center space-x-1 text-sm transition-colors"
                          >
                            <FaEnvelope />
                            <span>Send</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

                {/* Conflict Modal - shown when active reminder exists */}
                {showConflictModal && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                      <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xl font-semibold text-gray-900">Active Payment Reminder Found</h3>
                          <button
                            onClick={() => setShowConflictModal(false)}
                            className="text-gray-400 hover:text-gray-600 p-1"
                          >
                            <span>✕</span>
                          </button>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">There is already an active payment reminder for this contract. You can view or resend the existing reminder, or force-create a new reminder.</p>
                      </div>
                      <div className="p-6 space-y-4">
                        {conflictReminders.length === 0 ? (
                          <div className="text-center text-gray-600">No details available for existing reminders.</div>
                        ) : (
                          <div className="space-y-3">
                            {conflictReminders.map((r) => (
                              <div key={r._id} className="flex items-center justify-between p-3 border rounded-lg">
                                <div>
                                  <div className="font-medium">{r.reminderNumber || r._id}</div>
                                  <div className="text-sm text-gray-500">Amount: {r.paymentAmount?.toLocaleString() || 0} ETB • Due: {new Date(r.dueDate).toLocaleDateString()}</div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <button onClick={() => window.open(`/staff/payment-reminders/${r._id}`, '_blank')} className="px-3 py-2 bg-blue-600 text-white rounded text-sm">View</button>
                                  <button onClick={() => handleResendReminder(r._id)} className="px-3 py-2 bg-green-600 text-white rounded text-sm">Resend</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-end space-x-3 pt-4 border-t">
                          <button onClick={() => setShowConflictModal(false)} className="px-4 py-2 bg-gray-200 rounded">Close</button>
                          <button onClick={async () => {

                            const form = document.querySelector('form');
                            if (!form) return alert('Create form not found');
                            const fd = new FormData(form);
                            const paymentDetails = {
                              amount: parseFloat(fd.get('amount')),
                              dueDate: fd.get('dueDate'),
                              notes: fd.get('notes')
                            };
                            await createReminderForce(paymentDetails);
                          }} className="px-4 py-2 bg-red-600 text-white rounded">Create Anyway (Force)</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="text-sm text-gray-700">
                  Showing {startIndex + 1} to {Math.min(endIndex, filteredReminders.length)} of {filteredReminders.length} results
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <div className="flex space-x-1">
                    {[...Array(Math.min(5, totalPages))].map((_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-2 text-sm font-medium rounded-md ${
                            currentPage === page
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Create Reminder Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">Create Payment Reminder</h3>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <span>✕</span>
                  </button>
                </div>
              </div>
              
              <form onSubmit={handleCreateReminder} className="p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Select Contract *
                    </label>
                    <button
                      type="button"
                      onClick={fetchApprovedContracts}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                    >
                      <span>🔄</span>
                      <span>Refresh</span>
                    </button>
                  </div>
                  <select
                    value={selectedContract}
                    onChange={(e) => setSelectedContract(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Choose a contract...</option>
                    {contracts.length === 0 ? (
                      <option value="" disabled>No contracts available</option>
                    ) : (
                      contracts.map((contract) => {
                        const contractNumber = contract.contractNumber || `CT-${contract._id?.slice(-6)}`;
                        const customerName = contract.customerId?.fullName || 
                                           contract.customerId?.name || 
                                           contract.customerId?.email || 
                                           'Unknown Customer';
                        const status = contract.status || 'draft';
                        const premiumAmount = contract.premiumAmount || contract.premiumCalculation?.annualPremiumAmount;
                        
                        return (
                          <option key={contract._id} value={contract._id}>
                            {contractNumber} - {customerName} ({status}) 
                            {premiumAmount ? ` - ${premiumAmount} ETB` : ''}
                          </option>
                        );
                      })
                    )}
                  </select>
                  {contracts.length === 0 && (
                    <p className="text-sm text-amber-600 mt-2 flex items-center">
                      <span className="mr-2">⚠️</span>
                      No contracts available for payment reminders. Contracts need to have calculated premiums.
                    </p>
                  )}
                  {contracts.length > 0 && (
                    <p className="text-sm text-green-600 mt-2 flex items-center">
                      <span className="mr-2">✅</span>
                      {contracts.length} contract{contracts.length !== 1 ? 's' : ''} available for payment reminders.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Amount (ETB) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">💳</span>
                    <input
                      type="number"
                      name="amount"
                      step="0.01"
                      min="0"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter payment amount"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">📅</span>
                    <input
                      type="date"
                      name="dueDate"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    name="notes"
                    rows="4"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Additional notes for the customer..."
                  ></textarea>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2 transition-colors"
                  >
                    <span>📧</span>
                    <span>Create & Send Reminder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 bg-gray-300 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Reminder Modal */}
        {showEditModal && selectedReminder && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">Edit Payment Reminder</h3>
                  <button
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedReminder(null);
                    }}
                    className="text-gray-400 hover:text-gray-600 p-1"
                  >
                    <span>✕</span>
                  </button>
                </div>
              </div>
              
              <form onSubmit={handleUpdateReminder} className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reminder Number
                  </label>
                  <input
                    type="text"
                    value={selectedReminder.reminderNumber}
                    disabled
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer
                  </label>
                  <input
                    type="text"
                    value={selectedReminder.customerId?.fullName || ''}
                    disabled
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-gray-50 text-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Amount (ETB) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">💳</span>
                    <input
                      type="number"
                      name="amount"
                      step="0.01"
                      min="0"
                      defaultValue={selectedReminder.paymentAmount}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">📅</span>
                    <input
                      type="date"
                      name="dueDate"
                      defaultValue={selectedReminder.dueDate?.split('T')[0]}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    rows="4"
                    defaultValue={selectedReminder.notes}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Additional notes for the customer..."
                  ></textarea>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2 transition-colors"
                  >
                    <span>✏️</span>
                    <span>Update Reminder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setSelectedReminder(null);
                    }}
                    className="flex-1 bg-gray-300 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentManagement;
