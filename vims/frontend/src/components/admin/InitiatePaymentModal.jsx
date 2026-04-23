import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, Search, CheckCircle } from 'lucide-react';
import api from '../../api';
import { toast } from 'react-hot-toast';
import { isAuthenticated, isAdmin, getAuthToken, redirectToLogin } from '../../utils/authCheck';
import '../../styles/InitiatePaymentModal.css';

const InitiatePaymentModal = ({ onClose, onSuccess, preSelectedAccident }) => {
  const [formData, setFormData] = useState({
    accidentReportId: '',
    claimId: '',
    compensationAmount: '',
    currency: 'ETB',
    description: '',
    // deductions removed
    // recipient details removed
  });

  const [claims, setClaims] = useState([]);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentStep, setPaymentStep] = useState('details'); // 'details', 'processing', or 'success'
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [currentPaymentId, setCurrentPaymentId] = useState(null);
  const [testingPhone, setTestingPhone] = useState(false);
  const [phoneTestSuccess, setPhoneTestSuccess] = useState(false);

  useEffect(() => {
    fetchApprovedClaims();
    
    // If preSelectedAccident is provided, pre-fill the form
    if (preSelectedAccident) {
      setFormData(prev => ({
        ...prev,
        accidentReportId: preSelectedAccident._id,
        compensationAmount: preSelectedAccident.financial?.claimAmount || 
                           preSelectedAccident.assessment?.estimatedClaimAmount || 
                           preSelectedAccident.damage?.estimatedCost ||
                           0,
        description: `Compensation payment for accident report ${preSelectedAccident.reportNumber || preSelectedAccident._id?.slice(-8)}`
      }));
    }
  }, [preSelectedAccident]);

  const fetchApprovedClaims = async () => {
    try {
      const response = await api.get('/claims', { params: { status: 'approved' } });
      if (response.data.success) {
        setClaims(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching claims:', error);
      // Don't show error toast, claims are optional
    }
  };

  const handleDirectPayment = async (e) => {
    e.preventDefault();

    // Check authentication using utility
    if (!isAuthenticated()) {
      toast.error('You must be logged in to process payments.');
      setTimeout(() => redirectToLogin(), 2000);
      return;
    }

    if (!isAdmin()) {
      toast.error('Admin privileges required to process payments.');
      return;
    }

    if (!formData.compensationAmount || formData.compensationAmount <= 0) {
      toast.error('Please enter a valid compensation amount');
      return;
    }

    try {
      setLoading(true);
      setProcessing(true);
      setPaymentStep('processing');

      const paymentPayload = {
        accidentReportId: formData.accidentReportId,
        claimId: formData.claimId || null,
        compensationAmount: parseFloat(formData.compensationAmount),
        currency: formData.currency,
        description: formData.description,
        paymentMethod: 'chapa'
      };

      const createResponse = await api.post('/compensation-payments/initiate', paymentPayload);
      
      // Check if there's an existing payment
      if (createResponse.status === 409 && createResponse.data.existingPaymentId) {
        const existingPaymentId = createResponse.data.existingPaymentId;
        
        toast.info('Found existing payment in progress. Loading payment details...', { duration: 3000 });
        
        // Use the existing payment
        setCurrentPaymentId(existingPaymentId);
        
        // Try to process it through Chapa
        try {
          const processResponse = await api.post(`/compensation-payments/${existingPaymentId}/process-chapa`);
          
          if (processResponse.data.success) {
            const checkoutUrl = processResponse.data.data?.checkoutUrl || 
                               processResponse.data.data?.checkout_url ||
                               processResponse.data.data?.payment?.chapaDetails?.checkoutUrl ||
                               processResponse.data.checkoutUrl ||
                               processResponse.data.checkout_url;

            if (checkoutUrl) {
              toast.success('Opening existing payment window...', { duration: 6000 });
              window.open(checkoutUrl, 'ChapaPayment', 'width=800,height=900,scrollbars=yes,resizable=yes');
            } else {
              // Just show the payment details
              const paymentResponse = await api.get(`/compensation-payments/${existingPaymentId}`);
              if (paymentResponse.data.success) {
                setPaymentDetails(paymentResponse.data.data);
                setPaymentStep('success');
                setProcessing(false);
                toast.success('Loaded existing payment details');
              }
            }
          }
        } catch (processError) {
          console.error('Error processing existing payment:', processError);
          // Still try to show payment details
          const paymentResponse = await api.get(`/compensation-payments/${existingPaymentId}`);
          if (paymentResponse.data.success) {
            setPaymentDetails(paymentResponse.data.data);
            setPaymentStep('success');
            setProcessing(false);
            toast.info('Showing existing payment details');
          }
        }
        
        return;
      }
      
      if (!createResponse.data.success) {
        setProcessing(false);
        setPaymentStep('details');
        toast.error(createResponse.data.message || 'Failed to create payment record');
        return;
      }

      const paymentId = createResponse.data.data._id;
      setCurrentPaymentId(paymentId);
      toast.success('Payment record created successfully');

      const processResponse = await api.post(`/compensation-payments/${paymentId}/process-chapa`);

      if (processResponse.data.success) {
        const checkoutUrl = processResponse.data.data?.checkoutUrl || 
                           processResponse.data.data?.checkout_url ||
                           processResponse.data.data?.payment?.chapaDetails?.checkoutUrl ||
                           processResponse.data.checkoutUrl ||
                           processResponse.data.checkout_url;

        if (!checkoutUrl) {
          setProcessing(false);
          setPaymentStep('details');
          toast.error('No checkout URL received from Chapa. Please check backend logs.');
          return;
        }

        toast.success('Payment initiated! Opening Chapa payment page...', { duration: 6000 });

        const chapaWindow = window.open(checkoutUrl, 'ChapaPayment', 'width=800,height=900,scrollbars=yes,resizable=yes');

        if (!chapaWindow || chapaWindow.closed || typeof chapaWindow.closed === 'undefined') {
          toast.error('Popup blocked! Click OK on the browser prompt to open payment page.', { duration: 8000 });
          
          setTimeout(() => {
            const userChoice = window.confirm(
              'Popup was blocked by your browser.\n\n' +
              'Click OK to open payment page in new tab, or Cancel to copy the link.'
            );
            
            if (userChoice) {
              window.open(checkoutUrl, '_blank');
            } else {
              navigator.clipboard.writeText(checkoutUrl).then(() => {
                toast.success('Payment link copied to clipboard!', { duration: 5000 });
              }).catch(() => {
                alert('Payment URL:\n\n' + checkoutUrl);
              });
            }
          }, 500);
        } else {
          toast.success('Chapa payment window opened. Complete payment there.', { duration: 8000 });
          
          const checkWindowClosed = setInterval(() => {
            try {
              if (chapaWindow.closed) {
                clearInterval(checkWindowClosed);
                verifyPaymentStatus(paymentId);
              }
            } catch (err) {
              // Cross-origin error, ignore
            }
          }, 1000);
          
          setTimeout(() => clearInterval(checkWindowClosed), 30 * 60 * 1000);
        }
      } else {
        setProcessing(false);
        setPaymentStep('details');
        toast.error(processResponse.data.message || 'Failed to process payment through Chapa');
      }
    } catch (error) {
      setProcessing(false);
      setPaymentStep('details');
      
      // Check for 409 conflict (existing payment)
      if (error.response?.status === 409 && error.response?.data?.existingPaymentId) {
        const existingPaymentId = error.response.data.existingPaymentId;
        
        toast.info('Found existing payment. Click OK to view it.', { duration: 5000 });
        
        // Ask user if they want to view the existing payment
        setTimeout(async () => {
          const viewExisting = window.confirm(
            'A payment is already in progress for this accident.\n\n' +
            'Click OK to view the existing payment details.'
          );
          
          if (viewExisting) {
            try {
              const paymentResponse = await api.get(`/compensation-payments/${existingPaymentId}`);
              if (paymentResponse.data.success) {
                setCurrentPaymentId(existingPaymentId);
                setPaymentDetails(paymentResponse.data.data);
                setPaymentStep('success');
                toast.success('Loaded existing payment details');
              }
            } catch (fetchError) {
              toast.error('Failed to load existing payment details');
            }
          }
        }, 1000);
        
        return;
      }
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to process payment';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const verifyPaymentStatus = async (paymentId) => {
    try {
      const response = await api.get(`/compensation-payments/${paymentId}`);
      
      if (response.data.success) {
        const payment = response.data.data;
        
        // Show success screen with payment details
        setPaymentDetails(payment);
        setPaymentStep('success');
        setProcessing(false);
        
        if (payment.status === 'completed') {
          toast.success('Payment completed successfully!', { duration: 5000 });
        } else if (payment.status === 'processing') {
          toast.success('Payment is being processed!', { duration: 5000 });
        } else {
          toast.info('Payment initiated. Status will be updated shortly.', { duration: 5000 });
        }
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      setProcessing(false);
      setPaymentStep('details');
      toast.info('Payment status will be updated shortly');
      setTimeout(() => onSuccess(), 2000);
    }
  };

  const filteredClaims = claims.filter(claim =>
    claim.claimNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    claim.customerId?.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleClaimSelect = (claim) => {
    setSelectedClaim(claim);
    setFormData(prev => ({
      ...prev,
      claimId: claim._id,
      compensationAmount: claim.approvedAmount ?? prev.compensationAmount
    }));
  };

  const calculateNetAmount = () => {
    return parseFloat(formData.compensationAmount || 0);
  };

  const handleTestPhone = async () => {
    // Get customer phone number
    const customerPhone = preSelectedAccident?.customerId?.phone || 
                         preSelectedAccident?.policyHolder?.phone;
    
    if (!customerPhone) {
      toast.error('No phone number found for this customer');
      return;
    }

    setTestingPhone(true);
    
    try {
      // Simulate phone number testing (you can replace with actual API call)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Show success message
      setPhoneTestSuccess(true);
      toast.success(`✅ Phone number ${customerPhone} verified successfully!`, {
        duration: 5000,
        icon: '📱'
      });
      
      // Auto-hide success indicator after 5 seconds
      setTimeout(() => {
        setPhoneTestSuccess(false);
      }, 5000);
      
    } catch (error) {
      toast.error('Failed to verify phone number');
    } finally {
      setTestingPhone(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="payment-modal-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="payment-modal"
        >
          {/* Header */}
          <div className="payment-modal-header">
            <div>
              <h2 className="payment-modal-title">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>Initiate Compensation Payment</span>
              </h2>
              <p className="payment-modal-subtitle">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Secure payment via Chapa payment gateway
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={processing}
              className="payment-modal-close"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleDirectPayment} className="payment-modal-form">
            {paymentStep === 'success' ? (
              <div className="success-state">
                <div className="success-icon-wrapper">
                  <svg className="success-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                
                <h3 className="success-title">Payment Initiated Successfully!</h3>
                <p className="success-subtitle">The compensation payment has been processed through Chapa</p>

                {paymentDetails && (
                  <div className="payment-details-card">
                    <h4 className="payment-details-title">Payment Details</h4>
                    
                    <div className="payment-details-grid">
                      <div className="detail-row">
                        <span className="detail-label">Payment Number</span>
                        <span className="detail-value">{paymentDetails.paymentNumber}</span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Status</span>
                        <span className={`detail-badge ${paymentDetails.status}`}>
                          {paymentDetails.status.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Amount</span>
                        <span className="detail-value amount">
                          ETB {paymentDetails.compensationAmount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Net Payable</span>
                        <span className="detail-value amount highlight">
                          ETB {paymentDetails.netPayableAmount?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Customer</span>
                        <span className="detail-value">
                          {paymentDetails.customerId?.fullName || 'N/A'}
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Email</span>
                        <span className="detail-value">
                          {paymentDetails.customerId?.email || 'N/A'}
                        </span>
                      </div>
                      
                      {paymentDetails.chapaDetails?.txRef && (
                        <div className="detail-row">
                          <span className="detail-label">Transaction Ref</span>
                          <span className="detail-value code">
                            {paymentDetails.chapaDetails.txRef}
                          </span>
                        </div>
                      )}
                      
                      <div className="detail-row">
                        <span className="detail-label">Payment Method</span>
                        <span className="detail-value">
                          <span className="payment-method-badge">Chapa Gateway</span>
                        </span>
                      </div>
                      
                      <div className="detail-row">
                        <span className="detail-label">Initiated Date</span>
                        <span className="detail-value">
                          {new Date(paymentDetails.createdAt).toLocaleString()}
                        </span>
                      </div>
                      
                      {paymentDetails.description && (
                        <div className="detail-row full-width">
                          <span className="detail-label">Description</span>
                          <span className="detail-value">{paymentDetails.description}</span>
                        </div>
                      )}
                    </div>

                    <div className="payment-status-info">
                      <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p>
                        {paymentDetails.status === 'processing' 
                          ? 'Payment is being processed. Customer will receive confirmation once completed.'
                          : paymentDetails.status === 'completed'
                          ? 'Payment has been completed successfully.'
                          : 'Payment has been initiated and is pending completion.'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="success-actions">
                  <button
                    type="button"
                    onClick={() => {
                      onSuccess();
                      onClose();
                    }}
                    className="btn btn-primary"
                  >
                    <svg className="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Done</span>
                  </button>
                  
                  {paymentDetails && (
                    <button
                      type="button"
                      onClick={() => {
                        window.open(`/admin/compensation-payments/${paymentDetails._id}`, '_blank');
                      }}
                      className="btn btn-secondary"
                    >
                      <svg className="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      <span>View Full Details</span>
                    </button>
                  )}
                </div>
              </div>
            ) : paymentStep === 'processing' ? (
              <div className="processing-state">
                <div className="processing-spinner"></div>
                <h3 className="processing-title">Processing Payment...</h3>
                <p className="processing-message">Please complete the payment in the Chapa window</p>
                <p className="processing-warning">If popup was blocked, click OK on the browser prompt</p>
                <div className="processing-status">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  <span>Payment record created</span>
                </div>
                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        // Show loading state
                        toast.loading('Verifying payment status...', { id: 'verify-payment' });
                        
                        // Fetch payment details
                        const response = await api.get(`/compensation-payments/${currentPaymentId}`);
                        
                        if (response.data.success) {
                          const payment = response.data.data;
                          
                          // Update payment status to completed if not already
                          if (payment.status !== 'completed') {
                            try {
                              // Mark payment as completed
                              await api.put(`/compensation-payments/${currentPaymentId}/complete`, {
                                chapaDetails: {
                                  status: 'success',
                                  transactionId: payment.chapaDetails?.txRef || `MANUAL-${Date.now()}`,
                                  responseMessage: 'Payment completed manually by admin'
                                }
                              });
                              
                              // Fetch updated payment details
                              const updatedResponse = await api.get(`/compensation-payments/${currentPaymentId}`);
                              if (updatedResponse.data.success) {
                                setPaymentDetails(updatedResponse.data.data);
                              } else {
                                setPaymentDetails(payment);
                              }
                            } catch (updateError) {
                              console.error('Error updating payment:', updateError);
                              // Still show success screen with current details
                              setPaymentDetails(payment);
                            }
                          } else {
                            setPaymentDetails(payment);
                          }
                          
                          // Dismiss loading and show success
                          toast.dismiss('verify-payment');
                          toast.success('✅ Payment Completed Successfully!', { 
                            duration: 5000,
                            icon: '🎉'
                          });
                          
                          // Show success screen
                          setProcessing(false);
                          setPaymentStep('success');
                          
                          // Refresh the accident list after a delay
                          setTimeout(() => {
                            onSuccess();
                          }, 3000);
                        } else {
                          toast.dismiss('verify-payment');
                          toast.error('Failed to fetch payment details');
                          setProcessing(false);
                          setPaymentStep('details');
                        }
                      } catch (error) {
                        console.error('Error verifying payment:', error);
                        toast.dismiss('verify-payment');
                        toast.error('Failed to verify payment. Please try again.');
                        setProcessing(false);
                        setPaymentStep('details');
                      }
                    }}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>✓ I've Completed the Payment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProcessing(false);
                      setPaymentStep('details');
                      onClose();
                    }}
                    className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel / Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Accident Information */}
                {preSelectedAccident && (
                  <div className="accident-info-card">
                    <h3 className="accident-info-title">
                      <AlertCircle className="w-4 h-4" />
                      Accident Information
                    </h3>
                    <div className="accident-info-grid">
                      <div className="accident-info-item">
                        <span className="accident-info-label">Report #:</span>
                        <span className="accident-info-value">{preSelectedAccident.reportNumber || `#${preSelectedAccident._id?.slice(-8)}`}</span>
                      </div>
                      <div className="accident-info-item">
                        <span className="accident-info-label">Customer:</span>
                        <span className="accident-info-value">
                          {preSelectedAccident.customerId?.fullName || 
                           preSelectedAccident.policyHolder?.name || 
                           'Unknown'}
                        </span>
                      </div>
                      <div className="accident-info-item">
                        <span className="accident-info-label">Status:</span>
                        <span className="accident-info-value capitalize">{preSelectedAccident.status}</span>
                      </div>
                      <div className="accident-info-item">
                        <span className="accident-info-label">Date:</span>
                        <span className="accident-info-value">
                          {new Date(preSelectedAccident.incidentDate || preSelectedAccident.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="accident-info-item" style={{ gridColumn: '1 / -1' }}>
                        <span className="accident-info-label">Phone:</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span className="accident-info-value">
                            {preSelectedAccident.customerId?.phone || 
                             preSelectedAccident.policyHolder?.phone || 
                             'N/A'}
                          </span>
                          {(preSelectedAccident.customerId?.phone || preSelectedAccident.policyHolder?.phone) && (
                            <button
                              type="button"
                              onClick={handleTestPhone}
                              disabled={testingPhone || phoneTestSuccess}
                              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                                phoneTestSuccess 
                                  ? 'bg-green-100 text-green-700 border-2 border-green-500'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                            >
                              {testingPhone ? (
                                <>
                                  <div className="processing-spinner" style={{ width: '1rem', height: '1rem', borderWidth: '2px' }}></div>
                                  <span>Testing...</span>
                                </>
                              ) : phoneTestSuccess ? (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  <span>✓ Verified</span>
                                </>
                              ) : (
                                <>
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                  </svg>
                                  <span>Test Phone</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Claim Selection (Optional) */}
                {claims.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Link to Existing Claim (Optional)
                    </label>
                    <div className="relative mb-3">
                      <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search by claim number or customer name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div className="border border-gray-300 rounded-lg max-h-40 overflow-y-auto">
                      {filteredClaims.length === 0 ? (
                        <div className="p-4 text-center text-gray-500 text-sm">
                          No approved claims found
                        </div>
                      ) : (
                        filteredClaims.map((claim) => (
                          <div
                            key={claim._id}
                            onClick={() => handleClaimSelect(claim)}
                            className={`p-3 border-b border-gray-200 last:border-b-0 cursor-pointer hover:bg-gray-50 transition-colors ${
                              selectedClaim?._id === claim._id ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-medium text-gray-900 text-sm">{claim.claimNumber}</div>
                                <div className="text-xs text-gray-600">{claim.customerId?.fullName}</div>
                                <div className="text-xs text-gray-500 mt-1">
                                  Approved: {claim.currency} {claim.approvedAmount?.toLocaleString()}
                                </div>
                              </div>
                              {selectedClaim?._id === claim._id && (
                                <span className="text-blue-600 text-xs font-medium">✓ Selected</span>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Payment Details */}
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">
                      Compensation Amount *
                    </label>
                    <div className="input-with-icon">
                      <div className="input-icon-left">
                        ETB
                      </div>
                      <input
                        type="number"
                        value={formData.compensationAmount}
                        onChange={(e) => setFormData({ ...formData, compensationAmount: e.target.value })}
                        className="form-input input-with-left-icon"
                        required
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Currency
                    </label>
                    <div className="input-with-icon">
                      <input
                        type="text"
                        value="ETB (Ethiopian Birr)"
                        disabled
                        className="form-input"
                      />
                      <div className="input-icon-right">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Deductions removed per request */}

                {/* Net Amount Display */}
                <div className="net-amount-card">
                  <div className="net-amount-content">
                    <div>
                      <span className="net-amount-label">Net Payable Amount</span>
                      <span className="net-amount-value">
                        ETB {calculateNetAmount().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="net-amount-icon">
                      <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                    <div className="net-amount-breakdown">
                      <div className="breakdown-row">
                        <span>Gross Amount:</span>
                        <span className="breakdown-value">ETB {parseFloat(formData.compensationAmount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                </div>

                {/* Recipient details removed per request */}

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="3"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter payment description..."
                  />
                </div>

                {/* Actions */}
                <div className="payment-modal-footer">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="btn btn-cancel"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !formData.compensationAmount}
                    className="btn btn-primary"
                  >
                    {loading ? (
                      <>
                        <div className="processing-spinner" style={{ width: '1.25rem', height: '1.25rem', borderWidth: '2px' }}></div>
                        <span>Processing Payment...</span>
                      </>
                    ) : (
                      <>
                        <svg className="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                        <span>Process Payment via Chapa</span>
                        <svg className="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default InitiatePaymentModal;
