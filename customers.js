const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const auth = require('../middleware/auth');

// Get all customers (for agent - without phone numbers)
router.get('/', auth, async (req, res) => {
  try {
    const customers = await Customer.find({ assignedTo: req.user.userId })
      .select('-phone')
      .sort({ createdAt: -1 });
    
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single customer (for making call)
router.get('/:id', auth, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .select('-phone');
    
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update customer status
router.put('/:id', auth, async (req, res) => {
  try {
    const { status, notes, address, city } = req.body;
    
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { status, notes, address, city },
      { new: true }
    ).select('-phone');

    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// 🆕 NEW ROUTE - Search customers by top items
router.get('/search', auth, async (req, res) => {
  try {
    const { item } = req.query;
    
    if (!item) {
      return res.status(400).json({ message: 'Item parameter required' });
    }

    // Get customers assigned to this agent with matching items
    const customers = await Customer.find({
      assignedTo: req.user.userId,
      topItems: { $regex: item, $options: 'i' } // Case-insensitive search
    })
    .select('name maskedPhone city notes status topItems')
    .sort({ createdAt: -1 });
    
    console.log(`🔍 Found ${customers.length} customers with item: ${item}`);
    res.json(customers);
  } catch (error) {
    console.error('Error searching customers:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// 🆕 NEW ROUTE - Unlock phone number with password
router.post('/unlock-phone/:customerId', auth, async (req, res) => {
  try {
    const { password } = req.body;
    const { customerId } = req.params;

    // Get agent's phone unlock password
    const User = require('../models/User');
    const agent = await User.findById(req.user.userId);

    if (!agent.phoneUnlockPassword) {
      return res.status(403).json({ 
        message: 'Phone unlock not configured. Contact admin.' 
      });
    }

    if (agent.phoneUnlockPassword !== password) {
      return res.status(401).json({ 
        message: 'Incorrect password' 
      });
    }

    // Return actual phone number
    const customer = await Customer.findById(customerId);
    
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.json({ 
      success: true,
      phone: customer.phone 
    });
  } catch (error) {
    console.error('Error unlocking phone:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
module.exports = router;
