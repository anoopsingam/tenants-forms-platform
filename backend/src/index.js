require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { seedDatabase } = require('./seed');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const employerRoutes = require('./routes/employer');
const employeeRoutes = require('./routes/employee');
const publicFormsRoutes = require('./routes/publicForms');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/employer', employerRoutes);
app.use('/api/employee', employeeRoutes);
app.use('/api/public', publicFormsRoutes);

async function startServer() {
  let retries = 10;
  while (retries > 0) {
    try {
      await db.query('SELECT 1');
      await seedDatabase();
      break;
    } catch (err) {
      retries -= 1;
      console.log(`Waiting for PostgreSQL... (${retries} retries left)`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  app.listen(PORT, () => {
    console.log(`Backend API running on port ${PORT}`);
  });
}

startServer();