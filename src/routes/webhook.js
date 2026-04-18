const express = require('express');
const router = express.Router();
const whatsappService = require('../services/whatsappService');
const Customer = require('../models/customer');

// Webhook verification for WhatsApp
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || 'my_verify_token';

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('Webhook verified successfully');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// Receive webhook events from WhatsApp
router.post('/webhook', (req, res) => {
  try {
    const payload = req.body;
    const message = whatsappService.processWebhook(payload);

    if (message) {
      console.log('Received WhatsApp message:', message);

      // Auto-reply to incoming messages
      if (message.type === 'text') {
        const phone = message.from;

        // Check if customer exists
        let customer = Customer.findByPhone(phone);

        if (!customer) {
          // Register new customer
          customer = Customer.create(phone);
        }

        // Send welcome message
        const welcomeMessage = `Welcome to Car Wash Loyalty CRM!

Your phone number has been registered.

To record a visit, reply with:
- "VISIT" - Record a wash visit
- "STATUS" - Check your loyalty status
- "REWARDS" - View your rewards`;

        whatsappService.sendMessage(phone, welcomeMessage);

        // Process commands
        const command = message.text.toUpperCase().trim();

        if (command === 'VISIT') {
          const LoyaltyEngine = require('../services/loyaltyEngine');
          const result = LoyaltyEngine.recordVisit(customer.id);

          const stats = Customer.getStats(phone);

          whatsappService.sendMessage(phone,
            `✅ Visit recorded!\n\nTotal visits: ${stats.stats.total_visits}\nVisits until reward: ${stats.stats.visits_until_reward}`
          );
        } else if (command === 'STATUS') {
          const stats = Customer.getStats(phone);
          whatsappService.sendMessage(phone,
            `📊 Your Status:\n\nTotal visits: ${stats.stats.total_visits}\nVisits until FREE wash: ${stats.stats.visits_until_reward}`
          );
        } else if (command === 'REWARDS') {
          const LoyaltyEngine = require('../services/loyaltyEngine');
          const status = LoyaltyEngine.calculateRewardStatus(customer.id);
          whatsappService.sendMessage(phone,
            `🎁 Rewards:\n\nUnclaimed rewards: ${status.unclaimed_rewards}\nCurrent tier: ${status.current_tier}`
          );
        }
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error('Webhook error:', error);
    res.sendStatus(500);
  }
});

module.exports = router;
