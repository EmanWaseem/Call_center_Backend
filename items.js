const express = require('express');
const router = express.Router();
const Item = require('../models/Item');
const auth = require('../middleware/auth');

// Get all items
router.get('/', auth, async (req, res) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new item (Admin only)
router.post('/', auth, async (req, res) => {
  try {
    const { 
      name, 
      category, 
      stock, 
      unit, 
      basePrice, 
      packagingCost, 
      sellingPrice, 
      description, 
      imageUrl 
    } = req.body;

    if (!name || !stock || !unit || !basePrice) {
      return res.status(400).json({ 
        message: 'Name, stock, unit, and base price are required' 
      });
    }

    const item = new Item({
      name,
      category: category || '',
      stock: parseFloat(stock),
      unit,
      basePrice: parseFloat(basePrice),
      packagingCost: parseFloat(packagingCost) || 0,
      sellingPrice: parseFloat(sellingPrice) || 0,
      description: description || '',
      imageUrl: imageUrl || ''
    });

    await item.save();
    
    console.log('✅ Item added to Order Book:', item.name);
    res.status(201).json({ message: 'Item added successfully', item });
  } catch (error) {
    console.error('❌ Error adding item:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update item (Admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    const { 
      name, 
      category, 
      stock, 
      unit, 
      basePrice, 
      packagingCost, 
      sellingPrice, 
      description, 
      imageUrl 
    } = req.body;

    const item = await Item.findByIdAndUpdate(
      req.params.id,
      {
        name,
        category,
        stock: parseFloat(stock),
        unit,
        basePrice: parseFloat(basePrice),
        packagingCost: parseFloat(packagingCost) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        description,
        imageUrl
      },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    console.log('✅ Item updated:', item.name);
    res.json({ message: 'Item updated successfully', item });
  } catch (error) {
    console.error('❌ Error updating item:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete item (Admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    console.log('✅ Item deleted:', item.name);
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting item:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;



