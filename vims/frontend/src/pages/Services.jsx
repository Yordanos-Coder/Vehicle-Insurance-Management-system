import React, { memo, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FaFileContract,
  FaClipboardList,
  FaUsers,
  FaArrowRight,
  FaPhone,
  FaCalculator
} from 'react-icons/fa';

// Memoized service card component for better performance
const ServiceCard = memo(({ service, getColorClasses }) => {
  const Icon = service.icon;
  
  return (
    <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group">
      <div className="p-8">
        {/* Icon and Title */}
        <div className="flex items-center mb-6">
          <div className={`w-16 h-16 rounded-xl bg-gradient-to-r ${getColorClasses(service.color)} flex items-center justify-center`}>
            <Icon className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 ml-6">
            {service.title}
          </h3>
        </div>

        {/* Description */}
        <p className="text-gray-600 mb-6 leading-relaxed text-lg">
          {service.description}
        </p>

        {/* Features */}
        <div className="mb-8">
          <h4 className="text-sm font-semibold text-gray-900 mb-4">Key Features:</h4>
          <ul className="space-y-3">
            {service.features.map((feature, featureIndex) => (
              <li key={featureIndex} className="flex items-center text-gray-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-4 flex-shrink-0" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        {/* Action Button removed per request */}
      </div>
    </div>
  );
});

ServiceCard.displayName = 'ServiceCard';

const Services = () => {
  // Memoized services data to prevent recreation on every render
  const services = useMemo(() => [
    {
      id: 'report-accident',
      title: "Report Accident",
      description: "Quickly report vehicle accidents with our comprehensive digital reporting system. Upload photos, document details, and submit claims efficiently.",
      icon: FaFileContract,
      features: ["Digital Accident Forms", "Photo Evidence Upload", "Witness Information", "Real-time Submission"],
      link: "/customer/claims/report",
      color: "red",
      buttonText: "Report Now"
    },
    {
      id: 'do-contract',
      title: "Do Contract",
      description: "Create and manage your vehicle insurance contracts with ease. Complete digital workflow from application to approval.",
      icon: FaUsers,
      features: ["Contract Creation", "Digital Signatures", "Document Upload", "Instant Processing"],
      link: "/customer/contract-workflow",
      color: "blue",
      buttonText: "Start Contract"
    },
    {
      id: 'send-complete',
      title: "Send Complete",
      description: "Submit and finalize your insurance applications and documents. Complete your insurance process with our streamlined system.",
      icon: FaArrowRight,
      features: ["Document Submission", "Application Completion", "Status Updates", "Confirmation Receipts"],
      link: "/customer/contracts",
      color: "green",
      buttonText: "Complete Now"
    },
    {
      id: 'track-claims',
      title: "Track Claims",
      description: "Monitor the progress of your insurance claims in real-time. Get updates and manage your claim status from submission to resolution.",
      icon: FaClipboardList,
      features: ["Real-time Tracking", "Status Updates", "Document Management", "Communication History"],
      link: "/customer/claims",
      color: "orange",
      buttonText: "Track Claims"
    }
    ,
    {
      id: 'calculate-premium',
      title: "Calculate Premium",
      description: "Estimate your vehicle insurance premium quickly using basic vehicle and driver inputs.",
      icon: FaCalculator,
      features: ["Instant Estimate", "No Account Needed", "Adjustable Inputs"],
      link: "/customer/calculate-premium",
      color: "green",
      buttonText: "Calculate"
    }
  ], []);

  // Memoized color classes function to prevent recreation
  const getColorClasses = useMemo(() => {
    const colors = {
      blue: "from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700",
      green: "from-green-500 to-green-600 hover:from-green-600 hover:to-green-700",
      orange: "from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700",
      red: "from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
    };
    
    return (color) => colors[color] || colors.blue;
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Our Services
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto">
              Essential vehicle insurance services to protect and serve you better
            </p>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((service) => (
            <ServiceCard 
              key={service.id} 
              service={service} 
              getColorClasses={getColorClasses}
            />
          ))}
        </div>
      </section>

      {/* Call to Action */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              Need Help Getting Started?
            </h2>
            <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
              Our team is here to guide you through every step of your insurance journey.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-8 py-4 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600"
                aria-label="Get started with VIMS today"
              >
                Get Started Today
                <FaArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-8 py-4 border-2 border-white text-white font-semibold rounded-lg hover:bg-white hover:text-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600"
                aria-label="Contact our support team"
              >
                Contact Support
                <FaPhone className="w-4 h-4 ml-2" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default memo(Services);
