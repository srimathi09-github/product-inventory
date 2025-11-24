// routes/products.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');
const db = require('../db');
const { body, validationResult } = require('express-validator');

// multer config - store uploads in backend/uploads
const upload = multer({ dest: path.join(__dirname, '..', 'uploads') });

// helper to fetch all
function getAllProducts() {
  return db.prepare('SELECT * FROM products ORDER BY id DESC').all();
}

// GET /api/products
router.get('/', (req, res) => {
  const products = getAllProducts();
  res.json(products);
});

// GET /api/products/search?name=...
router.get('/search', (req, res) => {
  const q = (req.query.name || '').trim();
  if (!q) return res.json(getAllProducts());
  const stmt = db.prepare(`SELECT * FROM products WHERE lower(name) LIKE ? ORDER BY id DESC`);
  const rows = stmt.all(`%${q.toLowerCase()}%`);
  res.json(rows);
});

// GET /api/products/:id/history
router.get('/:id/history', (req, res) => {
  const productId = parseInt(req.params.id, 10);
  const rows = db.prepare('SELECT * FROM inventory_logs WHERE productId = ? ORDER BY timestamp DESC').all(productId);
  res.json(rows);
});

// PUT /api/products/:id
router.put('/:id',
  body('name').notEmpty().withMessage('name required'),
  body('stock').isInt({ min: 0 }).withMessage('stock must be >= 0'),
  (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

      const { name, unit, category, brand, stock, status, image, changedBy } = req.body;

      // unique name check (except itself)
      const existing = db.prepare('SELECT id FROM products WHERE lower(name)=? AND id != ?').get(name.toLowerCase(), id);
      if (existing) return res.status(409).json({ error: 'Product name already exists' });

      const old = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      if (!old) return res.status(404).json({ error: 'Product not found' });

      const stmt = db.prepare(`UPDATE products SET name=?, unit=?, category=?, brand=?, stock=?, status=?, image=? WHERE id = ?`);
      stmt.run(name, unit, category, brand, stock, status, image, id);

      if (old.stock !== stock) {
        db.prepare(`INSERT INTO inventory_logs (productId, oldStock, newStock, changedBy) VALUES (?,?,?,?)`)
          .run(id, old.stock, stock, changedBy || 'admin');
      }

      const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      res.json(updated);
    } catch (err) { next(err); }
  });

// POST /api/products/import
router.post('/import', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'CSV file required' });
    const filePath = req.file.path;
    const parser = fs.createReadStream(filePath).pipe(parse({ columns: true, trim: true }));

    const added = [];
    const skipped = [];
    const duplicates = [];

    for await (const record of parser) {
      const name = (record.name || '').trim();
      if (!name) { skipped.push(record); continue; }
      const stock = Number(record.stock || 0);

      const existing = db.prepare('SELECT id FROM products WHERE lower(name)=?').get(name.toLowerCase());
      if (existing) {
        duplicates.push({ name, existingId: existing.id });
        continue;
      }

      const stmt = db.prepare(`INSERT INTO products (name, unit, category, brand, stock, status, image) 
        VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      const info = stmt.run(name, record.unit || '', record.category || '', record.brand || '', stock, record.status || (stock>0 ? 'In Stock' : 'Out of Stock'), record.image || '');
      added.push({ name, id: info.lastInsertRowid });
    }

    fs.unlinkSync(filePath);

    res.json({ added: added.length, skipped: skipped.length, duplicates });
  } catch (err) { next(err); }
});

// GET /api/products/export -> CSV
router.get('/export', (req, res) => {
  const rows = getAllProducts();
  const header = ['id','name','unit','category','brand','stock','status','image','created_at'];
  const csv = [header.join(',')]
    .concat(rows.map(r => header.map(h => {
      const v = r[h] === null || r[h] === undefined ? '' : String(r[h]).replace(/"/g, '""');
      return `"${v}"`;
    }).join(',')))
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="products_export.csv"');
  res.send(csv);
});

// DELETE /api/products/:id
router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const stmt = db.prepare('DELETE FROM products WHERE id = ?');
  const info = stmt.run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ deleted: id });
});

module.exports = router;
