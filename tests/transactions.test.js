const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/server');
const { User } = require('../src/models/User');
const { Transaction } = require('../src/models/Transaction');

let adminToken, viewerToken, txnId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/finance_test');

  await User.deleteMany({ email: /txntest/ });
  await Transaction.deleteMany({ description: /testTxn/ });

  await User.create([
    { name: 'Txn Admin',  email: 'txntestadmin@test.com',  password: 'Admin@123',  role: 'admin'  },
    { name: 'Txn Viewer', email: 'txntestviewer@test.com', password: 'Viewer@123', role: 'viewer' },
  ]);

  const [a, v] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'txntestadmin@test.com',  password: 'Admin@123'  }),
    request(app).post('/api/auth/login').send({ email: 'txntestviewer@test.com', password: 'Viewer@123' }),
  ]);
  adminToken  = a.body.token;
  viewerToken = v.body.token;
});

afterAll(async () => {
  await User.deleteMany({ email: /txntest/ });
  await Transaction.deleteMany({ description: /testTxn/ });
  await mongoose.connection.close();
});

describe('Transaction API', () => {
  it('POST /api/transactions → admin creates transaction', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 1000, type: 'income', category: 'salary', description: 'testTxn salary' });
    expect(res.statusCode).toBe(201);
    txnId = res.body.data.transaction._id;
  });

  it('POST /api/transactions → viewer is forbidden', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100, type: 'expense', category: 'food', description: 'testTxn food' });
    expect(res.statusCode).toBe(403);
  });

  it('GET /api/transactions → viewer can list', async () => {
    const res = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data.transactions)).toBe(true);
  });

  it('GET /api/transactions → filters by type', async () => {
    const res = await request(app)
      .get('/api/transactions?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.statusCode).toBe(200);
    res.body.data.transactions.forEach((t) => expect(t.type).toBe('income'));
  });

  it('PATCH /api/transactions/:id → admin updates', async () => {
    const res = await request(app)
      .patch(`/api/transactions/${txnId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 1500 });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.transaction.amount).toBe(1500);
  });

  it('DELETE /api/transactions/:id → soft deletes', async () => {
    const res = await request(app)
      .delete(`/api/transactions/${txnId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.statusCode).toBe(200);
  });

  it('POST /api/transactions → rejects invalid data', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: -50, type: 'unknown', category: 'food' });
    expect(res.statusCode).toBe(422);
  });
});