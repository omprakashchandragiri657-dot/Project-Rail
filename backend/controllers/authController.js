const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.createUser(req.body);
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { user, token }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.authenticateUser(email, password);
  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user, token }
  });
});

const logout = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logout successful. Please delete the stored token on the client side. Note: JWT tokens are stateless and remain valid until expiration unless a token revocation mechanism is implemented.',
    data: {}
  });
});

module.exports = {
  register,
  login,
  logout
};