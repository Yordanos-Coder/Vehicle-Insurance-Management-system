import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { API_BASE, getAuthHeaders } from '../../api/auth';
import { useNavigate } from 'react-router-dom';
import { FaCheck, FaMobileAlt, FaUniversity, FaCcVisa, FaMoneyBillWave, FaCreditCard } from 'react-icons/fa';

export default function MakePayment({ user }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [policies, setPolicies] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('chapa');
  const [form, setForm] = useState({
    insurancePolicyId: '',
    firstName: user?.fullName?.split(' ')[0] || '',
    lastName: user?.fullName?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '',
    phone: ''
  });
  const [coupon, setCoupon] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!navigator.onLine) {
      setError('No internet connection. Please check your network and try again.');
      setLoading(false);
      return;
    }

    if (!form.insurancePolicyId) {
      setError('Please select a policy to pay for.');
      setLoading(false);
      return;
    }
    let resolvedPolicyId = form.insurancePolicyId;

    if (policies && policies.length > 0) {
      const matchById = policies.find(p => p._id === form.insurancePolicyId);
      if (matchById) resolvedPolicyId = matchById._id;
      else {

        const matchByNumber = policies.find(p => String(p.policyNumber) === String(form.insurancePolicyId));
        if (matchByNumber) resolvedPolicyId = matchByNumber._id;
      }
    }
    const objectIdRegex = /^[a-fA-F0-9]{24}$/;
    if (!objectIdRegex.test(String(resolvedPolicyId))) {
      setError('Please provide a valid policy ObjectId (24 hex chars) or select a policy from My Policies.');
      setLoading(false);
      return;
    }
    if (!/^\+2519\d{8}$/.test(form.phone)) {
      setError('Please enter a valid Ethiopian phone number in the format +2519XXXXXXXX');
      setLoading(false);
      return;
    }

    let popup = null;
    try {

      try {
        popup = window.open('', '_blank');
        if (popup) popup.document.write('<p>Redirecting to secure checkout...</p>');
      } catch (e) {
        popup = null;
      }

      const url = `${API_BASE}/api/payments/initialize`;
      const headers = getAuthHeaders();

      const payload = {
        policyId: resolvedPolicyId,
        paymentType: 'premium_payment',
        provider: paymentMethod
      };

      const resp = await axios.post(url, payload, { headers, timeout: 45000 });

      if (resp.data && resp.data.success) {
        setSuccess('Payment initialized. Redirecting to the secure payment provider...');
        const paymentUrl = resp.data?.data?.paymentUrl || resp.data?.data?.checkout_url || resp.data?.data?.checkoutUrl || resp.data?.data?.payment_url;

        if (paymentUrl) {
          if (popup && !popup.closed) {
            popup.location.href = paymentUrl;
          } else {
            window.location.href = paymentUrl;
          }
          setLoading(false);
          return;
        }

        const tx = resp.data?.data?.transactionReference || resp.data?.data?.paymentId || resp.data?.data?.transactionId;
        if (tx) setSuccess(`Payment initialized (ref ${tx}). Continue on the payment provider.`);
        else setSuccess('Payment initialized. Follow the instructions provided to complete payment.');
      } else {
        const msg = resp.data?.message || 'Failed to initialize payment';
        setError(msg);
        try { if (popup && !popup.closed) popup.close(); } catch (e) {}
      }
    } catch (err) {
      console.error('MakePayment error', err);
      const remoteMsg = err.response?.data?.message || err.response?.data?.error || null;
      setError(remoteMsg || err.message || 'Failed to initialize payment. Please try again later.');
      try { if (popup && !popup.closed) popup.close(); } catch (e) {}
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const headers = getAuthHeaders();
          const resp = await axios.get(`${API_BASE}/api/customers/policies`, { headers });
          if (!mounted) return;

          if (Array.isArray(resp.data)) {
            setPolicies(resp.data);
          } else if (resp?.data?.success) {
            const data = resp.data.data || resp.data.policies || resp.data || [];
            setPolicies(Array.isArray(data) ? data : []);
          } else if (resp?.data && typeof resp.data === 'object') {

            const data = resp.data.data || resp.data.policies || resp.data.policiesList || [];
            setPolicies(Array.isArray(data) ? data : []);
          }
      } catch (e) {

        console.debug('Could not load policies:', e.message || e);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  const selectedPolicy = useMemo(() => {
    if (!form.insurancePolicyId) return null;
    return policies.find(p => p._id === form.insurancePolicyId) || null;
  }, [policies, form.insurancePolicyId]);

  const formatCurrency = (value) => {
    try {
      const num = Number(value) || 0;
      return num.toLocaleString('en-US', { style: 'currency', currency: 'ETB', minimumFractionDigits: 2 });
    } catch (e) { return `ETB ${value}`; }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-2">Secure Checkout</h2>
      <p className="text-gray-600 mb-6">Complete your premium payment securely. We redirect to a trusted payment provider to finish the transaction.</p>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>}
      {success && <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded">{success}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-2">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-3">Payer Details</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input name="firstName" value={form.firstName} onChange={handleChange} className="w-full p-3 border rounded" placeholder="First Name" required aria-label="First name" />
                <input name="lastName" value={form.lastName} onChange={handleChange} className="w-full p-3 border rounded" placeholder="Last Name" aria-label="Last name" />
              </div>
              <input name="email" type="email" value={form.email} onChange={handleChange} className="w-full p-3 border rounded" placeholder="Email Address" required aria-label="Email address" />
              <input name="phone" value={form.phone} onChange={handleChange} className="w-full p-3 border rounded" placeholder="Phone Number (+2519XXXXXXXX)" required aria-label="Phone number" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-3">Payment Method</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { id: 'telebirr', label: 'Telebirr', Icon: FaMobileAlt, color: 'from-green-400 to-green-500' },
                { id: 'cbe', label: 'CBE Birr', Icon: FaUniversity, color: 'from-purple-400 to-purple-500' },
                { id: 'chapa', label: 'Chapa', Icon: FaMoneyBillWave, color: 'from-blue-500 to-indigo-500' },
                { id: 'amole', label: 'Amole', Icon: FaCreditCard, color: 'from-yellow-400 to-orange-400' },
                { id: 'card', label: 'Visa / MasterCard', Icon: FaCcVisa, color: 'from-sky-400 to-blue-500' },
                { id: 'other', label: 'Other Bank', Icon: FaUniversity, color: 'from-gray-200 to-gray-300' }
              ].map(m => {
                const selected = paymentMethod === m.id;
                const Icon = m.Icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition transform hover:-translate-y-1 hover:scale-[1.02] duration-200 ${selected ? 'ring-4 ring-green-200 shadow-2xl' : 'bg-white text-gray-700 border-gray-200 hover:shadow-md'}`}
                  >
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${selected ? 'bg-gradient-to-r ' + m.color : 'bg-gray-100'}`}>
                      <Icon className={`${selected ? 'text-white' : 'text-gray-600'} text-lg`} />
                    </div>
                    <span className={`text-sm font-medium ${selected ? 'text-gray-900' : 'text-gray-700'}`}>{m.label}</span>
                    {selected && <FaCheck className="text-green-600 text-sm mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-3">Policy Selection</h3>
            <div>
              {policies.length > 0 ? (
                <select name="insurancePolicyId" value={form.insurancePolicyId} onChange={handleChange} className="w-full p-3 border rounded" required>
                  <option value="">-- Select a policy --</option>
                  {policies.map(p => (
                    <option key={p._id} value={p._id}>{p.policyNumber || `${p._id} - ${p.vehicle || p.vehicleModel || ''}`} — {p.status || 'Status'}</option>
                  ))}
                </select>
              ) : (
                <input name="insurancePolicyId" value={form.insurancePolicyId} onChange={handleChange} className="w-full p-3 border rounded" placeholder="Enter policy id (or select from My Policies)" />
              )}
            </div>
            <div className="mt-3">
              <label className="block text-sm text-gray-600 mb-2">Coupon code (optional)</label>
              <div className="flex gap-2">
                <input value={coupon} onChange={(e) => setCoupon(e.target.value)} className="flex-1 p-2 border rounded" placeholder="Enter coupon code" />
                <button type="button" onClick={() => {/* TODO: validate coupon */}} className="px-3 py-2 bg-gray-100 rounded">Apply</button>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || !form.insurancePolicyId}
              className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-4 py-3 rounded-2xl text-lg font-semibold shadow-lg hover:shadow-2xl transform hover:-translate-y-0.5 transition duration-200 disabled:opacity-60"
              aria-disabled={loading || !form.insurancePolicyId}
            >
              {loading ? 'Initializing...' : `Continue — ${formatCurrency(selectedPolicy?.premium || selectedPolicy?.amount || 0)}`}
            </button>
          </div>
        </form>

        {/* Right column: Invoice / Summary */}
        <aside className="lg:col-span-1">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold mb-3">Payment Summary</h3>
            <div className="text-sm text-gray-700 space-y-3">
              <div>
                <div className="text-xs text-gray-500">Policy</div>
                <div className="font-medium">{selectedPolicy ? (selectedPolicy.policyNumber || selectedPolicy._id) : 'No policy selected'}</div>
              </div>

              <div>
                <div className="text-xs text-gray-500">Vehicle</div>
                <div className="font-medium">{selectedPolicy ? (selectedPolicy.vehicle || selectedPolicy.vehicleModel || 'Not provided') : '—'}</div>
              </div>

              <div>
                <div className="text-xs text-gray-500">Coverage</div>
                <div className="font-medium">{selectedPolicy ? (selectedPolicy.coverage || selectedPolicy.type || 'Comprehensive') : '—'}</div>
              </div>

              <div className="pt-2 border-t" />

              <div className="flex justify-between">
                <div className="text-sm text-gray-600">Premium</div>
                <div className="font-semibold">{formatCurrency(selectedPolicy?.premium || selectedPolicy?.amount || 0)}</div>
              </div>

              <div className="flex justify-between">
                <div className="text-sm text-gray-600">Discount</div>
                <div className="font-semibold">{coupon ? '- ' + formatCurrency(0) : formatCurrency(0)}</div>
              </div>

              <div className="pt-2 border-t" />

              <div className="flex justify-between text-lg font-bold">
                <div>Total</div>
                <div>{formatCurrency(selectedPolicy?.premium || selectedPolicy?.amount || 0)}</div>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">You will be redirected to a secure payment provider to complete the transaction. We do not store card details on this site.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
