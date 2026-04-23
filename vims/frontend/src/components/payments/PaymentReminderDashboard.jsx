import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Eye, 
  Send, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  DollarSign,
  Calendar,
  User,
  FileText,
  TrendingUp,
  Download
} from 'lucide-react';

const PaymentReminderDashboard = () => {
  const [contracts, setContracts] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedContract, setSelectedContract] = useState(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [statistics, setStatistics] = useState({});
  const [debugMode, setDebugMode] = useState(false);
  const [contractLoadError, setContractLoadError] = useState(null);

  useEffect(() => {
    fetchContracts();
    fetchReminders();
    fetchStatistics();
  }, []);

  const fetchContracts = async () => {
    try {
      setContractLoadError(null);
      setLoading(true);
      let response = await fetch('/api/contracts/staff/payment-eligible', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      let data = await response.json();
      
      if (debugMode) {
        console.log('Payment-eligible contracts response:', data);
      }
      if (!data.success || data.data.length === 0) {
        response = await fetch('/api/contracts/staff/active', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        data = await response.json();
        
        if (debugMode) {
          console.log('Active contracts response:', data);
        }
      }
      if (!data.success || data.data.length === 0) {
        response = await fetch('/api/contracts/all?limit=100', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        data = await response.json();
        
        if (debugMode) {
          console.log('All contracts response:', data);
        }
        
        if (data.success) {

          const eligibleContracts = data.contracts.filter(contract => 
            contract.customerId && 
            (contract.premiumAmount > 0 || contract.status !== 'draft')
          );
          setContracts(eligibleContracts);
        }
      } else if (data.success) {
        setContracts(data.data);
      }
      
      if (debugMode) {
        console.log('Final contracts loaded:', contracts.length);
      }
      
    } catch (error) {
      console.error('Error fetching contracts:', error);
      setContractLoadError(error.message);
      try {
        const response = await fetch('/api/contracts/all?limit=200', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        const data = await response.json();
        if (data.success) {
          setContracts(data.contracts || []);
        }
      } catch (fallbackError) {
        console.error('Fallback contract fetch failed:', fallbackError);
        setContracts([]);
        setContractLoadError(`Failed to load contracts: ${fallbackError.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchReminders = async () => {
    try {
      const response = await fetch('/api/payment-reminders/staff', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setReminders(data.data);
      }
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await fetch('/api/payment-reminders/admin/statistics', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setStatistics(data.data);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const calculateOutstandingAmount = (contract) => {

    let totalPremium = 0;
    if (contract.premiumAmount && contract.premiumAmount > 0) {
      totalPremium = contract.premiumAmount;
    } else if (contract.premiumCalculation?.annualPremiumAmount) {
      totalPremium = contract.premiumCalculation.annualPremiumAmount;
    }
    
    const totalPaid = contract.paymentDetails?.totalPaid || 0;
    return totalPremium - totalPaid;
  };

  const formatCurrency = (amount) => {
    const val = Math.abs(Number(amount) || 0);
    return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ETB';
  };

  const getPaymentStatus = (contract) => {
    const outstanding = calculateOutstandingAmount(contract);
    if (outstanding <= 0) return 'paid';
    if (contract.paymentDetails?.totalPaid > 0) return 'partial';
    return 'pending';
  };

  const isOverdue = (contract) => {
    if (!contract.paymentDetails?.paymentSchedule?.length) return false;
    const now = new Date();
    return contract.paymentDetails.paymentSchedule.some(
      schedule => new Date(schedule.dueDate) < now && schedule.status !== 'paid'
    );
  };

  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = 
      contract.contractNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.customerId?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = 
      filterStatus === 'all' ||
      (filterStatus === 'pending' && getPaymentStatus(contract) === 'pending') ||
      (filterStatus === 'partial' && getPaymentStatus(contract) === 'partial') ||
      (filterStatus === 'overdue' && isOverdue(contract)) ||
      (filterStatus === 'paid' && getPaymentStatus(contract) === 'paid');

    return matchesSearch && matchesFilter;
  });

  const handleCreateReminder = async (contractId, reminderData) => {
    try {
      // Validate contract has customer before sending
      const contract = contracts.find(c => c._id === contractId);
      if (!contract) {
        alert('Contract not found. Please refresh and try again.');
        return;
      }

      if (!contract.customerId || !contract.customerId._id) {
        alert('This contract does not have a customer assigned. Please assign a customer to this contract before creating a payment reminder.');
        return;
      }

      // Validate amount
      if (!reminderData.amount || reminderData.amount <= 0) {
        alert('Please enter a valid payment amount greater than 0.');
        return;
      }

      const response = await fetch('/api/payment-reminders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          contractId,
          paymentDetails: reminderData
        })
      });

      const data = await response.json();
      
      if (data.success) {
        alert('✅ Payment reminder created and sent successfully!\n\nReminder Number: ' + (data.data?.reminderNumber || 'N/A'));
        fetchReminders();
        fetchContracts(); // Refresh contracts to update status
        setShowReminderModal(false);
      } else {
        // Show detailed error message
        let errorMsg = data.message || 'Failed to create payment reminder';
        
        if (data.details) {
          errorMsg += '\n\nDetails:\n';
          if (data.details.reminderNumber) {
            errorMsg += `Existing Reminder: ${data.details.reminderNumber}\n`;
          }
          if (data.details.status) {
            errorMsg += `Status: ${data.details.status}\n`;
          }
          if (data.details.dueDate) {
            errorMsg += `Due Date: ${new Date(data.details.dueDate).toLocaleDateString()}\n`;
          }
          if (data.details.amount) {
            errorMsg += `Amount: ${data.details.amount.toLocaleString()} ETB\n`;
          }
        }
        
        if (data.error) {
          errorMsg += '\n\nTechnical Details: ' + data.error;
        }
        
        alert('❌ ' + errorMsg);
      }
    } catch (error) {
      console.error('Error creating reminder:', error);
      alert('❌ Failed to create payment reminder\n\nError: ' + error.message + '\n\nPlease check your internet connection and try again.');
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-white rounded-lg shadow-md p-6 border-l-4" style={{ borderLeftColor: color }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {trend && (
            <p className="text-sm text-green-600 flex items-center mt-1">
              <TrendingUp className="w-4 h-4 mr-1" />
              {trend}
            </p>
          )}
        </div>
        <Icon className="w-8 h-8" style={{ color }} />
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Remined Payment Management</h1>
        <p className="text-gray-600">Manage customer payment reminders and track outstanding balances</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Total Outstanding"
          value={formatCurrency(contracts.reduce((sum, c) => sum + calculateOutstandingAmount(c), 0))}
          icon={DollarSign}
          color="#ef4444"
        />
        <StatCard
          title="Overdue Payments"
          value={contracts.filter(isOverdue).length}
          icon={AlertTriangle}
          color="#f59e0b"
        />
        <StatCard
          title="Completed Payments"
          value={contracts.filter(c => getPaymentStatus(c) === 'paid').length}
          icon={CheckCircle}
          color="#10b981"
        />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by contract number, customer name, or plate number..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-4">
            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Contracts</option>
              <option value="pending">Pending Payment</option>
              <option value="partial">Partial Payment</option>
              <option value="overdue">Overdue</option>
              <option value="paid">Fully Paid</option>
            </select>
            <button 
              onClick={fetchContracts}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
        
        {/* Contract Loading Status */}
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">
              Loaded {contracts.length} contract(s) • 
              Showing {filteredContracts.length} after filters
            </span>
            <div className="flex items-center gap-2">
              {contracts.length === 0 && !loading && (
                <span className="text-orange-600 font-medium">
                  No contracts found. Try refreshing or check contract statuses.
                </span>
              )}
              <button
                onClick={() => setDebugMode(!debugMode)}
                className="text-xs px-2 py-1 bg-gray-200 text-gray-600 rounded hover:bg-gray-300"
              >
                {debugMode ? 'Hide Debug' : 'Debug'}
              </button>
            </div>
          </div>
          
          {/* Debug Panel */}
          {debugMode && (
            <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs">
              <div className="font-medium text-yellow-800 mb-2">Debug Information:</div>
              <div className="space-y-1 text-yellow-700">
                <div>Total contracts loaded: {contracts.length}</div>
                <div>Filtered contracts: {filteredContracts.length}</div>
                <div>Loading state: {loading ? 'Loading...' : 'Complete'}</div>
                {contractLoadError && (
                  <div className="text-red-600">Error: {contractLoadError}</div>
                )}
                <div>API endpoints tried:</div>
                <ul className="ml-4 list-disc">
                  <li>/api/contracts/staff/payment-eligible</li>
                  <li>/api/contracts/staff/active</li>
                  <li>/api/contracts/all</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contracts Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contract Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Premium Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Outstanding
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredContracts.map((contract) => {
                const outstanding = calculateOutstandingAmount(contract);
                const paymentStatus = getPaymentStatus(contract);
                const overdue = isOverdue(contract);
                
                return (
                  <tr key={contract._id} className={overdue ? 'bg-red-50' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {contract.contractNumber || contract.policyNumber || `Contract-${contract._id.slice(-6)}`}
                          </div>
                          <div className="text-sm text-gray-500">
                            {contract.vehicleDetails?.make || contract.vehicle?.make || 'N/A'} {contract.vehicleDetails?.model || contract.vehicle?.model || ''}
                          </div>
                          <div className="text-sm text-gray-500">
                            Plate: {contract.vehicleDetails?.plateNumber || contract.vehicle?.plateNumber || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-400">
                            Status: {contract.status || 'Unknown'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="w-5 h-5 text-gray-400 mr-2" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {contract.customerId?.fullName || contract.ownerDetails?.fullName || 'Unknown Customer'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {contract.customerId?.email || contract.ownerDetails?.email || 'No email'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {contract.customerId?.phone || contract.ownerDetails?.phone || 'No phone'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {(contract.premiumAmount || 0).toLocaleString()} ETB
                      </div>
                      <div className="text-sm text-gray-500">
                        Paid: {(contract.paymentDetails?.totalPaid || 0).toLocaleString()} ETB
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        paymentStatus === 'paid' 
                          ? 'bg-green-100 text-green-800'
                          : paymentStatus === 'partial'
                          ? 'bg-yellow-100 text-yellow-800'
                          : overdue
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {paymentStatus === 'paid' ? 'Fully Paid' :
                         paymentStatus === 'partial' ? 'Partial Payment' :
                         overdue ? 'Overdue' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm font-medium ${
                        outstanding > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {outstanding.toLocaleString()} ETB
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {contract.paymentDetails?.paymentSchedule?.[0]?.dueDate 
                          ? new Date(contract.paymentDetails.paymentSchedule[0].dueDate).toLocaleDateString()
                          : 'Not set'
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        {!contract.customerId || !contract.customerId._id ? (
                          <div className="flex flex-col gap-1">
                            <span className="text-xs text-red-600 font-medium">
                              ⚠️ No Customer
                            </span>
                            <button
                              onClick={() => window.open(`/staff/contracts/${contract._id}`, '_blank')}
                              className="text-blue-600 hover:text-blue-900 flex items-center gap-1 text-xs"
                            >
                              <Eye className="w-3 h-3" />
                              Assign Customer
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setSelectedContract(contract);
                                setShowReminderModal(true);
                              }}
                              className={`flex items-center gap-1 ${
                                outstanding <= 0 
                                  ? 'text-gray-400 cursor-not-allowed' 
                                  : 'text-blue-600 hover:text-blue-900'
                              }`}
                              disabled={outstanding <= 0}
                              title={outstanding <= 0 ? 'No outstanding balance' : 'Create payment reminder'}
                            >
                              <Plus className="w-4 h-4" />
                              Remind
                            </button>
                            <button
                              onClick={() => window.open(`/staff/contracts/${contract._id}`, '_blank')}
                              className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
                            >
                              <Eye className="w-4 h-4" />
                              View
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Reminder Modal */}
      {showReminderModal && selectedContract && (
        <PaymentReminderModal
          contract={selectedContract}
          onClose={() => {
            setShowReminderModal(false);
            setSelectedContract(null);
          }}
          onSubmit={handleCreateReminder}
        />
      )}
    </div>
  );
};

const PaymentReminderModal = ({ contract, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    amount: calculateOutstandingAmount(contract) || 0,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '',
    allowPartialPayment: true,
    minimumPaymentAmount: Math.floor((calculateOutstandingAmount(contract) || 0) * 0.3)
  });

  function calculateOutstandingAmount(contract) {

    let totalPremium = 0;
    if (contract.premiumAmount && contract.premiumAmount > 0) {
      totalPremium = contract.premiumAmount;
    } else if (contract.premiumCalculation?.annualPremiumAmount) {
      totalPremium = contract.premiumCalculation.annualPremiumAmount;
    }
    
    const totalPaid = contract.paymentDetails?.totalPaid || 0;
    return totalPremium - totalPaid;
  }

  // Validation checks
  const hasCustomer = contract.customerId && contract.customerId._id;
  const hasEmail = contract.customerId?.email;
  const hasPhone = contract.customerId?.phone;
  const hasContactInfo = hasEmail || hasPhone;
  const canCreateReminder = hasCustomer && hasContactInfo && formData.amount > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!canCreateReminder) {
      alert('Cannot create reminder. Please check the validation warnings below.');
      return;
    }
    
    onSubmit(contract._id, formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Create Payment Reminder</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">
            ×
          </button>
        </div>

        {/* Validation Status */}
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="text-sm font-medium text-blue-900 mb-2">Validation Status:</div>
          <div className="space-y-1 text-sm">
            <div className={`flex items-center gap-2 ${hasCustomer ? 'text-green-700' : 'text-red-700'}`}>
              <span>{hasCustomer ? '✓' : '✗'}</span>
              <span>Customer assigned</span>
            </div>
            <div className={`flex items-center gap-2 ${hasContactInfo ? 'text-green-700' : 'text-red-700'}`}>
              <span>{hasContactInfo ? '✓' : '✗'}</span>
              <span>Contact information (email or phone)</span>
            </div>
            <div className={`flex items-center gap-2 ${formData.amount > 0 ? 'text-green-700' : 'text-orange-700'}`}>
              <span>{formData.amount > 0 ? '✓' : '⚠'}</span>
              <span>Payment amount specified</span>
            </div>
          </div>
          {!canCreateReminder && (
            <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-800">
              <strong>Cannot create reminder:</strong> Please resolve the issues marked with ✗ above.
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contract Details
            </label>
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p><strong>Contract:</strong> {contract.contractNumber || 'N/A'}</p>
              <p><strong>Customer:</strong> {contract.customerId?.fullName || '⚠️ Not assigned'}</p>
              {hasCustomer && (
                <>
                  <p><strong>Email:</strong> {contract.customerId?.email || '⚠️ Not provided'}</p>
                  <p><strong>Phone:</strong> {contract.customerId?.phone || '⚠️ Not provided'}</p>
                </>
              )}
              <p><strong>Vehicle:</strong> {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}</p>
              <p><strong>Premium:</strong> {
                contract.premiumAmount > 0 
                  ? `${contract.premiumAmount.toLocaleString()} ETB`
                  : contract.premiumCalculation?.annualPremiumAmount > 0
                  ? `${contract.premiumCalculation.annualPremiumAmount.toLocaleString()} ETB`
                  : 'Not calculated'
              }</p>
              <p><strong>Outstanding:</strong> {
                calculateOutstandingAmount(contract) > 0 
                  ? `${calculateOutstandingAmount(contract).toLocaleString()} ETB`
                  : 'Manual entry required'
              }</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reminder Amount (ETB) *
            </label>
            {calculateOutstandingAmount(contract) === 0 && (
              <div className="mb-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                <strong>Note:</strong> No premium amount calculated for this contract. Please enter the payment amount manually.
              </div>
            )}
            <input
              type="number"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={formData.amount}
              onChange={(e) => setFormData({...formData, amount: parseFloat(e.target.value) || 0})}
              min="0"
              step="0.01"
              placeholder="Enter payment amount in ETB"
              required
            />
            <div className="mt-1 text-xs text-gray-500">
              {calculateOutstandingAmount(contract) > 0 
                ? `Outstanding balance: ${calculateOutstandingAmount(contract).toLocaleString()} ETB`
                : 'Enter the amount the customer needs to pay'
              }
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Due Date *
            </label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={formData.dueDate}
              onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
              min={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          <div>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={formData.allowPartialPayment}
                onChange={(e) => setFormData({...formData, allowPartialPayment: e.target.checked})}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Allow Partial Payment</span>
            </label>
          </div>

          {formData.allowPartialPayment && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Minimum Payment Amount (ETB)
              </label>
              <input
                type="number"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                value={formData.minimumPaymentAmount}
                onChange={(e) => setFormData({...formData, minimumPaymentAmount: parseFloat(e.target.value)})}
                max={formData.amount}
                min="0"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Additional Notes
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows="3"
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              placeholder="Optional message to customer..."
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canCreateReminder}
              className={`flex-1 px-4 py-2 rounded-lg ${
                canCreateReminder
                  ? 'bg-blue-600 text-white hover:bg-blue-700'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              title={!canCreateReminder ? 'Please resolve validation issues first' : 'Send payment reminder'}
            >
              Send Reminder
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentReminderDashboard;
