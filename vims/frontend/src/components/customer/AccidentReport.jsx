import { useState, useEffect } from 'react';
import { 
  FaCarCrash, 
  FaCamera, 
  FaMapMarkerAlt,
  FaClock,
  FaPhone,
  FaExclamationTriangle,
  FaCheckCircle,
  FaUser,
  FaEnvelope,
  FaCar,
  FaCalendarAlt,
  FaArrowRight,
  FaArrowLeft,
  FaUpload,
  FaSave,
  FaInfoCircle,
  FaShieldAlt,
  FaClipboardList,
  FaCloud,
  FaHospital,
  FaGavel,
  FaUserTie,
  FaRoad,
  FaFileAlt,
  FaStopwatch,
  FaCompass,
  FaDownload,
  FaTimesCircle
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getToken } from '../../api/auth';
import { 
  validateReportingDeadline, 
  getReportingDeadlineInfo,
  getMinReportingDate,
  getMaxReportingDate
} from '../../utils/dateValidation';
import { 
  validateEthiopianPlateNumber, 
  formatPlateNumberInput,
  normalizePlateNumber 
} from '../../utils/plateNumberValidation';

const AccidentReport = ({ policyId, onClose }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [serverValidationErrors, setServerValidationErrors] = useState([]);
  const [dateValidation, setDateValidation] = useState(null);
  const [reportId, setReportId] = useState(null);
  
  // Simplified form data structure
  const [formData, setFormData] = useState({
    // Basic Information
    incidentDate: '',
    incidentTime: '',
    location: { address: '' },
    description: '',
    
    // Vehicle Information
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    plateNumber: '',
    vehicleHorsePower: '',
    // nested primary vehicle (used by some validation paths)
    primaryVehicle: { make: '', model: '', plateNumber: '' },
    
    // Driver Information
    driverName: '',
    driverLicense: '',
    driverPhone: '',
    driverAge: '',
    reporterPhone: '',
    reporterEmail: '',
    reportedBy: '',
    
    // Incident Details
    weatherCondition: 'clear',
    roadCondition: 'dry',
    severity: 'minor',
    policeInvolved: false,
    policeReportNumber: '',
    // nested incident details
    incident: { type: '', description: '', sequence: '', speed: '', direction: '', actionTaken: '', contributingFactors: [] },
    // additional accident detail fields to align with admin form
    vehicleSpeed: '',
    weatherConditions: '',
    roadConditions: '',
    trafficSignals: '',
    otherVehicleInvolved: 'no',
    otherVehicleMake: '',
    otherVehicleModel: '',
    otherVehiclePlateNumber: '',
    
    // Other Parties
    otherPartyInvolved: false,
    otherPartyName: '',
    otherPartyPhone: '',
    otherPartyInsurance: '',
    
    // Injuries and Damage
    injuriesReported: false,
    injuryDescription: '',
    damageDescription: '',
    // nested damage object
    damage: { severity: '', description: '' },
    
    // Files (flat) and nested evidence structure
    photos: [],
    documents: [],
    evidence: {
      photos: [],
      documents: [],
      videos: []
    },
    // parties & witnesses
    thirdParties: [],
    witnesses: []
  });

  // Simplified steps for better UX
  const steps = [
    {
      id: 1,
      title: 'Personal & Driver Info',
      icon: <FaUser />,
      description: 'Personal information and driver details'
    },
    {
      id: 2,
      title: 'Vehicle Info',
      icon: <FaCar />,
      description: 'Vehicle and policy details'
    },
    {
      id: 3,
      title: 'Accident Details',
      icon: <FaCarCrash />,
      description: 'Additional accident circumstances'
    },
    {
      id: 4,
      title: 'Evidence',
      icon: <FaCamera />,
      description: 'Photos and documents'
    }
  ];
 

  // Incident types removed from customer form per request

  const damageAreas = [
    'Front bumper',
    'Rear bumper',
    'Driver side door',
    'Passenger side door',
    'Driver side quarter panel',
    'Passenger side quarter panel',
    'Hood',
    'Trunk/Tailgate',
    'Roof',
    'Windshield',
    'Rear window',
    'Side windows',
    'Headlights',
    'Taillights',
    'Mirrors',
    'Wheels/Tires',
    'Undercarriage',
    'Interior',
    'Engine compartment',
    'Exhaust system'
  ];

  const contributingFactors = [
    'Speeding',
    'Following too closely',
    'Failure to yield',
    'Improper lane change',
    'Distracted driving',
    'Impaired driving',
    'Fatigue/Drowsiness',
    'Aggressive driving',
    'Weather conditions',
    'Road conditions',
    'Vehicle malfunction',
    'Traffic signal malfunction',
    'Construction zone',
    'Poor visibility',
    'Inexperienced driver',
    'Medical emergency',
    'Animal in roadway',
    'Debris in roadway'
  ];

  useEffect(() => {
    generateReportNumber();
    autofillPersonalInfo();
  }, []);

  const autofillPersonalInfo = async () => {
    try {
      // Try localStorage first (fast, works offline)
      const raw = localStorage.getItem('user') || localStorage.getItem('userInfo') || localStorage.getItem('userRaw');
      let cached = null;
      if (raw) {
        try { cached = JSON.parse(raw); } catch (e) { cached = null; }
      }

      if (cached) {
        const name = cached.name || cached.fullName || cached.displayName || `${cached.firstName || cached.firstname || ''} ${cached.lastName || cached.lastname || ''}`.trim();
        const email = cached.email || cached.username || cached.emailAddress || '';
        const phone = cached.phone || cached.mobile || cached.phoneNumber || '';

        setFormData(prev => ({
          ...prev,
          reportedBy: prev.reportedBy || name || prev.reportedBy,
          reporterEmail: prev.reporterEmail || email || prev.reporterEmail,
          reporterPhone: prev.reporterPhone || phone || prev.reporterPhone
        }));
      }

      // If we have a token, attempt to fetch fresh profile from the API
      const tokenObj = JSON.parse(localStorage.getItem('user') || localStorage.getItem('userInfo') || '{}');
      const token = tokenObj?.token || tokenObj?.access_token || localStorage.getItem('token');
      if (token) {
        const headers = { Authorization: `Bearer ${token}` };
        try {
          const resp = await axios.get(`${API_BASE}/users/me`, { headers });
          const u = resp.data?.data || resp.data || null;
          if (u) {
            const name = u.name || u.fullName || `${u.firstName || u.firstname || ''} ${u.lastName || u.lastname || ''}`.trim();
            const email = u.email || u.username || '';
            const phone = u.phone || u.mobile || u.phoneNumber || '';
            setFormData(prev => ({
              ...prev,
              reportedBy: prev.reportedBy || name || prev.reportedBy,
              reporterEmail: prev.reporterEmail || email || prev.reporterEmail,
              reporterPhone: prev.reporterPhone || phone || prev.reporterPhone
            }));
          }
        } catch (e) {
          // ignore API error, local cache is better than nothing
          console.debug('autofill: failed to fetch /users/me', e?.message || e);
        }
      }
    } catch (err) {
      console.warn('autofillPersonalInfo failed', err);
    }
  };

  const generateReportNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const reportNumber = `AR-${timestamp}-${random}`;
    setFormData(prev => ({ ...prev, reportNumber }));
  };

  const handleInputChange = (path, value) => {
    const keys = path.split('.');
    const lastKey = keys[keys.length - 1];
    const phoneKeys = ['reporterPhone', 'driverPhone', 'phone'];

    const normalizePhone = (raw) => {
      if (raw == null) return '';
      let s = String(raw).trim();
      s = s.replace(/[\s-]/g, '');
      if (s === '') return '';
      if (s.startsWith('+')) return s;
      if (s.startsWith('0')) return '+251' + s.slice(1);
      if (/^9\d{8,}$/.test(s)) return '+251' + s;
      if (/^\d{9}$/.test(s)) return '+251' + s;
      return s;
    };

    const finalValue = phoneKeys.includes(lastKey) ? normalizePhone(value) : value;

    setFormData(prev => {
      const newData = { ...prev };
      let current = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = finalValue;
      return newData;
    });

    // clear previous error for this field
    if (validationErrors[path]) {
      setValidationErrors(prev => ({ ...prev, [path]: null }));
    }

    if (path === 'incidentDate' && value) {
      const deadlineInfo = getReportingDeadlineInfo(value);
      setDateValidation(deadlineInfo);
    }

    // Real-time name validation: only letters and spaces allowed
    if (path === 'driverName' || path === 'reportedBy') {
      const trimmed = String(value || '').trim();
      if (trimmed !== '' && !/^[A-Za-z\s]+$/.test(trimmed)) {
        setValidationErrors(prev => ({ ...prev, [path]: 'Name may contain only letters and spaces' }));
      } else {
        setValidationErrors(prev => ({ ...prev, [path]: null }));
      }
    }

    // Real-time phone local-part validation: must start with 7 or 9 and be 9 digits
    if (phoneKeys.includes(lastKey)) {
      const local = String(finalValue || '').replace(/^\+251/, '').replace(/^0/, '');
      if (local) {
        if (!/^[79]/.test(local)) {
          setValidationErrors(prev => ({ ...prev, [lastKey]: 'Local number must start with 7 or 9' }));
        } else if (!/^\d{9}$/.test(local)) {
          setValidationErrors(prev => ({ ...prev, [lastKey]: 'Local number must be exactly 9 digits' }));
        } else {
          setValidationErrors(prev => ({ ...prev, [lastKey]: null }));
        }
      } else {
        setValidationErrors(prev => ({ ...prev, [lastKey]: null }));
      }
    }
  };

  const addThirdParty = () => {
    const newParty = {
      id: Date.now(),
      type: 'driver',
      name: '',
      phone: '',
      email: '',
      address: '',
      driverLicense: '',
      vehicle: {
        make: '',
        model: '',
        year: '',
        color: '',
        plateNumber: '',
        vin: ''
      },
      insurance: {
        company: '',
        policyNumber: '',
        agentName: '',
        agentPhone: ''
      },
      injuries: false,
      statement: ''
    };
    
    setFormData(prev => ({
      ...prev,
      thirdParties: [...prev.thirdParties, newParty]
    }));
  };

  const updateThirdParty = (id, path, value) => {
    setFormData(prev => ({
      ...prev,
      thirdParties: prev.thirdParties.map(party => {
        if (party.id === id) {
          const keys = path.split('.');
          const updated = { ...party };
          let current = updated;
          
          for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) current[keys[i]] = {};
            current = current[keys[i]];
          }
          
          current[keys[keys.length - 1]] = value;
          return updated;
        }
        return party;
      })
    }));
  };

  const removeThirdParty = (id) => {
    setFormData(prev => ({
      ...prev,
      thirdParties: prev.thirdParties.filter(party => party.id !== id)
    }));
  };

  const addWitness = () => {
    const newWitness = {
      id: Date.now(),
      name: '',
      phone: '',
      email: '',
      address: '',
      relationship: '',
      statement: '',
      contactable: true,
      signatureProvided: false
    };

    setFormData(prev => ({
      ...prev,
      witnesses: [...prev.witnesses, newWitness]
    }));
  };

  const updateWitness = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      witnesses: prev.witnesses.map(witness => (
        witness.id === id ? { ...witness, [field]: value } : witness
      ))
    }));
  };

  const removeWitness = (id) => {
    setFormData(prev => ({
      ...prev,
      witnesses: prev.witnesses.filter(witness => witness.id !== id)
    }));
  };

  const handleFileUpload = (files, category, subcategory = null) => {
    const fileArray = Array.from(files);
    const processedFiles = fileArray.map(file => ({
      id: Date.now() + Math.random(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      uploadDate: new Date().toISOString(),
      description: '',
      category: subcategory || category,
      // additional metadata fields for each image
      tag: 'vehicle', // e.g., 'vehicle', 'plate', 'damage', 'other'
      policyNumber: '',
      plateNumber: ''
    }));

    setFormData(prev => ({
      ...prev,
      evidence: {
        ...prev.evidence,
        [category]: [...prev.evidence[category], ...processedFiles]
      }
    }));
  };

  const updatePhotoMeta = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      evidence: {
        ...prev.evidence,
        photos: prev.evidence.photos.map(p => p.id === id ? { ...p, [field]: value } : p)
      }
    }));
  };

  const removeFile = (id, category) => {
    setFormData(prev => ({
      ...prev,
      evidence: {
        ...prev.evidence,
        [category]: prev.evidence[category].filter(file => file.id !== id)
      }
    }));
  };

  const validateStep = (step) => {
    const errors = {};
    switch (step) {
      // Step 1: Personal & Reporter info
      case 1:
        if (!formData.reportedBy) errors['reportedBy'] = 'Reporter name is required';
        if (!formData.reporterPhone) errors['reporterPhone'] = 'Reporter phone is required';
        if (!formData.reporterEmail) errors['reporterEmail'] = 'Reporter email is required';
        // Driver details required for personal info
        if (!formData.driverName) errors['driverName'] = "Driver name is required";
        if (!formData.driverLicense) errors['driverLicense'] = "Driver license number is required";
        if (!formData.driverAge) {
          errors['driverAge'] = "Driver age is required";
        } else {
          const ageNum = Number(formData.driverAge);
          if (isNaN(ageNum)) {
            errors['driverAge'] = "Driver age must be a number";
          } else if (ageNum < 18) {
            errors['driverAge'] = "Driver must be at least 18 years old";
          } else if (ageNum > 100) {
            errors['driverAge'] = "Driver age must be 100 or less";
          }
        }
        break;

      // Step 2: Vehicle info
      case 2:
        // Require core vehicle information (policy number removed from customer form)
        if (!formData.plateNumber) {
          errors['plateNumber'] = 'Plate number is required';
        } else {
          // Validate plate number format (7 characters: 2 letters + 5 digits)
          const plateValidation = validateEthiopianPlateNumber(formData.plateNumber);
          if (!plateValidation.isValid) {
            errors['plateNumber'] = plateValidation.error;
          }
        }
        if (!formData.vehicleMake) errors['vehicleMake'] = 'Vehicle make is required';
        if (!formData.vehicleModel) errors['vehicleModel'] = 'Vehicle model is required';
        if (!formData.vehicleYear) errors['vehicleYear'] = 'Vehicle year is required';
        if (!formData.vehicleHorsePower) errors['vehicleHorsePower'] = 'Vehicle horsepower is required';
        break;

      // Step 3: Accident details (date/time/location/type/description)
      case 3:
        if (!formData.incidentDate) {
          errors['incidentDate'] = 'Incident date is required';
        } else {
          const validation = validateReportingDeadline(formData.incidentDate);
          if (!validation.isValid) {
            errors['incidentDate'] = validation.message;
          }
        }
        if (!formData.incidentTime) errors['incidentTime'] = 'Incident time is required';
        if (!formData.location?.address) errors['location.address'] = 'Incident location is required';
        // Incident type validation removed for customer submission
        if (!formData.incident?.description) errors['incident.description'] = 'Incident description is required';
        // Additional optional validations to match admin fields
        if (formData.vehicleSpeed) {
          const v = Number(formData.vehicleSpeed);
          if (isNaN(v) || v < 0 || v > 300) errors['vehicleSpeed'] = 'Vehicle speed must be between 0 and 300 km/h';
        }

        const allowedWeather = ['clear','rain','snow','fog','wind','storm','other'];
        if (formData.weatherConditions && !allowedWeather.includes(formData.weatherConditions)) {
          errors['weatherConditions'] = 'Please select a valid weather condition';
        }

        const allowedRoad = ['dry','wet','icy','snowy','muddy','oily','debris'];
        if (formData.roadConditions && !allowedRoad.includes(formData.roadConditions)) {
          errors['roadConditions'] = 'Please select a valid road condition';
        }

        const allowedSignals = ['working_properly','not_working','flashing','no_signals','stop_sign','yield_sign'];
        if (formData.trafficSignals && !allowedSignals.includes(formData.trafficSignals)) {
          errors['trafficSignals'] = 'Please select a valid traffic signal status';
        }

        if (formData.otherVehicleInvolved === 'yes') {
          if (!formData.otherVehicleMake) errors['otherVehicleMake'] = 'Other vehicle make is required';
          if (!formData.otherVehicleModel) errors['otherVehicleModel'] = 'Other vehicle model is required';
          if (!formData.otherVehiclePlateNumber) errors['otherVehiclePlateNumber'] = 'Other vehicle plate is required';
        }
        break;

      // Step 4: Evidence
      case 4:
        const hasPhotos = formData.evidence && Array.isArray(formData.evidence.photos) && formData.evidence.photos.length > 0;
        const hasDocs = formData.evidence && Array.isArray(formData.evidence.documents) && formData.evidence.documents.length > 0;
        const hasVideos = formData.evidence && Array.isArray(formData.evidence.videos) && formData.evidence.videos.length > 0;
        if (!(hasPhotos || hasDocs || hasVideos)) {
          errors['evidence'] = 'At least one piece of evidence (photo, document, or video) is required';
        }
        break;
    }
    
    setValidationErrors(errors);
    return errors;
  };

  const nextStep = () => {
    const errors = validateStep(currentStep);
    const isValid = Object.keys(errors).length === 0;
    if (isValid) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
      setError('');
    } else {
      const messages = Object.values(errors);
      const msg = messages.length ? messages.join(' · ') : 'Please fill in all required fields before proceeding.';
      setError(msg);

      const firstKey = Object.keys(errors)[0];
      if (firstKey) {
        const el = document.querySelector(`[data-field="${firstKey}"]`) || document.getElementById(firstKey);
        if (el && typeof el.focus === 'function') {
          try {
            el.focus();
            const top = el.getBoundingClientRect().top + window.scrollY - 120;
            window.scrollTo({ top, behavior: 'smooth' });
          } catch (e) {}
        }
      }
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
    setError('');
  };

  const saveReport = async (isDraft = true) => {
    setLoading(true);
    setError('');
    // If attempting to submit (not saving as draft), require evidence
    if (!isDraft) {
      const hasPhotos = formData.evidence && Array.isArray(formData.evidence.photos) && formData.evidence.photos.length > 0;
      const hasDocs = formData.evidence && Array.isArray(formData.evidence.documents) && formData.evidence.documents.length > 0;
      const hasVideos = formData.evidence && Array.isArray(formData.evidence.videos) && formData.evidence.videos.length > 0;
      if (!(hasPhotos || hasDocs || hasVideos)) {
        setValidationErrors(prev => ({ ...prev, evidence: 'At least one piece of evidence (photo, document, or video) is required' }));
        setError('Please attach at least one piece of evidence (photo, document, or video) before submitting.');
        setLoading(false);
        return;
      }
    }
    
    try {
      const token = getToken();
      if (!token) {
        setError('Please sign in to submit the report');
        setLoading(false);
        return;
      }
      
      // Aggregate photo metadata into top-level fields so admin views receive them
      const photos = Array.isArray(formData.evidence.photos) ? formData.evidence.photos : [];
      const aggregatedPolicyNumber = photos.find(p => p.policyNumber)?.policyNumber || '';
      const aggregatedPlateNumber = formData.plateNumber || photos.find(p => p.plateNumber)?.plateNumber || '';

      const reportPayload = {
        ...formData,
        status: isDraft ? 'draft' : 'submitted',
        policyId: policyId || null,
        policyNumber: aggregatedPolicyNumber,
        plateNumber: aggregatedPlateNumber,
        primaryVehicle: {
          ...(formData.primaryVehicle || {}),
          plateNumber: (formData.primaryVehicle && formData.primaryVehicle.plateNumber) || aggregatedPlateNumber || ''
        }
      };

      const submitData = new FormData();
      submitData.append('reportData', JSON.stringify(reportPayload));
      // Append all files under the 'files' field so multer's upload.array('files') picks them up
      Object.keys(formData.evidence).forEach(category => {
        if (Array.isArray(formData.evidence[category])) {
          formData.evidence[category].forEach(item => {
            if (item.file) {
              submitData.append('files', item.file);
            }
          });
        }
      });

      const endpoint = reportId 
        ? `/claims/accident-report/${reportId}`
        : '/claims/accident-report';
      
      const method = reportId ? 'put' : 'post';

      const response = await axios[method](`${API_BASE}${endpoint}`, submitData, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!reportId) {
        setReportId(response.data.reportId);
      }

      setSuccess(isDraft ? 'Report saved as draft' : 'Report submitted successfully!');
      
      if (!isDraft) {
        setTimeout(() => {
          navigate('/customer/claims');
        }, 2000);
      }
      
    } catch (error) {
      console.error('saveReport error:', error?.response?.data || error?.message || error);
      const resp = error.response?.data;
      // Handle backend DB validation error payload
      if (resp && resp.error === 'DB_VALIDATION_ERROR' && Array.isArray(resp.validationErrors)) {
        const vErrors = {};
        resp.validationErrors.forEach(e => {
          // e.field may be nested like 'primaryVehicle.plateNumber'
          const key = e.field || e.path || String(e?.properties?.path || '').replace(/^\./, '') || 'evidence';
          vErrors[key] = e.message || e.msg || String(e.message || e.msg || 'Validation error');
        });
        setValidationErrors(prev => ({ ...prev, ...vErrors }));
        setServerValidationErrors(resp.validationErrors || []);
        const summary = resp.details ? resp.details.join(' · ') : Object.values(vErrors).join(' · ');
        setError(`Database validation failed: ${summary}`);
      } else {
        const message = resp?.message || resp?.error || error.message || 'Failed to save report';
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const submitReport = () => saveReport(false);

  const generatePDF = async () => {
    try {
      const token = getToken();
      if (!token) {
        setError('Please sign in to generate the PDF');
        return;
      }

      const response = await axios.post(`${API_BASE}/claims/accident-report/pdf`, {
        reportData: formData
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Accident_Report_${formData.reportNumber}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      
    } catch (error) {
      setError('Failed to generate PDF report');
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
              <div>
                <div className="bg-green-50 border border-green-200 rounded-xl p-6 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FaUser className="text-green-600" />
                    <h3 className="text-lg font-bold text-green-900">Personal Information</h3>
                  </div>
                  <p className="text-green-800 mb-4">Your contact information and details</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                      <input
                        data-field="reportedBy"
                        id="reportedBy"
                        type="text"
                        value={formData.reportedBy}
                        onChange={(e) => handleInputChange('reportedBy', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Full name"
                      />
                      {validationErrors['reportedBy'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['reportedBy']}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-700">+251</span>
                        <input
                          data-field="reporterPhone"
                          id="reporterPhone"
                          type="text"
                          value={formData.reporterPhone ? String(formData.reporterPhone).replace(/^\+251/, '').replace(/^0/, '') : ''}
                          onChange={(e) => {
                            let local = String(e.target.value || '').replace(/\D/g, '');
                            // trim leading zero and limit to 9 digits
                            if (local.startsWith('0')) local = local.slice(1);
                            local = local.slice(0, 9);
                            const normalized = local === '' ? '' : '+251' + local;
                            handleInputChange('reporterPhone', normalized);
                          }}
                          maxLength={9}
                          className="flex-1 p-3 border-t border-b border-r border-gray-300 rounded-r-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="912345678"
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Ethiopian format: +251XXXXXXXXX or 09XXXXXXXX</p>
                      {validationErrors['reporterPhone'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['reporterPhone']}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
                      <input
                        data-field="reporterEmail"
                        id="reporterEmail"
                        type="email"
                        value={formData.reporterEmail}
                        onChange={(e) => handleInputChange('reporterEmail', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter your email address"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FaUser className="text-blue-600" />
                    <h4 className="font-bold text-blue-900">Driver Information</h4>
                  </div>
                  <p className="text-blue-800 text-sm mb-3">Details about the person who was driving at the time of accident</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Driver Name *</label>
                      <input
                        data-field="driverName"
                        id="driverName"
                        type="text"
                        value={formData.driverName}
                        onChange={(e) => handleInputChange('driverName', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter driver's full name"
                      />
                      {validationErrors['driverName'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['driverName']}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Driver License Number *</label>
                      <input
                        data-field="driverLicense"
                        id="driverLicense"
                        type="text"
                        value={formData.driverLicense}
                        onChange={(e) => handleInputChange('driverLicense', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter license number"
                      />
                      {validationErrors['driverLicense'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['driverLicense']}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Driver Age *</label>
                      <input
                        data-field="driverAge"
                        id="driverAge"
                        type="number"
                        min={18}
                        max={100}
                        step={1}
                        value={formData.driverAge}
                        onChange={(e) => handleInputChange('driverAge', e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter age"
                      />
                      <p className="text-xs text-gray-500 mt-1">Must be between 18 and 100 years</p>
                      {validationErrors['driverAge'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['driverAge']}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Driver Phone</label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-700">+251</span>
                        <input
                          data-field="driverPhone"
                          id="driverPhone"
                          type="tel"
                          value={formData.driverPhone ? String(formData.driverPhone).replace(/^\+251/, '').replace(/^0/, '') : ''}
                          onChange={(e) => {
                            let local = String(e.target.value || '').replace(/\D/g, '');
                            if (local.startsWith('0')) local = local.slice(1);
                            local = local.slice(0, 9);
                            const normalized = local === '' ? '' : '+251' + local;
                            handleInputChange('driverPhone', normalized);
                          }}
                          maxLength={9}
                          className="flex-1 p-3 border-t border-b border-r border-gray-300 rounded-r-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="912345678"
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Ethiopian format: +251XXXXXXXXX or 09XXXXXXXX</p>
                      {validationErrors['driverPhone'] && (
                        <p className="text-red-500 text-sm mt-1">{validationErrors['driverPhone']}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Report metadata removed for streamlined form */}
              </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaCar className="text-purple-600" />
                <h3 className="text-lg font-bold text-purple-900">Vehicle Information</h3>
              </div>
              <p className="text-purple-800 mb-4">Provide basic vehicle details and attach photos.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Plate Number</label>
                  <input
                    data-field="plateNumber"
                    id="plateNumber"
                    type="text"
                    value={formData.plateNumber || ''}
                    onChange={(e) => handleInputChange('plateNumber', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Plate number"
                  />
                  {validationErrors['plateNumber'] && (
                    <p className="text-red-500 text-sm mt-1">{validationErrors['plateNumber']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Make</label>
                  <input
                    data-field="vehicleMake"
                    id="vehicleMake"
                    type="text"
                    value={formData.vehicleMake}
                    onChange={(e) => handleInputChange('vehicleMake', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Make (e.g., Toyota)"
                  />
                  {validationErrors['vehicleMake'] && (
                    <p className="text-red-500 text-sm mt-1">{validationErrors['vehicleMake']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Model</label>
                  <input
                    data-field="vehicleModel"
                    id="vehicleModel"
                    type="text"
                    value={formData.vehicleModel}
                    onChange={(e) => handleInputChange('vehicleModel', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Model (e.g., Corolla)"
                  />
                  {validationErrors['vehicleModel'] && (
                    <p className="text-red-500 text-sm mt-1">{validationErrors['vehicleModel']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Year of Manufacture</label>
                  <input
                    data-field="vehicleYear"
                    id="vehicleYear"
                    type="number"
                    value={formData.vehicleYear}
                    onChange={(e) => handleInputChange('vehicleYear', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Year"
                  />
                  {validationErrors['vehicleYear'] && (
                    <p className="text-red-500 text-sm mt-1">{validationErrors['vehicleYear']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Horse Power</label>
                  <input
                    data-field="vehicleHorsePower"
                    id="vehicleHorsePower"
                    type="number"
                    value={formData.vehicleHorsePower}
                    onChange={(e) => handleInputChange('vehicleHorsePower', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Horse Power (HP)"
                  />
                  {validationErrors['vehicleHorsePower'] && (
                    <p className="text-red-500 text-sm mt-1">{validationErrors['vehicleHorsePower']}</p>
                  )}
                </div>
              </div>

              <div>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaCalendarAlt className="text-yellow-600" />
                <h3 className="text-lg font-bold text-yellow-900">Accident Details</h3>
              </div>
              <p className="text-yellow-800 mb-4">Additional accident circumstances and contextual details</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Accident Date *</label>
                  <input
                    data-field="incidentDate"
                    id="incidentDate"
                    type="date"
                    value={formData.incidentDate}
                    onChange={(e) => handleInputChange('incidentDate', e.target.value)}
                    min={getMinReportingDate()}
                    max={getMaxReportingDate()}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  />
                  {validationErrors['incidentDate'] && <p className="text-red-500 text-sm mt-1">{validationErrors['incidentDate']}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Accident Time *</label>
                  <input
                    data-field="incidentTime"
                    id="incidentTime"
                    type="time"
                    value={formData.incidentTime}
                    onChange={(e) => handleInputChange('incidentTime', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  />
                  {validationErrors['incidentTime'] && <p className="text-red-500 text-sm mt-1">{validationErrors['incidentTime']}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Location (Address) *</label>
                  <input
                    data-field="location.address"
                    id="location.address"
                    type="text"
                    value={formData.location?.address || ''}
                    onChange={(e) => handleInputChange('location.address', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Enter accident location"
                  />
                  {validationErrors['location.address'] && <p className="text-red-500 text-sm mt-1">{validationErrors['location.address']}</p>}
                </div>
              </div>

              {/* Incident Type removed from customer accident details */}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Detailed Incident Description *</label>
                <textarea
                  data-field="incident.description"
                  id="incident.description"
                  value={formData.incident.description}
                  onChange={(e) => handleInputChange('incident.description', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  rows="5"
                  placeholder="Describe what happened, sequence of events, and any immediate actions taken"
                />
                {validationErrors['incident.description'] && <p className="text-red-500 text-sm mt-1">{validationErrors['incident.description']}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Speed (km/h)</label>
                  <input
                    type="number"
                    value={formData.vehicleSpeed}
                    onChange={(e) => handleInputChange('vehicleSpeed', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="e.g., 60"
                    min={0}
                    max={300}
                  />
                  {validationErrors['vehicleSpeed'] && <p className="text-red-500 text-sm mt-1">{validationErrors['vehicleSpeed']}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Weather Conditions</label>
                  <select
                    value={formData.weatherConditions}
                    onChange={(e) => handleInputChange('weatherConditions', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select weather</option>
                    <option value="clear">Clear</option>
                    <option value="rain">Rain</option>
                    <option value="snow">Snow</option>
                    <option value="fog">Fog</option>
                    <option value="wind">Windy</option>
                    <option value="storm">Storm</option>
                    <option value="other">Other</option>
                  </select>
                  {validationErrors['weatherConditions'] && <p className="text-red-500 text-sm mt-1">{validationErrors['weatherConditions']}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Road Conditions</label>
                  <select
                    value={formData.roadConditions}
                    onChange={(e) => handleInputChange('roadConditions', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select road condition</option>
                    <option value="dry">Dry</option>
                    <option value="wet">Wet</option>
                    <option value="icy">Icy</option>
                    <option value="snowy">Snowy</option>
                    <option value="muddy">Muddy</option>
                    <option value="oily">Oily</option>
                    <option value="debris">Debris on Road</option>
                  </select>
                  {validationErrors['roadConditions'] && <p className="text-red-500 text-sm mt-1">{validationErrors['roadConditions']}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Traffic Signals</label>
                  <select
                    value={formData.trafficSignals}
                    onChange={(e) => handleInputChange('trafficSignals', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select traffic signal status</option>
                    <option value="working_properly">Working Properly</option>
                    <option value="not_working">Not Working</option>
                    <option value="flashing">Flashing</option>
                    <option value="no_signals">No Traffic Signals</option>
                    <option value="stop_sign">Stop Sign Present</option>
                    <option value="yield_sign">Yield Sign Present</option>
                  </select>
                  {validationErrors['trafficSignals'] && <p className="text-red-500 text-sm mt-1">{validationErrors['trafficSignals']}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Were Other Vehicles Involved?</label>
                  <select
                    value={formData.otherVehicleInvolved}
                    onChange={(e) => handleInputChange('otherVehicleInvolved', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  >
                    <option value="no">No - No other vehicles involved</option>
                    <option value="yes">Yes - Other vehicles were involved</option>
                  </select>
                </div>
              </div>

              {formData.otherVehicleInvolved === 'yes' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Other Vehicle Make</label>
                    <input type="text" value={formData.otherVehicleMake} onChange={(e) => handleInputChange('otherVehicleMake', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg" placeholder="e.g., Toyota" />
                      {validationErrors['otherVehicleMake'] && <p className="text-red-500 text-sm mt-1">{validationErrors['otherVehicleMake']}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Other Vehicle Model</label>
                    <input type="text" value={formData.otherVehicleModel} onChange={(e) => handleInputChange('otherVehicleModel', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg" placeholder="e.g., Camry" />
                    {validationErrors['otherVehicleModel'] && <p className="text-red-500 text-sm mt-1">{validationErrors['otherVehicleModel']}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Other Vehicle Plate</label>
                    <input type="text" value={formData.otherVehiclePlateNumber} onChange={(e) => handleInputChange('otherVehiclePlateNumber', e.target.value)} className="w-full p-3 border border-gray-300 rounded-lg" placeholder="Plate number" />
                    {validationErrors['otherVehiclePlateNumber'] && <p className="text-red-500 text-sm mt-1">{validationErrors['otherVehiclePlateNumber']}</p>}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Sequence of Events removed per request */}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Estimated Speed (km/h)</label>
                  <input
                    type="number"
                    value={formData.incident.speed}
                    onChange={(e) => handleInputChange('incident.speed', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Speed at time of impact"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Direction of Travel</label>
                  <select
                    value={formData.incident.direction}
                    onChange={(e) => handleInputChange('incident.direction', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                  >
                    <option value="">Select direction</option>
                    <option value="north">North</option>
                    <option value="south">South</option>
                    <option value="east">East</option>
                    <option value="west">West</option>
                    <option value="northeast">Northeast</option>
                    <option value="northwest">Northwest</option>
                    <option value="southeast">Southeast</option>
                    <option value="southwest">Southwest</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Action Taken</label>
                <select
                  value={formData.incident.actionTaken}
                  onChange={(e) => handleInputChange('incident.actionTaken', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                >
                  <option value="">Select action</option>
                  <option value="braking">Braking</option>
                  <option value="swerving">Swerving</option>
                  <option value="accelerating">Accelerating</option>
                  <option value="no_action">No Action Taken</option>
                  <option value="other">Other</option>
                </select>
              </div>

              

              {/* Police and Injuries inputs removed per request */}

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Damage Description</label>
                <textarea
                  value={formData.damageDescription}
                  onChange={(e) => handleInputChange('damageDescription', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  rows={3}
                  placeholder="Describe visible damage"
                />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <FaCamera className="text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Evidence</h3>
              </div>
              <p className="text-gray-700 mb-4">Upload supporting files for the accident report.</p>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Upload Traffic Report</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={(e) => handleFileUpload(e.target.files, 'documents', 'traffic-report')}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    data-field="evidence.documents"
                  />
                  <p className="text-xs text-gray-500 mt-1">Optional: police/traffic report (PDF, DOC or image)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Accident Damage Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleFileUpload(e.target.files, 'photos', 'damage')}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    data-field="evidence.photos"
                  />
                  <p className="text-xs text-gray-500 mt-1">Recommended: clear photos showing vehicle damage.</p>
                  {formData.evidence?.photos && formData.evidence.photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
                      {formData.evidence.photos.map(item => (
                        <div key={item.id} className="relative border rounded-lg overflow-hidden">
                          <img src={item.file ? URL.createObjectURL(item.file) : ''} alt={item.name} className="w-full h-24 object-cover" />
                          <button
                            onClick={() => removeFile(item.id, 'photos')}
                            className="absolute top-1 right-1 bg-white rounded-full p-1 text-red-600 shadow"
                            type="button"
                          >
                            <FaTimesCircle />
                          </button>
                          <div className="p-2 text-xs text-gray-700">{item.name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Accident Video</label>
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    onChange={(e) => handleFileUpload(e.target.files, 'videos')}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    data-field="evidence.videos"
                  />
                  <p className="text-xs text-gray-500 mt-1">Optional: short video of the scene (MP4, MOV)</p>

                  {formData.evidence?.videos && formData.evidence.videos.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                      {formData.evidence.videos.map(item => (
                        <div key={item.id} className="relative border rounded-lg overflow-hidden p-2">
                          <video controls className="w-full h-40 object-cover">
                            <source src={item.file ? URL.createObjectURL(item.file) : ''} type={item.type} />
                            Your browser does not support the video tag.
                          </video>
                          <button
                            onClick={() => removeFile(item.id, 'videos')}
                            className="absolute top-1 right-1 bg-white rounded-full p-1 text-red-600 shadow"
                            type="button"
                          >
                            <FaTimesCircle />
                          </button>
                          <div className="p-2 text-xs text-gray-700">{item.name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return <div>Step {currentStep} content goes here...</div>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {steps[currentStep - 1]?.title || 'Accident Report'}
            </h1>
            <p className="text-gray-600">
              {steps[currentStep - 1]?.description || 'Comprehensive incident documentation and analysis'}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={generatePDF}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <FaDownload />
              Export PDF
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FaTimesCircle />
                Close
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-6">
        <div className="flex items-center justify-between overflow-x-auto">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center min-w-0">
              <div className={`flex items-center justify-center w-12 h-12 rounded-full border-2 ${
                currentStep >= step.id 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : 'bg-white border-gray-300 text-gray-400'
              }`}>
                {currentStep > step.id ? <FaCheckCircle /> : step.icon}
              </div>
              <div className="ml-3 hidden lg:block">
                <p className={`text-sm font-medium ${
                  currentStep >= step.id ? 'text-blue-600' : 'text-gray-400'
                }`}>
                  {step.title}
                </p>
                <p className="text-xs text-gray-500">{step.description}</p>
              </div>
              {index < steps.length - 1 && (
                <div className={`w-16 h-1 mx-4 ${
                  currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {steps[currentStep - 1].title}
          </h2>
          <p className="text-gray-600">{steps[currentStep - 1].description}</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
            <FaTimesCircle className="text-red-500" />
            <span className="text-red-800">{error}</span>
          </div>
        )}

        {serverValidationErrors && serverValidationErrors.length > 0 && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h4 className="font-semibold text-yellow-800 mb-2">Validation details from server</h4>
            <ul className="text-sm text-yellow-900 list-disc list-inside space-y-1">
              {serverValidationErrors.map((e, i) => (
                <li key={i}><strong>{e.field || e.path || 'field'}:</strong> {e.message || JSON.stringify(e)}</li>
              ))}
            </ul>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2">
            <FaCheckCircle className="text-green-500" />
            <span className="text-green-800">{success}</span>
          </div>
        )}

        {renderStepContent()}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8 pt-6 border-t border-gray-200">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <FaArrowLeft />
            Previous
          </button>

          <div className="flex gap-3">
            {currentStep < steps.length ? (
              <button
                onClick={nextStep}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Next
                <FaArrowRight />
              </button>
            ) : (
              <button
                onClick={submitReport}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <FaCheckCircle />
                    Submit Report
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccidentReport;
