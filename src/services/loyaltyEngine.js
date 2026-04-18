const db = require('../database');

class LoyaltyEngine {
  static getConfig(locationId = 1) {
    return db.prepare('SELECT * FROM loyalty_config WHERE location_id = ?').get(locationId);
  }

  static updateConfig(locationId, visitsPerReward, rewardValue) {
    const stmt = db.prepare(`
      UPDATE loyalty_config
      SET visits_per_reward = ?, reward_value = ?
      WHERE location_id = ?
    `);
    stmt.run(visitsPerReward, rewardValue, locationId);
    return this.getConfig(locationId);
  }

  static calculateRewardStatus(customerId, locationId = 1) {
    const config = this.getConfig(locationId);

    const visits = db.prepare(`
      SELECT COUNT(*) as count
      FROM visits
      WHERE customer_id = ? AND location_id = ? AND is_reward = 0
    `).get(customerId, locationId);

    const totalVisits = visits.count;
    const currentTier = Math.floor(totalVisits / config.visits_per_reward);
    const visitsInCurrentTier = totalVisits % config.visits_per_reward;
    const visitsUntilReward = config.visits_per_reward - visitsInCurrentTier;

    // Check for unclaimed rewards
    const unclaimedRewards = db.prepare(`
      SELECT COUNT(*) as count
      FROM rewards
      WHERE customer_id = ? AND redeemed = 0
    `).get(customerId);

    return {
      total_visits: totalVisits,
      current_tier: currentTier,
      visits_in_current_tier: visitsInCurrentTier,
      visits_until_reward: visitsUntilReward,
      visits_per_reward: config.visits_per_reward,
      reward_value: config.reward_value,
      unclaimed_rewards: unclaimedRewards.count,
      is_eligible: visitsUntilReward === 0
    };
  }

  static recordVisit(customerId, locationId = 1, isReward = false) {
    const visit = db.prepare(`
      INSERT INTO visits (customer_id, location_id, is_reward)
      VALUES (?, ?, ?)
    `).run(customerId, locationId, isReward ? 1 : 0);

    // Check if this visit qualifies for a reward
    const rewardStatus = this.calculateRewardStatus(customerId, locationId);

    if (!isReward && rewardStatus.visits_until_reward === 1) {
      // This visit completed a reward cycle - create unclaimed reward
      db.prepare(`
        INSERT INTO rewards (customer_id, visit_id)
        VALUES (?, ?)
      `).run(customerId, visit.lastInsertRowid);

      return {
        visit_id: visit.lastInsertRowid,
        earned_reward: true,
        message: `Congratulations! You've earned a free wash!`
      };
    }

    return {
      visit_id: visit.lastInsertRowid,
      earned_reward: false,
      visits_until_reward: rewardStatus.visits_until_reward
    };
  }

  static redeemReward(customerId, visitId = null) {
    const unredeemedReward = db.prepare(`
      SELECT * FROM rewards
      WHERE customer_id = ? AND redeemed = 0
      ORDER BY id ASC
      LIMIT 1
    `).get(customerId);

    if (!unredeemedReward) {
      return { success: false, message: 'No unredeemed rewards available' };
    }

    db.prepare(`
      UPDATE rewards
      SET redeemed = 1, redeemed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(unredeemedReward.id);

    return {
      success: true,
      reward_id: unredeemedReward.id,
      message: 'Reward redeemed successfully!'
    };
  }
}

module.exports = LoyaltyEngine;
