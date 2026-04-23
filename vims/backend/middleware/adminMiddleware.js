import User from '../models/user.js';
const adminMiddleware = async (req, res, next) => {
  try {

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error_msg: "Access denied. No token provided."
      });
    }
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error_msg: "Access denied. Admin privileges required."
      });
    }
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    return res.status(500).json({
      success: false,
      error_msg: "Server error in admin verification"
    });
  }
};

export { adminMiddleware };