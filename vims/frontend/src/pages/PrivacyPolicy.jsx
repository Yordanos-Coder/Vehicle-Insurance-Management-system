import React, { useState } from 'react';
import {
  FaShieldAlt,
  FaLock,
  FaUserShield,
  FaDatabase,
  FaEye,
  FaCookie,
  FaEnvelope,
  FaPhone,
  FaCalendarAlt,
  FaExclamationTriangle,
  FaCheckCircle,
  FaInfoCircle
} from 'react-icons/fa';

const PrivacyPolicy = () => {
  const [activeSection, setActiveSection] = useState('overview');

  const sections = [
    { id: 'overview', title: 'Overview', icon: <FaInfoCircle /> },
    { id: 'collection', title: 'Data Collection', icon: <FaDatabase /> },
    { id: 'usage', title: 'Data Usage', icon: <FaEye /> },
    { id: 'protection', title: 'Data Protection', icon: <FaShieldAlt /> },
    { id: 'sharing', title: 'Data Sharing', icon: <FaUserShield /> },
    { id: 'cookies', title: 'Cookies', icon: <FaCookie /> },
    { id: 'rights', title: 'Your Rights', icon: <FaCheckCircle /> },
    { id: 'contact', title: 'Contact Us', icon: <FaEnvelope /> }
  ];

  const dataTypes = [
    {
      category: 'Personal Information',
      items: ['Full name', 'Email address', 'Phone number', 'Physical address', 'Date of birth', 'National ID'],
      purpose: 'Identity verification and account management'
    },
    {
      category: 'Vehicle Information',
      items: ['Vehicle make and model', 'License plate number', 'VIN number', 'Vehicle value', 'Usage type'],
      purpose: 'Policy creation and risk assessment'
    },
    {
      category: 'Financial Information',
      items: ['Payment method details', 'Premium amounts', 'Claims history', 'Credit information'],
      purpose: 'Payment processing and fraud prevention'
    },
    {
      category: 'Technical Information',
      items: ['IP address', 'Browser type', 'Device information', 'Usage patterns', 'Location data'],
      purpose: 'Service improvement and security'
    }
  ];

  const protectionMeasures = [
    {
      title: 'Encryption',
      description: 'All sensitive data is encrypted using industry-standard AES-256 encryption',
      icon: <FaLock />
    },
    {
      title: 'Access Control',
      description: 'Strict access controls ensure only authorized personnel can access your data',
      icon: <FaUserShield />
    },
    {
      title: 'Regular Audits',
      description: 'We conduct regular security audits and vulnerability assessments',
      icon: <FaShieldAlt />
    },
    {
      title: 'Secure Storage',
      description: 'Data is stored in secure, monitored data centers with backup systems',
      icon: <FaDatabase />
    }
  ];

  const userRights = [
    {
      right: 'Access',
      description: 'Request a copy of all personal data we hold about you',
      action: 'Submit a data access request through our customer portal'
    },
    {
      right: 'Correction',
      description: 'Request correction of inaccurate or incomplete personal data',
      action: 'Update your profile or contact our support team'
    },
    {
      right: 'Deletion',
      description: 'Request deletion of your personal data (subject to legal requirements)',
      action: 'Submit a deletion request with proper identification'
    },
    {
      right: 'Portability',
      description: 'Request your data in a structured, machine-readable format',
      action: 'Contact our data protection officer for data export'
    },
    {
      right: 'Objection',
      description: 'Object to processing of your personal data for marketing purposes',
      action: 'Opt-out through email preferences or contact us directly'
    },
    {
      right: 'Restriction',
      description: 'Request restriction of processing under certain circumstances',
      action: 'Submit a restriction request with valid justification'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center">
            <FaShieldAlt className="text-6xl text-blue-200 mx-auto mb-6" />
            <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              Your privacy is our priority. Learn how we collect, use, and protect your personal information.
            </p>
            <div className="mt-6 text-sm text-blue-200">
              <FaCalendarAlt className="inline mr-2" />
              Last updated: December 11, 2024
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Navigation Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-md p-6 sticky top-6">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Navigation</h3>
              <nav className="space-y-2">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      activeSection === section.id
                        ? 'bg-blue-100 text-blue-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {section.icon}
                    <span className="text-sm">{section.title}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-md p-8">
              
              {activeSection === 'overview' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Privacy Policy Overview</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      At VIMS Ethiopia, we are committed to protecting your privacy and ensuring the security 
                      of your personal information. This Privacy Policy explains how we collect, use, disclose, 
                      and safeguard your information when you use our Vehicle Insurance Management System.
                    </p>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaInfoCircle className="text-blue-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-blue-900 mb-2">Important Notice</h3>
                        <p className="text-blue-800 text-sm">
                          By using our services, you consent to the collection and use of your information 
                          as described in this policy. Please read this policy carefully and contact us 
                          if you have any questions.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">Key Principles</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaShieldAlt className="text-green-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Transparency</h4>
                          <p className="text-gray-600 text-sm">Clear communication about data practices</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaLock className="text-blue-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Security</h4>
                          <p className="text-gray-600 text-sm">Industry-standard protection measures</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaUserShield className="text-purple-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Control</h4>
                          <p className="text-gray-600 text-sm">You control your personal information</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaCheckCircle className="text-green-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Compliance</h4>
                          <p className="text-gray-600 text-sm">Full compliance with Ethiopian data laws</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'collection' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Information We Collect</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We collect information that you provide directly to us, information we obtain automatically 
                      when you use our services, and information from third-party sources when necessary for 
                      insurance purposes.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {dataTypes.map((type, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">{type.category}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <h4 className="font-medium text-gray-700 mb-2">Data Points:</h4>
                            <ul className="space-y-1">
                              {type.items.map((item, idx) => (
                                <li key={idx} className="text-gray-600 text-sm flex items-center">
                                  <FaCheckCircle className="text-green-500 text-xs mr-2" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-700 mb-2">Purpose:</h4>
                            <p className="text-gray-600 text-sm">{type.purpose}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Automatic Data Collection</h3>
                        <p className="text-yellow-800 text-sm">
                          Some information is collected automatically through cookies, log files, and similar 
                          technologies. You can control these through your browser settings.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'usage' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">How We Use Your Information</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We use the information we collect for various purposes related to providing and improving 
                      our insurance services, ensuring security, and complying with legal requirements.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Primary Uses</h3>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Policy Management</h4>
                            <p className="text-gray-600 text-sm">Creating, managing, and renewing insurance policies</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Claims Processing</h4>
                            <p className="text-gray-600 text-sm">Evaluating and processing insurance claims</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Risk Assessment</h4>
                            <p className="text-gray-600 text-sm">Calculating premiums and assessing insurance risks</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Customer Support</h4>
                            <p className="text-gray-600 text-sm">Providing customer service and technical support</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Secondary Uses</h3>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <FaInfoCircle className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Service Improvement</h4>
                            <p className="text-gray-600 text-sm">Analyzing usage patterns to enhance our platform</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaInfoCircle className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Marketing Communications</h4>
                            <p className="text-gray-600 text-sm">Sending relevant offers and updates (with consent)</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaInfoCircle className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Fraud Prevention</h4>
                            <p className="text-gray-600 text-sm">Detecting and preventing fraudulent activities</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaInfoCircle className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Legal Compliance</h4>
                            <p className="text-gray-600 text-sm">Meeting regulatory and legal requirements</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'protection' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">How We Protect Your Information</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We implement comprehensive security measures to protect your personal information against 
                      unauthorized access, alteration, disclosure, or destruction.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {protectionMeasures.map((measure, index) => (
                      <div key={index} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-6">
                        <div className="flex items-center mb-4">
                          <div className="bg-blue-100 p-3 rounded-full text-blue-600 text-xl mr-4">
                            {measure.icon}
                          </div>
                          <h3 className="text-lg font-semibold text-gray-900">{measure.title}</h3>
                        </div>
                        <p className="text-gray-600">{measure.description}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <h3 className="font-semibold text-green-900 mb-4">Additional Security Measures</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ul className="space-y-2">
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Multi-factor authentication
                        </li>
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Regular security training for staff
                        </li>
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Incident response procedures
                        </li>
                      </ul>
                      <ul className="space-y-2">
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Data backup and recovery systems
                        </li>
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Network monitoring and intrusion detection
                        </li>
                        <li className="flex items-center text-green-800 text-sm">
                          <FaCheckCircle className="text-green-600 mr-2" />
                          Third-party security assessments
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'sharing' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Information Sharing and Disclosure</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We do not sell, trade, or rent your personal information to third parties. We only share 
                      your information in specific circumstances as outlined below.
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">When We May Share Information</h3>
                      <div className="space-y-4">
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">With Your Consent</h4>
                            <p className="text-gray-600 text-sm">When you explicitly authorize us to share your information</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Service Providers</h4>
                            <p className="text-gray-600 text-sm">With trusted partners who help us provide our services (under strict confidentiality agreements)</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Legal Requirements</h4>
                            <p className="text-gray-600 text-sm">When required by law, court order, or government regulation</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Business Transfers</h4>
                            <p className="text-gray-600 text-sm">In connection with mergers, acquisitions, or asset sales (with notice to you)</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <div className="flex items-start space-x-3">
                        <FaExclamationTriangle className="text-red-600 text-xl mt-1" />
                        <div>
                          <h3 className="font-semibold text-red-900 mb-2">We Never</h3>
                          <ul className="space-y-1 text-red-800 text-sm">
                            <li>• Sell your personal information to marketers</li>
                            <li>• Share your data for advertising purposes without consent</li>
                            <li>• Provide information to unauthorized third parties</li>
                            <li>• Use your data for purposes other than stated in this policy</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'cookies' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Cookies and Tracking Technologies</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We use cookies and similar technologies to enhance your experience, analyze usage patterns, 
                      and provide personalized services.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6">
                      <FaCookie className="text-blue-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-blue-900 mb-2">Essential Cookies</h3>
                      <p className="text-blue-800 text-sm">
                        Required for basic website functionality, security, and user authentication.
                      </p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-6">
                      <FaEye className="text-green-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-green-900 mb-2">Analytics Cookies</h3>
                      <p className="text-green-800 text-sm">
                        Help us understand how visitors interact with our website to improve user experience.
                      </p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-6">
                      <FaUserShield className="text-purple-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-purple-900 mb-2">Preference Cookies</h3>
                      <p className="text-purple-800 text-sm">
                        Remember your settings and preferences for a personalized experience.
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Managing Cookies</h3>
                    <p className="text-gray-700 mb-4">
                      You can control cookies through your browser settings. However, disabling certain cookies 
                      may affect website functionality.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Browser Controls:</h4>
                        <ul className="space-y-1 text-gray-600 text-sm">
                          <li>• Accept or reject cookies</li>
                          <li>• Delete existing cookies</li>
                          <li>• Set cookie preferences</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Our Cookie Settings:</h4>
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm">
                          Manage Cookie Preferences
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'rights' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Your Privacy Rights</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      You have several rights regarding your personal information. We are committed to helping 
                      you exercise these rights in accordance with applicable laws.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {userRights.map((right, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Right to {right.right}</h3>
                            <p className="text-gray-600">{right.description}</p>
                          </div>
                          <FaCheckCircle className="text-green-500 text-xl mt-1" />
                        </div>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-2">How to Exercise:</h4>
                          <p className="text-gray-700 text-sm">{right.action}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="font-semibold text-blue-900 mb-4">Response Timeline</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 mb-1">24 hours</div>
                        <div className="text-blue-800 text-sm">Acknowledgment</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 mb-1">30 days</div>
                        <div className="text-blue-800 text-sm">Full Response</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 mb-1">Free</div>
                        <div className="text-blue-800 text-sm">No Charge</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'contact' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Contact Our Privacy Team</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      If you have questions about this Privacy Policy or want to exercise your privacy rights, 
                      please contact our dedicated privacy team.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                      <h3 className="font-semibold text-blue-900 mb-4">Data Protection Officer</h3>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <FaEnvelope className="text-blue-600" />
                          <span className="text-blue-800">privacy@vims-ethiopia.com</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <FaPhone className="text-blue-600" />
                          <span className="text-blue-800">+251-11-123-4567 (Ext. 101)</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                      <h3 className="font-semibold text-green-900 mb-4">Mailing Address</h3>
                      <div className="text-green-800">
                        <p>VIMS Ethiopia - Privacy Department</p>
                        <p>Bole Road, Addis Ababa</p>
                        <p>Ethiopia, 1000</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Privacy Request Form</h3>
                    <p className="text-gray-700 mb-4">
                      For formal privacy requests, please use our secure online form:
                    </p>
                    <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium">
                      Submit Privacy Request
                    </button>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Policy Updates</h3>
                    <p className="text-gray-700 mb-4">
                      We may update this Privacy Policy from time to time. We will notify you of any material 
                      changes by:
                    </p>
                    <ul className="space-y-2 text-gray-600">
                      <li className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-2" />
                        Email notification to registered users
                      </li>
                      <li className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-2" />
                        Prominent notice on our website
                      </li>
                      <li className="flex items-center">
                        <FaCheckCircle className="text-green-500 mr-2" />
                        In-app notifications for mobile users
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
