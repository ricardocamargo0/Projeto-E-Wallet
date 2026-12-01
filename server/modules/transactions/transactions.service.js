/* ANOTAÇÃO DO PROJETO
 * REGRAS DE MOVIMENTAÇÕES: aplica regras financeiras, valida saldo e coordena o registro das entradas e despesas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import * as repository from './transactions.repository.js';

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']), amountCents: z.number().int().positive().max(1000000000),
  description: z.string().trim().min(2).max(120), category: z.string().trim().min(2).max(40),
  occurredAt: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)
}).strict();
export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).default(''), type: z.enum(['all', 'income', 'expense']).default('all'),
  category: z.string().trim().max(40).default(''), month: z.string().regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/).optional().default('')
}).strict();
function validDate(value) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export async function list(userId, query) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10);
  const summary = await repository.getSummary(userId, monthStart, monthEnd);
  const result = await repository.listTransactions(userId, query);
  return {
    summary, transactions: result.rows,
    pagination: { page: query.page, limit: query.limit, total: result.total, totalPages: Math.ceil(result.total / query.limit) },
    filteredTotals: result.totals, filters: { categories: result.categories, months: result.months }
  };
}
export async function create(userId, data) {
  if (!validDate(data.occurredAt)) throw new AppError(400, 'Informe uma data válida.', 'INVALID_DATE');
  return repository.createTransaction(userId, data);
}
