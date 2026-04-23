import React from 'react';
import { 
  FaShieldAlt, 
  FaMoneyBillWave, 
  FaCalendarTimes, 
  FaChartLine,
  FaCheckCircle,
  FaClock,
  FaTimesCircle
} from 'react-icons/fa';

const PolicyStats = ({ stats }) => {
  if (!stats) return null;

  const statCards = [
    {
      title: 'Total Policies',
      value: stats.totalPolicies,
      icon: FaShieldAlt,
      color: 'blue',
      change: '+12%',
      description: 'All policies in system'
    },
    {
      title: 'Active Policies',
      value: stats.activePolicies,
      icon: FaCheckCircle,
      color: 'green',
      change: '+8%',
      description: 'Currently active'
    },
    {
      title: 'Total Revenue',
      value: `$${stats.revenue?.toLocaleString()}`,
      icon: FaMoneyBillWave,
      color: 'purple',
      change: '+15%',
      description: 'Annual premium revenue'
    },
    {
      title: 'Expiring Soon',
      value: stats.expiringPolicies,
      icon: FaCalendarTimes,
      color: 'yellow',
      change: '-5%',
      description: 'Within 30 days'
    }
  ];

  const statusStats = stats.byStatus || [];

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`bg-white rounded-xl shadow-lg p-6 border-l-4 ${
              stat.color === 'blue' ? 'border-blue-500' :
              stat.color === 'green' ? 'border-green-500' :
              stat.color === 'purple' ? 'border-purple-500' :
              'border-yellow-500'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-2">{stat.description}</p>
              </div>
              <div className={`p-3 rounded-lg ${
                stat.color === 'blue' ? 'bg-blue-50' :
                stat.color === 'green' ? 'bg-green-50' :
                stat.color === 'purple' ? 'bg-purple-50' :
                'bg-yellow-50'
              }`}>
                <stat.icon className={`text-2xl ${
                  stat.color === 'blue' ? 'text-blue-500' :
                  stat.color === 'green' ? 'text-green-500' :
                  stat.color === 'purple' ? 'text-purple-500' :
                  'text-yellow-500'
                }`} />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className={`text-sm font-medium ${
                stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
              }`}>
                {stat.change}
              </span>
              <span className="text-xs text-gray-500 ml-2">from last month</span>
            </div>
          </div>
        ))}
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <FaChartLine className="text-blue-500 text-xl" />
          <h3 className="text-lg font-semibold text-gray-900">Policy Status Distribution</h3>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {statusStats.map((status, index) => {
            const percentage = ((status.count / stats.totalPolicies) * 100).toFixed(1);
            
            const statusConfig = {
              active: { color: 'bg-green-500', icon: FaCheckCircle },
              pending: { color: 'bg-yellow-500', icon: FaClock },
              expired: { color: 'bg-red-500', icon: FaTimesCircle },
              cancelled: { color: 'bg-gray-500', icon: FaTimesCircle },
              'under-review': { color: 'bg-blue-500', icon: FaClock }
            };
            
            const config = statusConfig[status.status] || { color: 'bg-gray-500', icon: FaShieldAlt };
            const Icon = config.icon;
            
            return (
              <div key={index} className="text-center">
                <div className="relative inline-flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full flex items-center justify-center mb-3"
                    style={{
                      background: `conic-gradient(${config.color} ${percentage}%, #e5e7eb 0)`
                    }}
                  >
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                      <Icon className={`text-xl ${
                        status.status === 'active' ? 'text-green-600' :
                        status.status === 'pending' ? 'text-yellow-600' :
                        status.status === 'expired' ? 'text-red-600' :
                        status.status === 'cancelled' ? 'text-gray-600' :
                        'text-blue-600'
                      }`} />
                    </div>
                  </div>
                </div>
                <p className="text-lg font-bold text-gray-900">{status.count}</p>
                <p className="text-sm text-gray-600 capitalize">{status.status}</p>
                <p className="text-xs text-gray-500 mt-1">{percentage}%</p>
                <p className="text-xs text-gray-500">${status.premium?.toLocaleString()}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PolicyStats;
