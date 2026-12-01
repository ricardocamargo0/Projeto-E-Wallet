/* ANOTAÇÃO DO PROJETO
 * ROTAS DE MOVIMENTAÇÕES: define endpoints para consultar, criar e administrar registros financeiros.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import * as service from './transactions.service.js';
import * as controller from './transactions.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/', validate(service.transactionQuerySchema, 'query', 'Filtros de consulta inválidos.'), controller.list);
router.post('/', requireCsrf, validate(service.transactionSchema, 'body', 'Confira os dados da movimentação.'), controller.create);

export default router;
