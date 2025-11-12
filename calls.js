// backend/routes/calls.js
const express = require('express');
const router = express.Router();
const Call = require('../models/Call');
const Customer = require('../models/Customer'); // 🆕 ADD THIS
const auth = require('../middleware/auth');

// Save call history
router.post('/save', auth, async (req, res) => {
  try {
    const { customerId, duration, status, notes, topItems, callDate } = req.body; // 🆕 Added topItems

    console.log('📞 Saving call history...');
    console.log('Customer ID:', customerId);
    console.log('Duration:', duration);
    console.log('Agent ID:', req.user.userId);
    console.log('🆕 Top Items:', topItems); // 🆕 LOG

    const call = new Call({
      customer: customerId,
      agent: req.user.userId,
      callType: 'outgoing',
      duration: duration || 0,
      status: status || 'completed',
      notes: notes || '',
      callDate: callDate || Date.now()
    });

    await call.save();

    // 🆕 UPDATE CUSTOMER'S TOP ITEMS
    if (topItems && topItems.length > 0) {
      await Customer.findByIdAndUpdate(
        customerId,
        { $addToSet: { topItems: { $each: topItems } } }, // Avoid duplicates
        { new: true }
      );
      console.log('✅ Customer top items updated');
    }

    console.log('✅ Call history saved successfully');
    res.status(201).json({ 
      message: 'Call history saved successfully',
      call 
    });
  } catch (error) {
    console.error('❌ Error saving call:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get agent's call history
router.get('/history', auth, async (req, res) => {
  try {
    const calls = await Call.find({ agent: req.user.userId })
      .populate('customer', 'name maskedPhone city')
      .sort({ callDate: -1 })
      .limit(100);
    res.json(calls);
  } catch (error) {
    console.error('Error fetching call history:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all calls (for admin)
router.get('/all', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access only' });
    }

    const calls = await Call.find()
      .populate('customer', 'name phone city')
      .populate('agent', 'name email')
      .sort({ callDate: -1 })
      .limit(500);
    res.json(calls);
  } catch (error) {
    console.error('Error fetching all calls:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;