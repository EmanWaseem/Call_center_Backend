const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, default: '' },
  stock: { type: Number, required: true, default: 0 },
  unit: { 
    type: String, 
    required: true, 
    enum: ['kg', 'gram', 'piece', 'box', 'packet'],
    default: 'kg'
  },
  basePrice: { type: Number, required: true },
  packagingCost: { type: Number, default: 0 },
  sellingPrice: { type: Number, default: 0 },
  description: { type: String, default: '' },
  imageUrl: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Item', itemSchema);