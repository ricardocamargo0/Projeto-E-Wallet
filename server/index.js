import 'dotenv/config';
import app from './app.js';

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`E-Wallet API disponível em http://127.0.0.1:${port}`);
});
