const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { registerValidators, loginValidators } = require('../validators/authValidators');
const validationMiddleware = require('../middleware/validationMiddleware');

router.post('/register', registerValidators, validationMiddleware, authController.register);
router.post('/login', loginValidators, validationMiddleware, authController.login);
router.post('/logout', authController.logout);

module.exports = router;