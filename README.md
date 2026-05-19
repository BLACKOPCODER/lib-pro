# 📚 LibraryMS — Industrial-Grade Library Management System

A production-ready, security-hardened Library Management System built with **Node.js + Express + PostgreSQL (Sequelize) + EJS**.

---

## ✨ What Makes This Industrial-Grade

### Security
- ✅ JWT with **access + refresh token rotation** (15min access, 7-day refresh)
- ✅ **Rate limiting** — 10 auth attempts per 15 min, 100 general per 15 min
- ✅ **Helmet.js** — full HTTP security headers (CSP, HSTS, X-Frame-Options, etc.)
- ✅ **Password validation** — min 8 chars, uppercase, number (server-side)
- ✅ **XSS sanitization** on all user inputs via `xss` library
- ✅ HTTP-only, SameSite=Strict cookies in production
- ✅ Inactive user accounts can be suspended

### Architecture
- ✅ **Service layer** — business logic separated from controllers
- ✅ **Repository pattern** via Sequelize models (no raw queries scattered everywhere)
- ✅ **catchAsync** wrapper — eliminates try/catch boilerplate
- ✅ **AppError** class — structured, operational error handling
- ✅ **Global error handler** — maps Sequelize/JWT errors to proper HTTP codes
- ✅ **Zod env validation** — app won't start with missing/invalid env vars
- ✅ **Graceful shutdown** — SIGTERM handler closes DB connections cleanly
- ✅ `uncaughtException` + `unhandledRejection` handlers

### Database
- ✅ PostgreSQL with **Sequelize ORM**
- ✅ **Connection pooling** (max 10, min 2)
- ✅ **Database indexes** on frequently queried fields
- ✅ `defaultScope` excludes `password` and `refreshToken` from all queries
- ✅ JSONB field for audit log details
- ✅ `alter: true` only in development; use migrations for production

### Features
- ✅ Full book catalog with **search + category filter + pagination**
- ✅ Book CRUD with **cover image + PDF upload** (Multer, type-validated)
- ✅ **Borrow & Return** with 14-day cycle
- ✅ **Fine calculation** — ₹5/day overdue, tracked per borrow
- ✅ **Fine payment tracking** — admin can mark fines as paid
- ✅ **Audit log** — every login, logout, borrow, return, and deletion logged
- ✅ Admin dashboard with 5 KPIs: books, users, borrowed, overdue, total fines
- ✅ **Most borrowed books** ranking
- ✅ Admin: suspend/activate users
- ✅ **Edit book** with file replacement
- ✅ **Flash messages** with `connect-flash`
- ✅ **Health check** endpoint at `/health`
- ✅ **Compression** middleware for gzip
- ✅ **Morgan** HTTP request logging via Winston

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Create PostgreSQL database
```bash
psql -U postgres -c "CREATE DATABASE library_db;"
# Windows with PostgreSQL 18:
# & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE DATABASE library_db;"
```

### 4. Seed (creates tables + admin + sample books)
```bash
node utils/seed.js
```

### 5. Start
```bash
npm run dev   # Development (nodemon)
npm start     # Production
```

Visit **http://localhost:5000**

---

## 🔑 Default Credentials

| Role  | Email                | Password  |
|-------|----------------------|-----------|
| Admin | admin@library.com    | Admin@123 |

> ⚠️ Change the admin password after first login in production.

---

## 🌐 Deploy on Render (Free)

1. **Push to GitHub**
```bash
git init && git add . && git commit -m "init"
git remote add origin https://github.com/your/repo.git
git push -u origin main
```

2. **Create PostgreSQL DB on Render**
   - Dashboard → New → PostgreSQL → Copy **Internal Database URL**

3. **Create Web Service on Render**
   - New → Web Service → Connect repo
   - Build Command: `npm install`
   - Start Command: `node app.js`
   - Environment Variables:
     - `DATABASE_URL` → Internal DB URL from step 2
     - `JWT_SECRET` → 32+ random chars
     - `JWT_REFRESH_SECRET` → 32+ random chars
     - `SESSION_SECRET` → 16+ random chars
     - `NODE_ENV` → `production`

4. **Seed production DB** (Render Shell tab):
```bash
node utils/seed.js
```

---

## 🗂 Project Structure

```
library-management-system/
├── app.js                     # Entry point — middleware, routes, server
├── config/
│   ├── database.js            # Sequelize + PostgreSQL + pooling
│   ├── config.js              # Sequelize CLI config
│   └── env.js                 # Zod environment validation
├── controllers/               # HTTP layer — thin, delegates to services
│   ├── authController.js
│   ├── bookController.js
│   └── adminController.js
├── middleware/
│   ├── auth.js                # JWT verify + refresh rotation + role guards
│   ├── rateLimiter.js         # General + auth rate limiting
│   ├── upload.js              # Multer config + file type validation
│   └── errorHandler.js        # Global error handler
├── models/
│   ├── User.js                # defaultScope excludes password
│   ├── Book.js                # Indexed, ARRAY tags field
│   ├── Borrow.js              # Fine calculation static method
│   └── AuditLog.js            # JSONB details field
├── routes/
│   ├── authRoutes.js
│   ├── bookRoutes.js          # Named routes before /:id
│   └── adminRoutes.js
├── services/                  # Business logic layer
│   ├── authService.js
│   └── bookService.js
├── utils/
│   ├── logger.js              # Winston structured logging
│   ├── AppError.js            # Operational error class
│   ├── catchAsync.js          # Async route wrapper
│   ├── tokens.js              # JWT sign/verify/cookie helpers
│   └── seed.js                # DB seed script
├── views/
│   ├── partials/              # navbar, flash
│   ├── auth/                  # login, register
│   ├── books/                 # index, details, myBorrows
│   ├── admin/                 # dashboard, addBook, editBook, borrows, users, audit
│   ├── errors/                # 404, error
│   └── home.ejs
├── public/
│   ├── css/style.css          # Custom design system
│   └── uploads/               # User-uploaded files
├── .env.example
├── .gitignore
├── Procfile                   # For Render/Railway/Heroku
└── package.json
```

---

## 🔒 Security Checklist for Production

- [ ] Change `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SESSION_SECRET` to strong random strings
- [ ] Change default admin password
- [ ] Set `NODE_ENV=production`
- [ ] Enable PostgreSQL SSL (`DATABASE_URL` handles this on Render)
- [ ] Set up HTTPS (handled by Render/Railway automatically)
- [ ] Review and tighten CSP headers in `app.js` for your domain
- [ ] Move file uploads to Cloudinary/S3 (current disk storage won't persist on ephemeral hosts)

---

## 📊 API Endpoints

| Method | Path                          | Auth     | Description          |
|--------|-------------------------------|----------|----------------------|
| GET    | /                             | Public   | Landing page         |
| GET    | /register                     | Public   | Register page        |
| POST   | /register                     | Public   | Create account       |
| GET    | /login                        | Public   | Login page           |
| POST   | /login                        | Public   | Authenticate         |
| GET    | /logout                       | Any      | Clear tokens         |
| GET    | /books                        | User     | List + search books  |
| GET    | /books/:id                    | User     | Book details         |
| POST   | /books/:id/borrow             | User     | Borrow a book        |
| POST   | /books/return/:borrowId       | User     | Return a book        |
| GET    | /books/my-borrows             | User     | Borrow history       |
| GET    | /books/admin/add              | Admin    | Add book form        |
| POST   | /books/admin/add              | Admin    | Create book          |
| GET    | /books/admin/edit/:id         | Admin    | Edit book form       |
| POST   | /books/admin/edit/:id         | Admin    | Update book          |
| POST   | /books/:id/delete             | Admin    | Soft delete book     |
| GET    | /admin/dashboard              | Admin    | Stats dashboard      |
| GET    | /admin/borrows                | Admin    | All borrow records   |
| POST   | /admin/borrows/:id/paid       | Admin    | Mark fine paid       |
| GET    | /admin/users                  | Admin    | User management      |
| POST   | /admin/users/:id/toggle       | Admin    | Suspend/activate     |
| GET    | /admin/audit                  | Admin    | Audit log            |
| GET    | /health                       | Public   | Health check         |
