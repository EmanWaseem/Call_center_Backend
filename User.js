const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  // Add this field to your existing User schema:


  role: { 
    type: String, 
    enum: ['admin', 'agent', 'sales', 'manager' , 'delivery_agent'],
    default: 'agent' 
    // Add this field to your existing User schema:


  },
  // Add this field to your existing User schema:


  isActive: { type: Boolean, default: true },
  // 🆕 NEW FIELDS
  phoneUnlockPassword: {
    type: String,
    default: null // Admin will set this
  },
  
  // 🆕 COMMISSION FIELD - NEW
  totalCommission: { type: Number, default: 0 }
  
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);