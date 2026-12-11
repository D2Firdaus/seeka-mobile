import { Router } from 'express';
import { pool } from '../db.js';

export const authRouter = Router();

// Daftar semua user (termasuk soft-deleted untuk resolusi nama pelapor, tanpa password).
authRouter.get('/users', async (_req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, CASE WHEN password <> '' THEN '__has_password__' ELSE '' END AS password, role, created_at, updated_at, deleted_at FROM users ORDER BY id ASC",
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!name || !email) {
      return res.status(400).json({ message: 'Nama dan email wajib diisi.' });
    }
    if (email === 'admin@gmail.com') {
      return res.status(400).json({ message: 'Email tersebut tidak bisa didaftarkan.' });
    }

    const [existing] = await pool.query(
      'SELECT id FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
      [email],
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email sudah terdaftar. Gunakan email lain.' });
    }

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, password, 'user'],
    );
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at, updated_at, deleted_at FROM users WHERE id = ?',
      [result.insertId],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const [rows] = await pool.query(
      'SELECT id, name, email, password, role, created_at, updated_at, deleted_at FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
      [email],
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Email belum terdaftar. Daftar dulu yuk.' });
    }
    const user = rows[0];
    if (user.password && user.password !== password) {
      return res.status(401).json({ message: 'Kata sandi salah. Coba lagi.' });
    }

    const { password: _pwd, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/google', async (req, res, next) => {
  try {
    const idToken = String(req.body?.id_token ?? '').trim();
    let email = String(req.body?.email ?? '').trim().toLowerCase();
    let name = String(req.body?.name ?? '').trim();

    if (idToken) {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      );
      if (!verifyRes.ok) {
        return res.status(401).json({ message: 'Token Google tidak valid.' });
      }
      const payload = await verifyRes.json();
      const expectedAud = process.env.GOOGLE_SERVER_CLIENT_ID;
      if (expectedAud && payload.aud !== expectedAud) {
        return res.status(401).json({ message: 'Client ID Google tidak cocok.' });
      }
      email = String(payload.email ?? email).trim().toLowerCase();
      name = String(payload.name ?? name).trim();
    }

    if (!email) {
      return res.status(400).json({ message: 'Email Google tidak ditemukan.' });
    }
    if (!name) name = email.split('@')[0];

    const [existing] = await pool.query(
      'SELECT id, name, email, role, created_at, updated_at, deleted_at FROM users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
      [email],
    );
    if (existing.length > 0) {
      return res.json(existing[0]);
    }

    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, '', 'user'],
    );
    const [rows] = await pool.query(
      'SELECT id, name, email, role, created_at, updated_at, deleted_at FROM users WHERE id = ?',
      [result.insertId],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/change-password', async (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id ?? 0);
    const currentPassword = String(req.body?.current_password ?? '');
    const newPassword = String(req.body?.new_password ?? '');

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Kata sandi baru minimal 8 karakter.' });
    }

    const [rows] = await pool.query(
      'SELECT id, password FROM users WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [userId],
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Sesi berakhir. Silakan login ulang.' });
    }
    if (rows[0].password && rows[0].password !== currentPassword) {
      return res.status(401).json({ message: 'Kata sandi saat ini salah.' });
    }

    await pool.query('UPDATE users SET password = ? WHERE id = ?', [newPassword, userId]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      'SELECT id, role, deleted_at FROM users WHERE id = ? LIMIT 1',
      [id],
    );
    if (rows.length === 0 || rows[0].deleted_at !== null) {
      return res.status(404).json({ message: 'Akun tidak ditemukan.' });
    }
    if (rows[0].role === 'admin') {
      return res.status(403).json({ message: 'Akun admin tidak bisa dihapus.' });
    }

    await pool.query('UPDATE users SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
