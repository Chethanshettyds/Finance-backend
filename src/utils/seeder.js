require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const { User } = require('../models/User');
const { Transaction } = require('../models/Transaction');

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected for seeding');
};

const seedUsers = [
  {
    name: 'Admin User',
    email: 'admin@finance.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Analyst User',
    email: 'analyst@finance.com',
    password: 'Analyst@123',
    role: 'analyst',
  },
  {
    name: 'Viewer User',
    email: 'viewer@finance.com',
    password: 'Viewer@123',
    role: 'viewer',
  },
];

const categories = [
  'salary',
  'freelance',
  'food',
  'transport',
  'utilities',
  'entertainment',
  'shopping',
];

const generateTransactions = (adminId) => {
  const txns = [];

  for (let i = 0; i < 50; i++) {
    const isIncome = i % 3 === 0;
    const date = new Date();
    date.setDate(date.getDate() - Math.floor(Math.random() * 180));

    txns.push({
      amount: parseFloat((Math.random() * 5000 + 100).toFixed(2)),
      type: isIncome ? 'income' : 'expense',
      category: isIncome
        ? ['salary', 'freelance', 'investment'][i % 3]
        : categories[Math.floor(Math.random() * categories.length)],
      date,
      description: isIncome ? `Income entry ${i + 1}` : `Expense entry ${i + 1}`,
      createdBy: adminId,
    });
  }

  return txns;
};

const seed = async () => {
  try {
    await connectDB();

    await User.deleteMany({});
    await Transaction.deleteMany({});
    console.log('Cleared existing data');

    const createdUsers = await User.create(seedUsers);
    const adminUser = createdUsers.find((u) => u.role === 'admin');

    const transactions = generateTransactions(adminUser._id);
    await Transaction.create(transactions);

    console.log('✅ Seed complete!');
    console.log('admin   → admin@finance.com / Admin@123');
    console.log('analyst → analyst@finance.com / Analyst@123');
    console.log('viewer  → viewer@finance.com / Viewer@123');

    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seed();