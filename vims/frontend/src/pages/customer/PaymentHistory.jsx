import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE, getAuthHeaders } from '../../api/auth';
export default function PaymentHistory({ user }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      setError('');
      try {
        const headers = getAuthHeaders();

        const candidates = [
          `${API_BASE}/api/customers/payments`,
          `${API_BASE}/api/customers/payment-history`,
          `${API_BASE}/api/customers/payment/history`,
          `${API_BASE}/api/customers/payment/history`,
          `${API_BASE}/api/payments`,
          `${API_BASE}/api/customers/payments/list`
        ];

        if (!navigator.onLine) {
          throw new Error('Offline');
        }
        let resp = null;
        for (const url of candidates) {
          try {
            resp = await axios.get(url, { headers });
            if (resp && resp.status === 200) break;
          } catch (err) {
            resp = null;
          }
        }
        if (!resp) throw new Error('No payments endpoint available on backend');
        if (resp.data && resp.data.success) {

          if (Array.isArray(resp.data.data)) setPayments(resp.data.data);
          else if (Array.isArray(resp.data?.data?.payments)) setPayments(resp.data.data.payments);
          else setPayments(resp.data?.data || []);
        } else {
          setError(resp.data?.message || 'Failed to fetch payment history');
        }
      } catch (err) {
        console.error('PaymentHistory error', err);
        setError(err.response?.data?.message || err.message || 'Failed to fetch payment history');
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, []);

  const handleRetry = () => {
    setLoading(true);
    setError('');

    (async () => {
      try {
        const headers = getAuthHeaders();
        const resp = await axios.get(`${API_BASE}/api/customers/payments`, { headers });
        if (resp?.data?.success) {
          const data = resp.data.data || resp.data.payments || [];
          setPayments(Array.isArray(data) ? data : []);
        } else {
          setError(resp.data?.message || 'Failed to fetch payment history');
        }
      } catch (e) {
        setError(e.message || 'Failed to fetch payment history');
      } finally {
        setLoading(false);
      }
    })();
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Payment History</h2>
      {loading && <p className="text-gray-500">Loading payments...</p>}
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>}
      {!loading && payments.length === 0 && !error && (
        <div className="p-6 bg-white rounded shadow">No payments found.</div>
      )}

      <div className="space-y-4">
        {payments.map((p) => (
          <div key={p._id || p.paymentId || Math.random()} className="p-4 bg-white rounded shadow border">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{p.policyNumber || p.insurancePolicy?.policyNumber || p.description || `Payment ${p._id || p.paymentId}`}</h3>
                <p className="text-sm text-gray-500">{p.status || p.paymentStatus || 'unknown'}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">${p.amount || p.amountDue || 0}</p>
                <p className="text-xs text-gray-400">{new Date(p.initiatedAt || p.createdAt || p.dueDate || Date.now()).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
