import { Router } from 'express';
import { pool } from '../db.js';

export const itemsRouter = Router();

function toMysqlDateTime(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 23).replace('T', ' ');
}

itemsRouter.get('/', async (_req, res, next) => {
  try {
    const [items] = await pool.query(
      'SELECT id, user_id, category_id, location_id, type, title, description, date_event, status, nomor_wa, created_at, updated_at, deleted_at FROM items WHERE deleted_at IS NULL ORDER BY created_at DESC',
    );
    const [images] = await pool.query(
      'SELECT id, item_id, path, created_at, updated_at, deleted_at FROM item_images WHERE deleted_at IS NULL ORDER BY id ASC',
    );
    res.json({ items, images });
  } catch (err) {
    next(err);
  }
});

itemsRouter.post('/', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body ?? {};
    const paths = Array.isArray(b.foto_paths) ? b.foto_paths : [];

    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO items (id, user_id, category_id, location_id, type, title, description, date_event, status, nomor_wa)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(b.id),
        Number(b.user_id),
        Number(b.category_id),
        Number(b.location_id),
        String(b.type || 'kehilangan'),
        String(b.title || ''),
        String(b.description || ''),
        toMysqlDateTime(b.date_event),
        String(b.status || 'aktif'),
        String(b.nomor_wa || ''),
      ],
    );

    for (const p of paths) {
      await conn.query('INSERT INTO item_images (item_id, path) VALUES (?, ?)', [
        String(b.id),
        String(p),
      ]);
    }
    await conn.commit();
    res.status(201).json({ ok: true });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

itemsRouter.put('/:id', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = String(req.params.id);
    const b = req.body ?? {};
    const paths = Array.isArray(b.foto_paths) ? b.foto_paths : [];

    await conn.beginTransaction();
    await conn.query(
      `UPDATE items
       SET category_id = ?, location_id = ?, type = ?, title = ?, description = ?,
           date_event = ?, status = ?, nomor_wa = ?
       WHERE id = ?`,
      [
        Number(b.category_id),
        Number(b.location_id),
        String(b.type || 'kehilangan'),
        String(b.title || ''),
        String(b.description || ''),
        toMysqlDateTime(b.date_event),
        String(b.status || 'aktif'),
        String(b.nomor_wa || ''),
        id,
      ],
    );

    await conn.query('DELETE FROM item_images WHERE item_id = ?', [id]);
    for (const p of paths) {
      await conn.query('INSERT INTO item_images (item_id, path) VALUES (?, ?)', [
        id,
        String(p),
      ]);
    }
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

itemsRouter.patch('/:id/status', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const status = String(req.body?.status || 'aktif');
    await pool.query('UPDATE items SET status = ? WHERE id = ?', [status, id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

itemsRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await pool.query('DELETE FROM items WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
