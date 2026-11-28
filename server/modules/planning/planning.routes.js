import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as service from './planning.service.js';
import * as controller from './planning.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/', controller.getDashboard);
router.post('/recurring', validate(service.schemas.recurringSchema, 'body', 'Confira os dados da despesa recorrente.'), controller.createRecurring);
router.patch('/recurring/:id', validate(service.schemas.activeSchema, 'body', 'Solicitação inválida.'), controller.setRecurringActive);
router.delete('/recurring/:id', controller.deleteRecurring);
router.post('/budgets', validate(service.schemas.budgetSchema, 'body', 'Confira os dados do orçamento.'), controller.saveBudget);
router.delete('/budgets/:id', controller.deleteBudget);
router.post('/goals', validate(service.schemas.goalSchema, 'body', 'Confira os dados da meta.'), controller.createGoal);
router.post('/goals/:id/contributions', validate(service.schemas.contributionSchema, 'body', 'Informe um valor válido para o aporte.'), controller.contribute);
router.delete('/goals/:id', controller.deleteGoal);

export default router;
