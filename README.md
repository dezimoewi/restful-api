# RESTful Blog API

Production-ready RESTful Blog API with a complete Commenting System built with Node.js, Express, and PostgreSQL.

## Features

- User authentication (Register/Login) with JWT
- Profile picture upload with Multer
- CRUD operations for Posts
- Commenting system with nested routes
- Pagination for posts listing
- Full-text search on posts
- Global error handling with appropriate HTTP status codes
- Rate limiting for API protection
- Connection pooling with `pg`
- Parameterized queries to prevent SQL injection
- Comprehensive test suite with Jest and Supertest

## Prerequisites

- Node.js >= 14.x
- PostgreSQL >= 12.x
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd restful-blog-api
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Configure your `.env` file with your database credentials and JWT secret.

5. Set up the database:
```bash
npm run db:create
```

6. (Optional) Seed the database with sample data:
```bash
npm run db:seed
```

7. Start the server:
```bash
npm run dev
```

The API will be available at `http://localhost:5000/api`

## Environment Variables

Create a `.env` file in the root directory with the following variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_NAME` | PostgreSQL database name | `blog_db` |
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | `` |
| `JWT_SECRET` | Secret key for JWT signing | `your_jwt_secret_key` |

## API Endpoints

### Authentication

#### Register a new user
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Response (201):**
```json
{
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

**Response (200):**
```json
{
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### User Profile (Protected)

#### Get current user
```bash
curl -X GET http://localhost:5000/api/me \
  -H "Authorization: Bearer <your_jwt_token>"
```

**Response (200):**
```json
{
  "id": 1,
  "username": "johndoe",
  "email": "john@example.com",
  "profile_pic_url": null,
  "created_at": "2024-01-15T10:00:00.000Z"
}
```

#### Upload profile picture
```bash
curl -X POST http://localhost:5000/api/profile_upload \
  -H "Authorization: Bearer <your_jwt_token>" \
  -F "profile_pic=@/path/to/image.jpg"
```

**Response (200):**
```json
{
  "profile_pic_url": "/uploads/a1b2c3d4-e5f6-7890-abcd-ef1234567890.jpg"
}
```

### Posts

#### Get all posts (with pagination)
```bash
curl http://localhost:5000/api/posts?limit=10&offset=0
```

**Query Parameters:**
- `limit` (integer, max 50): Number of posts per page
- `offset` (integer): Number of posts to skip

**Response (200):**
```json
{
  "posts": [
    {
      "id": 1,
      "title": "Getting Started with Node.js",
      "content": "A comprehensive guide...",
      "user_id": 1,
      "username": "johndoe",
      "created_at": "2024-01-15T10:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 100,
    "limit": 10,
    "offset": 0,
    "pages": 10
  }
}
```

#### Get a single post with comments
```bash
curl http://localhost:5000/api/posts/1
```

**Response (200):**
```json
{
  "id": 1,
  "title": "Getting Started with Node.js",
  "content": "A comprehensive guide...",
  "user_id": 1,
  "username": "johndoe",
  "created_at": "2024-01-15T10:00:00.000Z",
  "comments": [
    {
      "id": 1,
      "content": "Great article!",
      "user_id": 2,
      "username": "janedoe",
      "created_at": "2024-01-15T11:00:00.000Z"
    }
  ]
}
```

#### Create a post (Protected)
```bash
curl -X POST http://localhost:5000/api/posts \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My New Post",
    "content": "This is the content of my post."
  }'
```

**Response (201):**
```json
{
  "id": 2,
  "title": "My New Post",
  "content": "This is the content of my post.",
  "user_id": 1,
  "created_at": "2024-01-16T10:00:00.000Z"
}
```

#### Update a post (Protected)
```bash
curl -X PUT http://localhost:5000/api/posts/1 \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Post Title",
    "content": "Updated content."
  }'
```

**Response (200):**
```json
{
  "id": 1,
  "title": "Updated Post Title",
  "content": "Updated content.",
  "user_id": 1,
  "created_at": "2024-01-15T10:00:00.000Z"
}
```

#### Delete a post (Protected)
```bash
curl -X DELETE http://localhost:5000/api/posts/1 \
  -H "Authorization: Bearer <your_jwt_token>"
```

**Response (204):** No content

### Search Posts

#### Search posts by keyword
```bash
curl "http://localhost:5000/api/search?q=Node.js"
```

**Response (200):**
```json
{
  "posts": [
    {
      "id": 1,
      "title": "Getting Started with Node.js",
      "content": "A comprehensive guide to Node.js basics.",
      "user_id": 1,
      "username": "johndoe",
      "created_at": "2024-01-15T10:00:00.000Z"
    }
  ],
  "search": "Node.js"
}
```

### Comments

#### Get comments for a post
```bash
curl http://localhost:5000/api/posts/1/comments
```

**Response (200):**
```json
[
  {
    "id": 1,
    "content": "Great article!",
    "post_id": 1,
    "user_id": 2,
    "username": "janedoe",
    "created_at": "2024-01-15T11:00:00.000Z"
  }
]
```

#### Create a comment (Protected)
```bash
curl -X POST http://localhost:5000/api/posts/1/comments \
  -H "Authorization: Bearer <your_jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "This is my comment."
  }'
```

**Response (201):**
```json
{
  "id": 1,
  "content": "This is my comment.",
  "post_id": 1,
  "user_id": 1,
  "created_at": "2024-01-16T10:00:00.000Z"
}
```

#### Delete a comment (Protected)
```bash
curl -X DELETE http://localhost:5000/api/comments/1 \
  -H "Authorization: Bearer <your_jwt_token>"
```

**Response (204):** No content

## Error Responses

The API returns consistent error responses with appropriate HTTP status codes:

**400 Bad Request:**
```json
{
  "message": "Title and content are required"
}
```

**401 Unauthorized:**
```json
{
  "error": "Access token missing or invalid"
}
```

**404 Not Found:**
```json
{
  "error": "Post not found"
}
```

**500 Internal Server Error:**
```json
{
  "statusCode": 500,
  "message": "Internal Server Error"
}
```

## Running Tests

```bash
npm test
```

The test suite covers:
- User registration and login
- Protected route access
- Post CRUD operations
- Comment creation and deletion
- Search functionality
- Error handling

## Project Structure

```
restful-blog-api/
├── config/
│   └── db.js              # Database connection and pooling
├── controllers/
│   ├── authController.js  # Authentication logic
│   ├── postController.js  # Post business logic
│   └── commentController.js # Comment business logic
├── middleware/
│   ├── auth.js            # JWT authentication middleware
│   ├── upload.js          # Multer file upload middleware
│   └── errorHandler.js    # Global error handling
├── routes/
│   ├── auth.js            # Auth route definitions
│   ├── posts.js           # Post route definitions
│   └── comments.js        # Comment route definitions
├── tests/
│   └── app.test.js        # Jest and Supertest test suite
├── uploads/               # Uploaded profile pictures
├── schema.sql             # Database schema definition
├── seed.js                # Database seed script
├── server.js              # Express server entry point
├── package.json
├── .env.example
└── README.md
```

## Security Features

- Passwords hashed with bcryptjs (10 salt rounds)
- JWT-based authentication with expiry
- Parameterized SQL queries to prevent SQL injection
- Rate limiting to prevent abuse
- File upload validation with type and size restrictions
- CORS enabled for cross-origin requests

## License

ISC
