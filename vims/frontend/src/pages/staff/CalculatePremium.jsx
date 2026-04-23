import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalculator, FaCar, FaArrowLeft } from 'react-icons/fa';

const CalculatePremium = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    vehicleValue: '',
    coverageType: 'comprehensive',
    driverAge: '',
    driverExperience: ''
  });
  const [calculatedPremium, setCalculatedPremium] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const calculatePremium = () => {
    setLoading(true);
    
    // Simple premium calculation logic
    setTimeout(() => {
      const baseRate = formData.coverageType === 'comprehensive' ? 0.05 : 0.03;
      const vehicleValue = parseFloat(formData.vehicleValue) || 0;
      const age = parseInt(formData.driverAge) || 25;
      const experience = parseInt(formData.driverExperience) || 1;
      
      // Age factor
      let ageFactor = 1.0;
      if (age < 25) ageFactor = 1.5;
      else if (age > 60) ageFactor = 1.3;
      
      // Experience factor
      let experienceFactor = 1.0;
      if (experience < 2) experienceFactor = 1.4;
      else if (experience > 10) experienceFactor = 0.9;
      
      const premium = vehicleValue * baseRate * ageFactor * experienceFactor;
      
      setCalculatedPremium({
        annual: premium,
        monthly: premium / 12,
        quarterly: premium / 4
      });
      setLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/staff/dashboard')}
              className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FaArrowLeft />
              <span>Back to Dashboard</span>
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <FaCalculator className="mr-3 text-blue-600" />
                Premium Calculator
              </h1>
              <p className="text-gray-600 mt-1">Calculate insurance premiums for customers</p>
            </div>
          </div>
        </div>

        {/* Calculator Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Vehicle Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <FaCar className="mr-2 text-blue-600" />
                Vehicle Information
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Make</label>
                  <input
                    type="text"
                    value={formData.vehicleMake}
                    onChange={(e) => handleInputChange('vehicleMake', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Toyota"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Model</label>
                  <input
                    type="text"
                    value={formData.vehicleModel}
                    onChange={(e) => handleInputChange('vehicleModel', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Camry"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Year</label>
                  <input
                    type="date"
                    value={formData.vehicleYear ? `${formData.vehicleYear}-01-01` : ''}
                    onChange={(e) => {
                      const year = e.target.value ? new Date(e.target.value).getFullYear() : '';
                      handleInputChange('vehicleYear', year);
                    }}
                    max={new Date().toISOString().split('T')[0]}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Value (ETB)</label>
                  <input
                    type="number"
                    value={formData.vehicleValue}
                    onChange={(e) => handleInputChange('vehicleValue', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 500000"
                  />
                </div>
              </div>
            </div>

            {/* Driver & Coverage Information */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Driver & Coverage</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Coverage Type</label>
                  <select
                    value={formData.coverageType}
                    onChange={(e) => handleInputChange('coverageType', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="comprehensive">Comprehensive</option>
                    <option value="third-party">Third Party</option>
                    <option value="collision">Collision</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Driver Age</label>
                  <input
                    type="number"
                    value={formData.driverAge}
                    onChange={(e) => handleInputChange('driverAge', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 30"
                    min="18"
                    max="100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Driving Experience (Years)</label>
                  <input
                    type="number"
                    value={formData.driverExperience}
                    onChange={(e) => handleInputChange('driverExperience', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., 5"
                    min="0"
                    max="50"
                  />
                </div>

                <button
                  onClick={calculatePremium}
                  disabled={loading || !formData.vehicleValue}
                  className="w-full mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                  <FaCalculator />
                  <span>{loading ? 'Calculating...' : 'Calculate Premium'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Results */}
          {calculatedPremium && (
            <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Calculated Premium</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-lg shadow">
                  <p className="text-sm text-gray-600 mb-1">Annual Premium</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {calculatedPremium.annual.toLocaleString()} ETB
                  </p>
                </div>
                <div className="bg-white p-4 rounded-lg shadow">
                  <p className="text-sm text-gray-600 mb-1">Quarterly Premium</p>
                  <p className="text-2xl font-bold text-green-600">
                    {calculatedPremium.quarterly.toLocaleString()} ETB
                  </p>
                </div>
                <div className="bg-white p-4 rounded-lg shadow">
                  <p className="text-sm text-gray-600 mb-1">Monthly Premium</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {calculatedPremium.monthly.toLocaleString()} ETB
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-4">
                * This is an estimated premium based on the provided information. Final premium may vary based on additional factors.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CalculatePremium;
