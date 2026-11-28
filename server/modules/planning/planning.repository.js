import db from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export function getDashboard(userId) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const firstHistoryMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const historyStart = `${firstHistoryMonth.getFullYear()}-${String(firstHistoryMonth.getMonth() + 1).padStart(2, '0')}-01`;

  const recurring = db.prepare(`
    SELECT id, description, category, amount_cents AS amountCents, kind, frequency,
      next_due_date AS nextDueDate, active
    FROM recurring_expenses WHERE user_id = ? ORDER BY active DESC, next_due_date ASC
  `).all(userId);

  const budgets = db.prepare(`
    SELECT b.id, b.category, b.month, b.limit_cents AS limitCents,
      COALESCE(SUM(t.amount_cents), 0) AS spentCents
    FROM budgets b
    LEFT JOIN transactions t ON t.user_id = b.user_id
      AND t.type = 'expense' AND t.category = b.category
      AND substr(t.occurred_at, 1, 7) = b.month
    WHERE b.user_id = ? AND b.month = ?
    GROUP BY b.id ORDER BY b.category
  `).all(userId, currentMonth);

  const goals = db.prepare(`
    SELECT id, name, target_cents AS targetCents, saved_cents AS savedCents,
      target_date AS targetDate, created_at AS createdAt
    FROM savings_goals WHERE user_id = ? ORDER BY created_at DESC
  `).all(userId);

  const history = db.prepare(`
    SELECT substr(occurred_at, 1, 7) AS month,
      SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END) AS incomeCents,
      SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END) AS expenseCents
    FROM transactions WHERE user_id = ? AND occurred_at >= ?
    GROUP BY substr(occurred_at, 1, 7)
  `).all(userId, historyStart);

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

  return { month: currentMonth, recurring, budgets, goals, monthly };
}

export function createRecurring(userId, data) {
  const result = db.prepare(`
    INSERT INTO recurring_expenses (user_id, description, category, amount_cents, kind, frequency, next_due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(userId, data.description, data.category, data.amountCents, data.kind, data.frequency, data.nextDueDate);
  return { id: Number(result.lastInsertRowid), ...data, active: 1 };
}

export function setRecurringActive(userId, id, active) {
  const result = db.prepare('UPDATE recurring_expenses SET active = ? WHERE id = ? AND user_id = ?')
    .run(active ? 1 : 0, id, userId);
  if (!result.changes) throw new AppError(404, 'Despesa recorrente não encontrada.', 'RECURRING_NOT_FOUND');
}

export function deleteRecurring(userId, id) {
  const result = db.prepare('DELETE FROM recurring_expenses WHERE id = ? AND user_id = ?').run(id, userId);
  if (!result.changes) throw new AppError(404, 'Despesa recorrente não encontrada.', 'RECURRING_NOT_FOUND');
}

export function saveBudget(userId, data) {
  db.prepare(`
    INSERT INTO budgets (user_id, category, month, limit_cents)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, category, month) DO UPDATE SET limit_cents = excluded.limit_cents
  `).run(userId, data.category, data.month, data.limitCents);
}

export function deleteBudget(userId, id) {
  const result = db.prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?').run(id, userId);
  if (!result.changes) throw new AppError(404, 'Orçamento não encontrado.', 'BUDGET_NOT_FOUND');
}

export function createGoal(userId, data) {
  const result = db.prepare(`
    INSERT INTO savings_goals (user_id, name, target_cents, target_date)
    VALUES (?, ?, ?, ?)
  `).run(userId, data.name, data.targetCents, data.targetDate || null);
  return { id: Number(result.lastInsertRowid), ...data, savedCents: 0 };
}

export function contribute(userId, id, amountCents) {
  return db.transaction(() => {
    const goal = db.prepare('SELECT id, name, target_cents, saved_cents FROM savings_goals WHERE id = ? AND user_id = ?')
      .get(id, userId);
    if (!goal) throw new AppError(404, 'Meta não encontrada.', 'GOAL_NOT_FOUND');
    if (goal.saved_cents + amountCents > goal.target_cents) {
      throw new AppError(409, 'Esse aporte ultrapassaria o valor da meta.', 'GOAL_LIMIT');
    }
    const debit = db.prepare('UPDATE wallets SET balance_cents = balance_cents - ? WHERE user_id = ? AND balance_cents >= ?')
      .run(amountCents, userId, amountCents);
    if (debit.changes !== 1) {
      throw new AppError(409, 'Saldo insuficiente para realizar o aporte.', 'INSUFFICIENT_FUNDS');
    }
    db.prepare('UPDATE savings_goals SET saved_cents = saved_cents + ? WHERE id = ? AND user_id = ?')
      .run(amountCents, id, userId);
    db.prepare(`
      INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
      VALUES (?, 'expense', ?, ?, 'Reservas', ?)
    `).run(userId, amountCents, `Aporte: ${goal.name}`, new Date().toISOString().slice(0, 10));

    return {
      savedCents: db.prepare('SELECT saved_cents FROM savings_goals WHERE id = ? AND user_id = ?').get(id, userId).saved_cents,
      balanceCents: db.prepare('SELECT balance_cents FROM wallets WHERE user_id = ?').get(userId).balance_cents
    };
  })();
}

export function deleteGoal(userId, id) {
  const result = db.prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?').run(id, userId);
  if (!result.changes) throw new AppError(404, 'Meta não encontrada.', 'GOAL_NOT_FOUND');
}
