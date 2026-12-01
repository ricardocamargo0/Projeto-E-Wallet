/* ANOTAÇÃO DO PROJETO
 * CONSULTAS DE PLANEJAMENTO: concentra a leitura e gravação dos dados de planejamento no banco.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { query, withTransaction } from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export async function getDashboard(userId) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const firstHistoryMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const historyStart = `${firstHistoryMonth.getFullYear()}-${String(firstHistoryMonth.getMonth() + 1).padStart(2, '0')}-01`;

  const recurring = (await query(`
    SELECT id, description, category, amount_cents AS "amountCents", kind, frequency,
      next_due_date::text AS "nextDueDate", active
    FROM recurring_expenses WHERE user_id = ? ORDER BY active DESC, next_due_date ASC
  `, [userId])).rows;

  const budgetRows = (await query(`
    SELECT b.id, b.category, b.month, b.limit_cents AS "limitCents",
      COALESCE(SUM(t.amount_cents), 0) AS "spentCents"
    FROM budgets b LEFT JOIN transactions t ON t.user_id = b.user_id
      AND t.type = 'expense' AND t.category = b.category
      AND substr(t.occurred_at::text, 1, 7) = b.month
    WHERE b.user_id = ? AND b.month = ?
    GROUP BY b.id ORDER BY b.category
  `, [userId, currentMonth])).rows;
  const budgets = budgetRows.map((row) => ({
    ...row, limitCents: Number(row.limitCents), spentCents: Number(row.spentCents)
  }));

  const goals = (await query(`
    SELECT id, name, target_cents AS "targetCents", saved_cents AS "savedCents",
      target_date::text AS "targetDate", created_at AS "createdAt"
    FROM savings_goals WHERE user_id = ? ORDER BY created_at DESC
  `, [userId])).rows;

  const history = (await query(`
    SELECT substr(occurred_at::text, 1, 7) AS month,
      SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END) AS "incomeCents",
      SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END) AS "expenseCents"
    FROM transactions WHERE user_id = ? AND occurred_at >= ?
    GROUP BY substr(occurred_at::text, 1, 7)
  `, [userId, historyStart])).rows;

  const historyMap = new Map(history.map((row) => [row.month, row]));
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const row = historyMap.get(key);
    return { month: key, label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', ''),
      incomeCents: Number(row?.incomeCents || 0), expenseCents: Number(row?.expenseCents || 0) };
  });
  return { month: currentMonth, recurring, budgets, goals, monthly };
}

export async function createRecurring(userId, data) {
  const result = await query(`
    INSERT INTO recurring_expenses (user_id, description, category, amount_cents, kind, frequency, next_due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id
  `, [userId, data.description, data.category, data.amountCents, data.kind, data.frequency, data.nextDueDate]);
  return { id: Number(result.rows[0].id), ...data, active: true };
}

export async function setRecurringActive(userId, id, active) {
  const result = await query('UPDATE recurring_expenses SET active = ? WHERE id = ? AND user_id = ?', [active, id, userId]);
  if (!result.rowCount) throw new AppError(404, 'Despesa recorrente não encontrada.', 'RECURRING_NOT_FOUND');
}

export async function deleteRecurring(userId, id) {
  const result = await query('DELETE FROM recurring_expenses WHERE id = ? AND user_id = ?', [id, userId]);
  if (!result.rowCount) throw new AppError(404, 'Despesa recorrente não encontrada.', 'RECURRING_NOT_FOUND');
}

export async function saveBudget(userId, data) {
  await query(`
    INSERT INTO budgets (user_id, category, month, limit_cents)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, category, month) DO UPDATE SET limit_cents = excluded.limit_cents
  `, [userId, data.category, data.month, data.limitCents]);
}

export async function deleteBudget(userId, id) {
  const result = await query('DELETE FROM budgets WHERE id = ? AND user_id = ?', [id, userId]);
  if (!result.rowCount) throw new AppError(404, 'Orçamento não encontrado.', 'BUDGET_NOT_FOUND');
}

export async function createGoal(userId, data) {
  const result = await query(`
    INSERT INTO savings_goals (user_id, name, target_cents, target_date)
    VALUES (?, ?, ?, ?) RETURNING id
  `, [userId, data.name, data.targetCents, data.targetDate || null]);
  return { id: Number(result.rows[0].id), ...data, savedCents: 0 };
}

export async function contribute(userId, id, amountCents) {
  return withTransaction(async () => {
    const goal = (await query('SELECT id, name, target_cents, saved_cents FROM savings_goals WHERE id = ? AND user_id = ? FOR UPDATE', [id, userId])).rows[0];
    if (!goal) throw new AppError(404, 'Meta não encontrada.', 'GOAL_NOT_FOUND');
    if (Number(goal.saved_cents) + amountCents > Number(goal.target_cents)) throw new AppError(409, 'Esse aporte ultrapassaria o valor da meta.', 'GOAL_LIMIT');
    const debit = await query('UPDATE wallets SET balance_cents = balance_cents - ? WHERE user_id = ? AND balance_cents >= ?', [amountCents, userId, amountCents]);
    if (debit.rowCount !== 1) throw new AppError(409, 'Saldo insuficiente para realizar o aporte.', 'INSUFFICIENT_FUNDS');
    await query('UPDATE savings_goals SET saved_cents = saved_cents + ? WHERE id = ? AND user_id = ?', [amountCents, id, userId]);
    await query(`
      INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
      VALUES (?, 'expense', ?, ?, 'Reservas', ?)
    `, [userId, amountCents, `Aporte: ${goal.name}`, new Date().toISOString().slice(0, 10)]);
    return {
      savedCents: Number((await query('SELECT saved_cents FROM savings_goals WHERE id = ? AND user_id = ?', [id, userId])).rows[0].saved_cents),
      balanceCents: Number((await query('SELECT balance_cents FROM wallets WHERE user_id = ?', [userId])).rows[0].balance_cents)
    };
  });
}

export async function deleteGoal(userId, id) {
  const result = await query('DELETE FROM savings_goals WHERE id = ? AND user_id = ?', [id, userId]);
  if (!result.rowCount) throw new AppError(404, 'Meta não encontrada.', 'GOAL_NOT_FOUND');
}
