import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function createProtectMiddleware({
  verifyToken = jwt.verify,
  findUserById = (id) => User.findById(id).select('-password'),
  getSecret = () => process.env.JWT_SECRET,
} = {}) {
  return async function protect(req, res, next) {
    const authHeader = req.headers?.authorization;

    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token missing',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token missing',
      });
    }

    const secret = getSecret();
    if (!secret) {
      return next(new Error('JWT_SECRET is not configured'));
    }

    try {
      const decoded = verifyToken(token, secret);
      const user = await findUserById(decoded.id);

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized, user not found',
        });
      }

      req.user = user;
      return next();
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, invalid token',
      });
    }
  };
}

export const protect = createProtectMiddleware();

/**
 * Enforce role-based authorization after `protect` attaches `req.user`.
 */
export function authorizeRoles(...allowedRoles) {
  return function requireRole(req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Not authorized, token missing',
      });
    }

    if (req.user.isActive === false) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'You do not have permission for this action',
      });
    }

    return next();
  };
}
