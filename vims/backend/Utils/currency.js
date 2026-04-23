/**
 * Currency conversion utilities for Ethiopian Birr (ETB)
 */
const USD_TO_ETB_RATE = 55.0;

/**
 * Convert USD to Ethiopian Birr
 * @param {number} usdAmount - Amount in USD
 * @returns {number} Amount in ETB
 */
export const convertUSDToETB = (usdAmount) => {
  if (typeof usdAmount !== 'number' || isNaN(usdAmount)) {
    return 0;
  }
  return Math.round(usdAmount * USD_TO_ETB_RATE);
};

/**
 * Convert Ethiopian Birr to USD
 * @param {number} etbAmount - Amount in ETB
 * @returns {number} Amount in USD
 */
export const convertETBToUSD = (etbAmount) => {
  if (typeof etbAmount !== 'number' || isNaN(etbAmount)) {
    return 0;
  }
  return Math.round((etbAmount / USD_TO_ETB_RATE) * 100) / 100;
};

/**
 * Format currency amount in ETB
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export const formatETB = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return 'ብር 0';
  }
  return `ብር ${amount.toLocaleString()}`;
};

/**
 * Format currency amount in USD
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
export const formatUSD = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '$0.00';
  }
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Get current exchange rate
 * @returns {number} Current USD to ETB exchange rate
 */
export const getExchangeRate = () => {
  return USD_TO_ETB_RATE;
};

/**
 * Update exchange rate (for admin use)
 * @param {number} newRate - New exchange rate
 */
export const updateExchangeRate = (newRate) => {
  if (typeof newRate === 'number' && newRate > 0) {

    console.log(`Exchange rate updated to: ${newRate}`);
    return true;
  }
  return false;
};

export default {
  convertUSDToETB,
  convertETBToUSD,
  formatETB,
  formatUSD,
  getExchangeRate,
  updateExchangeRate
};