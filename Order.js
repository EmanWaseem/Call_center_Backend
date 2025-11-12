const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Customer', 
    required: true 
  },
  
  // Order Details
  orderNumber: { type: String, unique: true },
  products: [{
    name: String,
    quantity: Number,
    price: Number
  }],
  totalAmount: { type: Number, default: 0 },
  
  // Order Status
  status: {
    type: String,
    enum: ['processing', 'confirmed', 'dispatched', 'delivered', 'cancelled'],
    default: 'processing'
  },
  
  // Tracking
  confirmedAt: Date,
  dispatchedAt: Date,
  deliveredAt: Date,
  
  // Additional Info
  trackingNumber: String,
  courierName: String,
  notes: String,
  
  // Call Records
  initialCall: { type: mongoose.Schema.Types.ObjectId, ref: 'Call' },
  confirmationCall: { type: mongoose.Schema.Types.ObjectId, ref: 'Call' },
  
  // Team
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
}, { timestamps: true });

// Order number auto-generate
orderSchema.pre('save', function(next) {
  if (!this.orderNumber) {
    this.orderNumber = 'ORD-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);