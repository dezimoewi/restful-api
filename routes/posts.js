const express = require('express');
const router = express.Router();
const { getPosts, getPostById, createPost, updatePost, deletePost, searchPosts } = require('../controllers/postController');
const authenticate = require('../middleware/auth');

router.get('/', getPosts);
router.get('/search', searchPosts);
router.get('/:id', getPostById);
router.post('/', authenticate, createPost);
router.put('/:id', authenticate, updatePost);
router.delete('/:id', authenticate, deletePost);
router.get('/:postId/comments', require('../controllers/commentController').getComments);
router.post('/:postId/comments', authenticate, require('../controllers/commentController').createComment);

module.exports = router;
