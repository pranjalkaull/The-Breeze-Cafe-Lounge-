const express = require('express');
const router = express.Router();
const { login, getMe, createUser, getUsers, deleteUser } = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me
router.get('/me', protect, getMe);

// GET /api/auth/users
router.get('/users', protect, adminOnly, getUsers);

// POST /api/auth/users
router.post('/users', protect, adminOnly, createUser);

// DELETE /api/auth/users/:id
router.delete('/users/:id', protect, adminOnly, deleteUser);

module.exports = router;
