const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { check, validationResult } = require('express-validator');
const User = require('../models/User');

const router = express.Router();

// Helper function to generate token and format response
const generateAuthResponse = (user) => {
  const payload = {
    user: {
      id: user.id
    }
  };

  return new Promise((resolve, reject) => {
    jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: 360000 },
      (err, token) => {
        if (err) reject(err);
        resolve({
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email
          }
        });
      }
    );
  });
};

// Register a new user
router.post('/register', [
  check('username', 'Username is required').not().isEmpty(),
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Password must be 6 or more characters').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: true,
      message: 'Validation failed',
      errors: errors.array() 
    });
  }

  const { username, email, password } = req.body;

  try {
    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ 
        error: true,
        message: 'User already exists' 
      });
    }

    // Create new user
    user = new User({
      username,
      email,
      password
    });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // Save user
    await user.save();

    // Generate token and return response
    const authResponse = await generateAuthResponse(user);
    res.json(authResponse);

  } catch (err) {
    console.error('Registration error:', err.message);
    res.status(500).json({
      error: true,
      message: 'Server error during registration'
    });
  }
});

// Login a user
router.post('/login', [
  check('email', 'Please include a valid email').isEmail(),
  check('password', 'Password is required').exists()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      error: true,
      message: 'Validation failed',
      errors: errors.array() 
    });
  }

  const { email, password } = req.body;

  try {
    // Check if user exists
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ 
        error: true,
        message: 'Invalid credentials' 
      });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ 
        error: true,
        message: 'Invalid credentials' 
      });
    }

    // Generate token and return response
    const authResponse = await generateAuthResponse(user);
    res.json(authResponse);

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({
      error: true,
      message: 'Server error during login'
    });
  }
});

// Verify token route
router.get('/verify-token', async (req, res) => {
  try {
    const token = req.header('x-auth-token');
    if (!token) {
      return res.status(401).json({ 
        error: true,
        message: 'No token provided' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ 
        error: true,
        message: 'User not found' 
      });
    }

    res.json({ 
      error: false,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });

  } catch (err) {
    console.error('Token verification error:', err.message);
    res.status(401).json({ 
      error: true,
      message: 'Invalid token' 
    });
  }
});

module.exports = router; 