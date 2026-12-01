/* ANOTAÇÃO DO PROJETO
 * REGRAS DE AUDITORIA: reúne a consulta dos eventos e a comparação entre saldo da carteira e movimentações.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { z } from 'zod';
import * as repository from './audit.repository.js';
export const auditQuerySchema = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) }).strict();
export const listAuditLogs = (userId, query) => repository.listAuditLogs(userId, query);
export const getFinancialIntegrity = (userId) => repository.getFinancialIntegrity(userId);
