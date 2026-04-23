import React, { useState, useEffect } from 'react';
import { 
  FaCar, 
  FaMotorcycle, 
  FaTruck, 
  FaBus, 
  FaSearch,
  FaLightbulb,
  FaCheckCircle,
  FaExclamationTriangle
} from 'react-icons/fa';
import api from '../../api';
import { formatCurrency } from '../../utils/currency';
import { 
  ETHIOPIAN_VEHICLE_MAKES, 
  ETHIOPIAN_VEHICLE_TYPES, 
  POPULAR_ETHIOPIAN_COMBINATIONS 
} from '../../data/ethiopianVehicles';

const VehicleDetailsForm = ({ onVehicleChange, onPolicyRecommendations }) => {
  const [vehicleDetails, setVehicleDetails] = useState({
    make: '',
    model: '',
    year: '',
    engineSize: '',
    vehicleType: '',
    usage: 'personal',
    fuelType: 'gasoline',
    color: '',
    plateNumber: '',
    vin: ''
  });

  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [errors, setErrors] = useState({});
  const [availableModels, setAvailableModels] = useState([]);
  const [popularCombinations, setPopularCombinations] = useState([]);
  const vehicleTypes = ETHIOPIAN_VEHICLE_TYPES.map(type => ({
    value: type.type,
    label: type.label,
    icon: type.type === 'motorcycle' ? FaMotorcycle : 
          type.type === 'truck' ? FaTruck :
          type.type === 'bus' ? FaBus : FaCar,
    description: type.description,
    engineRange: type.engineRange,
    examples: type.examples
  }));

  const usageTypes = [
    { value: 'personal', label: 'Personal Use' },
    { value: 'commercial', label: 'Commercial Use' },
    { value: 'taxi', label: 'Taxi/Ride-share' },
    { value: 'business', label: 'Business Use' }
  ];

  const fuelTypes = [
    { value: 'gasoline', label: 'Gasoline' },
    { value: 'diesel', label: 'Diesel' },
    { value: 'electric', label: 'Electric' },
    { value: 'hybrid', label: 'Hybrid' }
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);

  const handleInputChange = (field, value) => {
    const updatedDetails = { ...vehicleDetails, [field]: value };
    setVehicleDetails(updatedDetails);
    onVehicleChange(updatedDetails);
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
    if (field === 'make') {
      const selectedMake = ETHIOPIAN_VEHICLE_MAKES.find(make => make.make === value);
      setAvailableModels(selectedMake ? selectedMake.models : []);

      setVehicleDetails(prev => ({ ...prev, model: '' }));
    }
    if (field === 'vehicleType') {
      const popular = POPULAR_ETHIOPIAN_COMBINATIONS.filter(combo => combo.type === value);
      setPopularCombinations(popular);
    }
    if (field === 'vehicleType' || field === 'engineSize' || field === 'usage') {
      if (updatedDetails.vehicleType && updatedDetails.make && updatedDetails.model) {
        setTimeout(() => getRecommendations(updatedDetails), 500);
      }
    }
  };

  const getRecommendations = async (details = vehicleDetails) => {
    if (!details.vehicleType) return;

    setLoading(true);
    try {
      const response = await api.post('/api/policies/recommend', details);
      
      if (response.data.success) {
        setRecommendations(response.data.data);
        onPolicyRecommendations(response.data.data);
      }
    } catch (error) {
      console.error('Failed to get recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!vehicleDetails.make) newErrors.make = 'Vehicle make is required';
    if (!vehicleDetails.model) newErrors.model = 'Vehicle model is required';
    if (!vehicleDetails.year) newErrors.year = 'Vehicle year is required';
    if (!vehicleDetails.vehicleType) newErrors.vehicleType = 'Vehicle type is required';
    // Estimated value removed from form

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleGetRecommendations = () => {
    if (validateForm()) {
      getRecommendations();
    }
  };

  return (
    <div className="space-y-6">
      {/* Vehicle Basic Information */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center mb-4">
          <FaCar className="text-blue-600 text-xl mr-3" />
          <h3 className="text-lg font-semibold text-gray-800">Vehicle Information</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vehicle Make *
            </label>
            <select
              value={vehicleDetails.make}
              onChange={(e) => handleInputChange('make', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select Vehicle Make</option>
              {ETHIOPIAN_VEHICLE_MAKES.map(make => (
                <option key={make.make} value={make.make}>
                  {make.make} ({make.country}) - {make.popularity} Popularity
                </option>
              ))}
            </select>
            {errors.make && <p className="text-red-500 text-sm mt-1">{errors.make}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vehicle Model *
            </label>
            <select
              value={vehicleDetails.model}
              onChange={(e) => handleInputChange('model', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={!vehicleDetails.make}
            >
              <option value="">Select Vehicle Model</option>
              {availableModels.map(model => (
                <option key={model.model} value={model.model}>
                  {model.model} ({model.years})
                </option>
              ))}
            </select>
            {!vehicleDetails.make && (
              <p className="text-gray-500 text-sm mt-1">Select a make first</p>
            )}
            {errors.model && <p className="text-red-500 text-sm mt-1">{errors.model}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Year *
            </label>
            <select
              value={vehicleDetails.year}
              onChange={(e) => handleInputChange('year', e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select Year</option>
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            {errors.year && <p className="text-red-500 text-sm mt-1">{errors.year}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Engine Size (cc)
            </label>
            {vehicleDetails.make && vehicleDetails.model && availableModels.length > 0 ? (
              <select
                value={vehicleDetails.engineSize}
                onChange={(e) => handleInputChange('engineSize', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select Engine Size</option>
                {availableModels
                  .find(m => m.model === vehicleDetails.model)?.engineSizes
                  ?.map(size => (
                    <option key={size} value={size}>{size}cc</option>
                  )) || []
                }
              </select>
            ) : (
              <input
                type="number"
                value={vehicleDetails.engineSize}
                onChange={(e) => handleInputChange('engineSize', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., 1600, 2000, 3000"
              />
            )}
          </div>

          {/* Estimated value removed per request */}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fuel Type
            </label>
            {vehicleDetails.make && vehicleDetails.model && availableModels.length > 0 ? (
              <select
                value={vehicleDetails.fuelType}
                onChange={(e) => handleInputChange('fuelType', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {availableModels
                  .find(m => m.model === vehicleDetails.model)?.fuelTypes
                  ?.map(fuel => (
                    <option key={fuel} value={fuel.toLowerCase()}>{fuel}</option>
                  )) || fuelTypes.map(fuel => (
                    <option key={fuel.value} value={fuel.value}>{fuel.label}</option>
                  ))
                }
              </select>
            ) : (
              <select
                value={vehicleDetails.fuelType}
                onChange={(e) => handleInputChange('fuelType', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {fuelTypes.map(fuel => (
                  <option key={fuel.value} value={fuel.value}>{fuel.label}</option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Vehicle Type Selection */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Vehicle Type *</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {vehicleTypes.map(type => {
            const IconComponent = type.icon;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handleInputChange('vehicleType', type.value)}
                className={`p-4 border-2 rounded-lg transition-all text-left ${
                  vehicleDetails.vehicleType === type.value
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center mb-2">
                  <span className="text-2xl mr-2">{type.icon === FaCar ? '🚗' : 
                    type.icon === FaMotorcycle ? '🏍️' : 
                    type.icon === FaTruck ? '🚚' : 
                    type.icon === FaBus ? '🚌' : '🚗'}</span>
                  <span className="font-medium">{type.label}</span>
                </div>
                <p className="text-xs text-gray-600 mb-1">{type.description}</p>
                <p className="text-xs text-blue-600 font-medium">{type.engineRange}</p>
              </button>
            );
          })}
        </div>
        {errors.vehicleType && <p className="text-red-500 text-sm mt-2">{errors.vehicleType}</p>}
        
        {/* Popular Combinations for Selected Type */}
        {popularCombinations.length > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-2">Popular {vehicleDetails.vehicleType} models in Ethiopia:</h4>
            <div className="flex flex-wrap gap-2">
              {popularCombinations.slice(0, 6).map((combo, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    handleInputChange('make', combo.make);
                    setTimeout(() => handleInputChange('model', combo.model), 100);
                  }}
                  className="px-3 py-1 bg-white border border-blue-200 rounded-full text-sm text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  {combo.make} {combo.model}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Usage Type */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Vehicle Usage</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {usageTypes.map(usage => (
            <button
              key={usage.value}
              type="button"
              onClick={() => handleInputChange('usage', usage.value)}
              className={`p-3 border-2 rounded-lg text-left transition-all ${
                vehicleDetails.usage === usage.value
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="font-medium">{usage.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Get Recommendations Button */}
      <div className="text-center">
        <button
          type="button"
          onClick={handleGetRecommendations}
          disabled={loading}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center mx-auto"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Getting Recommendations...
            </>
          ) : (
            <>
              <FaLightbulb className="mr-2" />
              Get Policy Recommendations
            </>
          )}
        </button>
      </div>

      {/* Recommendations Display */}
      {recommendations && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FaCheckCircle className="text-green-600 mr-2" />
            Recommended Policies ({recommendations.recommendedPolicies.length})
          </h3>

          <div className="space-y-4">
            {recommendations.recommendedPolicies.map((policy, index) => (
              <div key={policy._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold text-gray-900">{policy.title}</h4>
                    <p className="text-sm text-gray-600">{policy.category} - {policy.subCategory}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-blue-600">{formatCurrency(policy.estimatedPremium)}</p>
                    <p className="text-xs text-gray-500">Match: {policy.matchScore}%</p>
                  </div>
                </div>
                <p className="text-sm text-gray-700 mb-2">{policy.recommendationReason}</p>
                <div className="flex items-center text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    policy.matchScore >= 80 ? 'bg-green-100 text-green-800' :
                    policy.matchScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {policy.matchScore >= 80 ? 'Excellent Match' :
                     policy.matchScore >= 60 ? 'Good Match' : 'Fair Match'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Requirements */}
          {recommendations.requirements && (
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
              <h4 className="font-semibold text-gray-800 mb-2 flex items-center">
                <FaExclamationTriangle className="text-yellow-600 mr-2" />
                Requirements
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h5 className="font-medium text-gray-700 mb-1">Mandatory:</h5>
                  <ul className="text-sm text-gray-600 list-disc list-inside">
                    {recommendations.requirements.mandatory.map((req, index) => (
                      <li key={index}>{req}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5 className="font-medium text-gray-700 mb-1">Documents Needed:</h5>
                  <ul className="text-sm text-gray-600 list-disc list-inside">
                    {recommendations.requirements.documents.slice(0, 3).map((doc, index) => (
                      <li key={index}>{doc}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VehicleDetailsForm;
