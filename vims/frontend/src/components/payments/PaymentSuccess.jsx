import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './PaymentSuccess.css';

const PaymentSuccess = () => {
  const [paymentStatus, setPaymentStatus] = useState('verifying');
  const [paymentDetails, setPaymentDetails] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    verifyPayment();
  }, [location]);

  const verifyPayment = async () => {
    try {
      const urlParams = new URLSearchParams(location.search);
      const paymentId = urlParams.get('payment_id');
      const txRef = urlParams.get('tx_ref');

      if (paymentId || txRef) {
        const token = localStorage.getItem('token');
        if (paymentId) {
          const response = await axios.get(`/api/payments/verify/${paymentId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (response.data.success) {
            setPaymentDetails(response.data.data);
            setPaymentStatus('success');
            return;
          }
        }
        if (txRef) {
          const response = await axios.get(`/api/payments/verify/${txRef}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (response.data.success) {
            setPaymentDetails(response.data.data);
            setPaymentStatus('success');
            return;
          }
        }
      }

      setPaymentStatus('failed');
    } catch (error) {
      console.error('Payment verification error:', error);
      setPaymentStatus('failed');
    }
  };

  const downloadCertificate = async () => {
    if (paymentDetails?.policy?.documents?.certificateUrl) {

      window.open(paymentDetails.policy.documents.certificateUrl, '_blank');
    }
  };

  return (
    <div className="payment-success-container">
      <div className="payment-success-card">
        {paymentStatus === 'verifying' && (
          <div className="verifying-state">
            <div className="spinner"></div>
            <h2>Verifying Your Payment</h2>
            <p>Please wait while we confirm your payment...</p>
          </div>
        )}

        {paymentStatus === 'success' && paymentDetails && (
          <div className="success-state">
            <div className="success-icon">✅</div>
            <h2>Payment Successful!</h2>
            <p>Your vehicle insurance has been activated successfully.</p>
            
            <div className="payment-details">
              <div className="detail-item">
                <span>Policy Number:</span>
                <strong>{paymentDetails.policy?.policyNumber}</strong>
              </div>
              <div className="detail-item">
                <span>Amount Paid:</span>
                <strong>ETB {paymentDetails.payment?.amount?.toLocaleString()}</strong>
              </div>
              <div className="detail-item">
                <span>Vehicle:</span>
                <strong>{paymentDetails.vehicle?.make} {paymentDetails.vehicle?.model}</strong>
              </div>
              <div className="detail-item">
                <span>Payment Date:</span>
                <strong>{new Date(paymentDetails.payment?.paymentDate).toLocaleDateString()}</strong>
              </div>
            </div>

            <div className="success-actions">
              <button onClick={downloadCertificate} className="btn-primary">
                Download Insurance Certificate
              </button>
              <Link to="/policies" className="btn-secondary">
                View My Policies
              </Link>
              <Link to="/dashboard" className="btn-outline">
                Go to Dashboard
              </Link>
            </div>
          </div>
        )}

        {paymentStatus === 'failed' && (
          <div className="failed-state">
            <div className="error-icon">❌</div>
            <h2>Payment Failed</h2>
            <p>There was an issue processing your payment. Please try again.</p>
            <div className="failed-actions">
              <button onClick={() => navigate(-1)} className="btn-primary">
                Try Again
              </button>
              <Link to="/policies" className="btn-secondary">
                Back to Policies
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
