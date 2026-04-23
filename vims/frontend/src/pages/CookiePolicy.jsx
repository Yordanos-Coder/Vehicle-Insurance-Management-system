import React, { useState } from 'react';
import {
  FaCookie,
  FaShieldAlt,
  FaEye,
  FaUserShield,
  FaCog,
  FaInfoCircle,
  FaCalendarAlt,
  FaCheckCircle,
  FaExclamationTriangle,
  FaToggleOn,
  FaToggleOff,
  FaTrash,
  FaDownload
} from 'react-icons/fa';

const CookiePolicy = () => {
  const [activeSection, setActiveSection] = useState('overview');
  const [cookiePreferences, setCookiePreferences] = useState({
    essential: true,
    analytics: true,
    marketing: false,
    preferences: true
  });

  const sections = [
    { id: 'overview', title: 'Overview', icon: <FaInfoCircle /> },
    { id: 'types', title: 'Cookie Types', icon: <FaCookie /> },
    { id: 'usage', title: 'How We Use Cookies', icon: <FaEye /> },
    { id: 'control', title: 'Cookie Control', icon: <FaCog /> },
    { id: 'thirdparty', title: 'Third-Party Cookies', icon: <FaUserShield /> }
  ];

  const cookieTypes = [
    {
      name: 'Essential Cookies',
      description: 'Required for basic website functionality and security',
      purpose: 'Authentication, security, and core website operations',
      duration: 'Session or up to 1 year',
      canDisable: false,
      examples: ['Login session', 'Security tokens', 'Form data', 'Language preferences']
    },
    {
      name: 'Analytics Cookies',
      description: 'Help us understand how visitors interact with our website',
      purpose: 'Website performance analysis and improvement',
      duration: 'Up to 2 years',
      canDisable: true,
      examples: ['Page views', 'User behavior', 'Traffic sources', 'Error tracking']
    },
    {
      name: 'Marketing Cookies',
      description: 'Used to deliver relevant advertisements and track campaign effectiveness',
      purpose: 'Personalized advertising and marketing campaigns',
      duration: 'Up to 1 year',
      canDisable: true,
      examples: ['Ad targeting', 'Campaign tracking', 'Social media integration', 'Remarketing']
    },
    {
      name: 'Preference Cookies',
      description: 'Remember your settings and preferences for a better experience',
      purpose: 'Personalization and user experience enhancement',
      duration: 'Up to 1 year',
      canDisable: true,
      examples: ['Theme settings', 'Dashboard layout', 'Notification preferences', 'Display options']
    }
  ];

  const thirdPartyCookies = [
    {
      provider: 'Google Analytics',
      purpose: 'Website traffic analysis and user behavior tracking',
      cookies: ['_ga', '_gid', '_gat'],
      privacy: 'https://policies.google.com/privacy'
    },
    {
      provider: 'Facebook Pixel',
      purpose: 'Social media integration and advertising optimization',
      cookies: ['_fbp', 'fr'],
      privacy: 'https://www.facebook.com/privacy/explanation'
    },
    {
      provider: 'TeleBirr Payment',
      purpose: 'Payment processing and transaction security',
      cookies: ['tb_session', 'tb_csrf'],
      privacy: 'https://telebirr.com/privacy'
    }
  ];

  const handleCookieToggle = (type) => {
    if (type === 'essential') return;
    
    setCookiePreferences(prev => ({
      ...prev,
      [type]: !prev[type]
    }));
  };

  const savePreferences = () => {

    localStorage.setItem('cookiePreferences', JSON.stringify(cookiePreferences));
    console.log('Cookie preferences saved:', cookiePreferences);
    alert('Cookie preferences saved successfully!');
  };

  const clearAllCookies = () => {
    if (window.confirm('Are you sure you want to clear all cookies? This will log you out and reset all preferences.')) {

      document.cookie.split(";").forEach(function(c) { 
        document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
      });
      
      alert('All non-essential cookies have been cleared.');
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-700 text-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center">
            <FaCookie className="text-6xl text-orange-200 mx-auto mb-6" />
            <h1 className="text-4xl font-bold mb-4">Cookie Policy</h1>
            <p className="text-xl text-orange-100 max-w-3xl mx-auto">
              Learn about how we use cookies to improve your experience and protect your privacy.
            </p>
            <div className="mt-6 text-sm text-orange-200">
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
                        ? 'bg-orange-100 text-orange-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {section.icon}
                    <span className="text-sm">{section.title}</span>
                  </button>
                ))}
              </nav>

              {/* Quick Cookie Controls */}
              <div className="mt-8 p-4 bg-orange-50 rounded-lg">
                <h4 className="font-medium text-orange-900 mb-3">Quick Controls</h4>
                <div className="space-y-2">
                  <button
                    onClick={savePreferences}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded text-sm transition-colors"
                  >
                    Save Preferences
                  </button>
                  <button
                    onClick={clearAllCookies}
                    className="w-full bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm transition-colors"
                  >
                    Clear All Cookies
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-md p-8">
              
              {activeSection === 'overview' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Cookie Policy Overview</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      This Cookie Policy explains how VIMS Ethiopia uses cookies and similar technologies 
                      when you visit our website or use our services. It explains what these technologies 
                      are, why we use them, and your rights to control our use of them.
                    </p>
                  </div>

                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaInfoCircle className="text-orange-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-orange-900 mb-2">What Are Cookies?</h3>
                        <p className="text-orange-800 text-sm">
                          Cookies are small text files that are stored on your device when you visit a website. 
                          They help websites remember information about your visit, which can make your next 
                          visit easier and the site more useful to you.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">Why We Use Cookies</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaShieldAlt className="text-green-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Security</h4>
                          <p className="text-gray-600 text-sm">Protect your account and prevent fraud</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaEye className="text-blue-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Analytics</h4>
                          <p className="text-gray-600 text-sm">Understand how you use our website</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaUserShield className="text-purple-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Personalization</h4>
                          <p className="text-gray-600 text-sm">Remember your preferences and settings</p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                        <FaCog className="text-orange-600 text-xl mt-1" />
                        <div>
                          <h4 className="font-medium text-gray-900">Functionality</h4>
                          <p className="text-gray-600 text-sm">Enable core website features</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Your Consent</h3>
                        <p className="text-yellow-800 text-sm">
                          By continuing to use our website, you consent to our use of cookies as described 
                          in this policy. You can withdraw your consent at any time by adjusting your 
                          cookie preferences or clearing your browser cookies.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'types' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Types of Cookies We Use</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We use different types of cookies for various purposes. Here's a detailed breakdown 
                      of each type and how you can control them.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {cookieTypes.map((type, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{type.name}</h3>
                            <p className="text-gray-600 mb-3">{type.description}</p>
                          </div>
                          <div className="ml-4">
                            {type.canDisable ? (
                              <button
                                onClick={() => handleCookieToggle(type.name.toLowerCase().split(' ')[0])}
                                className="flex items-center space-x-2"
                              >
                                {cookiePreferences[type.name.toLowerCase().split(' ')[0]] ? (
                                  <FaToggleOn className="text-2xl text-green-600" />
                                ) : (
                                  <FaToggleOff className="text-2xl text-gray-400" />
                                )}
                              </button>
                            ) : (
                              <div className="flex items-center space-x-2 text-gray-500">
                                <FaToggleOn className="text-2xl" />
                                <span className="text-xs">Required</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Purpose:</h4>
                            <p className="text-gray-600 text-sm">{type.purpose}</p>
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Duration:</h4>
                            <p className="text-gray-600 text-sm">{type.duration}</p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <h4 className="font-medium text-gray-900 mb-2">Examples:</h4>
                          <div className="flex flex-wrap gap-2">
                            {type.examples.map((example, idx) => (
                              <span
                                key={idx}
                                className="bg-gray-100 text-gray-700 px-2 py-1 rounded text-xs"
                              >
                                {example}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'usage' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">How We Use Cookies</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We use cookies to enhance your experience, improve our services, and ensure 
                      the security of our platform. Here's how we use different types of cookies.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Essential Functions</h3>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">User Authentication</h4>
                            <p className="text-gray-600 text-sm">Keep you logged in securely across sessions</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Security Protection</h4>
                            <p className="text-gray-600 text-sm">Prevent fraud and protect against attacks</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Form Data</h4>
                            <p className="text-gray-600 text-sm">Remember form inputs during your session</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaCheckCircle className="text-green-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Language Preferences</h4>
                            <p className="text-gray-600 text-sm">Display content in your preferred language</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Analytics & Improvement</h3>
                      <div className="space-y-3">
                        <div className="flex items-start space-x-3">
                          <FaEye className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Usage Analytics</h4>
                            <p className="text-gray-600 text-sm">Track how you interact with our website</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaEye className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Performance Monitoring</h4>
                            <p className="text-gray-600 text-sm">Monitor website speed and performance</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaEye className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Error Tracking</h4>
                            <p className="text-gray-600 text-sm">Identify and fix technical issues</p>
                          </div>
                        </div>
                        <div className="flex items-start space-x-3">
                          <FaEye className="text-blue-500 mt-1" />
                          <div>
                            <h4 className="font-medium text-gray-900">Feature Usage</h4>
                            <p className="text-gray-600 text-sm">Understand which features are most popular</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="font-semibold text-blue-900 mb-4">Data Collection Practices</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ul className="space-y-2">
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We anonymize personal data in analytics
                        </li>
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We don't sell cookie data to third parties
                        </li>
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We use data only for stated purposes
                        </li>
                      </ul>
                      <ul className="space-y-2">
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We respect your privacy preferences
                        </li>
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We provide clear opt-out options
                        </li>
                        <li className="flex items-center text-blue-800 text-sm">
                          <FaCheckCircle className="text-blue-600 mr-2" />
                          We regularly review our practices
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'control' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Cookie Control & Management</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      You have full control over how cookies are used on our website. Use the options 
                      below to customize your cookie preferences according to your needs.
                    </p>
                  </div>

                  {/* Cookie Preference Controls */}
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="font-semibold text-gray-900 mb-4">Your Cookie Preferences</h3>
                    <div className="space-y-4">
                      {Object.entries(cookiePreferences).map(([key, enabled]) => {
                        const isEssential = key === 'essential';
                        const labels = {
                          essential: 'Essential Cookies',
                          analytics: 'Analytics Cookies',
                          marketing: 'Marketing Cookies',
                          preferences: 'Preference Cookies'
                        };
                        
                        return (
                          <div key={key} className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <div>
                              <h4 className="font-medium text-gray-900">{labels[key]}</h4>
                              <p className="text-sm text-gray-600">
                                {isEssential ? 'Required for basic functionality' : 'Optional - can be disabled'}
                              </p>
                            </div>
                            <button
                              onClick={() => handleCookieToggle(key)}
                              disabled={isEssential}
                              className={`flex items-center space-x-2 ${isEssential ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              {enabled ? (
                                <FaToggleOn className={`text-2xl ${isEssential ? 'text-gray-500' : 'text-green-600'}`} />
                              ) : (
                                <FaToggleOff className="text-2xl text-gray-400" />
                              )}
                              <span className="text-sm text-gray-600">
                                {enabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="mt-6 flex space-x-4">
                      <button
                        onClick={savePreferences}
                        className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg transition-colors"
                      >
                        Save Preferences
                      </button>
                      <button
                        onClick={clearAllCookies}
                        className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors flex items-center space-x-2"
                      >
                        <FaTrash />
                        <span>Clear All Cookies</span>
                      </button>
                    </div>
                  </div>

                  {/* Browser Controls */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Browser Cookie Controls</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h4 className="font-medium text-gray-900 mb-3">Chrome</h4>
                        <ol className="text-sm text-gray-600 space-y-1">
                          <li>1. Click the three dots menu</li>
                          <li>2. Go to Settings → Privacy and security</li>
                          <li>3. Click "Cookies and other site data"</li>
                          <li>4. Choose your preferred settings</li>
                        </ol>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h4 className="font-medium text-gray-900 mb-3">Firefox</h4>
                        <ol className="text-sm text-gray-600 space-y-1">
                          <li>1. Click the menu button</li>
                          <li>2. Go to Settings → Privacy & Security</li>
                          <li>3. Find "Cookies and Site Data"</li>
                          <li>4. Adjust your preferences</li>
                        </ol>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h4 className="font-medium text-gray-900 mb-3">Safari</h4>
                        <ol className="text-sm text-gray-600 space-y-1">
                          <li>1. Go to Safari → Preferences</li>
                          <li>2. Click the Privacy tab</li>
                          <li>3. Choose "Block all cookies" or customize</li>
                          <li>4. Close preferences to save</li>
                        </ol>
                      </div>
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h4 className="font-medium text-gray-900 mb-3">Edge</h4>
                        <ol className="text-sm text-gray-600 space-y-1">
                          <li>1. Click the three dots menu</li>
                          <li>2. Go to Settings → Cookies and site permissions</li>
                          <li>3. Click "Cookies and site data"</li>
                          <li>4. Configure your settings</li>
                        </ol>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'thirdparty' && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">Third-Party Cookies</h2>
                    <p className="text-gray-700 leading-relaxed mb-6">
                      We work with trusted third-party services that may set their own cookies. 
                      Here's information about these services and how to control their cookies.
                    </p>
                  </div>

                  <div className="space-y-6">
                    {thirdPartyCookies.map((provider, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{provider.provider}</h3>
                            <p className="text-gray-600">{provider.purpose}</p>
                          </div>
                          <a
                            href={provider.privacy}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm transition-colors"
                          >
                            Privacy Policy
                          </a>
                        </div>
                        
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Cookies Used:</h4>
                          <div className="flex flex-wrap gap-2">
                            {provider.cookies.map((cookie, idx) => (
                              <code
                                key={idx}
                                className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-mono"
                              >
                                {cookie}
                              </code>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <div className="flex items-start space-x-3">
                      <FaExclamationTriangle className="text-yellow-600 text-xl mt-1" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-2">Important Note</h3>
                        <p className="text-yellow-800 text-sm">
                          Third-party cookies are governed by the privacy policies of their respective 
                          providers. We recommend reviewing their policies to understand how they 
                          collect and use your data. You can opt out of most third-party cookies 
                          through your browser settings or the provider's opt-out mechanisms.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <h3 className="font-semibold text-green-900 mb-4">Opt-Out Resources</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-green-900 mb-2">General Opt-Out:</h4>
                        <ul className="space-y-1 text-green-800 text-sm">
                          <li>• Network Advertising Initiative</li>
                          <li>• Digital Advertising Alliance</li>
                          <li>• European Interactive Digital Advertising Alliance</li>
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-green-900 mb-2">Specific Services:</h4>
                        <ul className="space-y-1 text-green-800 text-sm">
                          <li>• Google Analytics Opt-out</li>
                          <li>• Facebook Pixel Settings</li>
                          <li>• Browser Do Not Track settings</li>
                        </ul>
                      </div>
                    </div>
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

export default CookiePolicy;
