import React, { useState } from 'react';
import { FaChartLine, FaDownload, FaCalendarAlt, FaFileAlt } from 'react-icons/fa';

const StaffReports = ({ user }) => {
  const [selectedReport, setSelectedReport] = useState('');
  const [dateRange, setDateRange] = useState('30days');

  const reportTypes = [
    {
      id: 'contracts',
      title: 'Contracts Report',
      description: 'Summary of all contracts created and managed',
      icon: FaFileAlt,
      color: 'blue'
    },
    {
      id: 'claims',
      title: 'Claims Report',
      description: 'Analysis of claims processed and outcomes',
      icon: FaChartLine,
      color: 'red'
    },
    {
      id: 'performance',
      title: 'Performance Report',
      description: 'Your productivity and efficiency metrics',
      icon: FaChartLine,
      color: 'green'
    },
    {
      id: 'customers',
      title: 'Customer Report',
      description: 'Customer satisfaction and engagement data',
      icon: FaChartLine,
      color: 'purple'
    }
  ];

  const handleGenerateReport = () => {
    if (!selectedReport) {
      alert('Please select a report type');
      return;
    }
    alert(`Generating ${reportTypes.find(r => r.id === selectedReport)?.title} for ${dateRange}...`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Reports & Analytics</h1>
          <p className="text-gray-600">Generate detailed reports on your work performance</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Report Selection */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Select Report Type</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reportTypes.map((report) => (
                  <button
                    key={report.id}
                    onClick={() => setSelectedReport(report.id)}
                    className={`p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                      selectedReport === report.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        report.color === 'blue' ? 'bg-blue-100 text-blue-600' :
                        report.color === 'red' ? 'bg-red-100 text-red-600' :
                        report.color === 'green' ? 'bg-green-100 text-green-600' :
                        'bg-purple-100 text-purple-600'
                      }`}>
                        <report.icon />
                      </div>
                      <h3 className="font-semibold text-gray-900">{report.title}</h3>
                    </div>
                    <p className="text-sm text-gray-600">{report.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Quick Statistics</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-2xl font-bold text-blue-600">24</p>
                  <p className="text-sm text-blue-700">Contracts This Month</p>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <p className="text-2xl font-bold text-red-600">8</p>
                  <p className="text-sm text-red-700">Claims Processed</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-2xl font-bold text-green-600">96%</p>
                  <p className="text-sm text-green-700">Customer Satisfaction</p>
                </div>
              </div>
            </div>
          </div>

          {/* Report Configuration */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Report Settings</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date Range
                  </label>
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="7days">Last 7 days</option>
                    <option value="30days">Last 30 days</option>
                    <option value="90days">Last 90 days</option>
                    <option value="1year">Last year</option>
                    <option value="custom">Custom range</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Format
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="pdf">PDF Document</option>
                    <option value="excel">Excel Spreadsheet</option>
                    <option value="csv">CSV File</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateReport}
                  disabled={!selectedReport}
                  className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors duration-200 font-medium flex items-center justify-center gap-2"
                >
                  <FaDownload />
                  Generate Report
                </button>
              </div>
            </div>

            {/* Recent Reports */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Recent Reports</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Contracts Report</p>
                    <p className="text-xs text-gray-500">Generated 2 days ago</p>
                  </div>
                  <button className="text-blue-600 hover:text-blue-700 text-sm">
                    <FaDownload />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Performance Report</p>
                    <p className="text-xs text-gray-500">Generated 1 week ago</p>
                  </div>
                  <button className="text-blue-600 hover:text-blue-700 text-sm">
                    <FaDownload />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffReports;
