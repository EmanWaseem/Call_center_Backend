const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  invoiceDate: { type: Date, default: Date.now },
  dueDate: Date,
  
  // 🆕 NEW FIELD - Broker Name
  brokerName: String,
  
  items: [{
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' }, // Can be null for custom items
    itemName: { type: String, required: true }, // Always required
    quantity: { type: Number, required: true },
    grossWeight: Number,
    netWeight: Number,
    packagingCost: { type: Number, default: 0 },
    sellingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true }
  }],
  
  // 🆕 NEW FIELDS - Invoice Summary
  subtotal: { type: Number, default: 0 },
  labourCost: { type: Number, default: 0 },
  billingCost: { type: Number, default: 0 },
  grandTotal: { type: Number, required: true },
  paidAmount: { type: Number, default: 0 },
  remainingAmount: { type: Number, default: 0 },
  items: [{
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item' }, // Can be null for custom items
    itemName: { type: String, required: true }, // Always required
    quantity: { type: Number, required: true },
    grossWeight: Number,
    netWeight: Number,
    packagingCost: { type: Number, default: 0 },
    sellingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true }
  }],
  
  grandTotal: { type: Number, required: true },
  
  // Invoice Status (pending → approved → rejected)
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  
  // Order Status (pending → confirmed → processing → dispatched → delivered)
  orderStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled'],
    default: 'pending'
  },
  
  // Manager Approval
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  managerNotes: String,
  
  // Tracking Info
  trackingId: String,
  courierName: String,
  trackingInfo: String,
  
  // 🆕 COMMISSION FIELDS - NEW
  agentCommission: { type: Number, default: 0 },
  commissionCalculated: { type: Boolean, default: false },
  commissionDate: Date,
  
  notes: String
  
}, { timestamps: true });

// Auto-generate invoice number
invoiceSchema.pre('save', function(next) {
  if (!this.invoiceNumber) {
    const date = new Date();
    const timestamp = Date.now();
    this.invoiceNumber = `INV-${date.getFullYear()}${(date.getMonth()+1).toString().padStart(2,'0')}${date.getDate().toString().padStart(2,'0')}-${timestamp.toString().slice(-4)}`;
  }
  next();
});

module.exports = mongoose.model('Invoice', invoiceSchema);