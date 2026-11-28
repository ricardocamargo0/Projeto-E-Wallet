import { Router } from 'express';
import { z } from 'zod';
import db from '../database/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const recurringSchema = z.object({
  description: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(40),
  amountCents: z.number().int().positive().max(1000000000),
  kind: z.enum(['fixed', 'variable']),
  frequency: z.enum(['weekly', 'monthly', 'yearly']),
  nextDueDate: z.string().regex(datePattern)
}).strict();
const budgetSchema = z.object({
  category: z.string().trim().min(2).max(40),
  limitCents: z.number().int().positive().max(1000000000),
  month: z.string().regex(monthPattern)
}).strict();
const goalSchema = z.object({
  name: z.string().trim().min(2).max(80),
  targetCents: z.number().int().positive().max(10000000000),
  targetDate: z.string().regex(datePattern).nullable().optional()
}).strict();

function validDate(value) {
  if (!value) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

router.get('/', (req, res) => {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const recurring = db.prepare(`
    SELECT id, description, category, amount_cents AS amountCents, kind, frequency,
      next_due_date AS nextDueDate, active
    FROM recurring_expenses WHERE user_id = ? ORDER BY active DESC, next_due_date ASC
  `).all(req.userId);

  const budgets = db.prepare(`
    SELECT b.id, b.category, b.month, b.limit_cents AS limitCents,
      COALESCE(SUM(t.amount_cents), 0) AS spentCents
    FROM budgets b
    LEFT JOIN transactions t ON t.user_id = b.user_id
      AND t.type = 'expense' AND t.category = b.category
      AND substr(t.occurred_at, 1, 7) = b.month
    WHERE b.user_id = ? AND b.month = ?
    GROUP BY b.id ORDER BY b.category
  `).all(req.userId, currentMonth);

  const goals = db.prepare(`
    SELECT id, name, target_cents AS targetCents, saved_cents AS savedCents,
      target_date AS targetDate, created_at AS createdAt
    FROM savings_goals WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.userId);

  const history = db.prepare(`
    SELECT substr(occurred_at, 1, 7) AS month,
      SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END) AS incomeCents,
      SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END) AS expenseCents
    FROM transactions WHERE user_id = ? AND occurred_at >= ?
    GROUP BY substr(occurred_at, 1, 7)
  `).all(req.userId, `${new Date(now.getFullYear(), now.getMonth() - 5, 1).getFullYear()}-${String(new Date(now.getFullYear(), now.getMonth() - 5, 1).getMonth() + 1).padStart(2, '0')}-01`);

  const historyMap = new Map(history.map((row) => [row.month, row]));
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const row = historyMap.get(key);
    return {
      month: key,
      label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', ''),
      incomeCents: row?.incomeCents || 0,
      expenseCents: row?.expenseCents || 0
    };
  });

  res.json({ month: currentMonth, recurring, budgets, goals, monthly });
});

router.post('/recurring', (req, res) => {
  const parsed = recurringSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Confira os dados da despesa recorrente.' });
  const data = parsed.data;
  if (!validDate(data.nextDueDate)) return res.status(400).json({ message: 'Informe uma data de vencimento válida.' });
  const result = db.prepare(`
    INSERT INTO recurring_expenses (user_id, description, category, amount_cents, kind, frequency, next_due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, data.description, data.category, data.amountCents, data.kind, data.frequency, data.nextDueDate);
  res.status(201).json({ id: Number(result.lastInsertRowid), ...data, active: 1 });
});

router.patch('/recurring/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0 || typeof req.body.active !== 'boolean') {
    return res.status(400).json({ message: 'Solicitação inválida.' });
  }
  const result = db.prepare(
    'UPDATE recurring_expenses SET active = ? WHERE id = ? AND user_id = ?'
  ).run(req.body.active ? 1 : 0, id, req.userId);
  if (!result.changes) return res.status(404).json({ message: 'Despesa recorrente não encontrada.' });
  res.json({ success: true });
});

router.delete('/recurring/:id', (req, res) => {
  const result = db.prepare('DELETE FROM recurring_expenses WHERE id = ? AND user_id = ?')
    .run(Number(req.params.id), req.userId);
  if (!result.changes) return res.status(404).json({ message: 'Despesa recorrente não encontrada.' });
  res.status(204).end();
});

router.post('/budgets', (req, res) => {
  const parsed = budgetSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Confira os dados do orçamento.' });
  const data = parsed.data;
  db.prepare(`
    INSERT INTO budgets (user_id, category, month, limit_cents)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, category, month) DO UPDATE SET limit_cents = excluded.limit_cents
  `).run(req.userId, data.category, data.month, data.limitCents);
  res.status(201).json({ success: true });
});

router.delete('/budgets/:id', (req, res) => {
  const result = db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?')
    .run(Number(req.params.id), req.userId);
  if (!result.changes) return res.status(404).json({ message: 'Orçamento não encontrado.' });
  res.status(204).end();
});

router.post('/goals', (req, res) => {
  const parsed = goalSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Confira os dados da meta.' });
  const data = parsed.data;
  if (data.targetDate && !validDate(data.targetDate)) return res.status(400).json({ message: 'Informe uma data válida para a meta.' });
  const result = db.prepare(`
    INSERT INTO savings_goals (user_id, name, target_cents, target_date)
    VALUES (?, ?, ?, ?)
  `).run(req.userId, data.name, data.targetCents, data.targetDate || null);
  res.status(201).json({ id: Number(result.lastInsertRowid), ...data, savedCents: 0 });
});

router.post('/goals/:id/contributions', (req, res) => {
  const id = Number(req.params.id);
  const parsed = z.object({ amountCents: z.number().int().positive().max(1000000000) }).strict().safeParse(req.body);
  if (!Number.isSafeInteger(id) || id <= 0 || !parsed.success) {
    return res.status(400).json({ message: 'Informe um valor válido para o aporte.' });
  }
  try {
    const contribute = db.transaction(() => {
      const goal = db.prepare(
        'SELECT id, name, target_cents, saved_cents FROM savings_goals WHERE id = ? AND user_id = ?'
      ).get(id, req.userId);
      if (!goal) throw new Error('GOAL_NOT_FOUND');
      if (goal.saved_cents + parsed.data.amountCents > goal.target_cents) throw new Error('GOAL_LIMIT');
      const debit = db.prepare(`
        UPDATE wallets SET balance_cents = balance_cents - ?
        WHERE user_id = ? AND balance_cents >= ?
      `).run(parsed.data.amountCents, req.userId, parsed.data.amountCents);
      if (debit.changes !== 1) throw new Error('INSUFFICIENT_FUNDS');
      db.prepare('UPDATE savings_goals SET saved_cents = saved_cents + ? WHERE id = ? AND user_id = ?')
        .run(parsed.data.amountCents, id, req.userId);
      db.prepare(`
        INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
        VALUES (?, 'expense', ?, ?, 'Reservas', ?)
      `).run(req.userId, parsed.data.amountCents, `Aporte: ${goal.name}`, new Date().toISOString().slice(0, 10));
      return db.prepare('SELECT saved_cents FROM savings_goals WHERE id = ?').get(id).saved_cents;
    });
    const savedCents = contribute();
    const balanceCents = db.prepare('SELECT balance_cents FROM wallets WHERE user_id = ?').get(req.userId).balance_cents;
    res.status(201).json({ savedCents, balanceCents });
  } catch (error) {
    if (error.message === 'GOAL_NOT_FOUND') return res.status(404).json({ message: 'Meta não encontrada.' });
    if (error.message === 'GOAL_LIMIT') return res.status(409).json({ message: 'Esse aporte ultrapassaria o valor da meta.' });
    if (error.message === 'INSUFFICIENT_FUNDS') return res.status(409).json({ message: 'Saldo insuficiente para realizar o aporte.' });
    throw error;
  }
});

router.delete('/goals/:id', (req, res) => {
  const result = db.prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?')
    .run(Number(req.params.id), req.userId);
  if (!result.changes) return res.status(404).json({ message: 'Meta não encontrada.' });
  res.status(204).end();
});

export default router;
