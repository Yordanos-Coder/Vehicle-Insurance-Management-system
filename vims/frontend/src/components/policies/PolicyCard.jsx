import React from 'react';
import { 
  FaShieldAlt, 
  FaCar, 
  FaCalendarAlt, 
  FaMoneyBillWave,
  FaEdit,
  FaEye,
  FaFileDownload,
  FaTrash
} from 'react-icons/fa';

const formatDate = (d) => {
  try {
    const date = new Date(d);
    return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  } catch (e) {
    return d || '-';
  }
};

const PolicyCard = ({ policy, onView, onEdit, onDelete, isAdmin = false }) => {
  const statusColors = {
    active: 'bg-green-100 text-green-800',
    pending: 'bg-yellow-100 text-yellow-800',
    expired: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800',
    'under-review': 'bg-blue-100 text-blue-800'
  };

  const paymentColors = {
    paid: 'bg-green-100 text-green-800',
    pending: 'bg-yellow-100 text-yellow-800',
    overdue: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800'
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-shadow duration-300">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-50 rounded-lg">
                <FaShieldAlt className="text-blue-600 text-xl" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">{policy.policyNumber}</h3>
                <p className="text-sm text-gray-600">{policy.customerName}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 mt-3">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[policy.status]}`}>
                {policy.status?.toUpperCase()}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${paymentColors[policy.premium?.paymentStatus]}`}>
                {policy.premium?.paymentStatus?.toUpperCase()}
              </span>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              ${policy.premium?.amount?.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">Annual Premium</p>
          </div>
        </div>
      </div>

      {/* Vehicle Info */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <FaCar className="text-gray-400" />
          <h4 className="font-medium text-gray-900">Vehicle Information</h4>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Make & Model</p>
            <p className="font-medium">{policy.vehicle?.make} {policy.vehicle?.model}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Year</p>
            <p className="font-medium">{policy.vehicle?.year}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">VIN</p>
            <p className="font-medium text-sm">{policy.vehicle?.vin}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">License Plate</p>
            <p className="font-medium">{policy.vehicle?.licensePlate}</p>
          </div>
        </div>
      </div>

      {/* Coverage & Dates */}
      <div className="p-6">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <FaShieldAlt className="text-blue-500" />
              <h4 className="font-medium text-gray-900">Coverage</h4>
            </div>
            <div className="space-y-2">
              <p className="text-sm">
                <span className="text-gray-600">Type:</span>{' '}
                <span className="font-medium capitalize">{policy.coverage?.type}</span>
              </p>
              <p className="text-sm">
                <span className="text-gray-600">Amount:</span>{' '}
                <span className="font-medium">${policy.coverage?.amount?.toLocaleString()}</span>
              </p>
            </div>
          </div>
          
          <div>
            <div className="flex items-center gap-2 mb-3">
              <FaCalendarAlt className="text-green-500" />
              <h4 className="font-medium text-gray-900">Policy Period</h4>
            </div>
            <div className="space-y-2">
              <p className="text-sm">
                <span className="text-gray-600">Effective:</span>{' '}
                <span className="font-medium">
                  {formatDate(policy.effectiveDate)}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-gray-600">Expires:</span>{' '}
                <span className="font-medium">
                  {formatDate(policy.expiryDate)}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-sm text-gray-600">
              <FaMoneyBillWave />
              <span className="capitalize">{policy.premium?.frequency}</span>
            </div>
            {policy.claims?.length > 0 && (
              <div className="text-sm text-gray-600">
                {policy.claims.length} Claim{policy.claims.length > 1 ? 's' : ''}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => onView(policy)}
              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="View Details"
            >
              <FaEye className="w-5 h-5" />
            </button>
            
            {isAdmin && (
              <>
                <button
                  onClick={() => onEdit(policy)}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                  title="Edit Policy"
                >
                  <FaEdit className="w-5 h-5" />
                </button>
                
                <button
                  onClick={() => onDelete(policy)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete Policy"
                >
                  <FaTrash className="w-5 h-5" />
                </button>
              </>
            )}
            
            {policy.documents?.length > 0 && (
              <button
                className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                title="Download Documents"
              >
                <FaFileDownload className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PolicyCard;
