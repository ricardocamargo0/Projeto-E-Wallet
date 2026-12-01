/* ANOTAÇÃO DO PROJETO
 * INICIALIZAÇÃO DO SERVIDOR: carrega as variáveis de ambiente, inicializa o banco, inicia o Express e fecha conexões ao receber sinais de encerramento.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import 'dotenv/config';
import app from './app.js';
import { env } from './config/env.js';
import { initializeDatabase, closeDatabase } from './database/db.js';

const port = env.port;
await initializeDatabase();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`E-Wallet API disponível na porta ${port}`);
});

async function shutdown(signal) {
  console.log(`Recebido ${signal}; encerrando E-Wallet API...`);
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
