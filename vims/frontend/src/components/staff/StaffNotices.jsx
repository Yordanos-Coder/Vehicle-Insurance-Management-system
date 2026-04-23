import { useState, useEffect } from 'react';
import { 
  FaBullhorn, 
  FaExclamationTriangle, 
  FaInfoCircle, 
  FaCalendarAlt,
  FaChevronDown,
  FaChevronUp
} from 'react-icons/fa';
import { getAuthHeaders, API_BASE } from '../../api/auth';

const StaffNotices = () => {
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
      
      console.log('🔍 Fetching staff notices...');
      console.log('📍 API endpoint:', `${API_BASE}/notices/target/staff`);
      
      // Fetch notices for staff
      const res = await fetch(`${API_BASE}/notices/target/staff`, { 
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
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="ml-3 text-gray-600">Loading notices...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center gap-3 text-red-600">
          <FaExclamationTriangle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (notices.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
            <FaBullhorn className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No notices at this time</h3>
          <p className="text-gray-600">Check back later for important updates and announcements.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <FaBullhorn className="text-white h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Notice</h2>
              <p className="text-sm text-gray-600">{notices.length} active notice{notices.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Notices List */}
      <div className="space-y-3">
        {notices.map((notice) => {
          const config = getPriorityConfig(notice.priority);
          const PriorityIcon = config.icon;
          const isExpanded = expandedNotices.has(notice._id);
          const isLongContent = notice.content && notice.content.length > 150;

          return (
            <div 
              key={notice._id} 
              className={`bg-white rounded-lg shadow-sm border-2 ${config.color.split(' ')[2] ? 'border-' + config.color.split(' ')[2].replace('text-', '') : 'border-gray-200'} overflow-hidden`}
            >
              <div className="p-4">
                {/* Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                        <PriorityIcon className="h-3 w-3" />
                        {config.label}
                      </span>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                        Staff Only
                      </span>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <FaCalendarAlt className="h-3 w-3" />
                        {new Date(notice.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {notice.title}
                    </h3>
                  </div>
                </div>

                {/* Content */}
                <div className="text-gray-700">
                  {isLongContent && !isExpanded ? (
                    <>
                      <p className="mb-2">{notice.content.substring(0, 150)}...</p>
                      <button
                        onClick={() => toggleExpand(notice._id)}
                        className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1"
                      >
                        Read more
                        <FaChevronDown className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="mb-2 whitespace-pre-wrap">{notice.content}</p>
                      {isLongContent && (
                        <button
                          onClick={() => toggleExpand(notice._id)}
                          className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1"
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

export default StaffNotices;
