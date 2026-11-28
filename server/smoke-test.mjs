import db from './database/db.js';

const baseUrl = 'http://127.0.0.1:3000';
const email = `smoke-${Date.now()}@ewallet.invalid`;
const password = 'SenhaTemporaria#2026';
let userId;

async function request(path, options = {}, cookie = '') {
  return fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...options.headers
    }
  });
}

try {
  const health = await request('/api/health');
  if (!health.ok) throw new Error('Health check falhou.');
  console.log('OK: API online');

  const registered = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Conta de Teste', email, password })
  });
  if (registered.status !== 201) throw new Error(`Cadastro falhou: ${registered.status} ${await registered.text()}`);
  const registrationCookie = registered.headers.get('set-cookie')?.split(';')[0];
  if (!registrationCookie) throw new Error('Cookie de sessão não foi criado.');
  const createdData = await registered.json();
  userId = createdData.user.id;
  console.log('OK: cadastro e cookie HTTP-only');

  const me = await request('/api/auth/me', {}, registrationCookie);
  if (!me.ok) throw new Error('Sessão recém-criada não foi reconhecida.');
  console.log('OK: rota protegida reconhece a sessão');

  const login = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (!login.ok || !login.headers.get('set-cookie')) throw new Error('Login falhou.');
  const loginCookie = login.headers.get('set-cookie').split(';')[0];
  console.log('OK: login e validação de senha');

  const logout = await request('/api/auth/logout', { method: 'POST' }, loginCookie);
  if (logout.status !== 204) throw new Error('Logout não retornou 204.');
  const afterLogout = await request('/api/auth/me', {}, loginCookie);
  if (afterLogout.status !== 401) throw new Error('Sessão continuou válida após logout.');
  console.log('OK: logout invalida a sessão no navegador');
} finally {
  if (userId) db.prepare('DELETE FROM users WHERE id = ?').run(userId);
}
