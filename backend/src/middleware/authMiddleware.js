import jwt from 'jsonwebtoken';
import { config } from '../config/db.js';
import { User, Role } from '../models/index.js';

/**
 * Verifies Bearer JWT token when required for protected endpoints.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ status: 'error', message: 'Authentication required' });
    }
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findOne({ id: decoded.id });
    if (!user || !user.active) {
      return res.status(401).json({ status: 'error', message: 'User account inactive or not found' });
    }
    req.user = user;
    req.role = await Role.findOne({ id: user.roleId });
    return next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Invalid or expired token' });
  }
}

export function signToken(user) {
  return jwt.sign({ id: user.id, roleId: user.roleId, email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}
