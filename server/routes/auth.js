import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72)
});
const registerSchema = credentialsSchema.extend({
  fullName: z.string().trim().min(2).max(100)
});

function setSession(res, userId) {
  const sessionId = randomUUID();
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
    sessionId, userId, expiresAt
  );
  const token = jwt.sign({ jti: sessionId }, process.env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: '7d'
  });
  res.cookie('ewallet_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Confira os dados informados.', errors: parsed.error.flatten().fieldErrors });
    }

    const { fullName, email, password } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);
    const createAccount = db.transaction(() => {
      const result = db.prepare(
        'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)'
      ).run(fullName, email.toLowerCase(), passwordHash);
      const userId = Number(result.lastInsertRowid);
      db.prepare('INSERT INTO wallets (user_id) VALUES (?)').run(userId);
      return userId;
    });

    const userId = createAccount();
    setSession(res, userId);
    return res.status(201).json({ user: { id: userId, fullName, email: email.toLowerCase() } });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ message: 'Este e-mail já possui cadastro.' });
    }
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'E-mail ou senha inválidos.' });

    const { email, password } = parsed.data;
    const user = db.prepare(
      'SELECT id, full_name, email, password_hash FROM users WHERE email = ? COLLATE NOCASE'
    ).get(email);

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'E-mail ou senha incorretos.' });
    }

    setSession(res, user.id);
    return res.json({ user: { id: user.id, fullName: user.full_name, email: user.email } });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, full_name, email FROM users WHERE id = ?').get(req.userId);
  if (!user) return res.status(401).json({ message: 'Usuário não encontrado.' });
  res.json({ user: { id: user.id, fullName: user.full_name, email: user.email } });
});

router.post('/logout', (req, res) => {
  const token = req.cookies?.ewallet_session;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      db.prepare('DELETE FROM sessions WHERE id = ?').run(payload.jti);
    } catch {
      // Token expirado ou inválido: o cookie será removido mesmo assim.
    }
  }
  res.clearCookie('ewallet_session', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  });
  res.status(204).end();
});

export default router;
