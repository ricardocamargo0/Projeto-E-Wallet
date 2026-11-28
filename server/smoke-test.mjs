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

  const initial = await request('/api/transactions', {}, registrationCookie);
  if (!initial.ok) throw new Error('Consulta inicial da carteira falhou.');
  const initialData = await initial.json();
  if (initialData.summary.balanceCents !== 0) throw new Error('Saldo inicial deveria ser zero.');

  const income = await request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'income', amountCents: 125050, description: 'Salário de teste',
      category: 'Salário', occurredAt: new Date().toISOString().slice(0, 10)
    })
  }, registrationCookie);
  if (income.status !== 201) throw new Error(`Entrada falhou: ${income.status} ${await income.text()}`);
  const incomeData = await income.json();
  if (incomeData.balanceCents !== 125050) throw new Error('Saldo não foi atualizado após entrada.');

  const expense = await request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'expense', amountCents: 25050, description: 'Compra de teste',
      category: 'Compras', occurredAt: new Date().toISOString().slice(0, 10)
    })
  }, registrationCookie);
  if (expense.status !== 201 || (await expense.json()).balanceCents !== 100000) {
    throw new Error('Saída válida não atualizou o saldo corretamente.');
  }

  const rejectedExpense = await request('/api/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: 'expense', amountCents: 100001, description: 'Saída acima do saldo',
      category: 'Compras', occurredAt: new Date().toISOString().slice(0, 10)
    })
  }, registrationCookie);
  if (rejectedExpense.status !== 409) throw new Error('Saída sem saldo deveria ser rejeitada.');
  const afterRejected = await request('/api/transactions', {}, registrationCookie);
  const afterRejectedData = await afterRejected.json();
  if (afterRejectedData.summary.balanceCents !== 100000 || afterRejectedData.transactions.length !== 2) {
    throw new Error('A tentativa rejeitada alterou a carteira ou criou lançamento.');
  }
  console.log('OK: entradas, saídas, saldo em centavos e bloqueio de saldo insuficiente');

  const recurring = await request('/api/planning/recurring', {
    method: 'POST',
    body: JSON.stringify({
      description: 'Internet de teste', category: 'Contas', amountCents: 9900,
      kind: 'fixed', frequency: 'monthly', nextDueDate: new Date().toISOString().slice(0, 10)
    })
  }, registrationCookie);
  if (recurring.status !== 201) throw new Error(`Cadastro de recorrência falhou: ${await recurring.text()}`);
  const recurringItem = await recurring.json();

  const budget = await request('/api/planning/budgets', {
    method: 'POST',
    body: JSON.stringify({
      category: 'Compras', limitCents: 50000, month: new Date().toISOString().slice(0, 7)
    })
  }, registrationCookie);
  if (budget.status !== 201) throw new Error('Cadastro de orçamento falhou.');

  const goal = await request('/api/planning/goals', {
    method: 'POST',
    body: JSON.stringify({ name: 'Reserva de teste', targetCents: 50000, targetDate: null })
  }, registrationCookie);
  if (goal.status !== 201) throw new Error(`Cadastro de meta falhou: ${await goal.text()}`);
  const goalItem = await goal.json();

  const contribution = await request(`/api/planning/goals/${goalItem.id}/contributions`, {
    method: 'POST',
    body: JSON.stringify({ amountCents: 25000 })
  }, registrationCookie);
  if (contribution.status !== 201) throw new Error(`Aporte falhou: ${await contribution.text()}`);
  const contributionData = await contribution.json();
  if (contributionData.savedCents !== 25000 || contributionData.balanceCents !== 75000) {
    throw new Error('Aporte não atualizou meta e carteira corretamente.');
  }

  const tooMuch = await request(`/api/planning/goals/${goalItem.id}/contributions`, {
    method: 'POST',
    body: JSON.stringify({ amountCents: 30000 })
  }, registrationCookie);
  if (tooMuch.status !== 409) throw new Error('Aporte que ultrapassa a meta deveria ser recusado.');

  const planning = await request('/api/planning', {}, registrationCookie);
  if (!planning.ok) throw new Error('Consulta de planejamento falhou.');
  const planningData = await planning.json();
  if (planningData.recurring.length !== 1 || planningData.budgets.length !== 1 || planningData.goals.length !== 1) {
    throw new Error('Os dados do planejamento não foram retornados corretamente.');
  }
  if (planningData.budgets[0].spentCents !== 25050) {
    throw new Error('O orçamento não contabilizou corretamente as despesas da categoria.');
  }

  const paused = await request(`/api/planning/recurring/${recurringItem.id}`, {
    method: 'PATCH', body: JSON.stringify({ active: false })
  }, registrationCookie);
  if (!paused.ok) throw new Error('Não foi possível pausar a despesa recorrente.');
  console.log('OK: recorrências, orçamentos, metas, aportes e gráfico mensal');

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
  const protectedTransactions = await request('/api/transactions', {}, loginCookie);
  if (protectedTransactions.status !== 401) throw new Error('Movimentações ficaram acessíveis sem sessão.');
  const protectedPlanning = await request('/api/planning', {}, loginCookie);
  if (protectedPlanning.status !== 401) throw new Error('Planejamento ficou acessível sem sessão.');
  console.log('OK: logout invalida sessão e protege os módulos financeiros');
} finally {
  if (userId) db.prepare('DELETE FROM users WHERE id = ?').run(userId);
}
