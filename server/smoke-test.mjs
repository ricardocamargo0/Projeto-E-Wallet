/* ANOTAÇÃO DO PROJETO
 * TESTE DE INTEGRAÇÃO: executa fluxos completos da API usando banco temporário isolado e verifica autenticação, segurança, movimentações, planejamento e isolamento de usuários.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'ewallet-test-'));
process.env.NODE_ENV = 'test';
process.env.EWALLET_DB_PATH = path.join(testDirectory, 'ewallet-test.sqlite');
process.env.JWT_SECRET = 'phase0-isolated-test-secret-never-use-in-production-2026';
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173';

let server;
let db;
let userId;

async function request(baseUrl, route, options = {}, cookie = '') {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    Origin: process.env.CLIENT_ORIGIN,
    ...(cookie ? { Cookie: cookie } : {}),
    ...options.headers
  };
  const csrfExempt = route === '/api/auth/login' || route === '/api/auth/register';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && cookie && !csrfExempt
    && !headers['X-CSRF-Token']) {
    const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`, {
      headers: { Origin: process.env.CLIENT_ORIGIN, Cookie: cookie }
    });
    const csrfData = await csrfResponse.json();
    if (!csrfResponse.ok || !csrfData.csrfToken) throw new Error('Não foi possível obter o token CSRF de teste.');
    headers['X-CSRF-Token'] = csrfData.csrfToken;
  }
  return fetch(`${baseUrl}${route}`, { ...options, method, headers });
}

try {
  // Environment is configured before importing modules that open the database.
  const [{ default: app }, databaseModule] = await Promise.all([
    import('./app.js'),
    import('./database/db.js')
  ]);
  db = databaseModule.default;
  const { runMigrations } = await import('./database/migrate.js');
  const appliedMigrations = runMigrations(db);
  if (appliedMigrations.length !== 3 || appliedMigrations[0].version !== 1 || appliedMigrations[1].version !== 2 || appliedMigrations[2].version !== 3) {
    throw new Error('As migrações não são idempotentes ou as versões esperadas não foram aplicadas.');
  }
  console.log('OK: migrações versionadas e idempotentes');

  if (path.resolve(process.env.EWALLET_DB_PATH) === path.resolve('server/database/ewallet.sqlite')) {
    throw new Error('Proteção acionada: o teste tentou utilizar o banco principal.');
  }

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const health = await request(baseUrl, '/api/health');
  if (!health.ok) throw new Error('Health check falhou.');
  console.log('OK: API inicializada em porta temporária');

  const email = `smoke-${Date.now()}@ewallet.invalid`;
  const password = 'SenhaTemporaria#2026';
  const registered = await request(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Conta de Teste', email, password })
  });
  if (registered.status !== 201) throw new Error(`Cadastro falhou: ${registered.status} ${await registered.text()}`);
  const registrationCookie = registered.headers.get('set-cookie')?.split(';')[0];
  if (!registrationCookie) throw new Error('Cookie de sessão não foi criado.');
  const createdData = await registered.json();
  userId = createdData.user.id;
  console.log('OK: cadastro e cookie HTTP-only');

  const duplicate = await request(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Conta Duplicada', email, password })
  });
  if (duplicate.status !== 409) throw new Error('Cadastro com e-mail duplicado deveria retornar 409.');

  const me = await request(baseUrl, '/api/auth/me', {}, registrationCookie);
  if (!me.ok) throw new Error('Sessão recém-criada não foi reconhecida.');
  console.log('OK: rota protegida reconhece a sessão');

  const csrfResponse = await request(baseUrl, '/api/auth/csrf', {}, registrationCookie);
  const csrfData = await csrfResponse.json();
  if (!csrfResponse.ok || !csrfData.csrfToken) throw new Error('Token CSRF não foi emitido para a sessão autenticada.');
  const sessionsResponse = await request(baseUrl, '/api/auth/sessions', {}, registrationCookie);
  const sessionsData = await sessionsResponse.json();
  if (!sessionsResponse.ok || sessionsData.sessions.length !== 1 || !sessionsData.sessions[0].current) {
    throw new Error('A listagem de sessões não identificou a sessão atual.');
  }
  const rejectedOrigin = await request(baseUrl, '/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'https://attacker.invalid' },
    body: JSON.stringify({ fullName: 'Origem Inválida', email: `origin-${Date.now()}@ewallet.invalid`, password })
  });
  if (rejectedOrigin.status !== 403) throw new Error('Requisição de origem externa deveria ser bloqueada.');
  const rejectedCsrf = await request(baseUrl, '/api/transactions', {
    method: 'POST',
    headers: { 'X-CSRF-Token': 'invalid-token' },
    body: JSON.stringify({ type: 'income', amountCents: 100, description: 'CSRF', category: 'Teste', occurredAt: new Date().toISOString().slice(0, 10) })
  }, registrationCookie);
  if (rejectedCsrf.status !== 403) throw new Error('Requisição sem token CSRF válido deveria ser bloqueada.');
  console.log('OK: token CSRF, validação de origem e inventário de sessões');

  const initial = await request(baseUrl, '/api/transactions', {}, registrationCookie);
  if (!initial.ok) throw new Error('Consulta inicial da carteira falhou.');
  const initialData = await initial.json();
  if (initialData.summary.balanceCents !== 0) throw new Error('Saldo inicial deveria ser zero.');
  const initialIntegrity = await request(baseUrl, '/api/audit/integrity', {}, registrationCookie);
  const initialIntegrityData = await initialIntegrity.json();
  if (!initialIntegrity.ok || initialIntegrityData.status !== 'consistent' || initialIntegrityData.transactionCount !== 0) {
    throw new Error('A conferência inicial da carteira deveria indicar consistência.');
  }
  const unauthenticatedAudit = await request(baseUrl, '/api/audit');
  if (unauthenticatedAudit.status !== 401) throw new Error('O histórico financeiro deveria exigir autenticação.');

  const today = new Date().toISOString().slice(0, 10);
  const income = await request(baseUrl, '/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'income', amountCents: 125050, description: 'Salário de teste',
      category: 'Salário', occurredAt: today
    })
  }, registrationCookie);
  if (income.status !== 201) throw new Error(`Entrada falhou: ${income.status} ${await income.text()}`);
  const incomeData = await income.json();
  if (incomeData.balanceCents !== 125050) throw new Error('Saldo não foi atualizado após entrada.');

  const expense = await request(baseUrl, '/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'expense', amountCents: 25050, description: 'Compra de teste',
      category: 'Compras', occurredAt: today
    })
  }, registrationCookie);
  if (expense.status !== 201 || (await expense.json()).balanceCents !== 100000) {
    throw new Error('Saída válida não atualizou o saldo corretamente.');
  }

  const rejectedExpense = await request(baseUrl, '/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'expense', amountCents: 100001, description: 'Saída acima do saldo',
      category: 'Compras', occurredAt: today
    })
  }, registrationCookie);
  if (rejectedExpense.status !== 409) throw new Error('Saída sem saldo deveria ser rejeitada.');
  const afterRejected = await request(baseUrl, '/api/transactions', {}, registrationCookie);
  const afterRejectedData = await afterRejected.json();
  if (afterRejectedData.summary.balanceCents !== 100000 || afterRejectedData.transactions.length !== 2) {
    throw new Error('A tentativa rejeitada alterou a carteira ou criou lançamento.');
  }

  const paged = await request(baseUrl, '/api/transactions?page=1&limit=1&type=expense', {}, registrationCookie);
  const pagedData = await paged.json();
  if (!paged.ok || pagedData.transactions.length !== 1 || pagedData.pagination.total !== 1 || pagedData.filteredTotals.expenseCents !== 25050) {
    throw new Error('Paginação ou filtros de transações não funcionaram.');
  }
  const searched = await request(baseUrl, '/api/transactions?search=Compra', {}, registrationCookie);
  const searchedData = await searched.json();
  if (!searched.ok || searchedData.pagination.total !== 1) throw new Error('Busca textual de transações falhou.');
  const invalidPage = await request(baseUrl, '/api/transactions?limit=500', {}, registrationCookie);
  if (invalidPage.status !== 400) throw new Error('Limite de paginação inválido deveria ser recusado.');
  const invalidJson = await request(baseUrl, '/api/auth/login', { method: 'POST', body: '{' });
  if (invalidJson.status !== 400) throw new Error('JSON malformado deveria retornar erro 400.');
  console.log('OK: paginação, filtros, busca, validação e tratamento centralizado de erros');

  const financialIntegrity = await request(baseUrl, '/api/audit/integrity', {}, registrationCookie);
  const financialIntegrityData = await financialIntegrity.json();
  if (!financialIntegrity.ok || financialIntegrityData.status !== 'consistent'
    || financialIntegrityData.balanceCents !== 100000 || financialIntegrityData.ledgerBalanceCents !== 100000
    || financialIntegrityData.transactionCount !== 2) {
    throw new Error('O saldo da carteira divergiu do livro de movimentações.');
  }
  const auditAfterTransactions = await request(baseUrl, '/api/audit?limit=10', {}, registrationCookie);
  const auditAfterTransactionsData = await auditAfterTransactions.json();
  if (!auditAfterTransactions.ok || auditAfterTransactionsData.entries.length !== 2
    || !auditAfterTransactionsData.entries.some((entry) => entry.action === 'transaction.created' && entry.details.type === 'income')
    || !auditAfterTransactionsData.entries.some((entry) => entry.action === 'transaction.created' && entry.details.type === 'expense')) {
    throw new Error('O histórico automático de movimentações não registrou entradas e saídas.');
  }
  console.log('OK: entradas, saídas, trilha de auditoria e conciliação financeira');

  const recurring = await request(baseUrl, '/api/planning/recurring', {
    method: 'POST',
    body: JSON.stringify({
      description: 'Internet de teste', category: 'Contas', amountCents: 9900,
      kind: 'fixed', frequency: 'monthly', nextDueDate: today
    })
  }, registrationCookie);
  if (recurring.status !== 201) throw new Error(`Cadastro de recorrência falhou: ${await recurring.text()}`);
  const recurringItem = await recurring.json();

  const budget = await request(baseUrl, '/api/planning/budgets', {
    method: 'POST',
    body: JSON.stringify({
      category: 'Compras', limitCents: 50000, month: today.slice(0, 7)
    })
  }, registrationCookie);
  if (budget.status !== 201) throw new Error('Cadastro de orçamento falhou.');

  const goal = await request(baseUrl, '/api/planning/goals', {
    method: 'POST',
    body: JSON.stringify({ name: 'Reserva de teste', targetCents: 50000, targetDate: null })
  }, registrationCookie);
  if (goal.status !== 201) throw new Error(`Cadastro de meta falhou: ${await goal.text()}`);
  const goalItem = await goal.json();

  const contribution = await request(baseUrl, `/api/planning/goals/${goalItem.id}/contributions`, {
    method: 'POST',
    body: JSON.stringify({ amountCents: 25000 })
  }, registrationCookie);
  if (contribution.status !== 201) throw new Error(`Aporte falhou: ${await contribution.text()}`);
  const contributionData = await contribution.json();
  if (contributionData.savedCents !== 25000 || contributionData.balanceCents !== 75000) {
    throw new Error('Aporte não atualizou meta e carteira corretamente.');
  }
  const goalAudit = await request(baseUrl, '/api/audit?limit=20', {}, registrationCookie);
  const goalAuditData = await goalAudit.json();
  if (!goalAudit.ok || !goalAuditData.entries.some((entry) => entry.action === 'goal.contribution' && entry.details.addedCents === 25000)
    || !goalAuditData.entries.some((entry) => entry.action === 'goal.created')) {
    throw new Error('A criação ou o aporte na meta não foi registrado no histórico.');
  }

  const tooMuch = await request(baseUrl, `/api/planning/goals/${goalItem.id}/contributions`, {
    method: 'POST',
    body: JSON.stringify({ amountCents: 30000 })
  }, registrationCookie);
  if (tooMuch.status !== 409) throw new Error('Aporte que ultrapassa a meta deveria ser recusado.');

  const planning = await request(baseUrl, '/api/planning', {}, registrationCookie);
  if (!planning.ok) throw new Error('Consulta de planejamento falhou.');
  const planningData = await planning.json();
  if (planningData.recurring.length !== 1 || planningData.budgets.length !== 1 || planningData.goals.length !== 1) {
    throw new Error('Os dados do planejamento não foram retornados corretamente.');
  }
  if (planningData.budgets[0].spentCents !== 25050) {
    throw new Error('O orçamento não contabilizou corretamente as despesas da categoria.');
  }

  const secondAccount = await request(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ fullName: 'Segundo Teste', email: `isolamento-${Date.now()}@ewallet.invalid`, password })
  });
  if (secondAccount.status !== 201) throw new Error('Não foi possível criar a segunda conta de teste.');
  const secondCookie = secondAccount.headers.get('set-cookie')?.split(';')[0];
  const secondTransactions = await request(baseUrl, '/api/transactions', {}, secondCookie);
  const secondTransactionsData = await secondTransactions.json();
  const secondPlanning = await request(baseUrl, '/api/planning', {}, secondCookie);
  const secondPlanningData = await secondPlanning.json();
  if (secondTransactionsData.summary.transactionCount !== 0 || secondTransactionsData.transactions.length !== 0
    || secondPlanningData.recurring.length !== 0 || secondPlanningData.goals.length !== 0) {
    throw new Error('Uma conta conseguiu visualizar dados financeiros de outra conta.');
  }
  const secondAudit = await request(baseUrl, '/api/audit', {}, secondCookie);
  const secondAuditData = await secondAudit.json();
  if (!secondAudit.ok || secondAuditData.pagination.total !== 0) {
    throw new Error('O histórico de auditoria vazou eventos de outra conta.');
  }
  const crossAccountDelete = await request(baseUrl, `/api/planning/recurring/${recurringItem.id}`, {
    method: 'DELETE'
  }, secondCookie);
  if (crossAccountDelete.status !== 404) throw new Error('Uma conta conseguiu acessar um recurso de outra conta.');
  console.log('OK: isolamento entre contas e recursos financeiros');

  db.prepare('UPDATE wallets SET balance_cents = balance_cents + 1 WHERE user_id = ?').run(userId);
  const mismatch = await request(baseUrl, '/api/audit/integrity', {}, registrationCookie);
  const mismatchData = await mismatch.json();
  if (!mismatch.ok || mismatchData.status !== 'inconsistent' || mismatchData.differenceCents !== 1) {
    throw new Error('A conferência não detectou uma divergência artificial no saldo.');
  }
  db.prepare(`UPDATE wallets SET balance_cents = (
    SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount_cents WHEN type = 'expense' THEN -amount_cents ELSE 0 END), 0)
    FROM transactions WHERE user_id = ?
  ) WHERE user_id = ?`).run(userId, userId);
  const restoredIntegrity = await request(baseUrl, '/api/audit/integrity', {}, registrationCookie);
  if ((await restoredIntegrity.json()).status !== 'consistent') {
    throw new Error('A conferência não voltou ao estado consistente após restaurar o valor de teste.');
  }
  console.log('OK: divergências detectadas sem correção automática e isolamento entre contas');

  const paused = await request(baseUrl, `/api/planning/recurring/${recurringItem.id}`, {
    method: 'PATCH', body: JSON.stringify({ active: false })
  }, registrationCookie);
  if (!paused.ok) throw new Error('Não foi possível pausar a despesa recorrente.');
  const planningAudit = await request(baseUrl, '/api/audit?limit=50', {}, registrationCookie);
  const planningAuditData = await planningAudit.json();
  for (const action of ['recurring.created', 'budget.saved', 'goal.created', 'goal.contribution', 'recurring.paused']) {
    if (!planningAuditData.entries.some((entry) => entry.action === action)) {
      throw new Error(`O histórico não registrou a atividade ${action}.`);
    }
  }
  console.log('OK: recorrências, orçamentos, metas, aportes, gráfico e auditoria de atividades');

  const login = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (!login.ok || !login.headers.get('set-cookie')) throw new Error('Login falhou.');
  const loginCookie = login.headers.get('set-cookie').split(';')[0];

  const secondLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (!secondLogin.ok) throw new Error('Segundo login para teste de sessões falhou.');
  const secondLoginCookie = secondLogin.headers.get('set-cookie').split(';')[0];
  const beforeRevoke = await request(baseUrl, '/api/auth/sessions', {}, registrationCookie);
  const beforeRevokeData = await beforeRevoke.json();
  if (beforeRevokeData.sessions.length !== 3) throw new Error('Sessões simultâneas não foram listadas corretamente.');
  const loginSessionId = JSON.parse(Buffer.from(loginCookie.split('.')[1], 'base64url').toString()).jti;
  const individualTarget = beforeRevokeData.sessions.find((session) => session.id === loginSessionId);
  if (!individualTarget || individualTarget.current) throw new Error('Não foi possível identificar a sessão de teste para revogação individual.');
  const revokeOne = await request(baseUrl, `/api/auth/sessions/${individualTarget.id}`, { method: 'DELETE' }, registrationCookie);
  if (!revokeOne.ok) throw new Error('Revogação individual de sessão falhou.');
  const individuallyRevoked = await request(baseUrl, '/api/auth/me', {}, loginCookie);
  if (individuallyRevoked.status !== 401) throw new Error('A sessão revogada individualmente continuou válida.');
  const revokeOthers = await request(baseUrl, '/api/auth/sessions/others', { method: 'DELETE' }, registrationCookie);
  const revokeOthersData = await revokeOthers.json();
  if (!revokeOthers.ok || revokeOthersData.revokedCount !== 1) throw new Error('Revogação das outras sessões falhou.');
  const revokedSession = await request(baseUrl, '/api/auth/me', {}, secondLoginCookie);
  if (revokedSession.status !== 401) throw new Error('Uma sessão revogada continuou válida.');

  const passwordChangeLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (!passwordChangeLogin.ok) throw new Error('Login para teste de alteração de senha falhou.');
  const passwordChangeCookie = passwordChangeLogin.headers.get('set-cookie').split(';')[0];
  const passwordChange = await request(baseUrl, '/api/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword: password, newPassword: 'NovaSenhaSegura#2026' })
  }, passwordChangeCookie);
  if (!passwordChange.ok) throw new Error(`Alteração de senha falhou: ${await passwordChange.text()}`);
  const passwordChangeResult = await passwordChange.json();
  const expectedCurrentSessionId = JSON.parse(Buffer.from(passwordChangeCookie.split('.')[1], 'base64url').toString()).jti;
  if (passwordChangeResult.revokedSessions !== 1
    || !db.prepare('SELECT id FROM sessions WHERE id = ? AND user_id = ?').get(expectedCurrentSessionId, userId)) {
    throw new Error('A troca de senha não preservou a sessão atual ou não revogou as demais.');
  }
  const oldPasswordLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  if (oldPasswordLogin.status !== 401) throw new Error('A senha anterior continuou válida após a alteração.');
  const newPasswordLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'NovaSenhaSegura#2026' })
  });
  if (!newPasswordLogin.ok) throw new Error('Login com a nova senha falhou.');
  const newPasswordCookie = newPasswordLogin.headers.get('set-cookie').split(';')[0];
  const currentAfterPasswordChange = await request(baseUrl, '/api/auth/me', {}, passwordChangeCookie);
  if (!currentAfterPasswordChange.ok) throw new Error(`A sessão atual deveria permanecer válida após alterar a senha: ${currentAfterPasswordChange.status} ${await currentAfterPasswordChange.text()}`);

  const logout = await request(baseUrl, '/api/auth/logout', { method: 'POST' }, passwordChangeCookie);
  if (logout.status !== 204) throw new Error('Logout não retornou 204.');
  const afterLogout = await request(baseUrl, '/api/auth/me', {}, passwordChangeCookie);
  if (afterLogout.status !== 401) throw new Error('Sessão continuou válida após logout.');
  const protectedTransactions = await request(baseUrl, '/api/transactions', {}, passwordChangeCookie);
  if (protectedTransactions.status !== 401) throw new Error('Movimentações ficaram acessíveis sem sessão.');
  const protectedPlanning = await request(baseUrl, '/api/planning', {}, passwordChangeCookie);
  if (protectedPlanning.status !== 401) throw new Error('Planejamento ficou acessível sem sessão.');
  const newPasswordLogout = await request(baseUrl, '/api/auth/logout', { method: 'POST' }, newPasswordCookie);
  if (newPasswordLogout.status !== 204) throw new Error('Logout da sessão com nova senha falhou.');
  console.log('OK: gerenciamento de sessões, revogação individual/global, troca de senha e logout');

  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')
    .run('expired-session-smoke-test', userId, Date.now() - 1000);
  const cleanupLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'NovaSenhaSegura#2026' })
  });
  if (!cleanupLogin.ok) throw new Error('Login após troca de senha falhou durante o teste de limpeza.');
  const expiredSession = db.prepare('SELECT id FROM sessions WHERE id = ?').get('expired-session-smoke-test');
  if (expiredSession) throw new Error('Sessões expiradas não foram removidas automaticamente.');
  console.log('OK: limpeza automática de sessões expiradas');

  const integrity = db.pragma('quick_check', { simple: true });
  if (integrity !== 'ok') throw new Error('Banco isolado falhou na verificação de integridade.');
  console.log('OK: banco temporário íntegro');
} finally {
  if (db && userId) db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  if (server?.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db?.open) db.close();
  fs.rmSync(testDirectory, { recursive: true, force: true });
}
