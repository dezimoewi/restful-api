const express = require('express');
const router = express.Router();
const { register, login, getMe, uploadProfilePic } = require('../controllers/authController');
const authenticate = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.post('/profile_upload', authenticate, upload.single('profile_pic'), uploadProfilePic);

module.exports = router;
