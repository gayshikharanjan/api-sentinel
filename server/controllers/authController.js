const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const config = require('../config/env');
const { ApiError, asyncHandler } = require('../utils/ApiError');

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) throw new ApiError(409, 'Email already registered');

  const hashed = await bcrypt.hash(password, config.bcryptSaltRounds);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashed });

  res.status(201).json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email },
      token: signToken(user._id),
    },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Constant response for unknown email / wrong password.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, 'Invalid credentials');
  }

  res.json({
    success: true,
    data: {
      user: { id: user._id, name: user.name, email: user.email },
      token: signToken(user._id),
    },
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select('-password');
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: { user } });
});

module.exports = { register, login, me };
