const express = require('express');
const router = express.Router();
const { deleteComment } = require('../controllers/commentController');
const authenticate = require('../middleware/auth');

router.delete('/:commentId', authenticate, deleteComment);

module.exports = router;
