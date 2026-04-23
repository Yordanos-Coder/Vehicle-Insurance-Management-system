import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaClock,
  FaWhatsapp,
  FaHeadset,
  FaArrowRight,
  FaPaperPlane,
  FaCheckCircle,
  FaExclamationTriangle,
  FaShieldAlt,
  FaUsers,
  FaStar,
  FaQuestionCircle,
  FaGlobe,
  FaLifeRing,
  FaTimes,
  FaLinkedin
} from 'react-icons/fa';
// Email test component removed

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    category: '',
    message: '',
    priority: 'medium'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [emailFallback, setEmailFallback] = useState(null); // { mailto, details }
  const successCloseRef = useRef(null);
  const fallbackCloseRef = useRef(null);
  const [toastMessage, setToastMessage] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/contact/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (result.success) {
        setSubmitStatus('success');
        setShowSuccessModal(true);
        setFormData({
          name: '',
          email: '',
          phone: '',
          subject: '',
          category: '',
          message: '',
          priority: 'medium'
        });
      } else {
        setSubmitStatus('error');
        console.error('Contact form error:', result.message);
      }
    } catch (error) {
      console.error('Contact form submission failed:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Professional mailto helper with graceful fallbacks; prefers Gmail web compose
  const openEmail = async (email, subject = '', body = '') => {
    const subjectEnc = encodeURIComponent(subject || '');
    const bodyEnc = encodeURIComponent(body || '');
    const mailto = `mailto:${email}?subject=${subjectEnc}&body=${bodyEnc}`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${subjectEnc}&body=${bodyEnc}`;

    // Prepare human-readable details for fallback copy/modal
    const details = `To: ${email}\nSubject: ${subject}\n\n${body}`;

    // Try Gmail web compose first. Use an anchor click (less likely to be blocked by popup blockers).
    try {
      const a = document.createElement('a');
      a.href = gmailUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    } catch (err) {
      console.warn('Anchor click for Gmail compose failed, trying window.open fallback', err);
      try {
        const w = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
        if (w) {
          try { w.focus(); } catch (e) {}
          return;
        }
      } catch (err2) {
        console.warn('Opening Gmail web compose failed, falling back to mailto', err2);
      }
    }

    // If Gmail web compose failed or was blocked, try mailto in a new tab.
    try {
      const w2 = window.open(mailto, '_blank', 'noopener');
      if (w2) {
        try { w2.focus(); } catch (e) {}
        return;
      }
    } catch (err) {
      console.warn('Opening mailto in new tab failed, will try in-page navigation', err);
    }

    // Last-resort: change location to mailto (this may navigate away)
    try {
      // Use visibilitychange detection to determine whether navigation happened
      let fallbackTimer = null;
      const onVisibility = () => {
        if (document.visibilityState === 'hidden') {
          if (fallbackTimer) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
          document.removeEventListener('visibilitychange', onVisibility);
        }
      };

      document.addEventListener('visibilitychange', onVisibility);
      window.location.href = mailto;

      fallbackTimer = setTimeout(() => {
        document.removeEventListener('visibilitychange', onVisibility);
        // Show fallback modal with copyable details; include Gmail url for convenience
        setEmailFallback({ mailto, gmailUrl, details });
      }, 800);

      return;
    } catch (err) {
      console.error('Final mailto navigation failed:', err);
    }

    // If everything fails, show modal and attempt to copy to clipboard
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(details);
      } else {
        const ta = document.createElement('textarea');
        ta.value = details;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch (err) {
      console.error('clipboard fallback failed:', err);
    }

    setEmailFallback({ mailto, gmailUrl, details });
  };

  const copyEmailDetails = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setToastMessage('Email details copied to clipboard');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error('copy failed', err);
      setToastMessage('Could not copy to clipboard — please copy manually');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  // Manage modal focus, escape-to-close, and body scroll when modals are open
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (emailFallback) setEmailFallback(null);
        if (showSuccessModal) setShowSuccessModal(false);
      }
    };

    if (showSuccessModal || emailFallback) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKey);
    } else {
      document.body.style.overflow = '';
    }

    if (showSuccessModal && successCloseRef.current) {
      successCloseRef.current.focus();
    }
    if (emailFallback && fallbackCloseRef.current) {
      fallbackCloseRef.current.focus();
    }

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [showSuccessModal, emailFallback]);

  // Lightweight focus trap for modal dialogs
  useEffect(() => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return;

    const focusableSelectors = 'a[href], area[href], input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const nodes = Array.from(dialog.querySelectorAll(focusableSelectors)).filter(n => n.offsetParent !== null);
    if (nodes.length === 0) return;

    const first = nodes[0];
    const last = nodes[nodes.length - 1];

    const handleTab = (e) => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [showSuccessModal, emailFallback]);

  // Enhanced email helper removed (cleanup of test code)

  const contactMethods = [
    {
      icon: <FaPhone />,
      title: 'Phone Support',
      details: ['+251-9-24-726177', '+251-96-253-8198'],
      description: 'Available Mon-Fri 8AM-6PM',
      action: 'tel:+251924726177',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: <FaEnvelope />,
      title: 'Email Support',
      details: ['yordanosenawgaw@gmail.com', 'yordicoder@gmail.com'],
      description: 'Response within 24 hours',
      action: '#', // Not used anymore, we use onClick
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: <FaWhatsapp />,
      title: 'WhatsApp',
      details: ['+251-92-472-6177'],
      description: '24/7 Quick Support',
      action: 'https://wa.me/251924726177',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: <FaLinkedin />,
      title: 'LinkedIn',
      details: ['Connect with AVIMS Ethiopia', 'Professional Network'],
      description: 'Business inquiries & partnerships',
      action: 'https://www.linkedin.com/in/yordanos-enawgaw-1775a427b?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_contact_details%3BjBQLVFq1Ssus297mWla2iQ%3D%3D',
      color: 'from-blue-700 to-blue-800'
    },
    {
      icon: <FaMapMarkerAlt />,
      title: 'Visit Our Office',
      details: ['Bole Road, Addis Ababa', 'Ethiopia, 1000'],
      description: 'Mon-Fri 8AM-6PM, Sat 9AM-4PM',
      action: 'https://maps.app.goo.gl/7LMhu86iJtw7DCzJ6',
      color: 'from-blue-500 to-blue-600'
    }
  ];

  const supportCategories = [
    {
      icon: <FaShieldAlt />,
      title: 'Claims Support',
      description: 'Assistance with accident reports and claim processing',
      color: 'from-red-500 to-red-600',
      emailSubject: 'AVIMS Support Request - Claims Support',
      emailBody: 'Hello VIMS Claims Team,\n\nI need assistance with:\n\n□ Filing a new claim\n□ Checking claim status\n□ Accident report submission\n□ Claim documentation\n□ Other: _______________\n\nClaim/Policy Number (if applicable): \nDetails:\n\nBest regards,\n[Your Name]\n[Your Phone Number]'
    },
    {
      icon: <FaUsers />,
      title: 'Account Management',
      description: 'Help with your account, policies, and profile settings',
      color: 'from-blue-500 to-blue-600',
      emailSubject: 'AVIMS Support Request - Account Management',
      emailBody: 'Hello VIMS Account Team,\n\nI need help with:\n\n□ Account settings\n□ Profile updates\n□ Password reset\n□ Policy management\n□ Account verification\n□ Other: _______________\n\nAccount Email: \nDetails:\n\nBest regards,\n[Your Name]\n[Your Phone Number]'
    },
    
    {
      icon: <FaQuestionCircle />,
      title: 'General Inquiries',
      description: 'Any other questions about our services and policies',
      color: 'from-purple-500 to-purple-600',
      emailSubject: 'VIMS Support Request - General Inquiry',
      emailBody: 'Hello VIMS Support Team,\n\nI have a question about:\n\n□ VIMS services\n□ Policy information\n□ Coverage details\n□ Company information\n□ Partnership opportunities\n□ Other: _______________\n\nDetails:\n\nBest regards,\n[Your Name]\n[Your Phone Number]'
    }
  ];

  const officeStats = [
    { label: 'Response Time', value: '< 2 hours', icon: <FaClock /> },
    { label: 'Customer Satisfaction', value: '98.5%', icon: <FaStar /> },
    { label: 'Languages Supported', value: '3+', icon: <FaGlobe /> },
    { label: 'Support Channels', value: '6', icon: <FaLifeRing /> }
  ];

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-20 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="w-20 h-20 mx-auto mb-6 bg-white/20 rounded-full flex items-center justify-center">
              <FaHeadset className="text-2xl text-white" />
            </div>
            
            <h1 className="text-5xl md:text-6xl font-extrabold mb-8 text-white">
              Get In Touch
            </h1>
            
            <motion.div
              className="flex flex-col sm:flex-row justify-center items-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              {/* Debug button removed */}
              
              <motion.a
                href="tel:+251924726177"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Call VIMS"
                className="w-full sm:w-auto justify-center bg-white text-blue-600 px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition duration-300 inline-flex items-center gap-2 group"
              >
                <FaPhone />
                Call Now
                <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
              </motion.a>
              
              <motion.button
                onClick={() => openEmail(
                  'yordanosenawgaw@gmail.com',
                  'VIMS Support Request - Urgent Inquiry',
                  'Hello VIMS Team,\n\nI need immediate assistance with:\n\n[Please describe your urgent inquiry here]\n\nContact Information:\n- Name: \n- Phone: \n- Email: \n\nBest regards,\n[Your Name]'
                )}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label="Email VIMS"
                className="w-full sm:w-auto justify-center bg-white/20 hover:bg-white/30 text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition duration-300 inline-flex items-center gap-2 border border-white/30"
              >
                <FaEnvelope />
                Email Us
                <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
              </motion.button>
              
              <motion.a
                href="https://wa.me/251924726177"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp VIMS"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full sm:w-auto justify-center bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition duration-300 inline-flex items-center gap-2"
              >
                <FaWhatsapp />
                WhatsApp
              </motion.a>
              
              <motion.a
                href="https://www.linkedin.com/in/yordanos-enawgaw-1775a427b?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_contact_details%3BZLKYCmEcRwWicbEn4VhNlQ%3D%3D"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn VIMS"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="w-full sm:w-auto justify-center bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-full font-bold text-lg shadow-lg hover:shadow-xl transition duration-300 inline-flex items-center gap-2"
              >
                <FaLinkedin />
                LinkedIn
              </motion.a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Contact Methods Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">Choose Your Preferred Way</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-4">
              Multiple channels to ensure you can reach us whenever you need assistance
            </p>
            {/* Email functionality note removed per request */}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-8 mb-16">
            {contactMethods.map((method, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ 
                  scale: 1.05, 
                  boxShadow: "0 20px 40px rgba(0,0,0,0.1)"
                }}
                className="bg-white rounded-2xl shadow-lg border border-gray-100 hover:shadow-2xl transition-all duration-300 overflow-hidden group"
              >
                <div className="p-8 text-center">
                  <div
                    className={`w-16 h-16 mx-auto mb-6 bg-gradient-to-r ${method.color} rounded-full flex items-center justify-center text-white text-2xl`}
                  >
                    {method.icon}
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-800 mb-3">{method.title}</h3>
                  
                  <div className="space-y-1 mb-4">
                    {method.details.map((detail, idx) => (
                      <p key={idx} className="text-gray-700 font-medium">
                        {method.title === 'Email Support' ? (
                          <button
                            onClick={() => openEmail(
                              detail,
                              'VIMS Support Request - Direct Contact',
                              'Hello VIMS Team,\n\nI am reaching out regarding:\n\n[Please describe your inquiry here]\n\nBest regards,\n[Your Name]\n[Your Phone Number]'
                            )}
                              className="text-blue-600 hover:text-blue-800 hover:underline transition-colors duration-200 bg-transparent border-none cursor-pointer font-medium"
                              aria-label={`Email ${method.title}`}
                          >
                            {detail}
                          </button>
                        ) : (
                          detail
                        )}
                      </p>
                    ))}
                  </div>
                  
                  <p className="text-sm text-gray-500 mb-6">{method.description}</p>
                  
                    {method.title === 'Email Support' ? (
                    <motion.button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openEmail(
                          'yordanosenawgaw@gmail.com',
                          'VIMS Support Request - Direct Contact',
                          'Hello VIMS Team,\n\nI am reaching out regarding:\n\n[Please describe your inquiry here]\n\nBest regards,\n[Your Name]\n[Your Phone Number]'
                        );
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      aria-label={`Contact via Email - ${method.title}`}
                      className={`w-full sm:inline-flex sm:w-auto justify-center items-center gap-2 bg-gradient-to-r ${method.color} text-white px-6 py-3 rounded-full font-medium hover:shadow-lg transition-all duration-300 group cursor-pointer border-none`}
                      type="button"
                    >
                      Contact Now
                      <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
                    </motion.button>
                  ) : (
                    <motion.a
                      href={method.action}
                      target={method.action.startsWith('http') ? '_blank' : '_self'}
                      rel={method.action.startsWith('http') ? 'noopener noreferrer' : ''}
                      aria-label={`Open ${method.title}`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`w-full sm:inline-flex sm:w-auto justify-center items-center gap-2 bg-gradient-to-r ${method.color} text-white px-6 py-3 rounded-full font-medium hover:shadow-lg transition-all duration-300 group`}
                    >
                      Contact Now
                      <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
                    </motion.a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact form removed per request */}

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccessModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="success-modal-title"
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowSuccessModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaCheckCircle className="text-3xl text-green-600" />
                </div>
                <h3 id="success-modal-title" className="text-2xl font-bold text-gray-800 mb-2">Message Sent!</h3>
                <p className="text-gray-600 mb-6">
                  Thank you for contacting us. We've received your message and will respond within 24 hours.
                </p>
                <motion.button
                  ref={successCloseRef}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowSuccessModal(false)}
                  aria-label="Close success dialog"
                  className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-medium hover:shadow-lg transition-all duration-300 flex items-center gap-2 mx-auto"
                >
                  <FaTimes />
                  Close
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Email fallback modal shown when mailto couldn't be opened automatically */}
      <AnimatePresence>
        {emailFallback && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-fallback-title"
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setEmailFallback(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                  <FaEnvelope className="text-blue-600 text-2xl" />
                </div>
                <div className="flex-1">
                  <h3 id="email-fallback-title" className="text-lg font-bold text-gray-900 mb-2">Open Email</h3>
                  <p className="text-sm text-gray-600 mb-4">We couldn't open your email client automatically. Use one of the options below.</p>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-x-3">
                        {emailFallback.gmailUrl && (
                          <a
                            href={emailFallback.gmailUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setEmailFallback(null)}
                            className="text-sm text-blue-700 hover:underline"
                            aria-label="Open in Gmail"
                          >
                            Open in Gmail
                          </a>
                        )}
                        <a
                          href={emailFallback.mailto}
                          onClick={() => setEmailFallback(null)}
                          className="text-sm text-blue-700 hover:underline"
                          aria-label="Open in your email client"
                        >
                          Open in your email client
                        </a>
                      </div>
                      <button
                        onClick={() => copyEmailDetails(emailFallback.details)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-md text-sm"
                        aria-label="Copy email details to clipboard"
                      >
                        Copy Details
                      </button>
                    </div>

                    <pre className="text-xs p-3 bg-gray-50 rounded-lg overflow-auto text-gray-700" aria-label="Email details">{emailFallback.details}</pre>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      ref={fallbackCloseRef}
                      onClick={() => setEmailFallback(null)}
                      className="px-4 py-2 rounded-md bg-gray-100 hover:bg-gray-200"
                      aria-label="Close email fallback dialog"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Office Hours & Location */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl font-bold text-gray-800 mb-4">Visit Us</h2>
            <p className="text-xl text-gray-600">Find us at our convenient location in the heart of Addis Ababa</p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
            >
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <FaClock className="text-white text-xl" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Business Hours</h3>
              </div>
              
              <div className="space-y-4">
                {[
                  { day: 'Monday - Friday', hours: '8:00 AM - 6:00 PM', status: 'open' },
                  { day: 'Saturday', hours: '9:00 AM - 4:00 PM', status: 'open' },
                  { day: 'Sunday', hours: 'Emergency Only', status: 'emergency' }
                ].map((schedule, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="flex justify-between items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <span className="text-gray-700 font-medium">{schedule.day}</span>
                    <span className={`font-bold ${
                      schedule.status === 'emergency' ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {schedule.hours}
                    </span>
                  </motion.div>
                ))}
                
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                  className="border-t pt-4 mt-6"
                >
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-pink-50 rounded-lg border border-red-200">
                    <span className="text-gray-700 font-medium">Emergency Claims</span>
                    <span className="font-bold text-red-600">24/7 Available</span>
                  </div>
                </motion.div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
            >
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-12 h-12 bg-gradient-to-r from-red-500 to-pink-600 rounded-full flex items-center justify-center">
                  <FaMapMarkerAlt className="text-white text-xl" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Our Location</h3>
              </div>
              
              <div className="space-y-6">
                <div className="p-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl">
                  <h4 className="font-bold text-gray-900 text-lg mb-2">VIMS Ethiopia Head Office</h4>
                  <p className="text-gray-700 mb-1">Bole Road, Near Edna Mall</p>
                  <p className="text-gray-700 mb-4">Addis Ababa, Ethiopia 1000</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2">
                      <FaEnvelope className="text-blue-600" />
                      <button
                        onClick={() => openEmail(
                          'yordanosenawgaw@gmail.com',
                          'VIMS Support Request - Office Visit Inquiry',
                          'Hello VIMS Team,\n\nI would like to:\n\n□ Schedule an office visit\n□ Get directions to your office\n□ Inquire about office hours\n□ Other: _______________\n\nPreferred visit date/time: \nContact number: \n\nBest regards,\n[Your Name]'
                        )}
                        className="text-blue-600 hover:text-blue-800 hover:underline transition-colors duration-200 bg-transparent border-none cursor-pointer font-medium"
                      >
                        yordanosenawgaw@gmail.com
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaPhone className="text-green-600" />
                      <a
                        href="tel:+251924726177"
                        className="text-green-600 hover:text-green-800 hover:underline transition-colors duration-200"
                      >
                        +251-9-24-726177
                      </a>
                    </div>
                  </div>
                  
                  <p className="text-gray-600 text-sm">
                    Easily accessible by public transport with ample parking available for visitors.
                  </p>
                </div>
                
                <motion.a
                  href="https://maps.app.goo.gl/7LMhu86iJtw7DCzJ6"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full bg-gradient-to-r from-red-500 to-pink-600 hover:from-red-600 hover:to-pink-700 text-white px-6 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center gap-3 group"
                >
                  <FaMapMarkerAlt />
                  View on Google Maps
                  <FaArrowRight className="group-hover:translate-x-1 transition-transform" />
                </motion.a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
      {/* Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed right-4 bottom-6 z-60"
          >
            <div className="bg-black text-white px-4 py-2 rounded-lg shadow-lg">
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Debug component removed */}
    </div>
  );
};

export default Contact;
