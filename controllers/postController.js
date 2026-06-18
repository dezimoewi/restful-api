const db = require('../config/db');

const getPosts = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const offset = parseInt(req.query.offset) || 0;

    const totalResult = await db.query('SELECT COUNT(*) FROM posts');
    const total = parseInt(totalResult.rows[0].count);

    const postsResult = await db.query(
      'SELECT p.id, p.title, p.content, p.user_id, p.created_at, u.username FROM posts p JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );

    return res.status(200).json({
      posts: postsResult.rows,
      pagination: { total, limit, offset, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

const getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const postResult = await db.query(
      'SELECT p.id, p.title, p.content, p.user_id, p.created_at, u.username FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = $1',
      [id]
    );

    if (postResult.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const post = postResult.rows[0];

    const commentsResult = await db.query(
      'SELECT c.id, c.content, c.user_id, c.created_at, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.post_id = $1 ORDER BY c.created_at ASC',
      [id]
    );

    post.comments = commentsResult.rows;

    return res.status(200).json(post);
  } catch (err) {
    next(err);
  }
};

const createPost = async (req, res, next) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const result = await db.query(
      'INSERT INTO posts (title, content, user_id) VALUES ($1, $2, $3) RETURNING id, title, content, user_id, created_at',
      [title, content, req.user.userId]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const allowedFields = ['title', 'content'];
    const setClauses = [];
    const values = [];
    let paramIndex = 1;

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(updates[field]);
        paramIndex++;
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const updateQuery = `
      UPDATE posts SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex} AND user_id = $${paramIndex + 1}
      RETURNING id, title, content, user_id, created_at
    `;
    values.push(id, req.user.userId);

    const result = await db.query(updateQuery, values);

    if (result.rows.length === 0) {
      const postExists = await db.query('SELECT id FROM posts WHERE id = $1', [id]);
      if (postExists.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }
      return res.status(403).json({ error: 'You do not have permission to update this post' });
    }

    return res.status(200).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await db.query('DELETE FROM posts WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
};

const searchPosts = async (req, res, next) => {
  try {
    const query = req.query.q || '';
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const offset = parseInt(req.query.offset) || 0;

    const result = await db.query(
      'SELECT p.id, p.title, p.content, p.user_id, p.created_at, u.username FROM posts p JOIN users u ON p.user_id = u.id WHERE p.title ILIKE $1 OR p.content ILIKE $1 ORDER BY p.created_at DESC LIMIT $2 OFFSET $3',
      [`%${query}%`, limit, offset]
    );

    return res.status(200).json({
      posts: result.rows,
      search: query,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getPosts, getPostById, createPost, updatePost, deletePost, searchPosts };
