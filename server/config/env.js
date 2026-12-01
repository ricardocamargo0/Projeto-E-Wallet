/* ANOTAÇÃO DO PROJETO
 * CONFIGURAÇÃO DO AMBIENTE: lê e valida variáveis essenciais antes de iniciar a aplicação, evitando executar com configurações inválidas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || '';
const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
const configuredOrigin = process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173';
const databaseUrl = process.env.DATABASE_URL || '';

if (jwtSecret.length < 32) throw new Error('JWT_SECRET precisa ter pelo menos 32 caracteres. Configure o ambiente.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT precisa ser um número inteiro entre 1 e 65535.');
if (nodeEnv === 'production' && !databaseUrl) throw new Error('DATABASE_URL é obrigatório em produção para conectar ao PostgreSQL do Neon.');

let clientOrigin;
try {
  const parsedOrigin = new URL(configuredOrigin);
  if (!['http:', 'https:'].includes(parsedOrigin.protocol)) throw new Error('Protocolo inválido');
  clientOrigin = parsedOrigin.origin;
} catch {
  throw new Error('CLIENT_ORIGIN precisa ser uma URL HTTP ou HTTPS válida.');
}

if (databaseUrl) {
  try {
    const parsedDatabaseUrl = new URL(databaseUrl);
    if (!['postgres:', 'postgresql:'].includes(parsedDatabaseUrl.protocol)) throw new Error('Protocolo inválido');
  } catch {
    throw new Error('DATABASE_URL precisa ser uma URL PostgreSQL válida.');
  }
}

export const env = Object.freeze({ nodeEnv, jwtSecret, port, clientOrigin });
