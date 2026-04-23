import React, { useState, useEffect, useRef } from 'react';
import { 
  FaFileContract, 
  FaMoneyBillWave,
  FaSync,
  FaCheck,
  FaTimes,
  FaBell,
  FaEye,
  FaArrowRight,
  FaCar,
  FaEdit
} from 'react-icons/fa';
import api from '../../api';
import { API_BASE } from '../../api/auth';
import { formatCurrency } from '../../utils/currency';


const ContractWorkflow = ({ user }) => {
  const [contracts, setContracts] = useState([]);
  const [filteredContracts, setFilteredContracts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [docModalUrl, setDocModalUrl] = useState(null);
  const [showDocModal, setShowDocModal] = useState(false);
  
  
  // Advanced filtering states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [workflowStepFilter, setWorkflowStepFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  
  // Notification and dialog states
  const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
  const [confirmDialog, setConfirmDialog] = useState({ show: false, message: '', onConfirm: null });
  const [promptDialog, setPromptDialog] = useState({ show: false, message: '', onConfirm: null, value: '' });
  const contractsListRef = useRef(null);

  const handleSummaryClick = (step) => {
    // Set workflow step filter and scroll to contracts list
    setWorkflowStepFilter(String(step));
    // If user clicked Awaiting Payment (step 2), also set status filter to Pending Payment
    if (String(step) === '2') {
      setStatusFilter('pending_payment');
    } else {
      setStatusFilter('all');
    }
    setTimeout(() => {
      if (contractsListRef.current) {
        contractsListRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const resolveDocUrl = (doc) => {
    if (!doc) return null;
    let url = null;
    if (typeof doc === 'string') url = doc;
    else url = doc.url || doc.path || doc.file || doc.filename || doc.name;
    if (!url) return null;
    if (String(url).startsWith('http')) return url;
    // make absolute to avoid SPA client-side routing intercept
    return window.location.origin + (String(url).startsWith('/') ? String(url) : '/' + String(url));
  };

  useEffect(() => {
    loadContracts();
  }, []);

  const confirmVehicleValue = async (contractId, notes = '') => {
    try {
      const response = await api.put(`/staff/contracts/${contractId}/confirm-vehicle-value`, { notes });
      if (response.data.success) {
        showNotification('Vehicle value confirmed successfully', 'success');
        loadContracts(); // Reload contracts
      }
    } catch (error) {
      console.error('Failed to confirm vehicle value:', error);
      showNotification('Failed to confirm vehicle value', 'error');
    }
  };

  const adjustVehicleValue = async (contractId, adjustedValue, staffNotes) => {
    try {
      const response = await api.put(`/staff/contracts/${contractId}/adjust-vehicle-value`, {
        adjustedValue: parseFloat(adjustedValue),
        staffNotes
      });
      if (response.data.success) {
        showNotification('Vehicle value adjusted successfully', 'success');
        loadContracts(); // Reload contracts
      }
    } catch (error) {
      console.error('Failed to adjust vehicle value:', error);
      showNotification('Failed to adjust vehicle value', 'error');
    }
  };

  const calculatePremium = async (contractId, premiumAmount, premiumBreakdown = {}) => {
    try {
      const response = await api.put(`/staff/contracts/${contractId}/calculate-premium`, {
        premiumAmount: parseFloat(premiumAmount),
        premiumBreakdown
      });
      if (response.data.success) {
        showNotification('Premium calculated successfully', 'success');
        loadContracts(); // Reload contracts
      }
    } catch (error) {
      console.error('Failed to calculate premium:', error);
      showNotification('Failed to calculate premium', 'error');
    }
  };

  useEffect(() => {
    filterAndSortContracts();
  }, [contracts, searchTerm, statusFilter, workflowStepFilter, dateFilter, sortBy, sortOrder]);

  const loadContracts = async () => {
    setLoading(true);
    try {
      console.log('🔄 Loading contracts from /staff/contracts...');
      const response = await api.get('/staff/contracts');
      console.log('📥 API Response status:', response.status);
      // Normalize different possible response shapes:
      // - { success: true, data: [ ... ] }
      // - { success: true, data: { contracts: [...] } }
      // - { success: true, contracts: [...] }
      const contractsData = response.data?.data?.contracts ?? response.data?.data ?? response.data?.contracts ?? [];
      const receivedCount = Array.isArray(contractsData) ? contractsData.length : (contractsData?.contracts?.length || 0);
      console.log('📊 Contracts received:', receivedCount);
      setContracts(contractsData);
      
      if (contractsData.length === 0) {
        console.warn('⚠️ No contracts returned from API');
      }
    } catch (error) {
      console.error('❌ Failed to load contracts:', error.message);
      if (error.response?.status === 401) {
        console.error('🔒 Authentication failed - user may not be logged in as staff');
      } else if (error.response?.status === 403) {
        console.error('🚫 Access denied - user may not have staff permissions');
      }
      setContracts([]);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortContracts = () => {
    if (!Array.isArray(contracts)) {
      setFilteredContracts([]);
      return;
    }
    
    let filtered = [...contracts];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(contract => 
        contract.ownerDetails?.fullName?.toLowerCase().includes(term) ||
        contract.ownerDetails?.phone?.includes(term) ||
        contract.ownerDetails?.email?.toLowerCase().includes(term) ||
        contract.vehicleDetails?.make?.toLowerCase().includes(term) ||
        contract.vehicleDetails?.model?.toLowerCase().includes(term) ||
        contract.vehicleDetails?.plateNumber?.toLowerCase().includes(term) ||
        contract._id?.toLowerCase().includes(term) ||
        contract.contractNumber?.toLowerCase().includes(term)
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(contract => contract.status === statusFilter);
    }

    // Workflow step filter
    if (workflowStepFilter !== 'all') {
      const step = parseInt(workflowStepFilter, 10);
      // Use floor to include sub-steps (e.g. 1.5 should still be considered step 1)
      filtered = filtered.filter(contract => Math.floor(getWorkflowStep(contract)) === step);
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (dateFilter) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          filtered = filtered.filter(contract => new Date(contract.createdAt) >= filterDate);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          filtered = filtered.filter(contract => new Date(contract.createdAt) >= filterDate);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          filtered = filtered.filter(contract => new Date(contract.createdAt) >= filterDate);
          break;
      }
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'createdAt':
          aValue = new Date(a.createdAt);
          bValue = new Date(b.createdAt);
          break;
        case 'customerName':
          aValue = a.ownerDetails?.fullName || '';
          bValue = b.ownerDetails?.fullName || '';
          break;
        case 'vehicleMake':
          aValue = `${a.vehicleDetails?.make} ${a.vehicleDetails?.model}` || '';
          bValue = `${b.vehicleDetails?.make} ${b.vehicleDetails?.model}` || '';
          break;
        case 'status':
          aValue = a.status || '';
          bValue = b.status || '';
          break;
        default:
          aValue = a.createdAt;
          bValue = b.createdAt;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredContracts(filtered);
  };

  // Helper functions for notifications and dialogs
  const showNotification = (message, type = 'info') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'info' }), 3000);
  };

  const showConfirmDialog = (message, onConfirm) => {
    setConfirmDialog({ show: true, message, onConfirm });
  };

  const showPromptDialog = (message, onConfirm) => {
    setPromptDialog({ show: true, message, onConfirm, value: '' });
  };

  const hideConfirmDialog = () => {
    setConfirmDialog({ show: false, message: '', onConfirm: null });
  };

  const hidePromptDialog = () => {
    setPromptDialog({ show: false, message: '', onConfirm: null, value: '' });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'pending_payment': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-blue-100 text-blue-800';
      case 'verified': return 'bg-purple-100 text-purple-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'active': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatLabel = (s) => {
    if (!s) return 'N/A';
    return String(s).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const getPaymentBadgeClass = (paymentStatus, contractStatus) => {
    const s = String(paymentStatus || '').toLowerCase();
    const cs = String(contractStatus || '').toLowerCase();
    // If either field indicates pending, show neutral pending (not yellow)
    if (s.includes('pending') || cs.includes('payment_pending') || cs.includes('pending')) return 'bg-gray-100 text-gray-800';
    if (s.includes('paid') || s === 'completed' || cs.includes('paid')) return 'bg-green-100 text-green-800';
    if (s.includes('overdue') || s.includes('failed') || cs.includes('failed')) return 'bg-red-100 text-red-800';
    // default to neutral/pending
    return 'bg-yellow-100 text-yellow-800';
  };

  const getDisplayStatus = (contract) => {
    const s = String(contract.paymentStatus || contract.status || '').toLowerCase();
    if (s.includes('paid')) return { key: 'active', label: 'Active' };
    if (s.includes('pending')) return { key: 'pending_payment', label: 'In Progress' };
    return { key: contract.status || 'unknown', label: formatLabel(contract.status) };
  };

  const getWorkflowStep = (contract) => {
    if (!contract.vehicleValueConfirmation || contract.vehicleValueConfirmation.status === 'pending_staff_review') return 1;
    if (contract.vehicleValueConfirmation.status === 'staff_adjusted') return 1.5;
    if (contract.vehicleValueConfirmation.status === 'customer_confirmed' && contract.paymentStatus === 'unpaid') return 2;
    if (contract.paymentStatus === 'paid') return 3; // Auto-approved after payment
    
    return 1;
  };

  

  const WorkflowSteps = ({ contract }) => {
    const currentStep = getWorkflowStep(contract);
    
    const steps = [
      { id: 1, title: 'Vehicle Value', icon: FaCar },
      { id: 2, title: 'Customer Payment', icon: FaMoneyBillWave }
    ];

    return (
      <div className="flex items-center space-x-2 overflow-x-auto">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center flex-shrink-0">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
              step.id <= currentStep 
                ? 'bg-green-500 text-white' 
                : step.id === currentStep + 0.5 || step.id === currentStep + 1
                ? 'bg-yellow-500 text-white'
                : 'bg-gray-300 text-gray-600'
            }`}>
              <step.icon className="w-4 h-4" />
            </div>
            {index < steps.length - 1 && (
              <FaArrowRight className={`mx-2 ${
                step.id < currentStep ? 'text-green-500' : 'text-gray-300'
              }`} />
            )}
          </div>
        ))}
      </div>
    );
  };

  const ContractTableRow = ({ contract }) => {
    const currentStep = getWorkflowStep(contract);
    
    return (
      <tr className="hover:bg-gray-50 border-b border-gray-200">
        {/* Contract Info */}
        <td className="px-3 py-3">
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 text-sm">
              #{contract.contractNumber || contract._id?.slice(-6)}
            </span>
            <span className="text-xs text-gray-500">
              {new Date(contract.createdAt).toLocaleDateString()}
            </span>
          </div>
        </td>

        {/* Customer */}
        <td className="px-3 py-3">
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 text-sm">
              {contract.ownerDetails?.fullName || 'N/A'}
            </span>
            <span className="text-xs text-gray-500">
              {contract.ownerDetails?.phone || 'N/A'}
            </span>
            <span className="text-xs text-gray-400 hidden sm:block">
              {contract.ownerDetails?.email || 'N/A'}
            </span>
          </div>
        </td>

        {/* Vehicle */}
        <td className="px-3 py-3">
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 text-sm">
              {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}
            </span>
            <span className="text-xs text-gray-500 font-mono">
              {contract.vehicleDetails?.plateNumber || 'N/A'}
            </span>
            <span className="text-xs text-gray-400 hidden sm:block">
              {contract.vehicleDetails?.year} • {contract.vehicleDetails?.color}
            </span>
          </div>
        </td>

        {/* Coverage */}
        <td className="px-3 py-3">
          <div className="flex flex-col">
            <span className="font-medium text-gray-900 text-sm capitalize">
              {contract.coverageDetails?.type || contract.policyType || 'Comprehensive'}
            </span>
            <span className="text-xs text-gray-500 capitalize">
              {contract.coverageDetails?.duration || 'N/A'}
            </span>
            <span className="text-xs text-gray-400 capitalize hidden sm:block">
              {contract.coverageDetails?.label || 'N/A'}
            </span>
          </div>
        </td>

        

        {/* Payment Status (show simple Paid / Pending Payment) */}
        <td className="px-3 py-3">
          {String((contract.paymentStatus || contract.status) || '').toLowerCase().includes('paid') ? (
            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Paid</span>
          ) : (
            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">Pending Payment</span>
          )}
        </td>

        {/* Status (map paid -> Active, pending -> In Progress) */}
        <td className="px-3 py-3">
          {(() => {
            const ds = getDisplayStatus(contract);
            return (
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(ds.key)}`}>
                {ds.label}
              </span>
            );
          })()}
        </td>

        {/* Actions - Sticky on mobile */}
        <td className="px-3 py-3 sticky right-0 bg-white">
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setSelectedContract(contract)}
              className="inline-flex items-center px-2 sm:px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
              title="View Details"
            >
              <FaEye className="w-3 h-3 sm:mr-1" />
              <span className="hidden sm:inline">View</span>
            </button>
            
            <button
              onClick={() => {
                api.post('/payment-reminders/create', {
                  contractId: contract._id,
                  paymentDetails: {
                    amount: contract.premiumAmount || contract.coverageDetails?.estimatedValue,
                    notes: `Payment reminder for insurance contract #${contract.contractNumber || contract._id?.slice(-6)}`,
                    paymentType: 'full',
                    allowPartialPayment: true
                  }
                }).then(() => {
                  showNotification('Payment reminder created successfully!', 'success');
                }).catch(error => {
                  console.error('Failed to create payment reminder:', error);
                  const errorMessage = error.response?.data?.message || 'Failed to create payment reminder. Please try again.';
                  showNotification(errorMessage, 'error');
                });
              }}
              className="inline-flex items-center px-2 sm:px-3 py-1.5 bg-purple-600 text-white text-xs font-medium rounded-md hover:bg-purple-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-1"
              title="Create Payment Reminder"
            >
              <FaBell className="w-3 h-3 sm:mr-1" />
              <span className="hidden sm:inline">Remind Payment</span>
            </button>
            
            {/* Workflow-specific actions (inline confirm/adjust removed) */}
            {getWorkflowStep(contract) === 2 && (
              <button
                onClick={() => {
                  const premium = prompt('Enter premium amount (ETB):', contract.premiumAmount || '');
                  if (premium && !isNaN(premium)) {
                    calculatePremium(contract._id, premium);
                  }
                }}
                className="inline-flex items-center px-2 sm:px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-md hover:bg-blue-700 transition-colors duration-200"
                title="Calculate premium"
              >
                <FaMoneyBillWave className="w-3 h-3 sm:mr-1" />
                <span className="hidden sm:inline">Calculate</span>
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  /* VehicleValueModal removed — confirm flow disabled */

  const ContractDetails = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[95vh] overflow-y-auto">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Complete Contract Details</h2>
              <p className="text-gray-600">Contract #{selectedContract?.contractNumber || selectedContract?._id?.slice(-6)}</p>
            </div>
            <button
              onClick={() => setSelectedContract(null)}
              className="text-gray-500 hover:text-gray-700 text-2xl self-end sm:self-auto"
            >
              <FaTimes />
            </button>
          </div>

          {selectedContract && (
            <div className="space-y-8">
              {/* Contract Status & Workflow */}
              <div className="bg-blue-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-900 mb-4">Contract Status & Workflow</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                  <div>
                    <span className="text-sm font-medium text-blue-800">Current Status:</span>
                    {(() => {
                      const ds = getDisplayStatus(selectedContract);
                      return (
                        <p className={`inline-block px-3 py-1 text-sm rounded-full ml-2 ${getStatusColor(ds.key)}`}>
                          {ds.label}
                        </p>
                      );
                    })()}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-blue-800">Created:</span>
                    <p className="text-blue-700">{new Date(selectedContract.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-blue-800">Last Updated:</span>
                    <p className="text-blue-700">{new Date(selectedContract.updatedAt || selectedContract.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div>
                  <span className="text-sm font-medium text-blue-800 block mb-2">Workflow Progress:</span>
                  <WorkflowSteps contract={selectedContract} />
                </div>
              </div>

              {/* Customer Information - Enhanced */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FaEye className="mr-2 text-blue-600" />
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Full Name:</span>
                      <span className="col-span-2 text-sm text-gray-900 font-medium">{selectedContract.ownerDetails?.fullName || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Phone:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.ownerDetails?.phone || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Email:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.ownerDetails?.email || 'N/A'}</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">License Number:</span>
                      <span className="col-span-2 text-sm text-gray-900 font-mono bg-gray-100 px-2 py-1 rounded">{selectedContract.ownerDetails?.licenseNumber || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Address:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.ownerDetails?.address || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Vehicle Information - Comprehensive */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FaCar className="mr-2 text-green-600" />
                  Vehicle Information
                </h3>
                
                {/* Basic Vehicle Info */}
                <div className="mb-6">
                  <h4 className="text-md font-medium text-gray-800 mb-3">Basic Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Make:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-medium">{selectedContract.vehicleDetails?.make || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Model:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-medium">{selectedContract.vehicleDetails?.model || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Model Year:</span>
                        <span className="col-span-2 text-sm text-gray-900">{selectedContract.vehicleDetails?.year || 'N/A'}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Manufacturer Year:</span>
                        <span className="col-span-2 text-sm text-gray-900">{selectedContract.vehicleDetails?.manufacturerYear || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Purchase Year:</span>
                        <span className="col-span-2 text-sm text-gray-900">{selectedContract.vehicleDetails?.purchaseYear || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Vehicle Age:</span>
                        <span className="col-span-2 text-sm text-gray-900">
                          {selectedContract.vehicleDetails?.manufacturerYear 
                            ? `${new Date().getFullYear() - parseInt(selectedContract.vehicleDetails.manufacturerYear)} years`
                            : selectedContract.vehicleDetails?.year
                            ? `${new Date().getFullYear() - parseInt(selectedContract.vehicleDetails.year)} years`
                            : 'N/A'}
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Body Type:</span>
                        <span className="col-span-2 text-sm text-gray-900 capitalize">{selectedContract.vehicleDetails?.bodyType || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Color:</span>
                        <span className="col-span-2 text-sm text-gray-900">{selectedContract.vehicleDetails?.color || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Horse Power:</span>
                        <span className="col-span-2 text-sm text-gray-900">{selectedContract.vehicleDetails?.horsePower ? `${selectedContract.vehicleDetails.horsePower} HP` : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vehicle Identification Numbers */}
                <div className="mb-6 pt-4 border-t border-gray-200">
                  <h4 className="text-md font-medium text-gray-800 mb-3">Identification Numbers</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Plate Number:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-mono bg-blue-50 px-2 py-1 rounded border">{selectedContract.vehicleDetails?.plateNumber || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">VIN:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded text-xs">{selectedContract.vehicleDetails?.vin || 'N/A'}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Chassis Number:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded text-xs">{selectedContract.vehicleDetails?.chassisNumber || 'N/A'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <span className="text-sm font-medium text-gray-600">Engine Number:</span>
                        <span className="col-span-2 text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded text-xs">{selectedContract.vehicleDetails?.engineNumber || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Vehicle Photo */}
                {selectedContract.vehicleDetails?.vehiclePhoto && (
                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-md font-medium text-gray-800 mb-3">Vehicle Photo</h4>
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <img
                          src={selectedContract.vehicleDetails.vehiclePhoto}
                          alt="Vehicle"
                          className="w-32 h-24 object-cover rounded border shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                          onClick={() => {
                            // Open image in inline modal for full view
                            setDocModalUrl(selectedContract.vehicleDetails.vehiclePhoto);
                            setShowDocModal(true);
                          }}
                        />
                        <div className="hidden w-32 h-24 bg-gray-100 rounded border flex items-center justify-center">
                          <div className="text-center">
                            <FaCar className="mx-auto text-gray-400 text-xl mb-1" />
                            <span className="text-gray-500 text-xs">Photo unavailable</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-sm text-gray-600">
                        <p className="font-medium">Vehicle Photo</p>
                        <p className="text-gray-500">Click to view full size</p>
                        <button
                          onClick={() => { setDocModalUrl(selectedContract.vehicleDetails.vehiclePhoto); setShowDocModal(true); }}
                          className="mt-1 text-blue-600 hover:text-blue-800 underline text-xs"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Documents Section */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FaFileContract className="mr-2 text-purple-600" />
                  Uploaded Documents
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 border border-gray-200 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Purchase Receipt</h4>
                    {selectedContract.documents?.purchaseReceipt ? (
                      (() => {
                        const doc = selectedContract.documents.purchaseReceipt;
                        const url = resolveDocUrl(doc);
                        const isImage = url && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url);
                        return (
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <FaFileContract className="text-green-600" />
                              <span className="text-sm text-green-700">Uploaded</span>
                            </div>
                            {isImage && url && (
                              <img
                                src={url}
                                alt="purchase"
                                className="w-48 h-28 md:w-40 md:h-24 lg:w-56 lg:h-32 object-cover rounded border cursor-pointer"
                                onError={(e)=>{e.target.style.display='none'}}
                                onClick={() => { setDocModalUrl(url); setShowDocModal(true); }}
                              />
                            )}
                            <button
                              onClick={() => {
                                if (url) { setDocModalUrl(url); setShowDocModal(true); } else { alert('File not available'); }
                              }}
                              className="text-blue-600 hover:text-blue-800 text-sm underline"
                            >
                              View
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex items-center space-x-2">
                        <FaTimes className="text-red-500" />
                        <span className="text-sm text-red-600">Not uploaded</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-4 border border-gray-200 rounded-lg">
                    <h4 className="font-medium text-gray-900 mb-2">Ownership Certificate(lebry)</h4>
                    {selectedContract.documents?.ownershipCertificate ? (
                      (() => {
                        const doc = selectedContract.documents.ownershipCertificate;
                        const url = resolveDocUrl(doc);
                        const isImage = url && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url);
                        return (
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <FaFileContract className="text-green-600" />
                              <span className="text-sm text-green-700">Uploaded</span>
                            </div>
                            {isImage && url && (
                              <img
                                src={url}
                                alt="ownership"
                                className="w-48 h-28 md:w-40 md:h-24 lg:w-56 lg:h-32 object-cover rounded border cursor-pointer"
                                onError={(e)=>{e.target.style.display='none'}}
                                onClick={() => { setDocModalUrl(url); setShowDocModal(true); }}
                              />
                            )}
                            <button
                              onClick={() => {
                                if (url) { setDocModalUrl(url); setShowDocModal(true); } else { alert('File not available'); }
                              }}
                              className="text-blue-600 hover:text-blue-800 text-sm underline"
                            >
                              View
                            </button>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="flex items-center space-x-2">
                        <FaTimes className="text-red-500" />
                        <span className="text-sm text-red-600">Not uploaded</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Sales Invoice removed per request */}
                </div>
              </div>

              

              {/* Coverage & Premium Details - Enhanced */}
              <div className="bg-green-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-green-900 mb-4 flex items-center">
                  <FaMoneyBillWave className="mr-2 text-green-600" />
                  Coverage & Premium Details
                </h3>
                
                {/* Coverage Information */}
                <div className="mb-6">
                  <h4 className="text-md font-medium text-green-800 mb-3">Coverage Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div>
                      <span className="text-sm font-medium text-green-800">Coverage Type:</span>
                      <p className="text-green-700 font-medium capitalize">{selectedContract.coverageDetails?.type || selectedContract.policyType || 'Comprehensive'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Duration:</span>
                      <p className="text-green-700 font-medium capitalize">{selectedContract.coverageDetails?.duration || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Coverage Label:</span>
                      <p className="text-green-700 font-medium capitalize">{selectedContract.coverageDetails?.label || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Estimated Value:</span>
                      <p className="text-lg font-bold text-green-600">
                        {selectedContract.coverageDetails?.estimatedValue ? formatCurrency(selectedContract.coverageDetails.estimatedValue) : 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Premium Amount:</span>
                      <p className="text-xl font-bold text-green-600">
                        {selectedContract.premiumAmount ? formatCurrency(selectedContract.premiumAmount) : 'Not calculated'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Policy Dates */}
                <div className="mb-6 pt-4 border-t border-green-200">
                  <h4 className="text-md font-medium text-green-800 mb-3">Policy Period</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <span className="text-sm font-medium text-green-800">Start Date:</span>
                      <p className="text-green-700 font-medium">{selectedContract.coverageDetails?.startDate || selectedContract.startDate ? new Date(selectedContract.coverageDetails?.startDate || selectedContract.startDate).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">End Date:</span>
                      <p className="text-green-700 font-medium">{selectedContract.coverageDetails?.endDate || selectedContract.endDate ? new Date(selectedContract.coverageDetails?.endDate || selectedContract.endDate).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Policy Duration:</span>
                      <p className="text-green-700 font-medium">
                        {selectedContract.coverageDetails?.startDate && selectedContract.coverageDetails?.endDate 
                          ? `${Math.ceil((new Date(selectedContract.coverageDetails.endDate) - new Date(selectedContract.coverageDetails.startDate)) / (1000 * 60 * 60 * 24))} days`
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-green-800">Payment Status:</span>
                      {(() => {
                        const isPaid = String(selectedContract.paymentStatus || selectedContract.status || '').toLowerCase().includes('paid');
                        return (
                          <p className={`font-medium ${isPaid ? 'text-green-600' : 'text-yellow-700'}`}>
                            {isPaid ? 'Paid' : 'Pending Payment'}
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                
              </div>

              {/* Policy & Terms Information - Enhanced */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <FaFileContract className="mr-2 text-blue-600" />
                    Policy Information
                  </h3>
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Policy ID:</span>
                      <span className="col-span-2 text-sm text-gray-900 font-mono bg-blue-50 px-2 py-1 rounded">{selectedContract.policyId || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Policy Number:</span>
                      <span className="col-span-2 text-sm text-gray-900 font-mono bg-blue-50 px-2 py-1 rounded">{selectedContract.policyNumber || selectedContract.contractNumber || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Policy Type:</span>
                      <span className="col-span-2 text-sm text-gray-900 capitalize">{selectedContract.policyType || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Contract Status:</span>
                      {(() => {
                        const ds = getDisplayStatus(selectedContract);
                        return (
                          <span className={`col-span-2 text-sm px-2 py-1 rounded ${getStatusColor(ds.key)}`}>
                            {ds.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <FaCheck className="mr-2 text-green-600" />
                    Terms & Conditions
                  </h3>
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Payment Method:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.terms?.paymentMethod || 'N/A'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Auto Renewal:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.terms?.autoRenewal ? 'Yes' : 'No'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Special Conditions:</span>
                      <span className="col-span-2 text-sm text-gray-900">{selectedContract.terms?.specialConditions || 'None'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-sm font-medium text-gray-600">Created Date:</span>
                      <span className="col-span-2 text-sm text-gray-900">{new Date(selectedContract.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Premium Calculation Details */}
              {selectedContract.premiumBreakdown && (
                <div className="bg-yellow-50 p-6 rounded-lg">
                  <h3 className="text-lg font-semibold text-yellow-900 mb-4">Premium Calculation Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <span className="text-sm font-medium text-yellow-800">Calculated By:</span>
                      <p className="text-yellow-700">{selectedContract.calculatedBy || 'System'}</p>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-yellow-800">Calculation Date:</span>
                      <p className="text-yellow-700">{selectedContract.premiumCalculatedAt ? new Date(selectedContract.premiumCalculatedAt).toLocaleDateString() : 'N/A'}</p>
                    </div>
                  </div>
                  {typeof selectedContract.premiumBreakdown === 'string' && (
                    <div className="mt-4">
                      <span className="text-sm font-medium text-yellow-800 block mb-2">Calculation Notes:</span>
                      <div className="bg-white p-3 rounded border text-sm text-gray-700">
                        {selectedContract.premiumBreakdown}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Additional Coverage */}
              {selectedContract.additionalCoverage && Array.isArray(selectedContract.additionalCoverage) && selectedContract.additionalCoverage.length > 0 && (
                <div className="bg-purple-50 p-6 rounded-lg">
                  <h3 className="text-lg font-semibold text-purple-900 mb-4">Additional Coverage</h3>
                  <div className="space-y-2">
                    {selectedContract.additionalCoverage.map((coverage, index) => (
                      <div key={index} className="bg-white p-3 rounded border">
                        <p className="text-sm text-gray-900">{JSON.stringify(coverage)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-between items-center pt-6 border-t border-gray-200">
                <div className="text-sm text-gray-500">
                  Contract ID: {selectedContract._id}
                </div>
                <div className="flex flex-wrap gap-2 sm:gap-3">
                  {getWorkflowStep(selectedContract) === 1 && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedContract(selectedContract);
                        }}
                        className="px-3 sm:px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                      >
                        <FaCheck className="inline mr-1 sm:mr-2" />
                        <span className="hidden sm:inline">Confirm Vehicle Value</span>
                        <span className="sm:hidden">Confirm</span>
                      </button>
                      {/* Adjust Vehicle Value action removed */}
                    </>
                  )}
                  
                  {getWorkflowStep(selectedContract) === 2 && (
                    <button
                      onClick={() => {
                        api.post(`/staff/contracts/${selectedContract._id}/notify-customer`, {
                          type: 'payment_reminder',
                          message: `Reminder: Your insurance premium is ready for payment. Please complete payment to activate your policy.`
                        }).then(() => {
                          showNotification('Payment reminder sent to customer', 'success');
                        });
                      }}
                      className="px-3 sm:px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 text-sm"
                    >
                      <FaBell className="inline mr-1 sm:mr-2" />
                      <span className="hidden sm:inline">Send Payment Reminder</span>
                      <span className="sm:hidden">Remind</span>
                    </button>
                  )}
                  
                  <button
                    onClick={() => setSelectedContract(null)}
                    className="px-3 sm:px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm mb-8 p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Contract Workflow Management</h1>
          <p className="text-gray-600 text-lg">
            Manage insurance contracts through the simplified workflow: Vehicle Value Review → Customer Payment (Auto-Approved)
          </p>
        </div>

        {/* Workflow Summary - Enhanced Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <div 
            onClick={() => handleSummaryClick(1)} 
            className="bg-gradient-to-r from-orange-50 to-orange-100 p-6 rounded-xl border border-orange-200 shadow-sm hover:shadow-lg transition-all cursor-pointer group"
          >
            <div className="flex items-center">
              <div className="p-3 bg-orange-600 rounded-lg group-hover:bg-orange-700 transition-colors">
                <FaCar className="text-white text-xl" />
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-orange-800">Vehicle Value Review</p>
                <p className="text-3xl font-bold text-orange-900 mt-1">
                  {Array.isArray(contracts) ? contracts.filter(c => !c.vehicleValueConfirmation || c.vehicleValueConfirmation.status === 'pending_staff_review').length : 0}
                </p>
                <p className="text-xs text-orange-600 mt-1">Contracts awaiting review</p>
              </div>
            </div>
          </div>

          <div 
            onClick={() => handleSummaryClick(2)} 
            className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200 shadow-sm hover:shadow-lg transition-all cursor-pointer group"
          >
            <div className="flex items-center">
              <div className="p-3 bg-blue-600 rounded-lg group-hover:bg-blue-700 transition-colors">
                <FaMoneyBillWave className="text-white text-xl" />
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-blue-800">Awaiting Payment</p>
                <p className="text-3xl font-bold text-blue-900 mt-1">
                  {Array.isArray(contracts) ? contracts.filter(c => c.vehicleValueConfirmation?.status === 'customer_confirmed' && c.paymentStatus === 'unpaid').length : 0}
                </p>
                <p className="text-xs text-blue-600 mt-1">Contracts pending payment</p>
              </div>
            </div>
          </div>
        </div>

        {/* Contracts List */}
        <div ref={contractsListRef} className="bg-white rounded-lg shadow-sm relative z-10">
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col space-y-4 lg:flex-row lg:justify-between lg:items-center lg:space-y-0 gap-4">
              <h2 className="text-lg font-semibold text-gray-900">Contract Management</h2>
              
              {/* Advanced Filters - Responsive */}
              <div className="flex flex-col space-y-3 sm:flex-row sm:space-y-0 sm:space-x-3 lg:flex-wrap xl:flex-nowrap relative z-20">
                {/* Search */}
                <div className="relative flex-shrink-0">
                  <input
                    type="text"
                    placeholder="Search contracts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
                  />
                  <FaEye className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                </div>
                
                {/* Filter Row */}
                <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
                  {/* Status Filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 relative z-30 bg-white text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="draft">Draft</option>
                    <option value="pending_payment">Pending Payment</option>
                    <option value="paid">Paid</option>
                    <option value="verified">Verified</option>
                    <option value="approved">Approved</option>
                    <option value="active">Active</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  
                  {/* Workflow Step Filter */}
                  <select
                    value={workflowStepFilter}
                    onChange={(e) => setWorkflowStepFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 relative z-30 bg-white text-sm"
                  >
                    <option value="all">All Steps</option>
                    <option value="1">Vehicle Value Review</option>
                    <option value="2">Awaiting Payment</option>
                  </select>
                  
                  {/* Date Filter */}
                  <select
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 relative z-30 bg-white text-sm"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today</option>
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                  </select>
                </div>
                
                {/* Sort and Actions Row */}
                <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
                  {/* Sort Options */}
                  <div className="flex space-x-2 relative z-30">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white text-sm"
                    >
                      <option value="createdAt">Sort by Date</option>
                      <option value="customerName">Sort by Customer</option>
                      <option value="vehicleMake">Sort by Vehicle</option>
                      <option value="status">Sort by Status</option>
                    </select>
                    
                    <button
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                      className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 text-sm"
                      title={`Sort ${sortOrder === 'asc' ? 'Descending' : 'Ascending'}`}
                    >
                      {sortOrder === 'asc' ? '↑' : '↓'}
                    </button>
                  </div>
                  
                  <button
                    onClick={loadContracts}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center text-sm"
                  >
                    {loading ? 'Loading...' : 'Refresh'}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Filter Summary */}
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-gray-600">
              <span>Showing {filteredContracts.length} of {Array.isArray(contracts) ? contracts.length : 0} contracts</span>
              {searchTerm && <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">Search: "{searchTerm}"</span>}
              {statusFilter !== 'all' && <span className="bg-green-100 text-green-800 px-2 py-1 rounded">Status: {statusFilter}</span>}
              {workflowStepFilter !== 'all' && <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded">Step: {workflowStepFilter}</span>}
              {dateFilter !== 'all' && <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">Date: {dateFilter}</span>}
              {(searchTerm || statusFilter !== 'all' || workflowStepFilter !== 'all' || dateFilter !== 'all') && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setWorkflowStepFilter('all');
                    setDateFilter('all');
                  }}
                  className="text-red-600 hover:text-red-800 underline"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
          
          <div className="p-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-2">Loading contracts...</p>
              </div>
            ) : filteredContracts.length === 0 ? (
              <div className="text-center py-16">
                <div className="max-w-md mx-auto">
                  <FaFileContract className="mx-auto h-16 w-16 text-gray-400 mb-6" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Contracts Found</h3>
                  <p className="text-gray-600 mb-6">
                    {!Array.isArray(contracts) || contracts.length === 0 ? 
                      'There are currently no contracts in the system.' : 
                      'No contracts match your current filters.'}
                  </p>
                  
                  {(!Array.isArray(contracts) || contracts.length === 0) && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <h4 className="text-sm font-medium text-blue-900 mb-2">Possible Reasons:</h4>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>• No insurance contracts have been created yet</li>
                        <li>• You may not have staff permissions</li>
                        <li>• There might be a connection issue</li>
                      </ul>
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                      onClick={loadContracts}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                    >
                      <FaSync className="mr-2" />
                      Refresh
                    </button>
                    {Array.isArray(contracts) && contracts.length > 0 && filteredContracts.length === 0 && (
                      <button
                        onClick={() => {
                          setSearchTerm('');
                          setStatusFilter('all');
                          setWorkflowStepFilter('all');
                          setDateFilter('all');
                        }}
                        className="inline-flex items-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto relative z-5 -mx-6 px-6 sm:mx-0 sm:px-0">
                <div className="inline-block min-w-full align-middle">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                          Contract
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[180px]">
                          Customer
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[160px]">
                          Vehicle
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[140px]">
                          Coverage
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                          Payment
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[100px]">
                          Status
                        </th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px] sticky right-0 bg-gray-50">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {Array.isArray(filteredContracts) ? filteredContracts.map(contract => (
                        <ContractTableRow key={contract._id} contract={contract} />
                      )) : null}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile: compact contract cards for small screens */}
        <div className="lg:hidden mt-6 space-y-4">
          {Array.isArray(filteredContracts) ? filteredContracts.map(contract => (
            <div key={contract._id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900 truncate">{contract.ownerDetails?.fullName || 'N/A'}</h4>
                    {(() => {
                      const ds = getDisplayStatus(contract);
                      return (
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(ds.key)}`}>{ds.label}</span>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 truncate">{contract.vehicleDetails?.make} {contract.vehicleDetails?.model} • {contract.vehicleDetails?.plateNumber || 'No Plate'}</p>
                  <p className="text-sm text-blue-600 font-semibold mt-2">{contract.coverageDetails?.estimatedValue ? formatCurrency(contract.coverageDetails.estimatedValue) : 'Vehicle Value'}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button onClick={() => { setSelectedContract(contract); }} className="flex-1 inline-flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-md text-xs">View</button>
                <button onClick={() => {
                  api.post('/payment-reminders/create', { contractId: contract._id }).then(() => showNotification('Reminder created', 'success')).catch(() => showNotification('Failed to create reminder', 'error'))
                }} className="inline-flex items-center justify-center px-3 py-2 bg-purple-600 text-white rounded-md text-xs">Reminder</button>
                {getWorkflowStep(contract) === 1 && (
                  <>
                    <button 
                      onClick={() => confirmVehicleValue(contract._id, 'Vehicle value confirmed by staff')} 
                      className="inline-flex items-center justify-center px-3 py-2 bg-green-600 text-white rounded-md text-xs hover:bg-green-700"
                      title="Confirm vehicle value as estimated"
                    >
                      <FaCheck className="mr-1" />
                      Confirm
                    </button>
                    <button 
                      onClick={() => {
                        const adjustedValue = prompt('Enter adjusted vehicle value:', contract.coverageDetails?.estimatedValue || '');
                        if (adjustedValue && !isNaN(adjustedValue)) {
                          const notes = prompt('Enter adjustment notes (optional):') || 'Value adjusted by staff';
                          adjustVehicleValue(contract._id, adjustedValue, notes);
                        }
                      }} 
                      className="inline-flex items-center justify-center px-3 py-2 bg-orange-600 text-white rounded-md text-xs hover:bg-orange-700"
                      title="Adjust vehicle value"
                    >
                      <FaEdit className="mr-1" />
                      Adjust
                    </button>
                  </>
                )}
                {getWorkflowStep(contract) === 2 && (
                  <button 
                    onClick={() => {
                      const premium = prompt('Enter premium amount (ETB):', contract.premiumAmount || '');
                      if (premium && !isNaN(premium)) {
                        calculatePremium(contract._id, premium);
                      }
                    }} 
                    className="inline-flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-md text-xs hover:bg-blue-700"
                    title="Calculate premium"
                  >
                    <FaMoneyBillWave className="mr-1" />
                    Calculate
                  </button>
                )}
              </div>
            </div>
          )) : null}
        </div>
      </div>

      {/* Modals */}
      {selectedContract && <ContractDetails />}

      {/* Document Viewer Modal (inline preview) */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-60" onClick={() => { setShowDocModal(false); setDocModalUrl(null); }} />
          <div className="relative z-10 max-w-[90vw] max-h-[90vh] p-4">
            <div className="bg-white rounded-lg overflow-hidden shadow-xl">
              <div className="flex justify-end p-2">
                <button
                  onClick={() => { setShowDocModal(false); setDocModalUrl(null); }}
                  className="text-gray-700 hover:text-gray-900 px-3 py-1"
                >
                  Close
                </button>
              </div>
              <div className="p-4">
                {docModalUrl && /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(docModalUrl) ? (
                  <img src={docModalUrl} alt="document" className="max-w-full max-h-[80vh] object-contain mx-auto" />
                ) : (
                  <iframe src={docModalUrl} title="document-viewer" className="w-full h-[80vh]" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {notification.show && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <div className="flex items-center">
            {notification.type === 'success' && <FaCheck className="mr-2" />}
            {notification.type === 'error' && <FaTimes className="mr-2" />}
            {notification.type === 'info' && <FaBell className="mr-2" />}
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Confirm Action</h3>
              <p className="text-gray-600 mb-6">{confirmDialog.message}</p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={hideConfirmDialog}
                  className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmDialog.onConfirm();
                    hideConfirmDialog();
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Dialog */}
      {promptDialog.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Input Required</h3>
              <p className="text-gray-600 mb-4">{promptDialog.message}</p>
              <input
                type="text"
                value={promptDialog.value}
                onChange={(e) => setPromptDialog(prev => ({ ...prev, value: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 mb-6"
                placeholder="Enter your response..."
                autoFocus
              />
              <div className="flex justify-end space-x-3">
                <button
                  onClick={hidePromptDialog}
                  className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    promptDialog.onConfirm(promptDialog.value);
                    hidePromptDialog();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractWorkflow;
