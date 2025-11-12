const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');
const Item = require('../models/Item');
const Customer = require('../models/Customer');
const User = require('../models/User'); // 🆕 ADD THIS
const auth = require('../middleware/auth');

// Create invoice (Agent) - ✅ UPDATED with commission
router.post('/create', auth, async (req, res) => {
  try {
    const { 
      customerId, 
      brokerName,
      items, 
      invoiceDate, 
      dueDate, 
      labourCost,
      billingCost,
      paidAmount,
      notes 
    } = req.body;
    
    console.log('📥 Received invoice request:', { customerId, itemsCount: items?.length });
    
    if (!customerId || !items || items.length === 0) {
      return res.status(400).json({ message: 'Customer and items are required' });
    }
    
    // Validate customer exists
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(400).json({ message: 'Customer not found' });
    }
    
    // Process items (both inventory and custom)
    const processedItems = [];
    
    for (let item of items) {
      // Validate required fields
      if (!item.itemName || !item.quantity || !item.sellingPrice) {
        return res.status(400).json({ 
          message: 'Each item must have name, quantity, and selling price' 
        });
      }
      
      // Check if it's an inventory item or custom item
      if (item.item) {
        // Inventory item - validate stock
        const inventoryItem = await Item.findById(item.item);
        if (!inventoryItem) {
          return res.status(400).json({ message: `Item not found: ${item.itemName}` });
        }
        
        // Allow low stock but log warning
        if (inventoryItem.stock < item.quantity) {
          console.log(`⚠️ Low stock warning: ${inventoryItem.name} - Available: ${inventoryItem.stock}, Requested: ${item.quantity}`);
        }
        
        processedItems.push({
          item: item.item,
          itemName: item.itemName,
          quantity: parseFloat(item.quantity),
          grossWeight: parseFloat(item.grossWeight) || 0,
          netWeight: parseFloat(item.netWeight) || 0,
          packagingCost: parseFloat(item.packagingCost) || 0,
          sellingPrice: parseFloat(item.sellingPrice),
          totalPrice: parseFloat(item.totalPrice)
        });
      } else {
        // ✅ Custom item - no stock validation needed
        console.log(`✨ Custom item: ${item.itemName}`);
        processedItems.push({
          item: null, // No inventory reference
          itemName: item.itemName,
          quantity: parseFloat(item.quantity),
          grossWeight: parseFloat(item.grossWeight) || 0,
          netWeight: parseFloat(item.netWeight) || 0,
          packagingCost: parseFloat(item.packagingCost) || 0,
          sellingPrice: parseFloat(item.sellingPrice),
          totalPrice: parseFloat(item.totalPrice)
        });
      }
    }
    
    // 🆕 Calculate totals
    const subtotal = processedItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const labour = parseFloat(labourCost) || 0;
    const billing = parseFloat(billingCost) || 0;
    const grandTotal = subtotal + labour + billing;
    const paid = parseFloat(paidAmount) || 0;
    const remaining = grandTotal - paid;
    
    // 🆕 Calculate 0.2% commission
    const commission = grandTotal * 0.002; // 0.2%
    
    const invoice = new Invoice({
      customer: customerId,
      createdBy: req.user.userId,
      brokerName: brokerName || null, // 🆕 NEW
      items: processedItems,
      subtotal, // 🆕 NEW
      labourCost: labour, // 🆕 NEW
      billingCost: billing, // 🆕 NEW
      grandTotal,
      paidAmount: paid, // 🆕 NEW
      remainingAmount: remaining, // 🆕 NEW
      invoiceDate: invoiceDate || new Date(),
      dueDate: dueDate || null,
      notes: notes || '',
      status: 'pending', // Always pending when created
      orderStatus: 'pending',
      agentCommission: commission, // 🆕 NEW
      commissionCalculated: false, // 🆕 NEW
      commissionPaid: false // 🆕 NEW
    });
    
    await invoice.save();
    
    console.log('✅ Invoice created:', invoice.invoiceNumber);
    console.log(`💰 Agent commission (0.2%): PKR ${commission.toFixed(2)}`);
    
    res.json({ 
      message: 'Invoice created successfully and sent to manager for approval', 
      invoice 
    });
  } catch (error) {
    console.error('❌ Invoice creation error:', error);
    res.status(500).json({ message: 'Error creating invoice', error: error.message });
  }
});

// Get all invoices (Manager) - with status filter
router.get('/all', auth, async (req, res) => {
  try {
    const { status } = req.query;
    
    const filter = {};
    if (status) {
      filter.status = status;
    }
    
    const invoices = await Invoice.find(filter)
      .populate('customer', 'name phone city address')
      .populate('createdBy', 'name email')
      .populate('items.item', 'name unit')
      .sort({ createdAt: -1 });
    
    console.log(`📊 Fetched ${invoices.length} invoices (status: ${status || 'all'})`);
    res.json(invoices);
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ message: 'Error fetching invoices', error: error.message });
  }
});

// Get invoices by status (Manager Dashboard tabs)
router.get('/status/:status', auth, async (req, res) => {
  try {
    const { status } = req.params;
    
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    
    const invoices = await Invoice.find({ status })
      .populate('customer', 'name phone city address maskedPhone')
      .populate('createdBy', 'name email')
      .populate('items.item', 'name unit')
      .sort({ createdAt: -1 });
    
    console.log(`📋 Status filter: ${status} - Found ${invoices.length} invoices`);
    res.json(invoices);
  } catch (error) {
    console.error('Error fetching invoices by status:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Get agent's invoices
router.get('/my-invoices', auth, async (req, res) => {
  try {
    const invoices = await Invoice.find({ createdBy: req.user.userId })
      .populate('customer', 'name phone city address')
      .populate('items.item', 'name unit')
      .sort({ createdAt: -1 });
    
    res.json(invoices);
  } catch (error) {
    console.error('Error fetching agent invoices:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// ✅ UPDATE INVOICE STATUS (Manager approval/rejection) - UPDATED with commission
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status, managerNotes } = req.body;
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Use approved or rejected' });
    }
    
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    if (invoice.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending invoices can be updated' });
    }
    
    const updateData = { 
      status,
      managerNotes,
      approvedBy: req.user.userId,
      approvedAt: new Date()
    };
    
    if (status === 'approved') {
      updateData.orderStatus = 'confirmed';
      
      // 🆕 Mark commission as calculated on approval
      updateData.commissionCalculated = true;
      updateData.commissionDate = new Date();
      
      // 🆕 Add commission to agent's total
      await User.findByIdAndUpdate(
        invoice.createdBy,
        { $inc: { totalCommission: invoice.agentCommission } }
      );
      
      console.log(`💰 Commission PKR ${invoice.agentCommission.toFixed(2)} credited to agent`);
      
      // Reduce stock ONLY for inventory items (not custom items)
      for (let item of invoice.items) {
        if (item.item) { // Check if it's an inventory item
          await Item.findByIdAndUpdate(item.item, {
            $inc: { stock: -item.quantity }
          });
          console.log(`📦 Stock reduced for item: ${item.itemName}`);
        } else {
          console.log(`✨ Custom item (no stock update): ${item.itemName}`);
        }
      }
    } else if (status === 'rejected') {
      updateData.orderStatus = 'cancelled';
    }
    
    const updatedInvoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    )
    .populate('customer', 'name phone city address')
    .populate('createdBy', 'name email')
    .populate('items.item', 'name unit');
    
    console.log(`✅ Invoice ${status}: ${invoice.invoiceNumber}`);
    res.json({ 
      message: `Invoice ${status} successfully`, 
      invoice: updatedInvoice 
    });
  } catch (error) {
    console.error('Error updating invoice status:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// ✅ UPDATE ORDER STATUS (Manager - for tracking)
router.put('/:id/order-status', auth, async (req, res) => {
  try {
    const { orderStatus, trackingId, courierName, trackingInfo } = req.body;
    
    const validStatuses = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'];
    if (!validStatuses.includes(orderStatus)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }
    
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    if (invoice.status !== 'approved') {
      return res.status(400).json({ message: 'Invoice must be approved first' });
    }
    
    const updateData = { orderStatus };
    if (trackingId) updateData.trackingId = trackingId;
    if (courierName) updateData.courierName = courierName;
    if (trackingInfo) updateData.trackingInfo = trackingInfo;
    
    const updatedInvoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('customer createdBy');
    
    console.log(`✅ Order status updated to: ${orderStatus}`);
    res.json({ message: 'Order status updated', invoice: updatedInvoice });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

// Get single invoice details
router.get('/:id', auth, async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('customer', 'name phone city address')
      .populate('createdBy', 'name email')
      .populate('approvedBy', 'name email')
      .populate('items.item', 'name unit');
    
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }
    
    res.json(invoice);
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ message: 'Error', error: error.message });
  }
});

module.exports = router;