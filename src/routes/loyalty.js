const express = require('express');
const router = express.Router();
const Customer = require('../models/customer');
const LoyaltyEngine = require('../services/loyaltyEngine');

// Get loyalty status for a customer
router.get('/:phone', (req, res) => {
  try {
    const customer = Customer.findByPhone(req.params.phone);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const loyaltyStatus = LoyaltyEngine.calculateRewardStatus(customer.id);
    res.json({
      success: true,
      data: {
        customer,
        loyalty: loyaltyStatus
      }
    });
  } catch (error) {
    console.error('Error fetching loyalty status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Redeem a reward
router.post('/redeem', async (req, res) => {
  try {
    const { phone_number, visit_id } = req.body;

    if (!phone_number) {
      return res.status(400).json({ success: false, error: 'Phone number is required' });
    }

    const customer = Customer.findByPhone(phone_number);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const result = LoyaltyEngine.redeemReward(customer.id, visit_id || null);

    if (!result.success) {
      return res.status(400).json({ success: false, error: result.message });
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error redeeming reward:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update loyalty configuration
router.put('/config/:locationId', (req, res) => {
  try {
    const { locationId } = req.params;
    const { visits_per_reward, reward_value } = req.body;

    if (!visits_per_reward || !reward_value) {
      return res.status(400).json({
        success: false,
        error: 'visits_per_reward and reward_value are required'
      });
    }

    const config = LoyaltyEngine.updateConfig(locationId, visits_per_reward, reward_value);
    res.json({ success: true, data: config });
  } catch (error) {
    console.error('Error updating config:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
