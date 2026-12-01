/* ANOTAÇÃO DO PROJETO
 * CONSULTAS DE MOVIMENTAÇÕES: concentra SQL para transações, saldo, filtros, paginação e dados do resumo.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { query, withTransaction } from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export async function getSummary(userId, monthStart, monthEnd) {
  const wallet = (await query('SELECT balance_cents FROM wallets WHERE user_id = ?', [userId])).rows[0];
  if (!wallet) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
  const totals = (await query(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS income_month_cents,
      COALESCE(SUM(CASE WHEN type = 'expense' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS expense_month_cents,
      COUNT(*) AS transaction_count
    FROM transactions WHERE user_id = ?
  `, [monthStart, monthEnd, monthStart, monthEnd, userId])).rows[0];
  return { balanceCents: Number(wallet.balance_cents), incomeMonthCents: Number(totals.income_month_cents), expenseMonthCents: Number(totals.expense_month_cents), transactionCount: Number(totals.transaction_count) };
}

export async function listTransactions(userId, filters) {
  const conditions = ['user_id = ?'];
  const params = [userId];
  if (filters.type !== 'all') { conditions.push('type = ?'); params.push(filters.type); }
  if (filters.category) { conditions.push('category = ?'); params.push(filters.category); }
  if (filters.month) {
    conditions.push('occurred_at >= ? AND occurred_at < ?');
    params.push(`${filters.month}-01`, nextMonth(filters.month));
  }
  if (filters.search) {
    conditions.push("(lower(description) LIKE '%' || lower(?) || '%' OR lower(category) LIKE '%' || lower(?) || '%')");
    params.push(filters.search, filters.search);
  }
  const where = conditions.join(' AND ');
  const total = Number((await query(`SELECT COUNT(*) AS total FROM transactions WHERE ${where}`, params)).rows[0].total);
  const totals = (await query(`
    SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END), 0) AS "incomeCents",
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END), 0) AS "expenseCents"
    FROM transactions WHERE ${where}
  `, params)).rows[0];
  const rows = (await query(`
    SELECT id, type, amount_cents AS "amountCents", description, category,
      occurred_at::text AS "occurredAt", created_at AS "createdAt"
    FROM transactions WHERE ${where}
    ORDER BY occurred_at DESC, id DESC LIMIT ? OFFSET ?
  `, [...params, filters.limit, (filters.page - 1) * filters.limit])).rows;
  const categories = (await query('SELECT DISTINCT category FROM transactions WHERE user_id = ? ORDER BY category', [userId])).rows.map((row) => row.category);
  const months = (await query("SELECT DISTINCT to_char(occurred_at, 'YYYY-MM') AS month FROM transactions WHERE user_id = ? ORDER BY month DESC", [userId])).rows.map((row) => row.month);
  return { rows, total, totals: { incomeCents: Number(totals.incomeCents), expenseCents: Number(totals.expenseCents) }, categories, months };
}

function nextMonth(month) {
  const [year, value] = month.split('-').map(Number);
  return new Date(Date.UTC(year, value, 1)).toISOString().slice(0, 10);
}

export async function createTransaction(userId, data) {
  return withTransaction(async () => {
    const wallet = (await query('SELECT id, balance_cents FROM wallets WHERE user_id = ? FOR UPDATE', [userId])).rows[0];
    if (!wallet) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
    if (data.type === 'expense') {
      const debit = await query('UPDATE wallets SET balance_cents = balance_cents - ? WHERE user_id = ? AND balance_cents >= ?', [data.amountCents, userId, data.amountCents]);
      if (debit.rowCount !== 1) throw new AppError(409, 'Saldo insuficiente para registrar essa saída.', 'INSUFFICIENT_FUNDS');
    } else {
      await query('UPDATE wallets SET balance_cents = balance_cents + ? WHERE user_id = ?', [data.amountCents, userId]);
    }
    const inserted = await query(`
      INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
      VALUES (?, ?, ?, ?, ?, ?) RETURNING id
    `, [userId, data.type, data.amountCents, data.description, data.category, data.occurredAt]);
    const balanceCents = Number((await query('SELECT balance_cents FROM wallets WHERE user_id = ?', [userId])).rows[0].balance_cents);
    return { transaction: { id: Number(inserted.rows[0].id), ...data, createdAt: new Date().toISOString() }, balanceCents };
  });
}
