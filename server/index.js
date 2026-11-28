import 'dotenv/config';
import app from './app.js';
import { env } from './config/env.js';

const port = env.port;

app.listen(port, () => {
  console.log(`E-Wallet API disponível em http://127.0.0.1:${port}`);
});
