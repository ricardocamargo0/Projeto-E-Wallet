import { Router } from 'express';
import { z } from 'zod';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amountCents: z.number().int().positive().max(1000000000),
  description: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(40),
  occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
}).strict();

router.use(requireAuth);

router.get('/', (req, res) => {
  const wallet = db.prepare(
    'SELECT balance_cents FROM wallets WHERE user_id = ?'
  ).get(req.userId);
  if (!wallet) return res.status(404).json({ message: 'Carteira não encontrada.' });

  const month = new Date();
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1)
    .toISOString().slice(0, 10);
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 1)
    .toISOString().slice(0, 10);

  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS income_month_cents,
      COALESCE(SUM(CASE WHEN type = 'expense' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS expense_month_cents,
      COUNT(*) AS transaction_count
    FROM transactions WHERE user_id = ?
  `).get(monthStart, monthEnd, monthStart, monthEnd, req.userId);

  const transactions = db.prepare(`
    SELECT id, type, amount_cents AS amountCents, description, category,
      occurred_at AS occurredAt, created_at AS createdAt
    FROM transactions WHERE user_id = ?
    ORDER BY occurred_at DESC, id DESC LIMIT 50
  `).all(req.userId);

  res.json({
    summary: {
      balanceCents: wallet.balance_cents,
      incomeMonthCents: totals.income_month_cents,
      expenseMonthCents: totals.expense_month_cents,
      transactionCount: totals.transaction_count
    },
    transactions
  });
});

router.post('/', (req, res) => {
  const parsed = transactionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Confira os dados da movimentação.',
      errors: parsed.error.flatten().fieldErrors
    });
  }

  const data = parsed.data;
  const validDate = new Date(`${data.occurredAt}T00:00:00.000Z`);
  if (Number.isNaN(validDate.getTime()) || validDate.toISOString().slice(0, 10) !== data.occurredAt) {
    return res.status(400).json({ message: 'Informe uma data válida.' });
  }

  try {
    const createTransaction = db.transaction(() => {
      const wallet = db.prepare(
        'SELECT id, balance_cents FROM wallets WHERE user_id = ?'
      ).get(req.userId);
      if (!wallet) throw new Error('WALLET_NOT_FOUND');

      if (data.type === 'expense') {
        const debit = db.prepare(`
          UPDATE wallets SET balance_cents = balance_cents - ?
          WHERE user_id = ? AND balance_cents >= ?
        `).run(data.amountCents, req.userId, data.amountCents);
        if (debit.changes !== 1) throw new Error('INSUFFICIENT_FUNDS');
      } else {
        db.prepare(
          'UPDATE wallets SET balance_cents = balance_cents + ? WHERE user_id = ?'
        ).run(data.amountCents, req.userId);
      }

      const result = db.prepare(`
        INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(req.userId, data.type, data.amountCents, data.description, data.category, data.occurredAt);

      return {
        id: Number(result.lastInsertRowid),
        ...data,
        createdAt: new Date().toISOString()
      };
    });

    const transaction = createTransaction();
    const balance = db.prepare(
      'SELECT balance_cents FROM wallets WHERE user_id = ?'
    ).get(req.userId).balance_cents;
    return res.status(201).json({ transaction, balanceCents: balance });
  } catch (error) {
    if (error.message === 'INSUFFICIENT_FUNDS') {
      return res.status(409).json({ message: 'Saldo insuficiente para registrar essa saída.' });
    }
    if (error.message === 'WALLET_NOT_FOUND') {
      return res.status(404).json({ message: 'Carteira não encontrada.' });
    }
    throw error;
  }
});

export default router;
