const mongoose = require('mongoose');

const callSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  callType: { 
    type: String, 
    enum: ['outgoing', 'incoming', 'initial', 'confirmation', 'follow_up'], 
    default: 'outgoing' 
  },
  
  duration: { type: Number, default: 0 },
  
  status: { 
    type: String, 
    enum: ['completed', 'missed', 'busy', 'no_answer'],
    default: 'completed'
  },
  
  notes: String,
  
  customerResponse: {
    type: String,
    enum: ['interested', 'not_interested', 'callback', 'wrong_number'],
  },
  
  orderConfirmed: { type: Boolean, default: false },
  
  orderDetails: [{
    product: String,
    quantity: Number,
    price: Number
  }],
  
  nextAction: {
    type: String,
    enum: ['callback', 'confirmation_call', 'create_order', 'closed'],
    default: 'callback'
  },
  
  forwardedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  callDate: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Call', callSchema);