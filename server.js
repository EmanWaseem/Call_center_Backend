const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// ✅ CORS Settings 
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://call-manager-xn0jlgga3-eman-waseems-projects.vercel.app',

  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Preflight requests
app.options('*', cors());

// Body parser
app.use(express.json());

// ✅ MongoDB Connection (Atlas URI use karo, localhost nahi)
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB Error:', err));

// Routes Import
const authRoutes = require('./routes/auth');
const customerRoutes = require('./routes/customers');
const callRoutes = require('./routes/calls');
const adminRoutes = require('./routes/admin');
const orderRoutes = require('./routes/orders');
const itemRoutes = require('./routes/items');
const invoiceRoutes = require('./routes/invoices');
const managerRoutes = require('./routes/manager');

// Routes Use
app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/manager', managerRoutes);

// Test Route
app.get('/', (req, res) => {
  res.json({ message: '🎉 Call Center API is running!' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);
  res.status(500).json({ message: 'Server error', error: err.message });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

module.exports = app;

