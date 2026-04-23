import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ComplaintForm from '../../components/customer/ComplaintForm';
import { getAuthHeaders, API_BASE } from '../../api/auth';

const NewComplaint = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (formData) => {
    setLoading(true);
    setError(null);

    try {
      console.log('📤 Submitting complaint...');
      
      const response = await fetch(`${API_BASE}/complaints`, {
        method: 'POST',
        headers: getAuthHeaders(false), // Don't include Content-Type for FormData
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error_msg || data.message || 'Failed to submit complaint');
      }

      console.log('✅ Complaint submitted successfully:', data);
      
      // Show success message and redirect
      alert('Complaint submitted successfully! We will review it shortly.');
      navigate('/customer/complaints');
      
    } catch (err) {
      console.error('❌ Error submitting complaint:', err);
      setError(err.message);
      throw err; // Re-throw so ComplaintForm can handle it
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/customer/complaints')}
            className="text-blue-600 hover:text-blue-700 flex items-center gap-2 mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Complaints
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900">Submit New Complaint</h1>
          <p className="text-gray-600 mt-2">
            Let us know about any issues or concerns you have with our service.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-red-800 font-medium">{error}</span>
            </div>
          </div>
        )}

        {/* Complaint Form */}
        <ComplaintForm onSubmit={handleSubmit} submitting={loading} />
      </div>
    </div>
  );
};

export default NewComplaint;
