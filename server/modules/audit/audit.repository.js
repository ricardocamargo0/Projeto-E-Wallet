import db from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export function listAuditLogs(userId, { page, limit }) {
  const total = db.prepare('SELECT COUNT(*) AS total FROM audit_logs WHERE user_id = ?').get(userId).total;
  const rows = db.prepare(`
    SELECT id, action, entity_type AS entityType, entity_id AS entityId,
      details_json AS detailsJson, created_at AS createdAt
    FROM audit_logs WHERE user_id = ?
    ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
  `).all(userId, limit, (page - 1) * limit);
  return {
    entries: rows.map(({ detailsJson, ...row }) => {
      let details = {};
      try { details = JSON.parse(detailsJson); } catch { /* mantém o evento mesmo sem metadados legíveis */ }
      return { ...row, details };
    }),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
}

export function getFinancialIntegrity(userId) {
  const result = db.prepare(`
    SELECT w.balance_cents AS balanceCents,
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount_cents
        WHEN t.type = 'expense' THEN -t.amount_cents ELSE 0 END), 0) AS ledgerBalanceCents,
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount_cents ELSE 0 END), 0) AS incomeCents,
      COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount_cents ELSE 0 END), 0) AS expenseCents,
      COUNT(t.id) AS transactionCount
    FROM wallets w LEFT JOIN transactions t ON t.user_id = w.user_id
    WHERE w.user_id = ? GROUP BY w.id
  `).get(userId);
  if (!result) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
  const differenceCents = result.balanceCents - result.ledgerBalanceCents;
  return {
    status: differenceCents === 0 ? 'consistent' : 'inconsistent',
    balanceCents: result.balanceCents,
    ledgerBalanceCents: result.ledgerBalanceCents,
    incomeCents: result.incomeCents,
    expenseCents: result.expenseCents,
    transactionCount: result.transactionCount,
    differenceCents,
    checkedAt: new Date().toISOString()
  };
}
