import cors from 'cors';
import express from 'express';
import { pool } from './db.js';
import { authRouter } from './routes/auth.js';
import { itemsRouter } from './routes/items.js';
import { categoriesRouter, locationsRouter } from './routes/referensi.js';

const app = express();
const port = Number(process.env.PORT || process.env.API_PORT || 3000);

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'seeka-api' });
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: process.env.DB_NAME || 'seeka' });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

app.use('/api', authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/locations', locationsRouter);
app.use('/api/items', itemsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`SEEKA API berjalan di port ${port} (/api)`);
});
