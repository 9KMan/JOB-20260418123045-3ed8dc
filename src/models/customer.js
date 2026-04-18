const db = require('../database');

class Customer {
  static findByPhone(phone) {
    return db.prepare('SELECT * FROM customers WHERE phone_number = ?').get(phone);
  }

  static findById(id) {
    return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  }

  static getAll() {
    return db.prepare(`
      SELECT c.*,
             COUNT(v.id) as total_visits,
             SUM(CASE WHEN v.is_reward = 1 THEN 1 ELSE 0 END) as reward_visits
      FROM customers c
      LEFT JOIN visits v ON c.id = v.customer_id
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `).all();
  }

  static create(phone, name = null) {
    try {
      const stmt = db.prepare('INSERT INTO customers (phone_number, name) VALUES (?, ?)');
      const result = stmt.run(phone, name);
      return { id: result.lastInsertRowid, phone_number: phone, name };
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return this.findByPhone(phone);
      }
      throw error;
    }
  }

  static update(id, data) {
    const { name } = data;
    db.prepare('UPDATE customers SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(name, id);
    return this.findById(id);
  }

  static getStats(phone) {
    const customer = this.findByPhone(phone);
    if (!customer) return null;

    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_visits,
        SUM(CASE WHEN is_reward = 1 THEN 1 ELSE 0 END) as reward_visits,
        SUM(CASE WHEN is_reward = 0 THEN 1 ELSE 0 END) as paid_visits
      FROM visits
      WHERE customer_id = ?
    `).get(customer.id);

    const config = db.prepare(`
      SELECT visits_per_reward FROM loyalty_config WHERE location_id = 1
    `).get();

    const visitsUntilReward = config.visits_per_reward - (stats.total_visits % config.visits_per_reward);

    return {
      customer,
      stats: {
        ...stats,
        visits_until_reward: visitsUntilReward,
        visits_per_reward: config.visits_per_reward
      }
    };
  }
}

module.exports = Customer;
