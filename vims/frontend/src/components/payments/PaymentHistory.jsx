import React, { useState, useEffect } from 'react';
import axios from 'axios';
const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    paymentType: '',
    page: 1,
    limit: 10
  });
 
  useEffect(() => {
    fetchPayments();
  }, [filters]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams(filters).toString();
      
      const response = await axios.get(`/api/payments/customer/my-payments?${queryParams}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setPayments(response.data.data.payments);
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'Completed': 'success',
      'Pending': 'warning',
      'Failed': 'error',
      'Cancelled': 'secondary'
    };
    
    return <span className={`badge badge-${statusConfig[status] || 'secondary'}`}>{status}</span>;
  };

  const getPaymentTypeLabel = (type) => {
    const typeLabels = {
      'premium_payment': 'Annual Premium',
      'renewal_fee': 'Renewal Fee',
      'installment': 'Installment',
      'claim_payment': 'Claim Payment'
    };
    
    return typeLabels[type] || type;
  };

  return (
    <div className="payment-history-container">
      <div className="payment-history-header">
        <h2>Payment History</h2>
        <div className="filters">
          <select 
            value={filters.status} 
            onChange={(e) => setFilters({...filters, status: e.target.value, page: 1})}
          >
            <option value="">All Status</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Failed">Failed</option>
          </select>
          
          <select 
            value={filters.paymentType} 
            onChange={(e) => setFilters({...filters, paymentType: e.target.value, page: 1})}
          >
            <option value="">All Types</option>
            <option value="premium_payment">Annual Premium</option>
            <option value="renewal_fee">Renewal Fee</option>
            <option value="installment">Installment</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading payments...</div>
      ) : (
        <div className="payments-list">
          {payments.length === 0 ? (
            <div className="no-payments">
              <p>No payments found</p>
            </div>
          ) : (
            payments.map(payment => (
              <div key={payment._id} className="payment-item">
                <div className="payment-info">
                  <div className="payment-main">
                    <h4>{payment.policy?.policyNumber}</h4>
                    <p>{payment.vehicle?.make} {payment.vehicle?.model} • {payment.vehicle?.plateNumber}</p>
                    <p className="payment-type">{getPaymentTypeLabel(payment.paymentType)}</p>
                  </div>
                  
                  <div className="payment-details">
                    <div className="amount">ETB {payment.amount?.toLocaleString()}</div>
                    <div className="status">{getStatusBadge(payment.paymentStatus)}</div>
                    <div className="date">
                      {payment.paymentDate 
                        ? new Date(payment.paymentDate).toLocaleDateString()
                        : new Date(payment.dueDate).toLocaleDateString()
                      }
                    </div>
                  </div>
                </div>
                
                {payment.paymentStatus === 'Pending' && (
                  <div className="payment-actions">
                    <button 
                      onClick={() => window.location.href = payment.paymentUrl}
                      className="btn-primary btn-sm"
                    >
                      Complete Payment
                    </button>
                    <button 
                      onClick={() => cancelPayment(payment._id)}
                      className="btn-secondary btn-sm"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentHistory;
