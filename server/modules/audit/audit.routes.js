/* ANOTAÇÃO DO PROJETO
 * ROTAS DE AUDITORIA: disponibiliza endpoints para consultar eventos e verificar a integridade financeira.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as service from './audit.service.js';
import * as controller from './audit.controller.js';

const router = Router();
router.use(requireAuth);
router.get('/integrity', controller.integrity);
router.get('/', validate(service.auditQuerySchema, 'query', 'Parâmetros do histórico inválidos.'), controller.list);

export default router;
