import React, { useState, useEffect } from 'react';
import { 
  FaBell, 
  FaCalendarAlt, 
  FaExclamationTriangle, 
  FaCheckCircle, 
  FaTimesCircle,
  FaPlay,
  FaStop,
  FaEye,
  FaHistory,
  FaChartLine
} from 'react-icons/fa';

/**
 * Contract Renewal Manager Component
 * Allows staff to manually initiate renewal reminders and monitor automatic workflow
 */
const ContractRenewalManager = () => {
  const [contracts, setContracts] = useState([]);
  const [selectedContract, setSelectedContract] = useState(null);
  const [renewalStatus, setRenewalStatus] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('approaching');

  // Fetch contracts approaching expiry
  const fetchApproachingContracts = async (days = 30) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/contracts/renewal/approaching-expiry?days=${days}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setContracts(data.data.contracts);
      } else {
        throw new Error('Failed to fetch contracts');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch renewal statistics
  const fetchStatistics = async () => {
    try {
      const response = await fetch('/api/contracts/renewal/statistics', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStatistics(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
    }
  };

  // Manually initiate renewal reminder
  const initiateRenewalReminder = async (contractId, reminderSettings = {}) => {
    try {
      setLoading(true);
      
      // Show contract duration info before activation
      const contract = contracts.find(c => c._id === contractId);
      if (contract) {
        const startDate = new Date(contract.startDate);
        const endDate = new Date(contract.endDate);
        const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
        
        let contractType = '';
        let suggestedSettings = {};
        
        if (durationDays <= 90) {
          contractType = 'Short-term (≤3 months)';
          suggestedSettings = { daysBeforeExpiry: 7, reminderFrequency: 2, maxReminders: 3 };
        } else if (durationDays <= 180) {
          contractType = '6-month contract';
          suggestedSettings = { daysBeforeExpiry: 14, reminderFrequency: 3, maxReminders: 4 };
        } else if (durationDays <= 365) {
          contractType = 'Annual contract';
          suggestedSettings = { daysBeforeExpiry: 30, reminderFrequency: 7, maxReminders: 5 };
        } else {
          contractType = 'Long-term (>1 year)';
          suggestedSettings = { daysBeforeExpiry: 60, reminderFrequency: 14, maxReminders: 6 };
        }
        
        const confirmMessage = `
Contract: ${contract.contractNumber}
Type: ${contractType}
Duration: ${Math.round(durationDays / 30)} months

Automatic reminder settings will be:
• Start reminders: ${suggestedSettings.daysBeforeExpiry} days before expiry
• Frequency: Every ${suggestedSettings.reminderFrequency} days
• Maximum reminders: ${suggestedSettings.maxReminders}

This will activate the automatic reminder workflow. Continue?`;
        
        if (!confirm(confirmMessage)) {
          setLoading(false);
          return;
        }
      }
      
      const response = await fetch(`/api/contracts/${contractId}/renewal/initiate-reminder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ reminderSettings })
      });

      const data = await response.json();
      
      if (response.ok) {
        alert('Renewal reminder workflow activated successfully!');
        fetchApproachingContracts();
        if (selectedContract?._id === contractId) {
          fetchRenewalStatus(contractId);
        }
      } else {
        throw new Error(data.message || 'Failed to initiate renewal reminder');
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch renewal status for a contract
  const fetchRenewalStatus = async (contractId) => {
    try {
      const response = await fetch(`/api/contracts/${contractId}/renewal/status`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setRenewalStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch renewal status:', error);
    }
  };

  // Fetch audit logs for a contract
  const fetchAuditLogs = async (contractId) => {
    try {
      const response = await fetch(`/api/contracts/${contractId}/renewal/audit-logs`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAuditLogs(data.data.auditLogs);
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    }
  };

  // Stop automatic reminders
  const stopAutomaticReminders = async (contractId, reason) => {
    try {
      const response = await fetch(`/api/contracts/${contractId}/renewal/stop-reminders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ reason })
      });

      if (response.ok) {
        alert('Automatic reminders stopped successfully');
        fetchRenewalStatus(contractId);
      } else {
        const data = await response.json();
        throw new Error(data.message);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const getContractDurationInfo = (contract) => {
    if (!contract.startDate || !contract.endDate) return 'Unknown duration';
    
    const startDate = new Date(contract.startDate);
    const endDate = new Date(contract.endDate);
    const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const durationMonths = Math.round(durationDays / 30);
    
    if (durationDays <= 90) {
      return `${durationMonths} month(s) - Short Term`;
    } else if (durationDays <= 180) {
      return `${durationMonths} months - Semi-Annual`;
    } else if (durationDays <= 365) {
      return `${durationMonths} months - Annual`;
    } else {
      return `${Math.round(durationDays / 365)} year(s) - Long Term`;
    }
  };

  const getReminderSettingsForDuration = (contract) => {
    if (!contract.startDate || !contract.endDate) return null;
    
    const startDate = new Date(contract.startDate);
    const endDate = new Date(contract.endDate);
    const durationDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    if (durationDays <= 90) {
      return { daysBeforeExpiry: 7, reminderFrequency: 2, maxReminders: 3, gracePeriodDays: 7 };
    } else if (durationDays <= 180) {
      return { daysBeforeExpiry: 14, reminderFrequency: 3, maxReminders: 4, gracePeriodDays: 14 };
    } else if (durationDays <= 365) {
      return { daysBeforeExpiry: 30, reminderFrequency: 7, maxReminders: 5, gracePeriodDays: 30 };
    } else {
      return { daysBeforeExpiry: 60, reminderFrequency: 14, maxReminders: 6, gracePeriodDays: 45 };
    }
  };

  useEffect(() => {
    fetchApproachingContracts();
    fetchStatistics();
  }, []);

  const getUrgencyColor = (daysUntilExpiry) => {
    if (daysUntilExpiry <= 7) return 'text-red-600 bg-red-50';
    if (daysUntilExpiry <= 14) return 'text-yellow-600 bg-yellow-50';
    return 'text-blue-600 bg-blue-50';
  };

  const getStatusColor = (status) => {
    const colors = {
      'active': 'text-green-600 bg-green-50',
      'approaching_expiry': 'text-yellow-600 bg-yellow-50',
      'reminder_activated': 'text-blue-600 bg-blue-50',
      'auto_reminder_active': 'text-purple-600 bg-purple-50',
      'grace_period': 'text-orange-600 bg-orange-50',
      'expired': 'text-red-600 bg-red-50',
      'renewed': 'text-green-600 bg-green-50'
    };
    return colors[status] || 'text-gray-600 bg-gray-50';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Contract Renewal Management
          </h1>
          <p className="text-gray-600">
            Manage contract renewals and automatic reminder workflows
          </p>
        </div>

        {/* Statistics Cards */}
        {statistics && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <FaCalendarAlt className="text-blue-500 text-2xl mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Approaching Expiry</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statistics.renewalStats.approachingExpiry}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <FaBell className="text-purple-500 text-2xl mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Active Reminders</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statistics.renewalStats.activeReminders}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <FaChartLine className="text-green-500 text-2xl mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Success Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {statistics.deliveryStats.length > 0 
                      ? `${Math.round(statistics.deliveryStats[0]?.emailSuccessRate || 0)}%`
                      : 'N/A'
                    }
                  </p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <FaExclamationTriangle className="text-red-500 text-2xl mr-3" />
                <div>
                  <p className="text-sm text-gray-600">Urgent (≤7 days)</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {contracts.filter(c => c.daysUntilExpiry <= 7).length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contracts List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Contracts Approaching Expiry
                </h2>
              </div>
              
              <div className="p-6">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading contracts...</p>
                  </div>
                ) : contracts.length === 0 ? (
                  <div className="text-center py-8">
                    <FaCheckCircle className="text-green-500 text-4xl mx-auto mb-4" />
                    <p className="text-gray-600">No contracts approaching expiry</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {contracts.map((contract) => (
                      <div
                        key={contract._id}
                        className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                          selectedContract?._id === contract._id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => {
                          setSelectedContract(contract);
                          fetchRenewalStatus(contract._id);
                          fetchAuditLogs(contract._id);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <h3 className="font-semibold text-gray-900">
                                {contract.contractNumber}
                              </h3>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyColor(contract.daysUntilExpiry)}`}>
                                {contract.daysUntilExpiry} days left
                              </span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(contract.renewalWorkflow?.renewalStatus)}`}>
                                {contract.renewalWorkflow?.renewalStatus || 'active'}
                              </span>
                            </div>
                            
                            <div className="mt-2 text-sm text-gray-600">
                              <p><strong>Customer:</strong> {contract.customerId.fullName}</p>
                              <p><strong>Vehicle:</strong> {contract.vehicleDetails?.make} {contract.vehicleDetails?.model}</p>
                              <p><strong>Duration:</strong> {getContractDurationInfo(contract)}</p>
                              <p><strong>End Date:</strong> {new Date(contract.endDate).toLocaleDateString()}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            {contract.renewalWorkflow?.reminderActivated ? (
                              <div className="flex items-center space-x-2">
                                {contract.renewalWorkflow.autoReminderActive ? (
                                  <span className="flex items-center text-green-600 text-sm">
                                    <FaPlay className="mr-1" />
                                    Auto Active
                                  </span>
                                ) : (
                                  <span className="flex items-center text-gray-600 text-sm">
                                    <FaStop className="mr-1" />
                                    Stopped
                                  </span>
                                )}
                              </div>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  initiateRenewalReminder(contract._id);
                                }}
                                className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors"
                                disabled={loading}
                              >
                                <FaBell className="mr-1 inline" />
                                Activate Reminders
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Contract Details Panel */}
          <div className="space-y-6">
            {selectedContract ? (
              <>
                {/* Contract Info */}
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Contract Details
                  </h3>
                  
                  <div className="space-y-3 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Contract:</span>
                      <span className="ml-2 text-gray-900">{selectedContract.contractNumber}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Customer:</span>
                      <span className="ml-2 text-gray-900">{selectedContract.customerId.fullName}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Duration:</span>
                      <span className="ml-2 text-gray-900">{getContractDurationInfo(selectedContract)}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">End Date:</span>
                      <span className="ml-2 text-gray-900">
                        {new Date(selectedContract.endDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Days Left:</span>
                      <span className={`ml-2 font-medium ${
                        selectedContract.daysUntilExpiry <= 7 ? 'text-red-600' :
                        selectedContract.daysUntilExpiry <= 14 ? 'text-yellow-600' : 'text-blue-600'
                      }`}>
                        {selectedContract.daysUntilExpiry}
                      </span>
                    </div>
                  </div>
                  
                  {/* Reminder Settings Preview */}
                  {!selectedContract.renewalWorkflow?.reminderActivated && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="text-sm font-medium text-blue-900 mb-2">
                        📋 Automatic Reminder Settings
                      </h4>
                      {(() => {
                        const settings = getReminderSettingsForDuration(selectedContract);
                        return settings ? (
                          <div className="text-xs text-blue-800 space-y-1">
                            <p>• Start: {settings.daysBeforeExpiry} days before expiry</p>
                            <p>• Frequency: Every {settings.reminderFrequency} days</p>
                            <p>• Max reminders: {settings.maxReminders}</p>
                            <p>• Grace period: {settings.gracePeriodDays} days</p>
                          </div>
                        ) : (
                          <p className="text-xs text-blue-800">Settings will be calculated automatically</p>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Renewal Status */}
                {renewalStatus && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">
                        Renewal Status
                      </h3>
                      {renewalStatus.renewalMetrics.autoRemindersActive && (
                        <button
                          onClick={() => {
                            const reason = prompt('Reason for stopping reminders:');
                            if (reason) {
                              stopAutomaticReminders(selectedContract._id, reason);
                            }
                          }}
                          className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors"
                        >
                          <FaStop className="mr-1 inline" />
                          Stop Reminders
                        </button>
                      )}
                    </div>
                    
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Status:</span>
                        <span className={`ml-2 px-2 py-1 rounded text-xs ${getStatusColor(renewalStatus.contract.renewalWorkflow?.renewalStatus)}`}>
                          {renewalStatus.contract.renewalWorkflow?.renewalStatus || 'active'}
                        </span>
                      </div>
                      
                      {renewalStatus.contract.renewalWorkflow?.reminderActivated && (
                        <>
                          <div>
                            <span className="font-medium text-gray-700">Activated By:</span>
                            <span className="ml-2 text-gray-900">
                              {renewalStatus.contract.renewalWorkflow.reminderActivatedBy?.fullName || 'Unknown'}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium text-gray-700">Activated On:</span>
                            <span className="ml-2 text-gray-900">
                              {new Date(renewalStatus.contract.renewalWorkflow.reminderActivatedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium text-gray-700">Reminders Sent:</span>
                            <span className="ml-2 text-gray-900">
                              {renewalStatus.renewalMetrics.remindersSent} / {renewalStatus.renewalMetrics.maxReminders}
                            </span>
                          </div>
                          
                          {/* Active Reminder Settings */}
                          {renewalStatus.contract.renewalWorkflow?.reminderSettings && (
                            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                              <h4 className="text-sm font-medium text-green-900 mb-2">
                                ⚙️ Active Reminder Settings
                              </h4>
                              <div className="text-xs text-green-800 space-y-1">
                                <p>• Contract Type: {renewalStatus.contract.renewalWorkflow.reminderSettings.contractType || 'Unknown'}</p>
                                <p>• Frequency: Every {renewalStatus.contract.renewalWorkflow.reminderSettings.reminderFrequency} days</p>
                                <p>• Grace Period: {renewalStatus.contract.renewalWorkflow.reminderSettings.gracePeriodDays} days</p>
                                <p>• Last Reminder: {renewalStatus.contract.renewalWorkflow.reminderSettings.lastReminderSent ? 
                                  new Date(renewalStatus.contract.renewalWorkflow.reminderSettings.lastReminderSent).toLocaleDateString() : 'None'}</p>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Recent Audit Logs */}
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    <FaHistory className="inline mr-2" />
                    Recent Activity
                  </h3>
                  
                  {auditLogs.length === 0 ? (
                    <p className="text-gray-600 text-sm">No activity recorded</p>
                  ) : (
                    <div className="space-y-3">
                      {auditLogs.slice(0, 5).map((log) => (
                        <div key={log._id} className="border-l-4 border-blue-200 pl-3 py-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">
                              {log.eventDescription}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(log.executedTime).toLocaleDateString()}
                            </span>
                          </div>
                          {log.eventData?.notes && (
                            <p className="text-xs text-gray-600 mt-1">
                              {log.eventData.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-lg shadow p-6 text-center">
                <FaEye className="text-gray-400 text-3xl mx-auto mb-4" />
                <p className="text-gray-600">
                  Select a contract to view details and manage renewal reminders
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContractRenewalManager;
