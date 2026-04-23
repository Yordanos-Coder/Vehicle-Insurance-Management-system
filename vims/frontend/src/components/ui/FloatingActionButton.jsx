import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPhone, FaEnvelope, FaQuestionCircle, FaComments, FaTimes } from 'react-icons/fa';

const FloatingActionButton = () => {
  const [isOpen, setIsOpen] = useState(false);

  const actions = [
    {
      icon: <FaPhone />,
      label: 'Call Support',
      color: 'bg-green-500 hover:bg-green-600',
      action: () => window.open('tel:+251-xxx-xxx-xxx')
    },
    {
      icon: <FaEnvelope />,
      label: 'Email Us',
      color: 'bg-blue-500 hover:bg-blue-600',
      action: () => window.open('mailto:support@vims.com')
    },
    {
      icon: <FaQuestionCircle />,
      label: 'FAQ',
      color: 'bg-purple-500 hover:bg-purple-600',
      action: () => window.open('/faq', '_blank')
    },
    {
      icon: <FaComments />,
      label: 'Live Chat',
      color: 'bg-orange-500 hover:bg-orange-600',
      action: () => console.log('Open chat')
    }
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50 md:hidden floating-action-desktop-hide">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            className="absolute bottom-16 right-0 space-y-3"
          >
            {actions.map((action, index) => (
              <motion.button
                key={index}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 30 }}
                transition={{ delay: index * 0.08 }}
                onClick={action.action}
                className={`flex items-center gap-2 px-3 py-2 rounded-full text-white shadow-lg transition-all duration-300 group text-sm ${action.color}`}
                whileHover={{ scale: 1.04, x: -4 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="text-base">{action.icon}</span>
                <span className="text-xs font-medium whitespace-nowrap">
                  {action.label}
                </span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full shadow-lg flex items-center justify-center text-lg"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        animate={{ rotate: isOpen ? 45 : 0 }}
        transition={{ duration: 0.3 }}
      >
        {isOpen ? <FaTimes /> : <FaComments />}
      </motion.button>

      {/* Pulse effect when closed */}
      {!isOpen && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.6, 0, 0.6]
          }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      )}
    </div>
  );
};

export default FloatingActionButton;
