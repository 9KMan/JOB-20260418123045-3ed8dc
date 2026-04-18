const express = require('express');
const router = express.Router();
const Customer = require('../models/customer');

// Get all customers
router.get('/', (req, res) => {
  try {
    const customers = Customer.getAll();
    res.json({ success: true, data: customers });
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get customer by phone
router.get('/:phone', (req, res) => {
  try {
    const customer = Customer.findByPhone(req.params.phone);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }
    const stats = Customer.getStats(req.params.phone);
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Register new customer
router.post('/', (req, res) => {
  try {
    const { phone_number, name } = req.body;

    if (!phone_number) {
      return res.status(400).json({ success: false, error: 'Phone number is required' });
    }

    // Normalize phone number
    const normalizedPhone = phone_number.replace(/[^0-9+]/g, '');

    const customer = Customer.create(normalizedPhone, name || null);
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update customer
router.put('/:phone', (req, res) => {
  try {
    const customer = Customer.findByPhone(req.params.phone);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const updated = Customer.update(customer.id, req.body);
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
