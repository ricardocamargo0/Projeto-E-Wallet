/* ANOTAÇÃO DO PROJETO
 * REGRAS DE PLANEJAMENTO: coordena recorrências, limites de orçamento, metas de economia e aportes simulados.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import * as repository from './planning.repository.js';

const datePattern = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const monthPattern = /^[0-9]{4}-(0[1-9]|1[0-2])$/;
const recurringSchema = z.object({ description: z.string().trim().min(2).max(100), category: z.string().trim().min(2).max(40), amountCents: z.number().int().positive().max(1000000000), kind: z.enum(['fixed', 'variable']), frequency: z.enum(['weekly', 'monthly', 'yearly']), nextDueDate: z.string().regex(datePattern) }).strict();
const budgetSchema = z.object({ category: z.string().trim().min(2).max(40), limitCents: z.number().int().positive().max(1000000000), month: z.string().regex(monthPattern) }).strict();
const goalSchema = z.object({ name: z.string().trim().min(2).max(80), targetCents: z.number().int().positive().max(10000000000), targetDate: z.string().regex(datePattern).nullable().optional() }).strict();
const contributionSchema = z.object({ amountCents: z.number().int().positive().max(1000000000) }).strict();
const activeSchema = z.object({ active: z.boolean() }).strict();
function validDate(value) {
  if (!value) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError(400, 'Identificador inválido.', 'INVALID_ID');
  return id;
}
export const schemas = { recurringSchema, budgetSchema, goalSchema, contributionSchema, activeSchema };
export const getDashboard = (userId) => repository.getDashboard(userId);
export async function createRecurring(userId, data) {
  if (!validDate(data.nextDueDate)) throw new AppError(400, 'Informe uma data de vencimento válida.', 'INVALID_DATE');
  return repository.createRecurring(userId, data);
}
export async function setRecurringActive(userId, rawId, data) { return repository.setRecurringActive(userId, parseId(rawId), data.active); }
export async function deleteRecurring(userId, rawId) { return repository.deleteRecurring(userId, parseId(rawId)); }
export async function saveBudget(userId, data) { return repository.saveBudget(userId, data); }
export async function deleteBudget(userId, rawId) { return repository.deleteBudget(userId, parseId(rawId)); }
export async function createGoal(userId, data) {
  if (data.targetDate && !validDate(data.targetDate)) throw new AppError(400, 'Informe uma data válida para a meta.', 'INVALID_DATE');
  return repository.createGoal(userId, data);
}
export async function contribute(userId, rawId, data) { return repository.contribute(userId, parseId(rawId), data.amountCents); }
export async function deleteGoal(userId, rawId) { return repository.deleteGoal(userId, parseId(rawId)); }
