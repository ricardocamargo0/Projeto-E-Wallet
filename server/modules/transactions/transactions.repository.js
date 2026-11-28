import db from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export function getSummary(userId, monthStart, monthEnd) {
  const wallet = db.prepare('SELECT balance_cents FROM wallets WHERE user_id = ?').get(userId);
  if (!wallet) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS income_month_cents,
      COALESCE(SUM(CASE WHEN type = 'expense' AND occurred_at >= ? AND occurred_at < ? THEN amount_cents ELSE 0 END), 0) AS expense_month_cents,
      COUNT(*) AS transaction_count
    FROM transactions WHERE user_id = ?
  `).get(monthStart, monthEnd, monthStart, monthEnd, userId);
  return { balanceCents: wallet.balance_cents, incomeMonthCents: totals.income_month_cents, expenseMonthCents: totals.expense_month_cents, transactionCount: totals.transaction_count };
}

export function listTransactions(userId, filters) {
  const conditions = ['user_id = ?'];
  const params = [userId];
  if (filters.type !== 'all') { conditions.push('type = ?'); params.push(filters.type); }
  if (filters.category) { conditions.push('category = ?'); params.push(filters.category); }
  if (filters.month) {
    conditions.push('occurred_at >= ? AND occurred_at < ?');
    params.push(`${filters.month}-01`, nextMonth(filters.month));
  }
  if (filters.search) {
    conditions.push('(instr(lower(description), lower(?)) > 0 OR instr(lower(category), lower(?)) > 0)');
    params.push(filters.search, filters.search);
  }
  const where = conditions.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) AS total FROM transactions WHERE ${where}`).get(...params).total;
  const totals = db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount_cents ELSE 0 END), 0) AS incomeCents,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_cents ELSE 0 END), 0) AS expenseCents
    FROM transactions WHERE ${where}
  `).get(...params);
  const rows = db.prepare(`
    SELECT id, type, amount_cents AS amountCents, description, category,
      occurred_at AS occurredAt, created_at AS createdAt
    FROM transactions WHERE ${where}
    ORDER BY occurred_at DESC, id DESC LIMIT ? OFFSET ?
  `).all(...params, filters.limit, (filters.page - 1) * filters.limit);
  const categories = db.prepare('SELECT DISTINCT category FROM transactions WHERE user_id = ? ORDER BY category COLLATE NOCASE')
    .all(userId).map((row) => row.category);
  const months = db.prepare("SELECT DISTINCT substr(occurred_at, 1, 7) AS month FROM transactions WHERE user_id = ? ORDER BY month DESC")
    .all(userId).map((row) => row.month);
  return { rows, total, totals, categories, months };
}

function nextMonth(month) {
  const [year, value] = month.split('-').map(Number);
  return new Date(Date.UTC(year, value, 1)).toISOString().slice(0, 10);
}

export function createTransaction(userId, data) {
  return db.transaction(() => {
    const wallet = db.prepare('SELECT id, balance_cents FROM wallets WHERE user_id = ?').get(userId);
    if (!wallet) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
    if (data.type === 'expense') {
      const debit = db.prepare('UPDATE wallets SET balance_cents = balance_cents - ? WHERE user_id = ? AND balance_cents >= ?')
        .run(data.amountCents, userId, data.amountCents);
      if (debit.changes !== 1) throw new AppError(409, 'Saldo insuficiente para registrar essa saída.', 'INSUFFICIENT_FUNDS');
    } else {
      db.prepare('UPDATE wallets SET balance_cents = balance_cents + ? WHERE user_id = ?').run(data.amountCents, userId);
    }
    const result = db.prepare(`
      INSERT INTO transactions (user_id, type, amount_cents, description, category, occurred_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, data.type, data.amountCents, data.description, data.category, data.occurredAt);
    const balanceCents = db.prepare('SELECT balance_cents FROM wallets WHERE user_id = ?').get(userId).balance_cents;
    return { transaction: { id: Number(result.lastInsertRowid), ...data, createdAt: new Date().toISOString() }, balanceCents };
  })();
}
