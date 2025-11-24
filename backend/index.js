// index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const productsRouter = require('./routes/products');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

// ensure uploads folder exists
const upl = path.join(__dirname, 'uploads');
if (!fs.existsSync(upl)) fs.mkdirSync(upl, { recursive: true });

app.use('/api/products', productsRouter);

// error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend listening on ${PORT}`));
