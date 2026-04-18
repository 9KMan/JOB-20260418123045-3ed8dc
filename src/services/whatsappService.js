/**
 * WhatsApp Business API Service
 *
 * This service handles integration with WhatsApp Business API
 * for sending notifications and processing incoming messages.
 */

class WhatsAppService {
  constructor() {
    this.apiUrl = process.env.WHATSAPP_BUSINESS_API_URL || 'https://graph.facebook.com/v18.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  }

  /**
   * Send a WhatsApp message
   * @param {string} to - Recipient phone number (with country code)
   * @param {string} message - Message text
   * @returns {Promise<object>} - API response
   */
  async sendMessage(to, message) {
    if (!this.accessToken || !this.phoneNumberId) {
      console.warn('WhatsApp API not configured - message not sent');
      return { success: false, reason: 'API not configured' };
    }

    try {
      const response = await fetch(`${this.apiUrl}/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: to,
          type: 'text',
          text: { body: message }
        })
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('WhatsApp API error:', data);
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      console.error('WhatsApp send error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send loyalty reward notification
   * @param {string} phone - Customer phone
   * @param {object} rewardInfo - Reward details
   */
  async sendRewardNotification(phone, rewardInfo) {
    const message = `🎉 Congratulations! You've earned a FREE car wash!

Your loyalty has paid off! Present this message to claim your free wash.

Thank you for choosing our car wash!`;

    return this.sendMessage(phone, message);
  }

  /**
   * Send visit confirmation
   * @param {string} phone - Customer phone
   * @param {object} visitInfo - Visit details
   */
  async sendVisitConfirmation(phone, visitInfo) {
    const { visitCount, visitsUntilReward } = visitInfo;

    let message = `✅ Visit recorded!

Total visits: ${visitCount}
`;

    if (visitsUntilReward > 0) {
      message += `Just ${visitsUntilReward} more visit${visitsUntilReward > 1 ? 's' : ''} until your next FREE wash!`;
    }

    return this.sendMessage(phone, message);
  }

  /**
   * Process incoming webhook payload
   * @param {object} payload - Webhook payload from WhatsApp
   */
  processWebhook(payload) {
    if (!payload.entry || !payload.entry[0]?.changes) {
      return null;
    }

    const change = payload.entry[0].changes[0];
    if (change.value?.messages) {
      const message = change.value.messages[0];
      return {
        from: message.from,
        type: message.type,
        text: message.text?.body,
        timestamp: message.timestamp
      };
    }

    return null;
  }
}

module.exports = new WhatsAppService();
