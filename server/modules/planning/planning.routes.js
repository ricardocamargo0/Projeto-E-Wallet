/* ANOTAÇÃO DO PROJETO
 * ROTAS DE PLANEJAMENTO: define endpoints para contas recorrentes, orçamentos, metas e aportes.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import * as service from './planning.service.js';
import * as controller from './planning.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/', controller.getDashboard);
router.post('/recurring', requireCsrf, validate(service.schemas.recurringSchema, 'body', 'Confira os dados da despesa recorrente.'), controller.createRecurring);
router.patch('/recurring/:id', requireCsrf, validate(service.schemas.activeSchema, 'body', 'Solicitação inválida.'), controller.setRecurringActive);
router.delete('/recurring/:id', requireCsrf, controller.deleteRecurring);
router.post('/budgets', requireCsrf, validate(service.schemas.budgetSchema, 'body', 'Confira os dados do orçamento.'), controller.saveBudget);
router.delete('/budgets/:id', requireCsrf, controller.deleteBudget);
router.post('/goals', requireCsrf, validate(service.schemas.goalSchema, 'body', 'Confira os dados da meta.'), controller.createGoal);
router.post('/goals/:id/contributions', requireCsrf, validate(service.schemas.contributionSchema, 'body', 'Informe um valor válido para o aporte.'), controller.contribute);
router.delete('/goals/:id', requireCsrf, controller.deleteGoal);

export default router;
