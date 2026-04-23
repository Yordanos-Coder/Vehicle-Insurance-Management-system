import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../../api/auth';
import { 
  FaFileContract, 
  FaCar, 
  FaUser, 
  FaShieldAlt, 
  FaCalculator, 
  FaCheck, 
  FaTimes, 
  FaSignature, 
  FaCreditCard, 
  FaPercentage,
  FaEye,
  FaDownload,
  FaPrint,
  FaSpinner
} from 'react-icons/fa';

const ContractWorkflow = ({ user }) => {
  const navigate = useNavigate();
  const signaturePadRef = useRef();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [contractData, setContractData] = useState({

    vehicle: {
      make: '',
      model: '',
      year: '',
      plateNumber: '',
      color: '',
      engineNumber: '',
      value: 0
    },
    selectedPolicy: null,
    premiumCalculation: {
      vehicleValue: 0,
      annualPremiumPercentage: 0,
      annualPremiumAmount: 0,
      coverageDetails: {},
      breakdown: {}
    },
    signature: null,
    paymentMethod: 'bank_transfer'
  });
  
  const [policies, setPolicies] = useState([]);
  const [contractPreview, setContractPreview] = useState(null);
  
  useEffect(() => {
    fetchPolicies();
  }, []);
  
  const fetchPolicies = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user'))?.access_token;
      const response = await fetch(`${API_BASE}/admin/policies`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPolicies(data.data?.policies || []);
      }
    } catch (error) {
      console.error('Failed to fetch policies:', error);
    }
  };
  
  const calculatePremium = () => {
    if (!contractData.selectedPolicy || !contractData.vehicle.value) return;
    
    const vehicleValue = parseFloat(contractData.vehicle.value);
    const premiumPercentage = contractData.selectedPolicy.premiumRatePercent || 5;
    const annualPremiumAmount = (vehicleValue * premiumPercentage) / 100;
    
    const breakdown = {
      basePremium: annualPremiumAmount * 0.85,
      taxes: annualPremiumAmount * 0.10,
      fees: annualPremiumAmount * 0.05,
      total: annualPremiumAmount
    };
    
    setContractData(prev => ({
      ...prev,
      premiumCalculation: {
        vehicleValue,
        annualPremiumPercentage: premiumPercentage,
        annualPremiumAmount,
        coverageDetails: contractData.selectedPolicy.compensation || {},
        breakdown
      }
    }));
  };
  
  useEffect(() => {
    calculatePremium();
  }, [contractData.selectedPolicy, contractData.vehicle.value]);
  
  const handleStepSubmit = async () => {
    setError('');
    setLoading(true);
    
    try {
      switch (currentStep) {
        case 1:

          if (!contractData.vehicle.make || !contractData.vehicle.model || !contractData.vehicle.value) {
            throw new Error('Please fill in all vehicle information');
          }
          setCurrentStep(2);
          break;
          
        case 2:

          if (!contractData.selectedPolicy) {
            throw new Error('Please select an insurance policy');
          }
          setCurrentStep(3);
          break;
          
        case 3:

          await createContract();
          setCurrentStep(4);
          break;
          
        case 4:

          await signContract();
          setCurrentStep(5);
          break;
          
        case 5:

          await submitPayment();
          break;
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  
  const createContract = async () => {
    const token = JSON.parse(localStorage.getItem('user'))?.access_token;
    
    const contractPayload = {
      customerId: user._id,
      policyId: contractData.selectedPolicy._id,
      vehicleDetails: contractData.vehicle,
      premiumCalculation: contractData.premiumCalculation,
      policyType: contractData.selectedPolicy.category
    };
    
    const response = await fetch(`${API_BASE}/api/contracts/create`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(contractPayload)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to create contract');
    }
    
    const data = await response.json();
    setContractPreview(data.contract);
    setSuccess('Contract created successfully! Please review and sign.');
  };
  
  const signContract = async () => {

    const signatureData = `data:text/plain;base64,${btoa('Digital Signature: ' + user?.fullName + ' - ' + new Date().toISOString())}`;
    const token = JSON.parse(localStorage.getItem('user'))?.access_token;
    
    const response = await fetch(`${API_BASE}/api/contracts/${contractPreview._id}/sign`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        signatureData,
        ipAddress: 'client-ip',
        userAgent: navigator.userAgent
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to sign contract');
    }
    
    setSuccess('Contract signed successfully! Please proceed with payment.');
  };
  
  const submitPayment = async () => {
    const token = JSON.parse(localStorage.getItem('user'))?.access_token;
    
    const paymentPayload = {
      contractId: contractPreview._id,
      amount: contractData.premiumCalculation.annualPremiumAmount,
      paymentMethod: contractData.paymentMethod,
      currency: 'ETB'
    };
    
    const response = await fetch(`${API_BASE}/api/contracts/${contractPreview._id}/payment`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(paymentPayload)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to submit payment');
    }
    
    setSuccess('Payment submitted successfully! Your contract is now pending verification.');
    setTimeout(() => {
      navigate('/customer/contracts');
    }, 3000);
  };
  
  const clearSignature = () => {

    setContractData(prev => ({ ...prev, signature: null }));
  };
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">
                <FaCar className="inline mr-2" />
                Vehicle Information
              </h3>
              <p className="text-blue-700">Please provide accurate vehicle details for premium calculation.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Make</label>
                <input
                  type="text"
                  value={contractData.vehicle.make}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, make: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Toyota"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Model</label>
                <input
                  type="text"
                  value={contractData.vehicle.model}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, model: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Corolla"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
                <input
                  type="number"
                  value={contractData.vehicle.year}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, year: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 2020"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Plate Number</label>
                <input
                  type="text"
                  value={contractData.vehicle.plateNumber}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, plateNumber: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., AA-123456"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                <input
                  type="text"
                  value={contractData.vehicle.color}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, color: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., White"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vehicle Value (ETB) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={contractData.vehicle.value}
                  onChange={(e) => setContractData(prev => ({
                    ...prev,
                    vehicle: { ...prev.vehicle, value: e.target.value }
                  }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 500000"
                />
                <p className="text-sm text-gray-500 mt-1">Current market value of your vehicle</p>
              </div>
            </div>
          </div>
        );
        
      case 2:
        return (
          <div className="space-y-6">
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-green-900 mb-2">
                <FaShieldAlt className="inline mr-2" />
                Policy Selection
              </h3>
              <p className="text-green-700">Choose the insurance policy that best fits your needs.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {policies.map((policy) => (
                <div
                  key={policy._id}
                  className={`border-2 rounded-lg p-6 cursor-pointer transition-all ${
                    contractData.selectedPolicy?._id === policy._id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setContractData(prev => ({ ...prev, selectedPolicy: policy }))}
                >
                  <h4 className="font-semibold text-lg mb-2">{policy.title}</h4>
                  <p className="text-gray-600 mb-4">{policy.description}</p>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Premium Rate:</span>
                      <span className="font-semibold text-blue-600">
                        {policy.premiumRatePercent}% annually
                      </span>
                    </div>
                    
                    {contractData.vehicle.value && contractData.selectedPolicy?._id === policy._id && (
                      <div className="mt-4 p-3 bg-blue-100 rounded">
                        <div className="flex justify-between">
                          <span className="text-sm">Your Premium:</span>
                          <span className="font-bold text-blue-800">
                            ETB {contractData.premiumCalculation.annualPremiumAmount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {contractData.selectedPolicy?._id === policy._id && (
                    <div className="mt-4">
                      <FaCheck className="text-blue-500 text-xl" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            {contractData.selectedPolicy && contractData.vehicle.value && (
              <div className="bg-gray-50 p-6 rounded-lg">
                <h4 className="font-semibold mb-4">
                  <FaCalculator className="inline mr-2" />
                  Premium Calculation
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Vehicle Value:</span>
                        <span>ETB {contractData.premiumCalculation.vehicleValue.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Premium Rate:</span>
                        <span>{contractData.premiumCalculation.annualPremiumPercentage}%</span>
                      </div>
                      <div className="flex justify-between font-semibold text-lg border-t pt-2">
                        <span>Annual Premium:</span>
                        <span className="text-blue-600">
                          ETB {contractData.premiumCalculation.annualPremiumAmount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="font-medium mb-2">Coverage Details:</h5>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Third Party Liability:</span>
                        <span>ETB {(contractData.selectedPolicy.compensation?.propertyDamage || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Personal Accident:</span>
                        <span>ETB {(contractData.selectedPolicy.compensation?.injury || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Death Benefit:</span>
                        <span>ETB {(contractData.selectedPolicy.compensation?.death || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
        
      case 3:
        return (
          <div className="space-y-6">
            <div className="bg-yellow-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-yellow-900 mb-2">
                <FaFileContract className="inline mr-2" />
                Contract Review
              </h3>
              <p className="text-yellow-700">Please review your contract details before proceeding.</p>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="font-semibold text-lg mb-4">Insurance Contract Summary</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-medium text-gray-900 mb-3">Vehicle Information</h5>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Make & Model:</span>
                      <span>{contractData.vehicle.make} {contractData.vehicle.model}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Year:</span>
                      <span>{contractData.vehicle.year}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Plate Number:</span>
                      <span>{contractData.vehicle.plateNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Value:</span>
                      <span>ETB {contractData.vehicle.value.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h5 className="font-medium text-gray-900 mb-3">Policy Information</h5>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Policy Type:</span>
                      <span>{contractData.selectedPolicy?.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Premium Rate:</span>
                      <span>{contractData.premiumCalculation.annualPremiumPercentage}% annually</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span className="text-gray-600">Annual Premium:</span>
                      <span className="text-blue-600">
                        ETB {contractData.premiumCalculation.annualPremiumAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h5 className="font-medium text-blue-900 mb-2">Terms & Conditions</h5>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Policy is valid for 12 months from approval date</li>
                  <li>• Premium must be paid in full before policy activation</li>
                  <li>• Claims must be reported within 7 days of incident</li>
                  <li>• Policy covers the specified vehicle only</li>
                  <li>• All information provided must be accurate and complete</li>
                </ul>
              </div>
            </div>
          </div>
        );
        
      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-purple-900 mb-2">
                <FaSignature className="inline mr-2" />
                Digital Signature
              </h3>
              <p className="text-purple-700">Please sign the contract to proceed with payment.</p>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="font-semibold mb-4">Sign Your Contract</h4>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 mb-4">
                <div className="w-full h-48 border border-gray-200 rounded bg-gray-50 flex items-center justify-center">
                  <div className="text-center">
                    <FaSignature className="text-4xl text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">Click "Continue" to provide digital signature</p>
                    <p className="text-sm text-gray-500 mt-1">
                      Signature will be: {user?.fullName}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  By signing above, you agree to the terms and conditions of this insurance contract.
                </p>
                <button
                  type="button"
                  onClick={clearSignature}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        );
        
      case 5:
        return (
          <div className="space-y-6">
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-green-900 mb-2">
                <FaCreditCard className="inline mr-2" />
                Payment Information
              </h3>
              <p className="text-green-700">Complete your premium payment to activate your policy.</p>
            </div>
            
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="font-semibold mb-4">Payment Details</h4>
              
              <div className="mb-6">
                <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                  <span className="text-lg font-medium">Total Premium Amount:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    ETB {contractData.premiumCalculation.annualPremiumAmount.toLocaleString()}
                  </span>
                </div>
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                <select
                  value={contractData.paymentMethod}
                  onChange={(e) => setContractData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="cash">Cash Payment</option>
                </select>
              </div>
              
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h5 className="font-medium text-yellow-900 mb-2">Payment Instructions</h5>
                <div className="text-sm text-yellow-800">
                  {contractData.paymentMethod === 'bank_transfer' && (
                    <div>
                      <p className="mb-2">Please transfer the amount to:</p>
                      <ul className="space-y-1">
                        <li>• Bank: Commercial Bank of Ethiopia</li>
                        <li>• Account: 1234567890</li>
                        <li>• Account Name: VIMS Insurance</li>
                        <li>• Reference: Contract #{contractPreview?.contractNumber}</li>
                      </ul>
                    </div>
                  )}
                  {contractData.paymentMethod === 'mobile_money' && (
                    <div>
                      <p className="mb-2">Send payment via mobile money:</p>
                      <ul className="space-y-1">
                        <li>• Service: M-Birr / HelloCash</li>
                        <li>• Number: +251911123456</li>
                        <li>• Reference: Contract #{contractPreview?.contractNumber}</li>
                      </ul>
                    </div>
                  )}
                  {contractData.paymentMethod === 'cash' && (
                    <div>
                      <p>Please visit our office to make cash payment with this contract reference.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
        
      default:
        return null;
    }
  };
  
  const getStepTitle = () => {
    const titles = [
      '',
      'Vehicle Information',
      'Policy Selection',
      'Contract Review',
      'Digital Signature',
      'Payment'
    ];
    return titles[currentStep] || '';
  };
  
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Create Insurance Contract
          </h1>
          <p className="text-gray-600">
            Follow the steps below to create and sign your vehicle insurance contract
          </p>
        </div>
        
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[1, 2, 3, 4, 5].map((step) => (
              <div key={step} className="flex items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                    step <= currentStep
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {step < currentStep ? <FaCheck /> : step}
                </div>
                {step < 5 && (
                  <div
                    className={`w-16 h-1 mx-2 ${
                      step < currentStep ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          
          <div className="text-center mt-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Step {currentStep}: {getStepTitle()}
            </h2>
          </div>
        </div>
        
        {/* Error/Success Messages */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <FaTimes className="text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}
        
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center">
              <FaCheck className="text-green-500 mr-2" />
              <span className="text-green-700">{success}</span>
            </div>
          </div>
        )}
        
        {/* Step Content */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          {renderStepContent()}
        </div>
        
        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="px-6 py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <button
            onClick={handleStepSubmit}
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {loading && <FaSpinner className="animate-spin mr-2" />}
            {currentStep === 5 ? 'Submit Payment' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContractWorkflow;
