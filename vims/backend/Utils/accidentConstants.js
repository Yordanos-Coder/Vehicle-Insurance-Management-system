export const ACCIDENT_STATUS = {
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CLOSED: 'closed',
  PAID: 'paid'
};

export const ACCIDENT_SEVERITY = {
  MINOR: 'minor',
  MODERATE: 'moderate',
  MAJOR: 'major',
  TOTAL_LOSS: 'total_loss'
};

export const ACCIDENT_TYPES = {
  COLLISION: 'collision',
  THEFT: 'theft',
  VANDALISM: 'vandalism',
  NATURAL_DISASTER: 'natural_disaster',
  FIRE: 'fire',
  OTHER: 'other'
};

export const PHOTO_REQUIREMENTS = {
  MAX_FILES: 5,
  MAX_FILE_SIZE: 5 * 1024 * 1024,
  ACCEPTED_FORMATS: ['image/jpeg', 'image/png', 'image/jpg']
};