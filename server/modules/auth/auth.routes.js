import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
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

router.post('/register', validate(registerSchema, 'body', 'Confira os dados informados.'), controller.register);
router.post('/login', validate(credentialsSchema, 'body', 'E-mail ou senha inválidos.'), controller.login);
router.get('/me', requireAuth, controller.me);
router.post('/logout', controller.logout);

export default router;
