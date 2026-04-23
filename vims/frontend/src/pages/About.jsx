import { useState, useEffect } from 'react';
import useSystemStats from '../hooks/useSystemStats';
import {
  FaShieldAlt,
  FaCar,
  FaUsers,
  FaHandshake,
  FaGlobe,
  FaAward,
  FaChartLine,
  FaHeadset,
  FaLightbulb,
  FaHeart,
  FaRocket,
  FaEye,
  FaBullseye,
  FaStar,
  FaQuoteLeft,
  FaSpinner
} from 'react-icons/fa';

const About = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const { formattedStats, loading, error, stats } = useSystemStats();

  // Use real data if available, otherwise fallback to placeholder
  const displayStats = formattedStats ? [
    { icon: <FaUsers />, number: formattedStats.happyCustomers, label: 'Happy Customers' },
    { icon: <FaCar />, number: formattedStats.vehiclesInsured, label: 'Vehicles Insured' },
    { icon: <FaHandshake />, number: formattedStats.claimsProcessed, label: 'Claims Processed' },
    { icon: <FaAward />, number: formattedStats.customerSatisfaction, label: 'Customer Satisfaction' }
  ] : [
    { icon: <FaUsers />, number: '1,000+', label: 'Happy Customers' },
    { icon: <FaCar />, number: '2,500+', label: 'Vehicles Insured' },
    { icon: <FaHandshake />, number: '500+', label: 'Claims Processed' },
    { icon: <FaAward />, number: '99.5%', label: 'Customer Satisfaction' }
  ];

  const values = [
    {
      icon: <FaShieldAlt />,
      title: 'Trust & Security',
      description: 'We prioritize the security of your data and the reliability of our services, ensuring your peace of mind.'
    },
    {
      icon: <FaLightbulb />,
      title: 'Innovation',
      description: 'Continuously improving our technology to provide cutting-edge insurance solutions for modern Ethiopia.'
    },
    {
      icon: <FaHeart />,
      title: 'Customer First',
      description: 'Every decision we make is centered around providing exceptional value and service to our customers.'
    },
    {
      icon: <FaHandshake />,
      title: 'Integrity',
      description: 'We conduct business with honesty, transparency, and ethical practices in all our interactions.'
    }
  ];

  const team = [
    {
      name: 'Yordanos Enawgaw',
      position: 'Chief Executive Officer',
      experience: '4+ years in Abay Insurance Company',
      description: 'Leading VIMS with vision for digital transformation in Ethiopian insurance sector.'
    },
    {
      name: 'Amanuel Bewket',
      position: 'Chief Technology Officer',
      experience: '4+ years in DTU',
      description: 'Driving technological innovation and system architecture for scalable solutions.'
    },
    {
      name: 'Lakachew Ferede',
      position: 'Head of Claims',
      experience: '4+ years in Claims',
      description: 'Ensuring fair, fast, and efficient claims processing for all our customers.'
    },
    {
      name: 'Mekdes Kibebew',
      position: 'Customer Success Manager',
      experience: '4+ years in Customer Service',
      description: 'Dedicated to providing exceptional customer experience and support.'
    },
    {
      name: 'Heavean Mandefro',
      position: 'Investigator',
      experience: '4+ years IN Investigating',
      description: 'Dedicated to providing exceptional customer experience and support.'
    },
    {
     name: 'Selome Zenebe',
      position: 'Enginering Success Manager',
      experience: '4+ years in Customer Service',
      description: 'Dedicated to providing exceptional customer experience and support.'
    }
  ];

  const testimonials = [
    {
      name: 'Mengistu animut',
      role: 'Business Owner',
      comment: 'VIMS made vehicle insurance simple and affordable. Their digital platform saved me time and money.',
      rating: 4.5
    },
    {
      name: 'samuel erite',
      role: 'Private Driver',
      comment: 'When I had an accident, VIMS processed my claim within 48 hours. Excellent service!',
      rating: 5
    },
    {
      name: 'mekuanint biazn',
      role: 'Fleet Manager',
      comment: 'Managing insurance for 50+ vehicles is now effortless with VIMS. Highly recommended!',
      rating: 5
    }
  ];

  const milestones = [
    { year: '2024', event: 'VIMS Ethiopia Founded', description: 'Started with a vision to revolutionize vehicle insurance in Ethiopia' },
    { year: '2024', event: 'Digital Platform Launch', description: 'Launched comprehensive online insurance management system' },
    { year: '2024', event: '1,000 Customers', description: 'Reached first milestone of 1,000 satisfied customers' },
    { year: '2024', event: '10,000+ Vehicles', description: 'Successfully insured over 10,000 vehicles across Ethiopia' }
  ];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <FaGlobe /> },
    { id: 'mission', label: 'Mission & Vision', icon: <FaBullseye /> },
    { id: 'team', label: 'Our Team', icon: <FaUsers /> }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <FaShieldAlt className="text-6xl text-blue-200" />
            </div>
            <h1 className="text-5xl font-bold mb-6">About AVIMS Ethiopia</h1>
            <p className="text-xl text-blue-100 max-w-3xl mx-auto leading-relaxed">
              Pioneering the future of vehicle insurance in Ethiopia through innovative technology, 
              exceptional service, and unwavering commitment to our customers' protection and peace of mind.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-6">
          {loading && (
            <div className="text-center mb-8">
              <FaSpinner className="animate-spin text-3xl text-blue-600 mx-auto mb-2" />
              <p className="text-gray-600">Loading real-time statistics...</p>
            </div>
          )}
          
          {error && (
            <div className="text-center mb-8">
              <p className="text-amber-600 text-sm">
                Using cached statistics (Live data temporarily unavailable)
              </p>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {displayStats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="bg-blue-100 p-4 rounded-full text-blue-600 text-2xl">
                    {stat.icon}
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-900 mb-2">{stat.number}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
          
          {stats && !loading && (
            <div className="text-center mt-6">
              <p className="text-sm text-green-600">
                ✅ Live data updated: {new Date().toLocaleString()}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center mb-12 bg-white rounded-xl shadow-md p-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-xl shadow-md p-8">
          {activeTab === 'overview' && (
            <div className="space-y-12">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Who We Are</h2>
                <p className="text-lg text-gray-700 max-w-4xl mx-auto leading-relaxed">
                  VIMS Ethiopia is a cutting-edge Vehicle Insurance Management System designed specifically 
                  for the Ethiopian market. We combine advanced technology with deep understanding of local 
                  needs to provide comprehensive, affordable, and accessible vehicle insurance solutions.
                </p>
              </div>

              {/* Core Values */}
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">Our Core Values</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {values.map((value, index) => (
                    <div key={index} className="text-center p-6 bg-gray-50 rounded-xl">
                      <div className="flex justify-center mb-4">
                        <div className="bg-blue-100 p-3 rounded-full text-blue-600 text-xl">
                          {value.icon}
                        </div>
                      </div>
                      <h4 className="font-semibold text-gray-900 mb-3">{value.title}</h4>
                      <p className="text-gray-600 text-sm">{value.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* What Makes Us Different */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">What Makes Us Different</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <FaRocket className="text-3xl text-blue-600 mx-auto mb-4" />
                    <h4 className="font-semibold mb-2">Digital-First Approach</h4>
                    <p className="text-gray-600 text-sm">
                      Fully digital platform for policy management, claims processing, and customer service.
                    </p>
                  </div>
                  <div className="text-center">
                    <FaGlobe className="text-3xl text-green-600 mx-auto mb-4" />
                    <h4 className="font-semibold mb-2">Local Expertise</h4>
                    <p className="text-gray-600 text-sm">
                      Deep understanding of Ethiopian market, regulations, and customer needs.
                    </p>
                  </div>
                  <div className="text-center">
                    <FaHeadset className="text-3xl text-purple-600 mx-auto mb-4" />
                    <h4 className="font-semibold mb-2">24/7 Support</h4>
                    <p className="text-gray-600 text-sm">
                      Round-the-clock customer support and emergency claims assistance.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mission' && (
            <div className="space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-8">
                  <div className="flex items-center mb-6">
                    <FaBullseye className="text-3xl text-blue-600 mr-4" />
                    <h3 className="text-2xl font-bold text-gray-900">Our Mission</h3>
                  </div>
                  <p className="text-gray-700 leading-relaxed">
                    To democratize vehicle insurance in Ethiopia by providing accessible, affordable, 
                    and technology-driven insurance solutions that protect our customers' assets and 
                    provide peace of mind. We strive to make insurance simple, transparent, and 
                    customer-centric while contributing to the economic development of Ethiopia.
                  </p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-8">
                  <div className="flex items-center mb-6">
                    <FaEye className="text-3xl text-green-600 mr-4" />
                    <h3 className="text-2xl font-bold text-gray-900">Our Vision</h3>
                  </div>
                  <p className="text-gray-700 leading-relaxed">
                    To become Ethiopia's leading digital vehicle insurance platform, setting new 
                    standards for customer service, technological innovation, and market accessibility. 
                    We envision a future where every vehicle owner in Ethiopia has access to 
                    comprehensive, affordable insurance protection.
                  </p>
                </div>
              </div>

              {/* Goals */}
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">Our Strategic Goals</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-4 p-6 bg-gray-50 rounded-xl">
                    <FaChartLine className="text-2xl text-blue-600 mt-1" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Market Leadership</h4>
                      <p className="text-gray-600 text-sm">
                        Achieve 25% market share in Ethiopian vehicle insurance by 2027.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4 p-6 bg-gray-50 rounded-xl">
                    <FaUsers className="text-2xl text-green-600 mt-1" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Customer Growth</h4>
                      <p className="text-gray-600 text-sm">
                        Serve 100,000+ customers across all regions of Ethiopia.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4 p-6 bg-gray-50 rounded-xl">
                    <FaRocket className="text-2xl text-purple-600 mt-1" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Innovation</h4>
                      <p className="text-gray-600 text-sm">
                        Pioneer AI-driven risk assessment and automated claims processing.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-4 p-6 bg-gray-50 rounded-xl">
                    <FaGlobe className="text-2xl text-red-600 mt-1" />
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Expansion</h4>
                      <p className="text-gray-600 text-sm">
                        Expand to other East African markets while maintaining Ethiopian focus.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-12">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">Meet Our Leadership Team</h2>
                <p className="text-lg text-gray-700 max-w-3xl mx-auto">
                  Our experienced team combines deep insurance expertise with cutting-edge technology 
                  knowledge to deliver exceptional results for our customers.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {team.map((member, index) => (
                  <div key={index} className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-8">
                    <div className="flex items-center mb-4">
                      <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold mr-4">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{member.name}</h3>
                        <p className="text-blue-600 font-medium">{member.position}</p>
                        <p className="text-sm text-gray-500">{member.experience}</p>
                      </div>
                    </div>
                    <p className="text-gray-700">{member.description}</p>
                  </div>
                ))}
              </div>

              {/* Customer Testimonials */}
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-8 text-center">What Our Customers Say</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {testimonials.map((testimonial, index) => (
                    <div key={index} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                      <div className="flex items-center mb-4">
                        <FaQuoteLeft className="text-blue-600 text-xl mr-3" />
                        <div className="flex">
                          {[...Array(Math.floor(testimonial.rating))].map((_, i) => (
                            <FaStar key={i} className="text-yellow-400 text-sm" />
                          ))}
                          {testimonial.rating % 1 !== 0 && (
                            <FaStar className="text-yellow-200 text-sm" />
                          )}
                        </div>
                      </div>
                      <p className="text-gray-700 mb-4 italic">"{testimonial.comment}"</p>
                      <div>
                        <p className="font-semibold text-gray-900">{testimonial.name}</p>
                        <p className="text-sm text-gray-500">{testimonial.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 'Our Journey' tab removed per request */}
        </div>
      </div>
    </div>
  );
};

export default About;
