const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/server');
const { User } = require('../src/models/User');
const { Transaction } = require('../src/models/Transaction');

let adminToken, analystToken, viewerToken, adminId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/finance_test');
  await User.deleteMany({ email: /dbtest/ });

  const users = await User.create([
    { name: 'DB Admin',   email: 'dbtestadmin@test.com',   password: 'Admin@123',   role: 'admin'   },
    { name: 'DB Analyst', email: 'dbtestanalyst@test.com', password: 'Analyst@123', role: 'analyst' },
    { name: 'DB Viewer',  email: 'dbtestviewer@test.com',  password: 'Viewer@123',  role: 'viewer'  },
  ]);
  adminId = users[0]._id;

  await Transaction.insertMany([
    { amount: 5000, type: 'income',  category: 'salary',    date: new Date(), description: 'dbtest1', createdBy: adminId },
    { amount: 200,  type: 'expense', category: 'food',      date: new Date(), description: 'dbtest2', createdBy: adminId },
    { amount: 150,  type: 'expense', category: 'transport', date: new Date(), description: 'dbtest3', createdBy: adminId },
  ]);

  const [a, an, v] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'dbtestadmin@test.com',   password: 'Admin@123'   }),
    request(app).post('/api/auth/login').send({ email: 'dbtestanalyst@test.com', password: 'Analyst@123' }),
    request(app).post('/api/auth/login').send({ email: 'dbtestviewer@test.com',  password: 'Viewer@123'  }),
  ]);
  adminToken = a.body.token; analystToken = an.body.token; viewerToken = v.body.token;
});

afterAll(async () => {
  await User.deleteMany({ email: /dbtest/ });
  await Transaction.deleteMany({ description: /dbtest/ });
  await mongoose.connection.close();
});

describe('Dashboard API', () => {
  it('GET /api/dashboard/summary → returns totals', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
    const { summary } = res.body.data;
    expect(summary).toHaveProperty('totalIncome');
    expect(summary).toHaveProperty('totalExpenses');
    expect(summary).toHaveProperty('netBalance');
  });

  it('GET /api/dashboard/categories → analyst allowed', async () => {
    const res = await request(app)
      .get('/api/dashboard/categories')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.breakdown).toHaveProperty('income');
    expect(res.body.data.breakdown).toHaveProperty('expense');
  });

  it('GET /api/dashboard/categories → viewer forbidden', async () => {
    const res = await request(app)
      .get('/api/dashboard/categories')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(403);
  });

  it('GET /api/dashboard/trends/monthly → returns trend data', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly?months=6')
      .set('Authorization', `Bearer ${analystToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.trends)).toBe(true);
  });

  it('GET /api/dashboard/recent → returns recent activity', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=5')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.activity)).toBe(true);
  });

  it('GET /api/dashboard → full dashboard snapshot', async () => {
    const res = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('summary');
    expect(res.body.data).toHaveProperty('breakdown');
    expect(res.body.data).toHaveProperty('monthlyTrends');
    expect(res.body.data).toHaveProperty('recentActivity');
  });
});