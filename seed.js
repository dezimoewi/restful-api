const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'blog_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

const bcrypt = require('bcryptjs');

async function seed() {
  try {
    await pool.query('TRUNCATE TABLE comments, posts, users RESTART IDENTITY CASCADE');
    console.log('Tables truncated.');

    const passwordHash = await bcrypt.hash('password123', 10);

    const userResult = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3), ($4, $5, $6), ($7, $8, $9) RETURNING id',
      ['alice', 'alice@example.com', passwordHash, 'bob', 'bob@example.com', passwordHash, 'charlie', 'charlie@example.com', passwordHash]
    );
    const userIds = userResult.rows.map(r => r.id);
    console.log('Users seeded:', userIds);

    await pool.query(
      'INSERT INTO posts (title, content, user_id) VALUES ($1, $2, $3), ($4, $5, $6), ($7, $8, $9), ($10, $11, $12), ($13, $14, $15) RETURNING id',
      [
        'Getting Started with Node.js', 'A comprehensive guide to Node.js basics.', userIds[0],
        'Express.js Best Practices', 'Learn how to build scalable Express apps.', userIds[1],
        'PostgreSQL Tips and Tricks', 'Optimize your database queries for performance.', userIds[2],
        'RESTful API Design Principles', 'Design clean and maintainable APIs.', userIds[0],
        'JWT Authentication Deep Dive', 'Understanding JWT and security best practices.', userIds[1]
      ]
    );
    const postResult = await pool.query('SELECT id FROM posts ORDER BY id');
    const postIds = postResult.rows.map(r => r.id);
    console.log('Posts seeded:', postIds);

    await pool.query(
      'INSERT INTO comments (content, post_id, user_id) VALUES ($1, $2, $3), ($4, $5, $6), ($7, $8, $9), ($10, $11, $12), ($13, $14, $15), ($16, $17, $18), ($19, $20, $21), ($22, $23, $24), ($25, $26, $27), ($28, $29, $30)',
      [
        'Great article!', postIds[0], userIds[1], 'Very helpful, thanks!', postIds[0], userIds[2],
        'I learned a lot from this.', postIds[1], userIds[0], 'Well explained.', postIds[1], userIds[2],
        'Good tips here.', postIds[2], userIds[0], 'Bookmarked!', postIds[2], userIds[1],
        'Clear and concise.', postIds[3], userIds[2], 'Solid design principles.', postIds[3], userIds[0],
        'Security is critical.', postIds[4], userIds[1], 'JWT can be tricky.', postIds[4], userIds[2]
      ]
    );
    console.log('Comments seeded.');

    await pool.end();
    console.log('Seed completed successfully.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
