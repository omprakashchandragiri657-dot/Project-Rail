const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
};

const createUser = async (userData) => {
  // Explicit validation: email must be a string, not a query operator object
  if (typeof userData.email !== 'string' || userData.email.trim().length === 0) {
    throw new ApiError(400, 'Email must be a valid string');
  }

  const existingUser = await User.findOne({ email: userData.email.toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  // Explicitly allowlisted fields — force role to 'customer' regardless of input
  // Registration cannot create administrator accounts
  const allowedUserData = {
    name: typeof userData.name === 'string' ? userData.name.trim() : undefined,
    email: userData.email.toLowerCase(),
    password: typeof userData.password === 'string' ? userData.password : undefined,
    phone: typeof userData.phone === 'string' ? userData.phone.trim() : undefined,
    role: 'customer' // Forced: registration always creates customer accounts
  };

  const user = await User.create(allowedUserData);
  const token = generateToken(user);

  return { user, token };
};

const authenticateUser = async (email, password) => {
  // Explicit validation: email must be a string, not a query operator object
  if (typeof email !== 'string' || email.trim().length === 0) {
    throw new ApiError(400, 'Email must be a valid string');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid credentials');
  }

  if (!user.isActive) {
    throw new ApiError(401, 'Account is deactivated');
  }

  const token = generateToken(user);

  return { user, token };
};

module.exports = {
  createUser,
  authenticateUser,
  generateToken
};