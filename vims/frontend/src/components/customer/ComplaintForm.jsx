import { useState, useEffect } from "react";
import { 
  FaEnvelope, 
  FaPhoneAlt, 
  FaUser, 
  FaFileAlt,
  FaCheckCircle,
  FaExclamationTriangle
} from 'react-icons/fa';

const complaintCategories = [
  {
    id: "claim_processing",
    name: "Claim Processing",
    description: "Issues related to claim submission, processing, or settlement"
  },
  {
    id: "policy_management",
    name: "Policy Management", 
    description: "Policy renewal, modification, or cancellation concerns"
  },
  {
    id: "payment_billing",
    name: "Payment & Billing",
    description: "Premium payment, billing, or refund related issues"
  },
  {
    id: "customer_service",
    name: "Customer Service",
    description: "Service quality, communication, or support concerns"
  },
  {
    id: "technical_issues",
    name: "Technical Issues",
    description: "Website, app, or system functionality problems"
  },
  {
    id: "documentation",
    name: "Documentation",
    description: "Document verification, submission, or processing issues"
  },
  {
    id: "other",
    name: "Other",
    description: "Any other concerns not covered above"
  }
];

export default function ComplaintForm({ onSubmit }) {
  const [user, setUser] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    try {
      const local = localStorage.getItem('user') || localStorage.getItem('userInfo');
      if (local) {
        const parsed = JSON.parse(local);
        setUser(parsed);
      }
    } catch (e) {
      console.error('Error parsing user data:', e);
    }
  }, []);

  const [formData, setFormData] = useState({
    category: "",
    description: ""
  });

  const [errors, setErrors] = useState({});

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  // Attachments file upload removed per request

  const validateForm = () => {
    const newErrors = {};

    if (!formData.category) {
      newErrors.category = "Please select a complaint category";
    }

    if (!formData.description || formData.description.trim().length < 10) {
      newErrors.description = "Description must be at least 10 characters long";
    }

    // attachments removed

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    
    try {
      const submitData = new FormData();
      
      // Add form fields
      submitData.append('complaintType', formData.category);
      submitData.append('description', formData.description.trim());
      
      await onSubmit(submitData);
      
      // Reset form on success
      setFormData({
        category: "",
        description: ""
      });
      
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 5000);
      
    } catch (error) {
      console.error('Error submitting complaint:', error);
      setErrors({ submit: 'Failed to submit complaint. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6">
          <h2 className="text-2xl font-bold text-white flex items-center">
            <FaFileAlt className="mr-3" />
            Submit a Complaint
          </h2>
          <p className="text-blue-100 mt-2">We're here to help resolve your concerns</p>
        </div>

        {/* Success Message */}
        {submitSuccess && (
          <div className="mx-8 mt-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start">
            <FaCheckCircle className="text-green-600 text-xl mr-3 mt-0.5" />
            <div>
              <h4 className="font-semibold text-green-900">Complaint Submitted Successfully!</h4>
              <p className="text-sm text-green-700 mt-1">
                Your complaint has been received and will be reviewed by our team.
              </p>
            </div>
          </div>
        )}

        {/* User Information Display */}
        <div className="px-8 py-6 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FaUser className="mr-2 text-blue-600" />
            Your Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3 p-4 bg-white rounded-lg border">
              <FaEnvelope className="text-blue-600 text-xl" />
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide">Email Address</label>
                <span className="text-sm font-semibold text-gray-900">
                  {user?.email || 'Not provided'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-3 p-4 bg-white rounded-lg border">
              <FaPhoneAlt className="text-blue-600 text-xl" />
              <div>
                <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide">Phone Number</label>
                <span className="text-sm font-semibold text-gray-900">
                  {user?.phone || user?.phoneNumber || 'Not provided'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Complaint Category (dropdown) */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-4">
              Complaint Category *
            </label>
            <div>
              <select
                value={formData.category}
                onChange={(e) => handleInputChange('category', e.target.value)}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  errors.category ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select a category</option>
                {complaintCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            {errors.category && (
              <p className="mt-2 text-sm text-red-600 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {errors.category}
              </p>
            )}
          </div>

          {/* Detailed Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Detailed Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              rows={6}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Please provide detailed information about your complaint including:&#10;• What happened?&#10;• When did it occur?&#10;• What was the expected outcome?&#10;• How has this affected you?&#10;• What resolution are you seeking?&#10;&#10;Minimum 10 characters required."
              maxLength={2000}
            />
            <div className="flex justify-between mt-1">
              {errors.description && (
                <p className="text-sm text-red-600 flex items-center">
                  <FaExclamationTriangle className="mr-1" />
                  {errors.description}
                </p>
              )}
              <p className="text-xs text-gray-500 ml-auto">
                {formData.description.length}/2000 characters
              </p>
            </div>
          </div>

          {/* Preferred Contact Method removed per request */}

          {/* Supporting documents upload removed per request */}

          {/* Submit Error */}
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-600 flex items-center">
                <FaExclamationTriangle className="mr-2" />
                {errors.submit}
              </p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-center pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg transition-colors flex items-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <FaCheckCircle />
                  <span>Submit Complaint</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}