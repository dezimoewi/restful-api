const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

function createDbMock() {
  const fakeDb = { users: [], posts: [], comments: [], nextId: 1 };

  const handler = jest.fn((text, params) => {
    const sql = text.toLowerCase();

    if (sql.includes('insert into users')) {
      const [username, email, passwordHash] = params;
      const id = fakeDb.nextId++;
      fakeDb.users.push({ id, username, email, password_hash: passwordHash, created_at: new Date().toISOString() });
      return { rows: [{ id, username, email }] };
    }

    if (sql.includes('select id, username, email, password_hash from users where email')) {
      const [email] = params;
      const user = fakeDb.users.find((u) => u.email === email);
      return { rows: user ? [user] : [] };
    }

    if (sql.includes('select id, username, email, profile_pic_url, created_at from users where id')) {
      const [id] = params;
      const user = fakeDb.users.find((u) => u.id === id);
      return { rows: user ? [user] : [] };
    }

    if (sql.includes('update users set profile_pic_url')) {
      const [url, id] = params;
      const user = fakeDb.users.find((u) => u.id === id);
      if (user) user.profile_pic_url = url;
      return { rows: [user] };
    }

    if (sql.includes('insert into posts')) {
      const [title, content, userId] = params;
      const id = fakeDb.nextId++;
      fakeDb.posts.push({ id, title, content, user_id: userId, created_at: new Date().toISOString() });
      return { rows: [{ id, title, content, user_id: userId, created_at: new Date().toISOString() }] };
    }

    if (sql.includes('select count(*) from posts')) {
      return { rows: [{ count: String(fakeDb.posts.length) }] };
    }

    if (sql.includes('select p.id, p.title, p.content, p.user_id, p.created_at, u.username')) {
      if (sql.includes('where p.id')) {
        const paramsList = Array.isArray(params) ? params : [params];
        const id = paramsList[0] || paramsList[paramsList.length - 1];
        const posts = fakeDb.posts.filter((p) => p.id === Number(id));
        return { rows: posts.map((p) => {
          const user = fakeDb.users.find((u) => u.id === p.user_id);
          return { ...p, username: user ? user.username : null };
        }) };
      }
      const limit = Array.isArray(params) ? params[0] : 10;
      const offset = Array.isArray(params) ? params[1] : 0;
      const sorted = [...fakeDb.posts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const sliced = sorted.slice(offset, offset + limit);
      return { rows: sliced.map((p) => {
        const user = fakeDb.users.find((u) => u.id === p.user_id);
        return { ...p, username: user ? user.username : null };
      }) };
    }

    if (sql.includes('select c.id, c.content, c.user_id, c.created_at, u.username from comments c join users u')) {
      const paramsList = Array.isArray(params) ? params : [params];
      const postId = paramsList[0];
      return {
        rows: fakeDb.comments
          .filter((c) => c.post_id === Number(postId))
          .map((c) => {
            const user = fakeDb.users.find((u) => u.id === c.user_id);
            return { ...c, username: user ? user.username : null };
          }),
      };
    }

    if (sql.includes('insert into comments')) {
      const paramsList = Array.isArray(params) ? params : [params];
      const content = Array.isArray(params) ? params[0] : params;
      const postId = paramsList.length >= 2 ? paramsList[1] : null;
      const userId = paramsList.length >= 3 ? paramsList[2] : null;
      const id = fakeDb.nextId++;
      fakeDb.comments.push({ id, content, post_id: postId, user_id: userId, created_at: new Date().toISOString() });
      return { rows: [{ id, content, post_id: postId, user_id: userId, created_at: new Date().toISOString() }] };
    }

    if (sql.includes('update posts set')) {
      const id = params[params.length - 2];
      const post = fakeDb.posts.find((p) => p.id === Number(id));
      if (post && sql.includes('title')) post.title = params[0];
      if (post && sql.includes('content')) post.content = params[Array.isArray(params) ? 1 : 1];
      return { rows: post ? [post] : [] };
    }

    if (sql.includes('delete from posts where id')) {
      const [id] = params;
      const idx = fakeDb.posts.findIndex((p) => p.id === id);
      if (idx !== -1) fakeDb.posts.splice(idx, 1);
      return { rows: idx !== -1 ? [{ id }] : [] };
    }

    if (sql.includes('delete from comments where id')) {
      const [id] = params;
      const idx = fakeDb.comments.findIndex((c) => c.id === id);
      if (idx !== -1) fakeDb.comments.splice(idx, 1);
      return { rows: idx !== -1 ? [{ id }] : [] };
    }

    if (sql.includes('where p.title ilike') || sql.includes('where p.title like')) {
      const searchTerm = params[0];
      const term = searchTerm.replace(/%/g, '').toLowerCase();
      return {
        rows: fakeDb.posts
          .filter((p) => p.title.toLowerCase().includes(term) || p.content.toLowerCase().includes(term))
          .map((p) => {
            const user = fakeDb.users.find((u) => u.id === p.user_id);
            return { ...p, username: user ? user.username : null };
          }),
      };
    }

    if (sql.includes('select id from posts where id')) {
      const id = params[0];
      const exists = fakeDb.posts.some((p) => p.id === Number(id));
      return { rows: exists ? [{ id }] : [] };
    }

    return { rows: [] };
  });

  handler.install = () => {
    jest.resetModules();
    jest.doMock('../config/db', () => ({
      query: (text, params) => handler(text, params),
      getClient: () => ({
        connect: () => Promise.resolve(),
        release: () => {},
        query: () => Promise.resolve({ rows: [] }),
      }),
    }));
  };

  handler.getApp = () => require('../server').app;

  handler.getDb = () => fakeDb;

  return handler;
}

const mockQuery = createDbMock();

const generateToken = (userId, email, username) => {
  return jwt.sign({ userId, email, username }, process.env.JWT_SECRET, { expiresIn: '24h' });
};

describe('POST /api/auth/register', () => {
  test('returns 400 when fields missing', async () => {
    mockQuery.install();
    const app = mockQuery.getApp();

    const res = await request(app).post('/api/auth/register').send({ username: 'test' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  test('returns 201 and token on success', async () => {
    mockQuery.install();
    const app = mockQuery.getApp();

    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', email: `reg_${Date.now()}@example.com`, password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('username', 'testuser');
    expect(res.body.user).toHaveProperty('email');
  });
});

describe('POST /api/auth/login', () => {
  test('returns 401 for invalid credentials', async () => {
    mockQuery.install();
    const app = mockQuery.getApp();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nonexistent@test.com', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('error');
  });
});

describe('POST /api/posts', () => {
  test('returns 401 without auth token', async () => {
    mockQuery.install();
    const app = mockQuery.getApp();

    const res = await request(app)
      .post('/api/posts')
      .send({ title: 'Test Post', content: 'Content' });

    expect(res.status).toBe(401);
  });
});
