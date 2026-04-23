/**
 * Ethiopian Vehicle Plate Number Validation Utility (Backend)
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
 * Check if plate number matches the pattern
 * @param {string} plateNumber - The plate number to check
 * @returns {boolean}
 */
export const isValidPlateFormat = (plateNumber) => {
  if (!plateNumber) return false;
  const normalized = normalizePlateNumber(plateNumber);
  return ETHIOPIAN_PLATE_PATTERN.test(normalized);
};

export default {
  validateEthiopianPlateNumber,
  normalizePlateNumber,
  isValidPlateFormat
};
