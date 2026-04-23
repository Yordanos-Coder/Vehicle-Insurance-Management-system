const DEFAULT_PASSWORD_OPTIONS = {
  minLength: 8,
  requireUpper: true,
  requireLower: true,
  requireNumber: true,
  requireSpecial: true,
};

export function isEmpty(value) {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "") ||
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0)
  );
}

export function isEmail(value) {
  // Check if email contains capital letters anywhere
  if (/[A-Z]/.test(value)) return false;
  
  // Check if email starts with a letter (lowercase a-z only)
  if (!/^[a-z]/.test(value)) return false;
  
  // Standard email format validation (lowercase, starts with letter, can contain letters, digits and special chars)
  const re = /^[a-z][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/;
  return re.test(value) && value === value.toLowerCase();
}

export function isStrongPassword(value, opts = {}) {
  const options = { ...DEFAULT_PASSWORD_OPTIONS, ...opts };
  if (value.length < options.minLength) return false;
  if (options.requireUpper && !/[A-Z]/.test(value)) return false;
  if (options.requireLower && !/[a-z]/.test(value)) return false;
  if (options.requireNumber && !/[0-9]/.test(value)) return false;
  if (options.requireSpecial && !/[^A-Za-z0-9]/.test(value)) return false;
  return true;
}

export function isPhone(value) {

  const ethiopianPhoneRegex = /^(\+251|0)?[79]\d{8}$/;
  const cleanPhone = value.replace(/[\s-]/g, '');
  return ethiopianPhoneRegex.test(cleanPhone);
}

export function validateSchema(schema = {}, data = {}) {
  const errors = {};

  for (const [key, rules] of Object.entries(schema)) {
    const value = data[key];

    if (rules.required && isEmpty(value)) {
      errors[key] = "is required";
      continue;
    }
    if (isEmpty(value)) continue;

    switch (rules.type) {
      case "string":
        if (typeof value !== "string") errors[key] = "must be a string";
        if (rules.min && value.length < rules.min)
          errors[key] = `must be at least ${rules.min} characters`;
        break;
      case "email":
        if (!isEmail(value)) errors[key] = "invalid email";
        break;
      case "password":
        if (!isStrongPassword(value, rules.options || {}))
          errors[key] = "password does not meet strength requirements";
        break;
      case "number":
        if (typeof value !== "number") errors[key] = "must be a number";
        if (rules.min !== undefined && value < rules.min)
          errors[key] = `must be >= ${rules.min}`;
        if (rules.max !== undefined && value > rules.max)
          errors[key] = `must be <= ${rules.max}`;
        break;
      case "phone":
        if (!isPhone(value)) errors[key] = "invalid phone number";
        break;
      default:
        break;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
export const registerValidation = (data) =>
  validateSchema(
    {
      fullName: { type: "string", required: true, min: 2 },
      email: { type: "email", required: true },
      password: { type: "password", required: true },
      confirmPassword: { type: "password", required: true },
      phone: { type: "phone", required: true },

      plateNumber: { type: "string", required: false },
      vehicleType: { type: "string", required: false },
      vehicleModel: { type: "string", required: false },
      manufactureYear: { type: "number", required: false, min: 1900, max: 2100 },
      insuranceType: { type: "string", required: false },
    },
    data
  );

export const loginValidation = (data) =>
  validateSchema(
    {
      email: { type: "email", required: true },
      password: { type: "string", required: true },
    },
    data
  );

export const ensureEmailValidation = (data) =>
  validateSchema({ email: { type: "email", required: true } }, data);

export const passwordResetValidation = (data) =>
  validateSchema(
    {
      email: { type: "email", required: true },
      token: { type: "string", required: true },
      password: { type: "password", required: true },
    },
    data
  );

export const passwordChangeValidation = (data) =>
  validateSchema(
    { oldPassword: { type: "string", required: true }, newPassword: { type: "string", required: true } },
    data
  );
