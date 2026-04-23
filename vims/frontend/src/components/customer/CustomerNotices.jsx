import { useState, useEffect } from 'react';
import { 
  FaBullhorn, 
  FaExclamationTriangle, 
  FaInfoCircle, 
  FaCheckCircle,
  FaCalendarAlt,
  FaTimes,
  FaChevronDown,
  FaChevronUp
} from 'react-icons/fa';
import { getAuthHeaders, API_BASE } from '../../api/auth';

const CustomerNotices = ({ onNoticesCountChange }) => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedNotices, setExpandedNotices] = useState(new Set());
  const [error, setError] = useState(null);

  const priorityConfig = {
    low: { color: 'bg-green-100 text-green-800 border-green-200', icon: FaInfoCircle, label: 'Low Priority' },
    normal: { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: FaInfoCircle, label: 'Normal' },
    high: { color: 'bg-orange-100 text-orange-800 border-orange-200', icon: FaExclamationTriangle, label: 'High Priority' },
    urgent: { color: 'bg-red-100 text-red-800 border-red-200', icon: FaExclamationTriangle, label: 'Urgent' }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching customer notices...');
      console.log('📍 API endpoint:', `${API_BASE}/notices/target/customer`);
      
      // Fetch notices for customers
      const res = await fetch(`${API_BASE}/notices/target/customer`, { 
        headers: getAuthHeaders() 
      });
      
      console.log('📡 Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Response not OK:', errorText);
        throw new Error('Failed to load notices');
      }
      
      const body = await res.json();
      console.log('📦 Response body:', body);
      
      const noticesList = body.data?.notices || [];
      console.log(`📋 Notices received: ${noticesList.length}`);
      
      if (noticesList.length > 0) {
        console.log('📋 First notice:', {
          title: noticesList[0].title,
          targetRoles: noticesList[0].targetRoles,
          isActive: noticesList[0].isActive
        });
      }
      
      // Filter only active notices
      const activeNotices = noticesList.filter(notice => notice.isActive !== false);
      console.log(`✅ Active notices: ${activeNotices.length}`);
      
      // Sort by priority (urgent > high > normal > low) and then by date
      const priorityOrder = { urgent: 0, high: 1, normal: 2, low: 3 };
      activeNotices.sort((a, b) => {
        const priorityDiff = (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
      
      setNotices(activeNotices);
      console.log('✅ Notices set successfully');
      
      // Notify parent component of notices count
      if (onNoticesCountChange) {
        onNoticesCountChange(activeNotices.length);
      }
    } catch (err) {
      console.error('❌ Error fetching notices:', err);
      console.error('❌ Error stack:', err.stack);
      setError('Failed to load notices. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (noticeId) => {
    setExpandedNotices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(noticeId)) {
        newSet.delete(noticeId);
      } else {
        newSet.add(noticeId);
      }
      return newSet;
    });
  };

  const getPriorityConfig = (priority) => {
    return priorityConfig[priority] || priorityConfig.normal;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <span className="text-gray-600 font-medium">Loading important notices...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        <div className="flex items-center gap-3 text-red-600 bg-red-50 p-4 rounded-lg border border-red-200">
          <FaExclamationTriangle className="h-6 w-6 flex-shrink-0" />
          <div>
            <p className="font-semibold">Unable to load notices</p>
            <p className="text-sm text-red-500">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (notices.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <FaBullhorn className="text-white h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Important Notices</h2>
              <p className="text-sm text-blue-100">Stay updated with announcements</p>
            </div>
          </div>
        </div>
        <div className="p-8">
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-6 flex items-center justify-center">
              <FaBullhorn className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No notices at this time</h3>
            <p className="text-gray-600">Check back later for important updates and announcements from administration.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <FaBullhorn className="text-white h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Important Notices</h2>
              <p className="text-sm text-blue-100">{notices.length} active announcement{notices.length !== 1 ? 's' : ''} from administration</p>
            </div>
          </div>
          <div className="bg-white bg-opacity-20 backdrop-blur-sm px-4 py-2 rounded-lg">
            <span className="text-white font-semibold text-lg">{notices.length}</span>
          </div>
        </div>
      </div>

      {/* Notices List */}
      <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
        {notices.map((notice) => {
          const config = getPriorityConfig(notice.priority);
          const PriorityIcon = config.icon;
          const isExpanded = expandedNotices.has(notice._id);
          const isLongContent = notice.content && notice.content.length > 150;

          return (
            <div 
              key={notice._id} 
              className={`rounded-xl border-2 overflow-hidden transition-all duration-300 hover:shadow-lg ${
                config.color.includes('red') ? 'border-red-200 bg-red-50' :
                config.color.includes('orange') ? 'border-orange-200 bg-orange-50' :
                config.color.includes('blue') ? 'border-blue-200 bg-blue-50' :
                'border-green-200 bg-green-50'
              }`}
            >
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${config.color} shadow-sm`}>
                        <PriorityIcon className="h-4 w-4" />
                        {config.label}
                      </span>
                      <span className="text-xs text-gray-500 flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full border border-gray-200">
                        <FaCalendarAlt className="h-3 w-3" />
                        {new Date(notice.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {notice.title}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="text-gray-700 bg-white rounded-lg p-4 border border-gray-200">
                  {isLongContent && !isExpanded ? (
                    <>
                      <p className="mb-3 leading-relaxed">{notice.content.substring(0, 150)}...</p>
                      <button
                        onClick={() => toggleExpand(notice._id)}
                        className="text-blue-600 hover:text-blue-700 font-semibold text-sm flex items-center gap-2 transition-colors"
                      >
                        Read more
                        <FaChevronDown className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="mb-3 whitespace-pre-wrap leading-relaxed">{notice.content}</p>
                      {isLongContent && (
                        <button
                          onClick={() => toggleExpand(notice._id)}
                          className="text-blue-600 hover:text-blue-700 font-semibold text-sm flex items-center gap-2 transition-colors"
                        >
                          Show less
                          <FaChevronUp className="h-3 w-3" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CustomerNotices;
