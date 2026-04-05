# Finance Dashboard Backend

A RESTful backend API for a finance dashboard with role-based access control, financial records management, and analytics.

---

## Tech Stack

- **Runtime:** Node.js (Express.js)
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT (jsonwebtoken + bcryptjs)
- **Validation:** express-validator
- **Security:** helmet, cors, express-rate-limit
- **Testing:** Jest + Supertest

---

## Setup & Installation

### Prerequisites
- Node.js >= 18
- MongoDB running locally (or a MongoDB Atlas URI)

### Steps

```bash
git clone <repo-url>
cd finance-backend
npm install
cp .env.example .env      # Update MONGO_URI and JWT_SECRET
npm run seed              # Seed demo users and transactions
npm run dev               # Start dev server (nodemon)
```

### Environment Variables

| Variable               | Description                          | Default              |
|------------------------|--------------------------------------|----------------------|
| `PORT`                 | Server port                          | `5000`               |
| `MONGO_URI`            | MongoDB connection string            | (required)           |
| `JWT_SECRET`           | Secret key for JWT signing           | (required)           |
| `JWT_EXPIRES_IN`       | JWT expiry duration                  | `7d`                 |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in milliseconds    | `900000` (15 min)    |
| `RATE_LIMIT_MAX`       | Max requests per window              | `100`                |

---

## Seed Credentials

After running `npm run seed`:

| Role    | Email                  | Password     |
|---------|------------------------|--------------|
| admin   | admin@finance.com      | Admin@123    |
| analyst | analyst@finance.com    | Analyst@123  |
| viewer  | viewer@finance.com     | Viewer@123   |

---

## Role Permissions

| Permission               | Viewer | Analyst | Admin |
|--------------------------|--------|---------|-------|
| View transactions        | ✅     | ✅      | ✅    |
| View dashboard summary   | ✅     | ✅      | ✅    |
| View recent activity     | ✅     | ✅      | ✅    |
| View category breakdown  | ❌     | ✅      | ✅    |
| View trend analytics     | ❌     | ✅      | ✅    |
| Create transactions      | ❌     | ❌      | ✅    |
| Update transactions      | ❌     | ❌      | ✅    |
| Delete transactions      | ❌     | ❌      | ✅    |
| Manage users             | ❌     | ❌      | ✅    |

---

## API Reference

### Auth
| Method | Endpoint         | Description        | Auth     |
|--------|------------------|--------------------|----------|
| POST   | /api/auth/register | Register user    | Public   |
| POST   | /api/auth/login    | Login → JWT token| Public   |
| GET    | /api/auth/me       | Get current user | Any role |

### Users (Admin only)
| Method | Endpoint         | Description        |
|--------|------------------|--------------------|
| GET    | /api/users       | List all users     |
| GET    | /api/users/:id   | Get user by ID     |
| PATCH  | /api/users/:id   | Update role/status |
| DELETE | /api/users/:id   | Delete user        |
| GET    | /api/users/roles | List roles & perms |

### Transactions
| Method | Endpoint                | Auth        |
|--------|-------------------------|-------------|
| GET    | /api/transactions       | Viewer+     |
| GET    | /api/transactions/:id   | Viewer+     |
| POST   | /api/transactions       | Admin only  |
| PATCH  | /api/transactions/:id   | Admin only  |
| DELETE | /api/transactions/:id   | Admin only  |
| GET    | /api/transactions/meta  | Any         |

**Filter parameters:** `type`, `category`, `startDate`, `endDate`, `minAmount`, `maxAmount`, `search`, `sort`, `page`, `limit`

### Dashboard
| Method | Endpoint                       | Auth      |
|--------|--------------------------------|-----------|
| GET    | /api/dashboard                 | Viewer+   |
| GET    | /api/dashboard/summary         | Viewer+   |
| GET    | /api/dashboard/recent          | Viewer+   |
| GET    | /api/dashboard/categories      | Analyst+  |
| GET    | /api/dashboard/trends/monthly  | Analyst+  |
| GET    | /api/dashboard/trends/weekly   | Analyst+  |

---

## Running Tests

```bash
npm test
```

---

## Assumptions & Tradeoffs

1. **Soft delete** is used for transactions — records are marked `isDeleted: true` rather than permanently removed, preserving audit history.
2. **Registration is public** — in a real system, admin-only registration would be enforced. A `role` field can be passed but role elevation should be admin-verified.
3. **In-memory state** — no Redis caching; dashboard aggregations run live MongoDB aggregation pipelines.
4. **Token invalidation** — JWT tokens are stateless; logout is client-side (discard the token). A real system would use a token blocklist.
5. **No file uploads** — out of scope.
6. **Analyst role** can read all records and access insights but cannot write. Viewer is read-only on basic data.