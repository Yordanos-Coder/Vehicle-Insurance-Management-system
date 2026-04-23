/**
 * Ethiopian Vehicle Plate Number Validation Utility
 * Format: AA12345 (Two uppercase letters + five digits)
 * Total length: 7 characters (NO hyphen)
 */

// Ethiopian plate number regex pattern - 2 letters + 5 digits
const ETHIOPIAN_PLATE_PATTERN = /^[A-Z]{2}\d{5}$/;

// Valid Ethiopian region codes
const VALID_REGION_CODES = [
  'AA', 'OR', 'AM', 'TG', 'SO', 'BG', 'SN', 'GA', 'HR', 'SD', 'AF'
];

/**
 * Validate Ethiopian plate number format
 * @param {string} plateNumber - The plate number to validate
 * @returns {object} - { isValid: boolean, error: string, normalized: string }
 */
export const validateEthiopianPlateNumber = (plateNumber) => {
  // Check if plate number is provided
  if (!plateNumber || plateNumber.trim() === '') {
    return {
      isValid: false,
      error: 'Plate number is required'
    };
  }

  // Normalize: trim, remove hyphens/spaces, and convert to uppercase
  const normalized = plateNumber.trim().replace(/[-\s]/g, '').toUpperCase();

  // Check total length
  if (normalized.length !== 7) {
    return {
      isValid: false,
      error: `Plate number must be exactly 7 characters (currently ${normalized.length}). Format: AA12345`
    };
  }

  // Check format: 2 letters + 5 digits
  if (!ETHIOPIAN_PLATE_PATTERN.test(normalized)) {
    return {
      isValid: false,
      error: 'Invalid plate number format. Must be: 2 capital letters + 5 digits (e.g., AA12345)'
    };
  }

  // Check for valid region codes
  const regionCode = normalized.substring(0, 2);
  if (!VALID_REGION_CODES.includes(regionCode)) {
    return {
      isValid: false,
      error: `Invalid region code: ${regionCode}. Valid codes: ${VALID_REGION_CODES.join(', ')}`
    };
  }

  return {
    isValid: true,
    error: null,
    normalized
  };
};

/**
 * Normalize plate number (trim, remove hyphens/spaces, and uppercase)
 * @param {string} plateNumber - The plate number to normalize
 * @returns {string} - Normalized plate number
 */
export const normalizePlateNumber = (plateNumber) => {
  if (!plateNumber) return '';
  return plateNumber.trim().replace(/[-\s]/g, '').toUpperCase();
};

/**
 * Format plate number as user types (auto-uppercase, enforce format)
 * @param {string} value - Current input value
 * @returns {string} - Formatted value
 */
export const formatPlateNumberInput = (value) => {
  if (!value) return '';

  // Convert to uppercase and remove all non-alphanumeric characters
  let cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Enforce format: first 2 must be letters, next 5 must be digits
  let result = '';
  
  for (let i = 0; i < cleaned.length && i < 7; i++) {
    const char = cleaned[i];
    
    if (i < 2) {
      // First 2 positions: only letters allowed
      if (/[A-Z]/.test(char)) {
        result += char;
      }
    } else {
      // Positions 3-7: only digits allowed
      if (/[0-9]/.test(char)) {
        result += char;
      }
    }
  }

  return result;
};

/**
 * Check if plate number matches the pattern
 * @param {string} plateNumber - The plate number to check
 * @returns {boolean}
 */
export const isValidPlateFormat = (plateNumber) => {
  if (!plateNumber) return false;
  const normalized = normalizePlateNumber(plateNumber);
  return ETHIOPIAN_PLATE_PATTERN.test(normalized);
};

/**
 * Get plate number validation message
 * @param {string} plateNumber - The plate number to validate
 * @returns {string} - Validation message or empty string if valid
 */
export const getPlateNumberError = (plateNumber) => {
  const result = validateEthiopianPlateNumber(plateNumber);
  return result.error || '';
};

/**
 * Extract region code from plate number
 * @param {string} plateNumber - The plate number
 * @returns {string} - Region code (e.g., 'AA')
 */
export const getRegionCode = (plateNumber) => {
  if (!plateNumber || plateNumber.length < 2) return '';
  const normalized = normalizePlateNumber(plateNumber);
  return normalized.substring(0, 2);
};

/**
 * Extract number part from plate number
 * @param {string} plateNumber - The plate number
 * @returns {string} - Number part (e.g., '12345')
 */
export const getPlateNumber = (plateNumber) => {
  if (!plateNumber || plateNumber.length < 7) return '';
  const normalized = normalizePlateNumber(plateNumber);
  return normalized.substring(2);
};

/**
 * Ethiopian region codes mapping
 */
export const ETHIOPIAN_REGIONS = {
  'AA': 'Addis Ababa',
  'OR': 'Oromia',
  'AM': 'Amhara',
  'TG': 'Tigray',
  'SO': 'Somali',
  'BG': 'Benishangul-Gumuz',
  'SN': 'Southern Nations',
  'GA': 'Gambela',
  'HR': 'Harari',
  'SD': 'Sidama',
  'AF': 'Afar'
};

/**
 * Get region name from plate number
 * @param {string} plateNumber - The plate number
 * @returns {string} - Region name or 'Unknown'
 */
export const getRegionName = (plateNumber) => {
  const regionCode = getRegionCode(plateNumber);
  return ETHIOPIAN_REGIONS[regionCode] || 'Unknown Region';
};

export default {
  validateEthiopianPlateNumber,
  normalizePlateNumber,
  formatPlateNumberInput,
  isValidPlateFormat,
  getPlateNumberError,
  getRegionCode,
  getPlateNumber,
  getRegionName,
  ETHIOPIAN_REGIONS
};
