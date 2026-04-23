import React, { useState, useCallback } from "react";
import ComplaintForm from "../components/ComplaintForm";
import { API_BASE, getToken } from '../../api/auth';
import { useNavigate } from "react-router-dom";

export default function NewComplaint({ customerPolicies }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(async (formData) => {
    setLoading(true);
    const controller = new AbortController();

    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      const token = getToken();
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      console.log('➡️ [NewComplaint] submitting complaint to', `${API_BASE}/customers/complaints`);
      const res = await fetch(`${API_BASE}/customers/complaints`, {
        method: 'POST',
        headers,
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeout);
      let body = null;
      try { body = await res.json(); } catch (e) {
        try {
          const text = await res.text();
          console.warn('[NewComplaint] response text (non-json):', text);
        } catch (e2) {}
        body = null;
      }

      if (res.ok) {

        const message = body?.message || 'Complaint submitted successfully';

        try { if (window.toast) window.toast.success(message); else alert(message); } catch { alert(message); }
        navigate('/customer/complaints');
        return;
      }

      console.error('Complaint submit failed', res.status, body);
      const serverMessage = body?.error_msg || body?.message || body?.error?.message || `Failed to submit complaint (status ${res.status})`;
      alert(serverMessage);

    } catch (err) {
      if (err.name === 'AbortError') {
        console.error('⚠️ [NewComplaint] request aborted (timeout)');
        alert('Request timed out. Please try again.');
      } else {
        console.error('Submit complaint error', err);
        alert('Failed to submit complaint: ' + (err.message || err));
      }
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, [navigate]);

  return (
    <div>
      <ComplaintForm onSubmit={handleSubmit} customerPolicies={customerPolicies} submitting={loading} />
    </div>
  );
}
