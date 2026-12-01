/* ANOTAÇÃO DO PROJETO
 * CONSULTAS DE AUDITORIA: acessa os registros de eventos e os dados necessários para conferência financeira.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { query } from '../../database/db.js';
import { AppError } from '../../shared/errors/AppError.js';

export async function listAuditLogs(userId, { page, limit }) {
  const total = Number((await query('SELECT COUNT(*)::int AS total FROM audit_logs WHERE user_id = ?', [userId])).rows[0].total);
  const rows = (await query(`
    SELECT id, action, entity_type AS "entityType", entity_id AS "entityId",
      details_json AS "detailsJson", created_at AS "createdAt"
    FROM audit_logs WHERE user_id = ?
    ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
  `, [userId, limit, (page - 1) * limit])).rows;
  return {
    entries: rows.map(({ detailsJson, ...row }) => ({
      ...row, details: typeof detailsJson === 'string' ? JSON.parse(detailsJson || '{}') : (detailsJson || {})
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
}

export async function getFinancialIntegrity(userId) {
  const result = (await query(`
    SELECT w.balance_cents AS "balanceCents",
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount_cents
        WHEN t.type = 'expense' THEN -t.amount_cents ELSE 0 END), 0) AS "ledgerBalanceCents",
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount_cents ELSE 0 END), 0) AS "incomeCents",
      COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount_cents ELSE 0 END), 0) AS "expenseCents",
      COUNT(t.id)::int AS "transactionCount"
    FROM wallets w LEFT JOIN transactions t ON t.user_id = w.user_id
    WHERE w.user_id = ? GROUP BY w.id
  `, [userId])).rows[0];
  if (!result) throw new AppError(404, 'Carteira não encontrada.', 'WALLET_NOT_FOUND');
  for (const key of ['balanceCents', 'ledgerBalanceCents', 'incomeCents', 'expenseCents', 'transactionCount']) result[key] = Number(result[key]);
  const differenceCents = result.balanceCents - result.ledgerBalanceCents;
  return { status: differenceCents === 0 ? 'consistent' : 'inconsistent', ...result, differenceCents, checkedAt: new Date().toISOString() };
}
