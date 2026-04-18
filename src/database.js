const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || './data/crm.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone_number TEXT UNIQUE NOT NULL,
    name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    location_id INTEGER,
    visit_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_reward BOOLEAN DEFAULT 0,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (location_id) REFERENCES locations(id)
  );

  CREATE TABLE IF NOT EXISTS loyalty_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_id INTEGER,
    visits_per_reward INTEGER DEFAULT 10,
    reward_value INTEGER DEFAULT 1,
    FOREIGN KEY (location_id) REFERENCES locations(id)
  );

  CREATE TABLE IF NOT EXISTS rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    visit_id INTEGER,
    redeemed BOOLEAN DEFAULT 0,
    redeemed_at DATETIME,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (visit_id) REFERENCES visits(id)
  );

  CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone_number);
  CREATE INDEX IF NOT EXISTS idx_visits_customer ON visits(customer_id);
`);

// Initialize default location if none exists
const locationCount = db.prepare('SELECT COUNT(*) as count FROM locations').get();
if (locationCount.count === 0) {
  db.prepare('INSERT INTO locations (name, address) VALUES (?, ?)').run('Main Branch', 'Saudi Arabia');
  db.prepare('INSERT INTO loyalty_config (location_id, visits_per_reward) VALUES (1, 10)').run();
}

module.exports = db;
