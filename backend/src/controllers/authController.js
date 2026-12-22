import bcrypt from 'bcryptjs';
import { User, Role } from '../models/index.js';
import { signToken } from '../middleware/authMiddleware.js';

export async function login(req, res, next) {
  try {
    const { email, username, password } = req.body || {};
    const identifier = String(email || username || '').trim().toLowerCase();
    if (!identifier || !password) {
      return res.status(400).json({ status: 'error', message: 'Email/username and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });
    if (!user || !user.active) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials or inactive account.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials.' });
    }

    user.lastLogin = new Date().toISOString();
    await user.save();

    const role = await Role.findOne({ id: user.roleId });
    const token = signToken(user);

    return res.json({
      status: 'ok',
      token,
      user: user.toJSON(),
      role: role ? role.toJSON() : null,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({
    status: 'ok',
    user: req.user.toJSON(),
    role: req.role ? req.role.toJSON() : null,
  });
}
