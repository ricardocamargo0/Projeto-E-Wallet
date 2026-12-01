/* ANOTAÇÃO DO PROJETO
 * ROTAS DE AUTENTICAÇÃO: define os endpoints de cadastro, login, logout, perfil, senha e gerenciamento de sessões.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './auth.controller.js';

const router = Router();
const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72)
});
const registerSchema = credentialsSchema.extend({
  fullName: z.string().trim().min(2).max(100)
});
const passwordSchema = z.object({
  currentPassword: z.string().min(8).max(72),
  newPassword: z.string().min(10).max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'A nova senha deve ter no máximo 72 bytes.')
});

router.post('/register', validate(registerSchema, 'body', 'Confira os dados informados.'), controller.register);
router.post('/login', validate(credentialsSchema, 'body', 'E-mail ou senha inválidos.'), controller.login);
router.get('/me', requireAuth, controller.me);
router.get('/csrf', requireAuth, controller.csrf);
router.get('/sessions', requireAuth, controller.sessions);
router.delete('/sessions/others', requireAuth, requireCsrf, controller.revokeOtherSessions);
router.delete('/sessions/:id', requireAuth, requireCsrf, controller.revokeSession);
router.post('/password', requireAuth, requireCsrf, validate(passwordSchema, 'body', 'Confira os dados da nova senha.'), controller.changePassword);
router.post('/logout', controller.logout);

export default router;
