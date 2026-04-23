import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
const Payment = () => {
  const { policyId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [policy, setPolicy] = useState(null);
  const [paymentType, setPaymentType] = useState('premium_payment');
  const [installmentNumber, setInstallmentNumber] = useState(1);

  useEffect(() => {
    fetchPolicyDetails();
  }, [policyId]);

  const fetchPolicyDetails = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/policies/${policyId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const payload = response?.data?.data || response?.data;
      setPolicy(payload);
    } catch (error) {
      setError('Failed to load policy details');
    }
  };

  const handlePayment = async () => {
    let win = null;
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      if (!token) throw new Error('You must be signed in to make a payment');
      try {
        win = window.open('', '_blank');
        if (!win) {
          throw new Error('Popup blocked. Please allow popups for this site.');
        }
        win.document.write('<p>Redirecting to secure checkout...</p>');
      } catch (e) {
        win = null;
      }

      const response = await axios.post('/api/payments/initialize',
        {
          policyId,
          paymentType,
          ...(paymentType === 'installment' && { installmentNumber })
        },
        {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 45000
        }
      );

      const body = response?.data || {};
      if (!body.success) {
        throw new Error(body.message || 'Payment initialization failed');
      }
      const paymentUrl = body.data?.paymentUrl || body.data?.checkout_url || body.data?.payment_url || body.data?.checkoutUrl;
      if (!paymentUrl) {
        throw new Error('Payment gateway did not provide a checkout URL');
      }
      if (win) {
        win.location.href = paymentUrl;
      } else {
        window.location.href = paymentUrl;
      }
    } catch (error) {
      const msg = error.response?.data?.message || error.message || 'Payment initialization failed';
      setError(msg);

      try { if (win && !win.closed) win.close(); } catch (e) {}
    } finally {
      setLoading(false);
    }
  };

  if (!policy) {
    return <div className="loading">Loading policy details...</div>;
  }

  return (
    <div className="payment-container">
      <div className="payment-card">
        <div className="payment-header">
          <h2>Insurance Payment</h2>
          <div className="policy-badge">Policy: {policy.policyNumber}</div>
        </div>

        <div className="payment-details">
          <div className="vehicle-info">
            <h3>Vehicle Information</h3>
            <p><strong>Vehicle:</strong> {policy.vehicle.make} {policy.vehicle.model}</p>
            <p><strong>Plate Number:</strong> {policy.vehicle.plateNumber}</p>
            <p><strong>Coverage:</strong> {policy.coverageType.replace('_', ' ').toUpperCase()}</p>
            <p><strong>Insurance Company:</strong> {policy.insuranceCompany}</p>
          </div>

          <div className="payment-options">
            <h3>Payment Options</h3>
            <div className="payment-type-selector">
              <label>
                <input
                  type="radio"
                  value="premium_payment"
                  checked={paymentType === 'premium_payment'}
                  onChange={(e) => setPaymentType(e.target.value)}
                />
                Annual Premium
              </label>
              
              <label>
                <input
                  type="radio"
                  value="renewal_fee"
                  checked={paymentType === 'renewal_fee'}
                  onChange={(e) => setPaymentType(e.target.value)}
                />
                Renewal Fee
              </label>

              {policy.paymentPlan === 'installment' && (
                <label>
                  <input
                    type="radio"
                    value="installment"
                    checked={paymentType === 'installment'}
                    onChange={(e) => setPaymentType(e.target.value)}
                  />
                  Installment Payment
                </label>
              )}
            </div>

            {paymentType === 'installment' && (
              <div className="installment-selector">
                <label>Installment Number:</label>
                <select 
                  value={installmentNumber} 
                  onChange={(e) => setInstallmentNumber(parseInt(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                    <option key={num} value={num}>
                      Installment {num}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="payment-summary">
            <h3>Payment Summary</h3>
            <div className="summary-item">
              <span>Base Amount:</span>
              <span>ETB {policy.premiumAmount?.toLocaleString()}</span>
            </div>
            
            {policy.discounts && policy.discounts.filter(d => d.isActive).map((discount, index) => (
              <div key={index} className="summary-item discount">
                <span>Discount ({discount.name}):</span>
                <span>- ETB {discount.amount?.toLocaleString()}</span>
              </div>
            ))}
            
              <div className="summary-item total">
                <span>Total Amount:</span>
                <span>ETB {policy.premiumAmount?.toLocaleString()}</span>
              </div>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="payment-actions">
          <button
            onClick={() => navigate('/policies')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            disabled={loading}
            className="btn-primary"
            title={loading ? 'Processing payment' : 'Proceed to payment'}
          >
            {loading ? 'Processing...' : `Pay ETB ${policy.premiumAmount?.toLocaleString()}`}
          </button>
        </div>

        <div className="payment-security">
          <p>🔒 Secure payment powered by Chapa</p>
          <p>Your payment information is encrypted and secure</p>
        </div>
      </div>
    </div>
  );
};

export default Payment;
