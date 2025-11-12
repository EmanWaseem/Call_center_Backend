const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// Create Order (Admin/Sales)
router.post('/create', auth, async (req, res) => {
  try {
    const { customerId, products, totalAmount, notes } = req.body;

    const order = new Order({
      customer: customerId,
      products,
      totalAmount,
      notes,
      processedBy: req.user.userId,
      status: 'processing'
    });

    await order.save();

    // Update customer
    await Customer.findByIdAndUpdate(customerId, {
      orderStatus: 'processing',
      status: 'confirmed'
    });

    res.json({ message: 'Order created', order });
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Update Order Status (Admin)
router.put('/:orderId/status', auth, adminAuth, async (req, res) => {
  try {
    const { status, trackingNumber, courierName } = req.body;
    const updateData = { status };

    if (status === 'confirmed') updateData.confirmedAt = new Date();
    if (status === 'dispatched') {
      updateData.dispatchedAt = new Date();
      updateData.trackingNumber = trackingNumber;
      updateData.courierName = courierName;
    }
    if (status === 'delivered') updateData.deliveredAt = new Date();

    const order = await Order.findByIdAndUpdate(
      req.params.orderId,
      updateData,
      { new: true }
    ).populate('customer', 'name phone city');

    // Update customer order status
    await Customer.findByIdAndUpdate(order.customer._id, {
      orderStatus: status
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Get All Orders (Admin)
router.get('/all', auth, adminAuth, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('customer', 'name phone city address')
      .populate('processedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Get Single Order (For customer tracking)
router.get('/track/:orderNumber', async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .populate('customer', 'name city')
      .select('-customer.phone'); // Hide phone

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Customer Login & Get Orders
router.post('/customer/login', async (req, res) => {
  try {
    const { phone, password } = req.body;

    const customer = await Customer.findOne({ 
      phone, 
      customerPassword: password 
    });

    if (!customer) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Get customer's orders
    const orders = await Order.find({ customer: customer._id })
      .sort({ createdAt: -1 });

    res.json({
      customer: {
        name: customer.name,
        phone: customer.phone,
        city: customer.city,
        address: customer.address
      },
      orders
    });
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

module.exports = router;