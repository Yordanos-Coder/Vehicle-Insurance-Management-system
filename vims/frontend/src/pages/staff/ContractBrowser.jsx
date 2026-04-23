import React, { useState, useEffect } from 'react';
import { 
  FaSearch,
  FaEye,
  FaPlus,
  FaCar,
  FaUser,
  FaMoneyBillWave,
  FaClock,
  FaCalendar,
  FaFileAlt,
  FaSync
} from 'react-icons/fa';
import { formatCurrency } from '../../utils/currency';

const ContractBrowser = ({ user }) => {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    loadContracts();
  }, []);

  const loadContracts = async () => {
    setLoading(true);
    try {

      let response = await fetch('/api/contracts/staff/payment-eligible', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      let data = await response.json();
      if (!data.success || data.data?.length === 0) {
        response = await fetch('/api/contracts/staff/active', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        data = await response.json();
      }
      if (!data.success || data.data?.length === 0) {
        response = await fetch('/api/contracts/all?limit=100', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        data = await response.json();
        
        if (data.success) {

          const eligibleContracts = data.contracts?.filter(contract => 
            contract.customerId && contract.status !== 'draft'
          ) || [];
          setContracts(eligibleContracts);
        }
      } else if (data.success) {
        setContracts(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load contracts:', error);
      setContracts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewContract = (contract) => {

    window.location.href = `/staff/payment-reminders?contractId=${contract._id}`;
  };

  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = 
      contract.contractNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.customerId?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.ownerDetails?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.vehicleDetails?.make?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.vehicleDetails?.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.vehicleDetails?.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = 
      filterStatus === 'all' ||
      contract.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Contract Management</h1>
          <p className="text-gray-600 mt-2">Browse and manage insurance contracts</p>
        </div>

        {/* Contract Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <FaSearch className="text-blue-600 text-2xl mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Contracts</p>
                <p className="text-2xl font-bold text-gray-800">{contracts.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <FaMoneyBillWave className="text-green-600 text-2xl mr-3" />
              <div>
                <p className="text-sm text-gray-600">Premium Calculated</p>
                <p className="text-2xl font-bold text-gray-800">
                  {contracts.filter(c => c.premiumAmount > 0).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <FaClock className="text-yellow-600 text-2xl mr-3" />
              <div>
                <p className="text-sm text-gray-600">Pending Premium</p>
                <p className="text-2xl font-bold text-gray-800">
                  {contracts.filter(c => !c.premiumAmount || c.premiumAmount === 0).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center">
              <FaMoneyBillWave className="text-purple-600 text-2xl mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Premium Value</p>
                <p className="text-2xl font-bold text-gray-800">
                  {formatCurrency(contracts.reduce((sum, c) => sum + (c.premiumAmount || 0), 0))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex-1 relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by contract number, customer name, vehicle, or plate number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-4">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Contracts</option>
                <option value="draft">Draft</option>
                <option value="premium_calculated">Premium Calculated</option>
                <option value="approved">Approved</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
              </select>
              <button
                onClick={loadContracts}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <FaSync className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>
          
          <div className="mt-4 text-sm text-gray-600">
            Showing {filteredContracts.length} of {contracts.length} contracts
          </div>
        </div>

        {/* Contract Grid */}
        <div className="bg-white rounded-lg shadow-md p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              <p className="ml-4 text-gray-600">Loading contracts...</p>
            </div>
          ) : filteredContracts.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FaSearch className="mx-auto h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No contracts found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm ? 'Try adjusting your search terms.' : 'No contracts are available at this time.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredContracts.map((contract) => (
                <div
                  key={contract._id}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-all duration-200 hover:border-blue-300"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {contract.contractNumber || `Contract-${contract._id.slice(-6)}`}
                    </h3>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                      contract.status === 'premium_calculated' ? 'bg-blue-100 text-blue-800' :
                      contract.status === 'approved' ? 'bg-green-100 text-green-800' :
                      contract.status === 'active' ? 'bg-green-100 text-green-800' :
                      contract.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {contract.status || 'Unknown'}
                    </span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center text-sm">
                      <FaUser className="text-gray-400 mr-2" />
                      <span className="text-gray-600">Customer:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        {contract.customerId?.fullName || contract.ownerDetails?.fullName || 'Unknown'}
                      </span>
                    </div>

                    <div className="flex items-center text-sm">
                      <FaCar className="text-gray-400 mr-2" />
                      <span className="text-gray-600">Vehicle:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        {contract.vehicleDetails?.make || contract.vehicle?.make || 'N/A'} {contract.vehicleDetails?.model || contract.vehicle?.model || ''}
                      </span>
                    </div>

                    <div className="flex items-center text-sm">
                      <FaCalendar className="text-gray-400 mr-2" />
                      <span className="text-gray-600">Year:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        {contract.vehicleDetails?.year || contract.vehicle?.year || 'N/A'}
                      </span>
                    </div>

                    <div className="flex items-center text-sm">
                      <FaMoneyBillWave className="text-gray-400 mr-2" />
                      <span className="text-gray-600">Premium:</span>
                      <span className={`ml-2 font-medium ${
                        contract.premiumAmount ? 'text-green-600' : 'text-gray-400'
                      }`}>
                        {contract.premiumAmount ? `${contract.premiumAmount.toLocaleString()} ETB` : 'Not calculated'}
                      </span>
                    </div>

                    <div className="flex items-center text-sm">
                      <FaClock className="text-gray-400 mr-2" />
                      <span className="text-gray-600">Created:</span>
                      <span className="ml-2 font-medium text-gray-900">
                        {new Date(contract.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {contract.vehicleDetails?.plateNumber && (
                      <div className="flex items-center text-sm">
                        <FaFileAlt className="text-gray-400 mr-2" />
                        <span className="text-gray-600">Plate:</span>
                        <span className="ml-2 font-medium text-gray-900">
                          {contract.vehicleDetails.plateNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-4 flex gap-2">
                    <button
                      onClick={() => handleViewContract(contract)}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center justify-center"
                    >
                      <FaEye className="mr-2" />
                      View Details
                    </button>
                    <button
                      onClick={() => window.location.href = `/staff/payment-reminders?contractId=${contract._id}`}
                      className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center"
                    >
                      <FaPlus className="mr-2" />
                      Payment Reminder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContractBrowser;
