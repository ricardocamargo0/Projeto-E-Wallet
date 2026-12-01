/* ANOTAÇÃO DO PROJETO
 * CONFIGURAÇÃO DA API: registra middlewares de segurança, CORS, limites de requisição, rotas dos módulos, health check e tratamento de erros.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './modules/auth/auth.routes.js';
import transactionRoutes from './modules/transactions/transactions.routes.js';
import planningRoutes from './modules/planning/planning.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { validateRequestOrigin } from './middleware/origin.js';
import { env } from './config/env.js';
import { query } from './database/db.js';

const app = express();
app.set('trust proxy', 1);
const allowedOrigin = env.clientOrigin;

app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(validateRequestOrigin);
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());

app.get('/api/health', async (_req, res, next) => {
  try {
    await query('SELECT 1');
    return res.json({ status: 'ok', application: 'E-Wallet API', database: 'connected' });
  } catch (error) { return next(error); }
});
const authRequestLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});
const credentialRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});
app.use('/api/auth', authRequestLimit);
app.use('/api/auth/register', credentialRateLimit);
app.use('/api/auth/login', credentialRateLimit);
app.use('/api/auth', authRoutes);
app.use('/api/transactions', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}), transactionRoutes);
app.use('/api/planning', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}), planningRoutes);
app.use('/api/audit', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}), auditRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Rota não encontrada.', code: 'ROUTE_NOT_FOUND' }));
app.use(errorHandler);

export default app;
