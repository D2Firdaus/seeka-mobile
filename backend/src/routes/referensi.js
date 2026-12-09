import { Router } from 'express';
import { pool } from '../db.js';

function createRefRouter(table, label) {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const [rows] = await pool.query(
        `SELECT id, name, created_at, updated_at, deleted_at FROM ${table} ORDER BY id ASC`,
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      if (!name) return res.status(400).json({ message: 'Nama tidak boleh kosong.' });
      if (name.toLowerCase() === 'semua') {
        return res.status(400).json({ message: 'Nama "Semua" dilarang dipakai.' });
      }

      const [dup] = await pool.query(
        `SELECT id FROM ${table} WHERE LOWER(name) = LOWER(?) LIMIT 1`,
        [name],
      );
      if (dup.length > 0) {
        return res.status(409).json({ message: `${label} "${name}" sudah ada.` });
      }

      const [result] = await pool.query(`INSERT INTO ${table} (name) VALUES (?)`, [name]);
      const [rows] = await pool.query(
        `SELECT id, name, created_at, updated_at, deleted_at FROM ${table} WHERE id = ?`,
        [result.insertId],
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { name, aktif } = req.body ?? {};

      if (typeof name === 'string') {
        const clean = name.trim();
        if (!clean) return res.status(400).json({ message: 'Nama tidak boleh kosong.' });
        if (clean.toLowerCase() === 'semua') {
          return res.status(400).json({ message: 'Nama "Semua" dilarang dipakai.' });
        }
        const [dup] = await pool.query(
          `SELECT id FROM ${table} WHERE id <> ? AND LOWER(name) = LOWER(?) LIMIT 1`,
          [id, clean],
        );
        if (dup.length > 0) {
          return res.status(409).json({ message: `${label} "${clean}" sudah ada.` });
        }
        await pool.query(`UPDATE ${table} SET name = ? WHERE id = ?`, [clean, id]);
      }

      if (typeof aktif === 'boolean') {
        await pool.query(
          `UPDATE ${table} SET deleted_at = ${aktif ? 'NULL' : 'CURRENT_TIMESTAMP(3)'} WHERE id = ?`,
          [id],
        );
      }

      const [rows] = await pool.query(
        `SELECT id, name, created_at, updated_at, deleted_at FROM ${table} WHERE id = ?`,
        [id],
      );
      if (rows.length === 0) {
        return res.status(404).json({ message: `${label} tidak ditemukan.` });
      }
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export const categoriesRouter = createRefRouter('categories', 'Kategori');
export const locationsRouter = createRefRouter('locations', 'Lokasi');
