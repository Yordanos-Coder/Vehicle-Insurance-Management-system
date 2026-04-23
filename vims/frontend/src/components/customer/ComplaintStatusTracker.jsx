import React from 'react';
import {
  FaCheckCircle,
  FaClock,
  FaSpinner,
  FaExclamationTriangle,
  FaUser,
  FaCalendarAlt
} from 'react-icons/fa';

const ComplaintStatusTracker = ({ complaint }) => {
  const getStatusSteps = () => {
    const steps = [
      {
        id: 'submitted',
        title: 'Complaint Submitted',
        description: 'Your complaint has been received',
        icon: FaCheckCircle,
        completed: true,
        date: complaint.createdAt
      },
      {
        id: 'acknowledged',
        title: 'Under Review',
        description: 'Our team is reviewing your complaint',
        icon: FaSpinner,
        completed: complaint.status !== 'pending',
        date: complaint.status !== 'pending' ? complaint.updatedAt : null
      },
      {
        id: 'in-progress',
        title: 'In Progress',
        description: 'We are working on resolving your issue',
        icon: FaUser,
        completed: ['in-progress', 'resolved', 'closed'].includes(complaint.status),
        date: complaint.status === 'in-progress' ? complaint.updatedAt : null
      },
      {
        id: 'resolved',
        title: 'Resolved',
        description: 'Your complaint has been resolved',
        icon: FaCheckCircle,
        completed: ['resolved', 'closed'].includes(complaint.status),
        date: complaint.resolvedAt
      }
    ];

    return steps;
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'in-progress':
        return 'text-blue-600 bg-blue-100';
      case 'resolved':
        return 'text-green-600 bg-green-100';
      case 'closed':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const steps = getStatusSteps();
  const currentStepIndex = steps.findIndex(step => 
    step.id === complaint.status || 
    (complaint.status === 'closed' && step.id === 'resolved')
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Status Tracker</h3>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(complaint.status)}`}>
          {complaint.status.replace('-', ' ').toUpperCase()}
        </span>
      </div>

      <div className="space-y-6">
        {steps.map((step, index) => {
          const IconComponent = step.icon;
          const isActive = index === currentStepIndex;
          const isCompleted = step.completed;
          const isPending = index > currentStepIndex;

          return (
            <div key={step.id} className="relative flex items-start">
              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className={`absolute left-4 top-8 w-0.5 h-12 ${
                  isCompleted ? 'bg-green-500' : 'bg-gray-300'
                }`} />
              )}

              {/* Step Icon */}
              <div className={`relative flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                isCompleted 
                  ? 'bg-green-500 border-green-500 text-white' 
                  : isActive
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-white border-gray-300 text-gray-400'
              }`}>
                <IconComponent className="w-4 h-4" />
              </div>

              {/* Step Content */}
              <div className="ml-4 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className={`text-sm font-medium ${
                    isCompleted ? 'text-green-900' : isActive ? 'text-blue-900' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </h4>
                  {step.date && (
                    <span className="text-xs text-gray-500 flex items-center">
                      <FaCalendarAlt className="mr-1" />
                      {formatDate(step.date)}
                    </span>
                  )}
                </div>
                <p className={`text-sm mt-1 ${
                  isCompleted ? 'text-green-700' : isActive ? 'text-blue-700' : 'text-gray-500'
                }`}>
                  {step.description}
                </p>

                {/* Additional Info for Active Step */}
                {isActive && (
                  <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-2 text-sm text-blue-800">
                      <FaClock className="w-4 h-4" />
                      <span>
                        {complaint.status === 'pending' && 'Waiting for admin review'}
                        {complaint.status === 'in-progress' && 'Our team is actively working on this'}
                        {complaint.status === 'resolved' && 'Please review our response'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Estimated Resolution Time */}
      {complaint.status !== 'resolved' && complaint.status !== 'closed' && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2 text-sm text-gray-700">
            <FaClock className="w-4 h-4" />
            <span className="font-medium">Estimated Resolution:</span>
            <span>
              {complaint.status === 'pending' ? '24-48 hours' : '1-3 business days'}
            </span>
          </div>
        </div>
      )}

      {/* Response Statistics */}
      {complaint.responses && complaint.responses.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">
                {complaint.responses.length}
              </div>
              <div className="text-sm text-gray-600">Total Replies</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">
                {complaint.responses.filter(r => r.user?.role === 'admin' || r.user?.role === 'staff').length}
              </div>
              <div className="text-sm text-gray-600">Admin Replies</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintStatusTracker;
