const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  maskedPhone: { type: String },
  address: String,
  city: String,
  notes: String,
  
  // Customer Portal Access
  customerPassword: { type: String }, // Customer ka password
  
  // 🆕 NEW FIELD - Top selling items
  topItems: {
    type: [String],
    default: []
  },

  // Call Status
  status: { 
    type: String, 
    enum: ['pending', 'called_once', 'interested', 'confirmed', 'not_interested'],
    default: 'pending'
  },
  
  // Order Status
  orderStatus: {
    type: String,
    enum: ['no_order', 'processing', 'confirmed', 'dispatched', 'delivered'],
    default: 'no_order'
  },
 
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Phone number ko mask karne ka function
customerSchema.pre('save', function(next) {
  if (this.phone && !this.maskedPhone) {
    const phone = this.phone;
    this.maskedPhone = phone.substring(0, 4) + '***' + phone.substring(phone.length - 4);
  }
  next();
});

module.exports = mongoose.model('Customer', customerSchema);