const express = require('express');
const router = express.Router();
const db = require('../database');
const Customer = require('../models/customer');
const LoyaltyEngine = require('../services/loyaltyEngine');
const whatsappService = require('../services/whatsappService');

// Record a new visit
router.post('/', async (req, res) => {
  try {
    const { phone_number, location_id = 1, is_reward = false, send_notification = true } = req.body;

    if (!phone_number) {
      return res.status(400).json({ success: false, error: 'Phone number is required' });
    }

    // Find or create customer
    let customer = Customer.findByPhone(phone_number);
    if (!customer) {
      customer = Customer.create(phone_number);
    }

    // Record the visit
    const result = LoyaltyEngine.recordVisit(customer.id, location_id, is_reward);

    // Get updated stats
    const stats = Customer.getStats(phone_number);

    // Send WhatsApp notification if enabled
    if (send_notification && !is_reward) {
      await whatsappService.sendVisitConfirmation(phone_number, {
        visitCount: stats.stats.total_visits,
        visitsUntilReward: stats.stats.visits_until_reward
      });

      if (result.earned_reward) {
        await whatsappService.sendRewardNotification(phone_number, result);
      }
    }

    res.status(201).json({
      success: true,
      data: {
        visit_id: result.visit_id,
        customer,
        stats: stats.stats,
        earned_reward: result.earned_reward,
        message: result.message
      }
    });
  } catch (error) {
    console.error('Error recording visit:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get visit history for a customer
router.get('/:phone', (req, res) => {
  try {
    const customer = Customer.findByPhone(req.params.phone);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const visits = db.prepare(`
      SELECT v.*, l.name as location_name
      FROM visits v
      LEFT JOIN locations l ON v.location_id = l.id
      WHERE v.customer_id = ?
      ORDER BY v.visit_date DESC
    `).all(customer.id);

    res.json({ success: true, data: visits });
  } catch (error) {
    console.error('Error fetching visits:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
