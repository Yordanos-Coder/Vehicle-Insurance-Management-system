import { useState, useEffect } from 'react';
import {
  FaChartBar,
  FaChartLine,
  FaChartPie,
  FaClock,
  FaArrowUp,
  FaArrowDown,
  FaDownload,
  FaSync
} from 'react-icons/fa';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import api from '../../api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const ComplaintAnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/admin/complaints/analytics?days=${dateRange}`);
      setAnalytics(response.data.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async () => {
    try {
      const response = await api.get(`/admin/complaints/export?days=${dateRange}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `complaint-report-${dateRange}days.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to export report:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const statusData = {
    labels: ['Pending', 'In Progress', 'Resolved', 'Closed'],
    datasets: [{
      data: [
        analytics?.statusStats?.pending || 0,
        analytics?.statusStats?.inProgress || 0,
        analytics?.statusStats?.resolved || 0,
        analytics?.statusStats?.closed || 0
      ],
      backgroundColor: [
        '#FCD34D',
        '#60A5FA',
        '#34D399',
        '#9CA3AF'
      ],
      borderWidth: 2,
      borderColor: '#ffffff'
    }]
  };

  const categoryData = {
    labels: Object.keys(analytics?.categoryStats || {}),
    datasets: [{
      label: 'Complaints by Category',
      data: Object.values(analytics?.categoryStats || {}),
      backgroundColor: [
        '#EF4444',
        '#F59E0B',
        '#10B981',
        '#3B82F6',
        '#8B5CF6',
        '#EC4899',
        '#6B7280'
      ]
    }]
  };

  const trendData = {
    labels: analytics?.trendData?.labels || [],
    datasets: [{
      label: 'Daily Complaints',
      data: analytics?.trendData?.data || [],
      borderColor: '#3B82F6',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4,
      fill: true
    }]
  };

  const responseTimeData = {
    labels: ['< 1 hour', '1-4 hours', '4-24 hours', '1-3 days', '> 3 days'],
    datasets: [{
      label: 'Response Time Distribution',
      data: analytics?.responseTimeDistribution || [0, 0, 0, 0, 0],
      backgroundColor: [
        '#10B981',
        '#34D399',
        '#FCD34D',
        '#F59E0B',
        '#EF4444'
      ]
    }]
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Complaint Analytics</h2>
          <p className="text-gray-600 mt-1">Comprehensive insights and performance metrics</p>
        </div>
        
        <div className="flex items-center space-x-4 mt-4 lg:mt-0">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
          
          <button
            onClick={fetchAnalytics}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
          >
            <FaSync />
            <span>Refresh</span>
          </button>
          
          <button
            onClick={exportReport}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center space-x-2"
          >
            <FaDownload />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Complaints</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.totalComplaints || 0}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <FaChartBar className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <FaArrowUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600">+{analytics?.growthRate || 0}% from last period</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Response Time</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.avgResponseTime || 0}h</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <FaClock className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <FaArrowDown className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600">-15% improvement</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Resolution Rate</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.resolutionRate || 0}%</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <FaChartLine className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <FaArrowUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600">+8% this month</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Customer Satisfaction</p>
              <p className="text-3xl font-bold text-gray-900">{analytics?.satisfactionScore || 0}/5</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <FaChartPie className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <FaArrowUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600">Excellent rating</span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Distribution</h3>
          <div className="h-64">
            <Doughnut 
              data={statusData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom'
                  }
                }
              }} 
            />
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Breakdown</h3>
          <div className="h-64">
            <Bar 
              data={categoryData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    display: false
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true
                  }
                }
              }} 
            />
          </div>
        </div>

        {/* Trend Analysis */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Complaint Trends</h3>
          <div className="h-64">
            <Line 
              data={trendData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    display: false
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true
                  }
                }
              }} 
            />
          </div>
        </div>

        {/* Response Time Distribution */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Response Time Distribution</h3>
          <div className="h-64">
            <Bar 
              data={responseTimeData} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    display: false
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true
                  }
                }
              }} 
            />
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{analytics?.insights?.fastestCategory || 'N/A'}</div>
            <div className="text-sm text-gray-600">Fastest Resolved Category</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{analytics?.insights?.slowestCategory || 'N/A'}</div>
            <div className="text-sm text-gray-600">Needs Attention</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{analytics?.insights?.topPerformer || 'N/A'}</div>
            <div className="text-sm text-gray-600">Top Performing Agent</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintAnalyticsDashboard;
