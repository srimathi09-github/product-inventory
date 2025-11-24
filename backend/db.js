// db.js
const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(path.join(__dirname, 'data.db'));

// products table
db.exec(`
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  unit TEXT,
  category TEXT,
  brand TEXT,
  stock INTEGER DEFAULT 0,
  status TEXT,
  image TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// inventory logs
db.exec(`
CREATE TABLE IF NOT EXISTS inventory_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  productId INTEGER NOT NULL,
  oldStock INTEGER,
  newStock INTEGER,
  changedBy TEXT,
  timestamp TEXT DEFAULT (datetime('now')),
  FOREIGN KEY(productId) REFERENCES products(id)
);
`);

module.exports = db;
