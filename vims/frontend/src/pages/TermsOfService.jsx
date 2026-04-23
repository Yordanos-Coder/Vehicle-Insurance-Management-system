import React, { useState } from 'react';
import {
  FaGavel,
  FaHandshake,
  FaShieldAlt,
  FaExclamationTriangle,
  FaUserCheck,
  FaCreditCard,
  FaFileContract,
  FaBalanceScale,
  FaInfoCircle,
  FaCalendarAlt,
  FaCheckCircle,
  FaBan,
  FaEnvelope,
  FaPhone
} from 'react-icons/fa';

const TermsOfService = () => {
  const [activeSection, setActiveSection] = useState('overview');

  const sections = [
    { id: 'overview', title: 'Overview', icon: <FaInfoCircle /> },
    { id: 'acceptance', title: 'Acceptance', icon: <FaUserCheck /> },
    { id: 'services', title: 'Our Services', icon: <FaShieldAlt /> },
    { id: 'obligations', title: 'User Obligations', icon: <FaHandshake /> },
    { id: 'payments', title: 'Payments & Billing', icon: <FaCreditCard /> },
    { id: 'policies', title: 'Insurance Policies', icon: <FaFileContract /> },
    { id: 'limitations', title: 'Limitations', icon: <FaExclamationTriangle /> },
    { id: 'termination', title: 'Termination', icon: <FaBan /> },
    { id: 'legal', title: 'Legal', icon: <FaBalanceScale /> }
  ];

  const serviceFeatures = [
    {
      title: 'Policy Management',
      description: 'Create, modify, and manage vehicle insurance policies online',
      included: ['Policy creation', 'Premium calculation', 'Policy renewal', 'Document management']
    },
    {
      title: 'Claims Processing',
      description: 'Submit and track insurance claims through our digital platform',
      included: ['Online claim submission', 'Document upload', 'Claim tracking', 'Status updates']
    },
    {
      title: 'Customer Support',
      description: '24/7 customer support for all your insurance needs',
      included: ['Live chat support', 'Phone assistance', 'Email support', 'Emergency claims']
    },
    {
      title: 'Digital Services',
      description: 'Access all services through our web platform and mobile app',
      included: ['Web dashboard', 'Mobile access', 'Real-time notifications', 'Document storage']
    }
  ];

  const userObligations = [
    {
      category: 'Account Responsibility',
      items: [
        'Provide accurate and complete information',
        'Maintain confidentiality of login credentials',
        'Notify us immediately of any unauthorized access',
        'Keep your contact information up to date'
      ]
    },
    {
      category: 'Vehicle Information',
      items: [
        'Provide accurate vehicle details',
        'Report any changes to vehicle status',
        'Maintain proper vehicle documentation',
        'Ensure vehicle meets safety requirements'
      ]
    },
    {
      category: 'Premium Payments',
      items: [
        'Pay premiums on time as agreed',
        'Maintain valid payment methods',
        'Report payment issues promptly',
        'Understand payment terms and conditions'
      ]
    },
    {
      category: 'Claims Process',
      items: [
        'Report accidents within 7 days',
        'Provide truthful information',
        'Cooperate with claim investigations',
        'Submit required documentation'
      ]
    }
  ];

  const prohibitedActivities = [
    'Providing false or misleading information',
    'Using the service for illegal activities',
    'Attempting to defraud or manipulate claims',
    'Sharing account credentials with others',
    'Reverse engineering or hacking our systems',
    'Violating intellectual property rights',
    'Spamming or sending unsolicited communications',
    'Interfering with service operations'
  ];

  const limitationItems = [
    {
      title: 'Service Availability',
      description: 'We strive for 99.9% uptime but cannot guarantee uninterrupted service',
      details: 'Scheduled maintenance, technical issues, or force majeure events may affect availability'
    },
    {
      title: 'Data Accuracy',
      description: 'While we maintain high data standards, users are responsible for verifying information',
      details: 'Premium calculations and policy terms are based on information provided by users'
    },
    {
      title: 'Third-Party Services',
      description: 'We are not responsible for third-party services integrated with our platform',
      details: 'Payment processors, mapping services, and other integrations have their own terms'
    },
    {
      title: 'Force Majeure',
      description: 'We are not liable for delays or failures due to circumstances beyond our control',
      details: 'Natural disasters, government actions, or other unforeseeable events'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center">
            <FaGavel className="text-6xl text-blue-200 mx-auto mb-6" />
            <h1 className="text-4xl font-bold mb-4">Terms of Service</h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto">
              Please read these terms carefully before using our Vehicle Insurance Management System.
            </p>
            <div className="mt-6 text-sm text-blue-200">
              <FaCalendarAlt className="inline mr-2" />
              Last updated: December 12, 2024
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
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Terms of Service Overview</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      Welcome to VIMS Ethiopia's Vehicle Insurance Management System. These Terms of Service 
                      ("Terms") govern your use of our platform and services. By accessing or using our services, 
                      you agree to be bound by these Terms.
                    </p>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaInfoCircle className="text-blue-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-blue-900 mb-2">Important Notice</h3>
                        <p className="text-blue-800 text-sm">
                          These terms constitute a legally binding agreement between you and VIMS Ethiopia. 
                          Please read them carefully and contact us if you have any questions before using our services.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">Key Points</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaHandshake className="text-green-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Mutual Agreement</h4>
                          <p className="text-gray-600 text-sm">Fair terms for both parties</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaShieldAlt className="text-blue-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Service Protection</h4>
                          <p className="text-gray-600 text-sm">Clear service boundaries and expectations</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaBalanceScale className="text-purple-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Legal Compliance</h4>
                          <p className="text-gray-600 text-sm">Adherence to Ethiopian laws</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaUserCheck className="text-green-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">User Rights</h4>
                          <p className="text-gray-600 text-sm">Clear user rights and responsibilities</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Changes to Terms</h3>
                        <p className="text-yellow-800 text-sm">
                          We may update these terms from time to time. We will notify you of any material 
                          changes and provide you with the opportunity to review the updated terms before 
                          they take effect.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'acceptance' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Acceptance of Terms</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      By accessing, browsing, or using the VIMS Ethiopia platform, you acknowledge that you 
                      have read, understood, and agree to be bound by these Terms of Service.
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">How You Accept These Terms</h3>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Account Creation</h4>
                            <p className="text-gray-600 text-sm">By creating an account on our platform</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Service Usage</h4>
                            <p className="text-gray-600 text-sm">By using any of our insurance services</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Policy Purchase</h4>
                            <p className="text-gray-600 text-sm">By purchasing an insurance policy through our platform</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Continued Use</h4>
                            <p className="text-gray-600 text-sm">By continuing to use our services after term updates</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <div className="flex items-start space-x-3">
                        <FaExclamationTriangle className="text-red-600 text-xl mt-1" />
                        <div>
                          <h3 className="font-semibold text-red-900 mb-2">If You Don't Agree</h3>
                          <p className="text-red-800 text-sm mb-3">
                            If you do not agree to these terms, you must not use our services. You should:
                          </p>
                          <ul className="space-y-1 text-red-800 text-sm">
                            <li>• Stop using our platform immediately</li>
                            <li>• Contact us to close your account if you have one</li>
                            <li>• Seek alternative insurance providers</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-blue-50 rounded-lg p-6">
                        <h3 className="font-semibold text-blue-900 mb-3">Eligibility Requirements</h3>
                        <ul className="space-y-2 text-blue-800 text-sm">
                          <li>• Must be 18 years or older</li>
                          <li>• Must be a legal resident of Ethiopia</li>
                          <li>• Must have legal capacity to enter contracts</li>
                          <li>• Must provide accurate identification</li>
                        </ul>
                      </div>
                      <div className="bg-green-50 rounded-lg p-6">
                        <h3 className="font-semibold text-green-900 mb-3">Business Users</h3>
                        <ul className="space-y-2 text-green-800 text-sm">
                          <li>• Must be legally registered in Ethiopia</li>
                          <li>• Must have authority to bind the organization</li>
                          <li>• Must provide valid business documentation</li>
                          <li>• Must comply with commercial regulations</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'services' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Services</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      VIMS Ethiopia provides comprehensive vehicle insurance management services through our 
                      digital platform. Here's what we offer and what you can expect.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {serviceFeatures.map((service, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">{service.title}</h3>
                        <p className="text-gray-600 mb-4">{service.description}</p>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Included Features:</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {service.included.map((feature, idx) => (
                              <div key={idx} className="flex items-center space-x-2">
                                <FaCheckCircle className="text-green-500 text-sm" />
                                <span className="text-gray-600 text-sm">{feature}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Service Availability</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600 mb-1">24/7</div>
                        <div className="text-gray-700 text-sm">Platform Access</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600 mb-1">99.9%</div>
                        <div className="text-gray-700 text-sm">Uptime Target</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600 mb-1">Real-time</div>
                        <div className="text-gray-700 text-sm">Updates & Notifications</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'obligations' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">User Obligations</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      As a user of our services, you have certain responsibilities and obligations. 
                      Meeting these obligations ensures the best experience for all users and helps 
                      us provide reliable insurance services.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {userObligations.map((obligation, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">{obligation.category}</h3>
                        <div className="space-y-2">
                          {obligation.items.map((item, idx) => (
                            <div key={idx} className="flex items-start space-x-3">
                              <FaCheckCircle className="text-green-500 mt-1 text-sm" />
                              <span className="text-gray-600 text-sm">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                    <h3 className="font-semibold text-red-900 mb-4">Prohibited Activities</h3>
                    <p className="text-red-800 text-sm mb-4">
                      The following activities are strictly prohibited when using our services:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {prohibitedActivities.map((activity, index) => (
                        <div key={index} className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">{activity}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Consequences of Violations</h3>
                        <p className="text-yellow-800 text-sm">
                          Violation of these obligations may result in account suspension, policy cancellation, 
                          claim denial, or legal action. We reserve the right to investigate suspected violations 
                          and take appropriate action.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'payments' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Payments and Billing</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      This section outlines our payment terms, billing procedures, and your financial 
                      obligations when using our insurance services.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6">
                      <FaCreditCard className="text-blue-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-blue-900 mb-3">Payment Methods</h3>
                      <ul className="space-y-2 text-blue-800 text-sm">
                        <li>• TeleBirr Mobile Payment</li>
                        <li>• CBE Pay Digital Wallet</li>
                        <li>• M-Pesa Mobile Money</li>
                        <li>• E-Birr Electronic Payment</li>
                        <li>• Bank Transfer (ETB)</li>
                        <li>• Cash Payment at Offices</li>
                      </ul>
                    </div>

                    <div className="bg-green-50 rounded-lg p-6">
                      <FaCalendarAlt className="text-green-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-green-900 mb-3">Payment Schedule</h3>
                      <ul className="space-y-2 text-green-800 text-sm">
                        <li>• Monthly premium payments</li>
                        <li>• Quarterly payment options</li>
                        <li>• Annual payment discounts</li>
                        <li>• Grace period: 15 days</li>
                        <li>• Late fee: 5% of premium</li>
                        <li>• Auto-renewal available</li>
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Premium Calculation</h3>
                      <p className="text-gray-600 mb-4">
                        Insurance premiums are calculated based on various factors including:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Vehicle Factors</h4>
                          <ul className="space-y-1 text-gray-600 text-sm">
                            <li>• Vehicle type and model</li>
                            <li>• Age and condition</li>
                            <li>• Market value</li>
                            <li>• Safety features</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Usage Factors</h4>
                          <ul className="space-y-1 text-gray-600 text-sm">
                            <li>• Primary use purpose</li>
                            <li>• Annual mileage</li>
                            <li>• Geographic location</li>
                            <li>• Parking arrangements</li>
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Driver Factors</h4>
                          <ul className="space-y-1 text-gray-600 text-sm">
                            <li>• Driving experience</li>
                            <li>• Claims history</li>
                            <li>• Age and gender</li>
                            <li>• License status</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Refund Policy</h3>
                      <div className="space-y-4">
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Policy Cancellation</h4>
                            <p className="text-gray-600 text-sm">
                              You may cancel your policy within 14 days for a full refund (minus processing fees)
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Pro-rata Refunds</h4>
                            <p className="text-gray-600 text-sm">
                              Unused premium portions may be refunded based on remaining policy period
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Processing Time</h4>
                            <p className="text-gray-600 text-sm">
                              Refunds are processed within 7-14 business days to your original payment method
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Payment Failures</h3>
                        <p className="text-yellow-800 text-sm">
                          If payment fails, your policy may be suspended after the grace period. 
                          We will notify you before any suspension and provide options to restore coverage.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'policies' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Insurance Policies</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      This section covers the terms and conditions specific to our insurance policies, 
                      coverage details, and claim procedures.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6">
                      <FaShieldAlt className="text-blue-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-blue-900 mb-3">Coverage Types</h3>
                      <ul className="space-y-2 text-blue-800 text-sm">
                        <li>• Third-party liability coverage</li>
                        <li>• Comprehensive coverage</li>
                        <li>• Collision coverage</li>
                        <li>• Theft and vandalism</li>
                        <li>• Natural disaster coverage</li>
                        <li>• Personal accident coverage</li>
                      </ul>
                    </div>

                    <div className="bg-green-50 rounded-lg p-6">
                      <FaFileContract className="text-green-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-green-900 mb-3">Policy Terms</h3>
                      <ul className="space-y-2 text-green-800 text-sm">
                        <li>• Policy period: 12 months</li>
                        <li>• Automatic renewal option</li>
                        <li>• 30-day notice for changes</li>
                        <li>• Coverage effective immediately</li>
                        <li>• Worldwide coverage available</li>
                        <li>• Multi-vehicle discounts</li>
                      </ul>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Claims Process</h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600 mb-2">1</div>
                        <h4 className="font-medium text-gray-900 mb-1">Report</h4>
                        <p className="text-gray-600 text-xs">Report incident within 7 days</p>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600 mb-2">2</div>
                        <h4 className="font-medium text-gray-900 mb-1">Document</h4>
                        <p className="text-gray-600 text-xs">Submit required documents</p>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600 mb-2">3</div>
                        <h4 className="font-medium text-gray-900 mb-1">Assess</h4>
                        <p className="text-gray-600 text-xs">Professional assessment</p>
                      </div>
                      <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <div className="text-2xl font-bold text-orange-600 mb-2">4</div>
                        <h4 className="font-medium text-gray-900 mb-1">Settle</h4>
                        <p className="text-gray-600 text-xs">Claim settlement</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-900">Policy Exclusions</h3>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                      <p className="text-red-800 text-sm mb-4">
                        The following are generally not covered under our policies:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">Intentional damage or fraud</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">Racing or competitive events</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">Driving under influence</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">Unlicensed or unauthorized drivers</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">War, terrorism, or nuclear risks</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <FaBan className="text-red-600 mt-1 text-sm" />
                          <span className="text-red-800 text-sm">Mechanical breakdown (unless covered)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'limitations' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Limitations and Disclaimers</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      While we strive to provide excellent service, there are certain limitations to our 
                      services and liability. Understanding these limitations helps set appropriate expectations.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {limitationItems.map((item, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">{item.title}</h3>
                        <p className="text-gray-600 mb-3">{item.description}</p>
                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-gray-700 text-sm">{item.details}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Liability Limitations</h3>
                        <p className="text-yellow-800 text-sm mb-3">
                          Our liability is limited to the terms of your insurance policy. We are not liable for:
                        </p>
                        <ul className="space-y-1 text-yellow-800 text-sm">
                          <li>• Indirect, incidental, or consequential damages</li>
                          <li>• Loss of profits or business opportunities</li>
                          <li>• Damages exceeding policy limits</li>
                          <li>• Third-party service failures</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'termination' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Account and Service Termination</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      This section outlines the circumstances under which your account or services may be 
                      terminated, and the procedures involved.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6">
                      <h3 className="font-semibold text-blue-900 mb-3">Termination by You</h3>
                      <ul className="space-y-2 text-blue-800 text-sm">
                        <li>• Cancel account anytime</li>
                        <li>• 30-day notice recommended</li>
                        <li>• Policy cancellation options</li>
                        <li>• Data export available</li>
                        <li>• Refund eligibility applies</li>
                      </ul>
                    </div>

                    <div className="bg-red-50 rounded-lg p-6">
                      <h3 className="font-semibold text-red-900 mb-3">Termination by Us</h3>
                      <ul className="space-y-2 text-red-800 text-sm">
                        <li>• Terms violation</li>
                        <li>• Fraudulent activity</li>
                        <li>• Non-payment of premiums</li>
                        <li>• Legal requirements</li>
                        <li>• Service discontinuation</li>
                      </ul>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Termination Process</h3>
                    <div className="space-y-4">
                      <div className="flex items-start space-x-3">
                        <div className="bg-blue-100 text-blue-600 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">1</div>
                        <div>
                          <h4 className="font-medium text-gray-900">Notice Period</h4>
                          <p className="text-gray-600 text-sm">We provide 30 days notice for non-urgent terminations</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <div className="bg-green-100 text-green-600 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">2</div>
                        <div>
                          <h4 className="font-medium text-gray-900">Data Backup</h4>
                          <p className="text-gray-600 text-sm">Export your data before account closure</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <div className="bg-purple-100 text-purple-600 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">3</div>
                        <div>
                          <h4 className="font-medium text-gray-900">Final Settlement</h4>
                          <p className="text-gray-600 text-sm">Process any outstanding payments or refunds</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'legal' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Legal Information</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      This section covers the legal framework governing these terms, dispute resolution, 
                      and applicable laws.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 rounded-lg p-6">
                      <FaBalanceScale className="text-blue-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-blue-900 mb-3">Governing Law</h3>
                      <ul className="space-y-2 text-blue-800 text-sm">
                        <li>• Ethiopian Federal Laws</li>
                        <li>• Insurance Regulations</li>
                        <li>• Consumer Protection Laws</li>
                        <li>• Data Protection Regulations</li>
                        <li>• Commercial Code of Ethiopia</li>
                      </ul>
                    </div>

                    <div className="bg-green-50 rounded-lg p-6">
                      <FaHandshake className="text-green-600 text-2xl mb-3" />
                      <h3 className="font-semibold text-green-900 mb-3">Dispute Resolution</h3>
                      <ul className="space-y-2 text-green-800 text-sm">
                        <li>• Direct negotiation first</li>
                        <li>• Mediation services available</li>
                        <li>• Ethiopian court jurisdiction</li>
                        <li>• Arbitration options</li>
                        <li>• Consumer complaint mechanisms</li>
                      </ul>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Legal Department</h4>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center space-x-2">
                            <FaEnvelope className="text-blue-500" />
                            <span>legal@vims-ethiopia.com</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <FaPhone className="text-green-500" />
                            <span>+251-11-123-4567</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Compliance Office</h4>
                        <div className="space-y-2 text-sm text-gray-600">
                          <div className="flex items-center space-x-2">
                            <FaEnvelope className="text-blue-500" />
                            <span>compliance@vims-ethiopia.com</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <FaPhone className="text-green-500" />
                            <span>+251-11-123-4568</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Severability</h3>
                    <p className="text-gray-700 text-sm">
                      If any provision of these Terms is found to be unenforceable or invalid, 
                      that provision will be limited or eliminated to the minimum extent necessary 
                      so that these Terms will otherwise remain in full force and effect.
                    </p>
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

export default TermsOfService;
