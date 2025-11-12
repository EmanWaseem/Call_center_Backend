const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const User = require('../models/User');
const Call = require('../models/Call');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const Item = require('../models/Item'); // ✅ YE LINE ADD KARO

// Upload customers (bulk)
router.post('/customers/upload', auth, adminAuth, async (req, res) => {
  try {
    const { customers } = req.body;

    const customerDocs = customers.map(c => ({
      name: c.name,
      phone: c.phone,
      address: c.address,
      city: c.city,
      createdBy: req.user.userId
    }));

    const result = await Customer.insertMany(customerDocs);
    res.json({ message: `${result.length} customers added successfully`, customers: result });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all customers with real phone (admin only)
router.get('/customers', auth, adminAuth, async (req, res) => {
  try {
    const customers = await Customer.find()
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Assign customer to agent
router.post('/customers/assign', auth, adminAuth, async (req, res) => {
  try {
    const { customerId, agentId } = req.body;

    const customer = await Customer.findByIdAndUpdate(
      customerId,
      { assignedTo: agentId },
      { new: true }
    );

    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all agents
router.get('/agents', auth, adminAuth, async (req, res) => {
  try {
    const agents = await User.find({ role: { $in: ['agent', 'sales'] } })
      .select('-password');
    
    res.json(agents);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// GET all inventory items
router.get('/inventory', auth, async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    console.log(`📦 Fetched ${items.length} inventory items`);
    res.json(items);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// ADD inventory item
router.post('/inventory', auth, async (req, res) => {
  try {
    const { name, category, stock, unit, basePrice, description } = req.body;
    
    if (!name || !stock || !unit || !basePrice) {
      return res.status(400).json({ message: 'Name, stock, unit, and base price are required' });
    }
    
    const item = new Item({
      name,
      category: category || '',
      stock: parseFloat(stock),
      unit,
      basePrice: parseFloat(basePrice),
      description: description || '',
      status: 'active'
    });
    
    await item.save();
    console.log(`✅ Inventory item added: ${item.name}`);
    res.json({ message: 'Item added successfully', item });
  } catch (error) {
    console.error('Error adding inventory item:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// UPDATE inventory item
router.put('/inventory/:id', auth, async (req, res) => {
  try {
    const item = await Item.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    console.log(`✅ Inventory item updated: ${item.name}`);
    res.json({ message: 'Item updated successfully', item });
  } catch (error) {
    console.error('Error updating inventory item:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// DELETE inventory item
router.delete('/inventory/:id', auth, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    console.log(`🗑️ Inventory item deleted: ${item.name}`);
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('Error deleting inventory item:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});
// Dashboard stats
router.get('/stats', auth, adminAuth, async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const totalCalls = await Call.countDocuments();
    const activeAgents = await User.countDocuments({ role: 'agent', isActive: true });

    const callStats = await Call.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalCustomers,
      totalCalls,
      activeAgents,
      callStats
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// Set customer password for portal access
router.put('/customers/:customerId/password', auth, adminAuth, async (req, res) => {
  try {
    const { password } = req.body;
    
    await Customer.findByIdAndUpdate(req.params.customerId, {
      customerPassword: password
    });

    res.json({ message: 'Password set successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error', error: error.message });
  }
});
// Delete customer
router.delete('/customers/:id', auth, adminAuth, async (req, res) => {
  try {
    await Customer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
// Delete agent
router.delete('/agents/:id', auth, adminAuth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Agent deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});
module.exports = router;
