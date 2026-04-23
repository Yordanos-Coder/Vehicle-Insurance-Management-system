import React, { useState, useEffect } from 'react';
import { FaEye, FaDownload, FaSearch, FaFilter, FaCarCrash } from 'react-icons/fa';

const AccidentManagement = () => {
  const [accidents, setAccidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAccident, setSelectedAccident] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showImageModal, setShowImageModal] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  useEffect(() => {
    const fetchAccidents = async () => {
      try {

        setTimeout(() => {
          setAccidents([
            {
              id: 'ACC001',
              customerName: 'John Doe',
              customerId: 'CUST123',
              policyNumber: 'POL456789',
              accidentDate: '2024-01-15',
              accidentTime: '14:30',
              location: 'Bole Road, Addis Ababa',
              status: 'pending',
              description: 'Rear-end collision at traffic light',
              vehicleDamage: 'Front bumper damaged, hood bent',
              thirdPartyInvolved: true,
              policeReport: true,
              injuries: false,
              photos: [
                { id: 1, url: '/api/placeholder/300/200', name: 'front-damage.jpg' },
                { id: 2, url: '/api/placeholder/300/200', name: 'rear-damage.jpg' }
              ],
              submittedAt: '2024-01-15T15:00:00Z'
            },
            {
              id: 'ACC002',
              customerName: 'Sarah Smith',
              customerId: 'CUST124',
              policyNumber: 'POL456790',
              accidentDate: '2024-01-14',
              accidentTime: '09:15',
              location: 'Megenagna Square, Addis Ababa',
              status: 'under_review',
              description: 'Side collision while changing lanes',
              vehicleDamage: 'Driver side door scratched and dented',
              thirdPartyInvolved: true,
              policeReport: false,
              injuries: true,
              photos: [
                { id: 1, url: '/api/placeholder/300/200', name: 'side-damage.jpg' }
              ],
              submittedAt: '2024-01-14T10:00:00Z'
            }
          ]);
          setLoading(false);
        }, 1000);
      } catch (error) {
        console.error('Error fetching accidents:', error);
        setLoading(false);
      }
    };

    fetchAccidents();
  }, []);

  const normalizeAccident = (a) => {

    const id = a._id || a.id || a.accidentId || '';
    const accidentDate = a.accidentDate || a.reportDate || a.accidentDate || a.accidentTime ? a.accidentDate : a.accidentDate;
    const dateStr = accidentDate ? new Date(accidentDate).toLocaleDateString() : '';
    const timeStr = a.accidentTime || '';
    const customerName = a.customerName || a.customer?.fullName || a.customerId?.fullName ||
      (a.customerId?.personalInfo ? `${a.customerId.personalInfo.firstName || ''} ${a.customerId.personalInfo.lastName || ''}`.trim() : '') || '';

    const policyNumber = a.policyNumber || a.customerId?.policyNumber || '';
    const location = typeof a.location === 'string' ? a.location : (a.location?.address || '');
    const photos = Array.isArray(a.photos) ? a.photos : (
      a.photos?.damagePhotos?.length || a.photos?.scenePhotos?.length || a.photos?.trafficReports?.length ? (
        [ ...(a.photos.damagePhotos || []), ...(a.photos.scenePhotos || []), ...(a.photos.trafficReports || []) ]
      ) : (a.photos || [])
    );

    return {
      ...a,
      id,
      dateStr,
      timeStr,
      customerName,
      policyNumber,
      location,
      photos
    };
  };

  const openImage = (url) => {
    setActiveImage(url);
    setShowImageModal(true);
  };

  const closeImage = () => {
    setActiveImage(null);
    setShowImageModal(false);
  };

  const filteredAccidents = accidents.filter(accident => {
    const norm = normalizeAccident(accident);
    const matchesSearch = (norm.customerName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (norm.policyNumber || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || (accident.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const updateAccidentStatus = async (accidentId, newStatus) => {
    try {

      await fetch(`/api/accidents/${accidentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      setAccidents(prev => prev.map(acc => 
        acc.id === accidentId ? { ...acc, status: newStatus } : acc
      ));
    } catch (error) {
      alert('Error updating status: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading accident management data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <FaCarCrash className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Accident Management</h1>
                <p className="text-gray-600">View and manage all accident reports</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-red-600">{accidents.length}</p>
              <p className="text-sm text-gray-600">Total Reports</p>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by customer name or policy number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center space-x-4">
              <FaFilter className="w-4 h-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Accident Reports Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Report ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Policy Number
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Accident Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAccidents.map((accident) => (
                  <tr key={accident.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900">{accident.id}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{accident.customerName}</div>
                        <div className="text-sm text-gray-500">{accident.customerId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {accident.policyNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(accident.accidentDate).toLocaleDateString()}
                      <div className="text-xs text-gray-500">{accident.accidentTime}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">{accident.location}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        accident.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        accident.status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                        accident.status === 'approved' ? 'bg-green-100 text-green-800' :
                        accident.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {accident.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedAccident(accident)}
                        className="text-blue-600 hover:text-blue-900 mr-4 flex items-center"
                      >
                        <FaEye className="w-4 h-4 mr-1" />
                        View
                      </button>
                      <select
                        value={accident.status}
                        onChange={(e) => updateAccidentStatus(accident.id, e.target.value)}
                        className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="pending">Pending</option>
                        <option value="under_review">Under Review</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Accident Detail Modal */}
        {selectedAccident && (() => {
          const norm = normalizeAccident(selectedAccident);
          const getPhotoUrl = (p) => (typeof p === 'string' ? p : (p.url || p.path || p.originalUrl || p.filename || p.secure_url || ''));
          const getPhotoName = (p) => (p.name || p.originalName || p.filename || p.id || 'photo');

          return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900">
                    Accident Report: {norm.id || selectedAccident.id}
                  </h2>
                  <button
                    onClick={() => setSelectedAccident(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Customer Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Customer Information</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm font-medium text-gray-500">Name</label>
                        <p className="text-gray-900">{norm.customerName || selectedAccident.customerName || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Customer ID</label>
                        <p className="text-gray-900">{selectedAccident.customerId?._id || selectedAccident.customerId || selectedAccident.customerId?.user || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Policy Number</label>
                        <p className="text-gray-900">{norm.policyNumber || selectedAccident.policyNumber || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Accident Details</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="text-sm font-medium text-gray-500">Date & Time</label>
                        <p className="text-gray-900">
                          {norm.dateStr || (selectedAccident.accidentDate ? new Date(selectedAccident.accidentDate).toLocaleDateString() : 'N/A')} {norm.timeStr ? `at ${norm.timeStr}` : ''}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Location</label>
                        <p className="text-gray-900">{norm.location || selectedAccident.location || (selectedAccident.location?.address) || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Status</label>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          selectedAccident.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          selectedAccident.status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                          selectedAccident.status === 'approved' ? 'bg-green-100 text-green-800' :
                          selectedAccident.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {(selectedAccident.status || '').replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Accident Description */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Accident Description</h3>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                    {selectedAccident.description || selectedAccident.raw?.description || 'No description provided'}
                  </p>
                </div>

                {/* Vehicle Damage */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Damage</h3>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                    {selectedAccident.vehicleDamage || selectedAccident.damage || 'N/A'}
                  </p>
                </div>

                {/* Additional Information */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="text-sm font-medium text-gray-500">Third Party Involved</label>
                    <p className="text-gray-900 font-medium">
                      {(typeof selectedAccident.thirdPartyInvolved === 'boolean') ? (selectedAccident.thirdPartyInvolved ? 'Yes' : 'No') : (selectedAccident.thirdPartyInvolved ? 'Yes' : 'No')}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="text-sm font-medium text-gray-500">Police Report</label>
                    <p className="text-gray-900 font-medium">
                      {(selectedAccident.policeReport && (selectedAccident.policeReport.reportNumber || selectedAccident.policeReport.reportFile)) ? 'Yes' : (selectedAccident.policeReport ? 'Yes' : 'No')}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="text-sm font-medium text-gray-500">Injuries</label>
                    <p className="text-gray-900 font-medium">
                      {selectedAccident.injuries ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>

                {/* Accident Photos */}
                {norm.photos && norm.photos.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Accident Photos</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {norm.photos.map((photo, idx) => {
                        const url = getPhotoUrl(photo);
                        const name = getPhotoName(photo);
                        return (
                          <div key={photo.id || idx} className="border border-gray-200 rounded-lg overflow-hidden">
                            <button type="button" onClick={() => openImage(url)} className="w-full h-48 overflow-hidden block">
                              <img
                                src={url}
                                alt={name}
                                className="w-full h-48 object-cover cursor-pointer"
                              />
                            </button>
                            <div className="p-3 bg-gray-50">
                              <p className="text-sm text-gray-600 truncate">{name}</p>
                              <div className="flex items-center space-x-3 mt-2">
                                <button className="text-blue-600 hover:text-blue-800 text-sm flex items-center" onClick={() => window.open(url)}>
                                  <FaDownload className="w-3 h-3 mr-1" />
                                  Download
                                </button>
                                <button className="text-gray-600 hover:text-gray-800 text-sm flex items-center" onClick={() => openImage(url)}>
                                  <FaEye className="w-3 h-3 mr-1" />
                                  View
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showImageModal && activeImage && (
                  <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto relative">
                      <button onClick={closeImage} className="absolute right-3 top-3 text-gray-600 hover:text-gray-900 text-2xl">×</button>
                      <div className="p-4">
                        <img src={activeImage} alt="accident" className="w-full h-auto max-h-[80vh] object-contain rounded" />
                        <div className="mt-3 flex justify-end">
                          <a href={activeImage} target="_blank" rel="noreferrer" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Open in new tab</a>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-200 flex justify-end space-x-4">
                <button
                  onClick={() => setSelectedAccident(null)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {

                    alert('Processing claim for ' + (norm.id || selectedAccident.id));
                    setSelectedAccident(null);
                  }}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Process Claim
                </button>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
};

export default AccidentManagement;
