const db = require('../config/db');

const getComments = async (req, res, next) => {
  try {
    const { id } = req.params;

    const postResult = await db.query('SELECT id FROM posts WHERE id = $1', [id]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const commentsResult = await db.query(
      'SELECT c.id, c.content, c.user_id, c.created_at, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.post_id = $1 ORDER BY c.created_at ASC',
      [id]
    );

    return res.status(200).json(commentsResult.rows);
  } catch (err) {
    next(err);
  }
};

const createComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const postResult = await db.query('SELECT id FROM posts WHERE id = $1', [id]);
    if (postResult.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const result = await db.query(
      'INSERT INTO comments (content, post_id, user_id) VALUES ($1, $2, $3) RETURNING id, content, post_id, user_id, created_at',
      [content.trim(), id, req.user.userId]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query('DELETE FROM comments WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = { getComments, createComment, deleteComment };
