// backend/routes/manager.js
const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');
const User = require('../models/User');
const auth = require('../middleware/auth');
const managerAuth = require('../middleware/managerAuth');


// ==========================================
// UPDATE ORDER STATUS (FIX APPLIED)
// ==========================================
router.put('/invoices/:id/order-status', auth, managerAuth, async (req, res) => {
  try {
    console.log('📥 Status update request for invoice:', req.params.id);
    console.log('📦 New status:', req.body.orderStatus);
    
    const { orderStatus, trackingId, courierName, trackingInfo } = req.body;
    
    const validStatuses = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(orderStatus)) {
      console.log('❌ Invalid status:', orderStatus);
      return res.status(400).json({ message: 'Invalid order status' });
    }
    
    const invoice = await Invoice.findById(req.params.id);
    
    if (!invoice) {
      console.log('❌ Invoice not found');
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    console.log('📄 Current invoice status:', invoice.status);
    console.log('📦 Current order status:', invoice.orderStatus);
    
    if (invoice.status !== 'approved') {
      console.log('⚠️ Invoice not approved yet');
      return res.status(400).json({ message: 'Invoice must be approved first' });
    }
    
    // Update order status
    invoice.orderStatus = orderStatus;
    
    if (trackingId) invoice.trackingId = trackingId;
    if (courierName) invoice.courierName = courierName;
    if (trackingInfo) invoice.trackingInfo = trackingInfo;
    
     // 🆕 COMMISSION CALCULATION (0.2% when dispatched or delivered)
    let commissionAwarded = 0;
    
    if ((orderStatus === 'dispatched' || orderStatus === 'delivered') && !invoice.commissionCalculated) {
      const commissionRate = 0.002; // 0.2%
      commissionAwarded = invoice.grandTotal * commissionRate;
      
      invoice.agentCommission = commissionAwarded;
      invoice.commissionCalculated = true;
      invoice.commissionDate = new Date();

      // Update agent's total commission
      const User = require('../models/User');
      await User.findByIdAndUpdate(
        invoice.createdBy._id,
        { $inc: { totalCommission: commissionAwarded } }
      );
    }

    await invoice.save();
    
    console.log('✅ Order status updated successfully');
    
    // Populate for response
    const updatedInvoice = await Invoice.findById(invoice._id)
      .populate('customer', 'name phone city address')
      .populate('createdBy', 'name email')
      .populate('approvedBy', 'name email');
    
    res.json({ 
      message: 'Order status updated successfully', 
      invoice, 
      commissionAwarded
    });
    
  } catch (error) {
    console.error('❌ Error updating order status:', error);
    res.status(500).json({ 
      message: 'Server error while updating status', 
      error: error.message 
    });
  }
});

// ==========================================
// DASHBOARD STATISTICS
// ==========================================
router.get('/dashboard/stats', auth, managerAuth, async (req, res) => {
  try {
    const totalInvoices = await Invoice.countDocuments();
    const pendingInvoices = await Invoice.countDocuments({ status: 'pending' });
    const approvedInvoices = await Invoice.countDocuments({ status: 'approved' });
    const rejectedInvoices = await Invoice.countDocuments({ status: 'rejected' });
    
    // Order status breakdown
    const orderStatusBreakdown = await Invoice.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Revenue calculation
    const revenueData = await Invoice.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$grandTotal' }
        }
      }
    ]);
    
    const totalRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;
    
    res.json({
      totalInvoices,
      pendingInvoices,
      approvedInvoices,
      rejectedInvoices,
      orderStatusBreakdown,
      totalRevenue
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// ==========================================
// GET ALL AGENTS (For reference)
// ==========================================
router.get('/agents', auth, managerAuth, async (req, res) => {
  try {
    const agents = await User.find({ role: { $in: ['agent', 'sales'] } })
      .select('-password')
      .sort({ name: 1 });
    
    res.json(agents);
  } catch (error) {
    console.error('Error fetching agents:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;