/**
 * Calculate the number of days between two dates
 * @param {Date|string} date1 - First date
 * @param {Date|string} date2 - Second date (defaults to current date)
 * @returns {number} Number of days difference
 */
export const calculateDaysDifference = (date1, date2 = new Date()) => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const timeDifference = d2.getTime() - d1.getTime();
  return Math.floor(timeDifference / (1000 * 60 * 60 * 24));
};

/**
 * Check if an incident date is within the 7-day reporting window
 * @param {Date|string} incidentDate - The date of the incident
 * @returns {Object} Validation result with isValid and message
 */
export const validateReportingDeadline = (incidentDate) => {
  if (!incidentDate) {
    return {
      isValid: false,
      message: 'Incident date is required',
      daysRemaining: 0
    };
  }

  const incident = new Date(incidentDate);
  const current = new Date();
  if (incident > current) {
    return {
      isValid: false,
      message: 'Incident date cannot be in the future',
      daysRemaining: 0
    };
  }

  const daysPassed = calculateDaysDifference(incident, current);
  const daysRemaining = 7 - daysPassed;

  if (daysPassed > 7) {
    return {
      isValid: false,
      message: `This incident occurred ${daysPassed} days ago. Reports must be filed within 7 days of the incident.`,
      daysRemaining: 0,
      daysPassed
    };
  }

  return {
    isValid: true,
    message: daysRemaining > 0 
      ? `You have ${daysRemaining} day(s) remaining to report this incident`
      : 'This is the last day to report this incident',
    daysRemaining,
    daysPassed
  };
};

/**
 * Get the minimum date allowed for incident reporting (7 days ago)
 * @returns {string} Date string in YYYY-MM-DD format
 */
export const getMinReportingDate = () => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  return sevenDaysAgo.toISOString().split('T')[0];
};

/**
 * Get the maximum date allowed for incident reporting (today)
 * @returns {string} Date string in YYYY-MM-DD format
 */
export const getMaxReportingDate = () => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Format a date for display
 * @param {Date|string} date - Date to format
 * @param {string} locale - Locale for formatting (default: 'en-US')
 * @returns {string} Formatted date string
 */
export const formatDisplayDate = (date, locale = 'en-US') => {
  return new Date(date).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

/**
 * Get reporting deadline information for display
 * @param {Date|string} incidentDate - The incident date
 * @returns {Object} Deadline information with colors and messages
 */
export const getReportingDeadlineInfo = (incidentDate) => {
  const validation = validateReportingDeadline(incidentDate);
  
  if (!validation.isValid) {
    return {
      ...validation,
      color: 'red',
      urgency: 'expired',
      icon: '❌'
    };
  }

  const { daysRemaining } = validation;
  
  if (daysRemaining === 0) {
    return {
      ...validation,
      color: 'red',
      urgency: 'critical',
      icon: '🚨'
    };
  } else if (daysRemaining <= 2) {
    return {
      ...validation,
      color: 'orange',
      urgency: 'urgent',
      icon: '⚠️'
    };
  } else {
    return {
      ...validation,
      color: 'green',
      urgency: 'normal',
      icon: '✅'
    };
  }
};

export default {
  calculateDaysDifference,
  validateReportingDeadline,
  getMinReportingDate,
  getMaxReportingDate,
  formatDisplayDate,
  getReportingDeadlineInfo
};
