/* ANOTAÇÃO DO PROJETO
 * PAINÉIS DE PLANEJAMENTO: reúne formulários e componentes para contas recorrentes, orçamentos e metas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Trash2, CalendarClock, PiggyBank, Target, ChartNoAxesColumnIncreasing,
  LoaderCircle, Pause, Play, WalletCards
} from 'lucide-react';
import { apiRequest } from '../services/api';
import './planning.css';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL'
}).format(cents / 100);

const localToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const localMonth = () => localToday().slice(0, 7);
const parseCents = (value) => {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) return null;
  const [whole, fraction = ''] = normalized.split('.');
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
};

export default function PlanningPanel({ onWalletChange }) {
  const [data, setData] = useState({ recurring: [], budgets: [], goals: [], monthly: [], month: localMonth() });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [recurringForm, setRecurringForm] = useState({
    description: '', category: 'Moradia', amount: '', kind: 'fixed',
    frequency: 'monthly', nextDueDate: localToday()
  });
  const [budgetForm, setBudgetForm] = useState({ category: 'Alimentação', limit: '' });
  const [goalForm, setGoalForm] = useState({ name: '', target: '', targetDate: '' });
  const [contributions, setContributions] = useState({});

  const refresh = useCallback(async () => {
    try {
      setData(await apiRequest('/planning'));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function perform(action, successMessage) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(successMessage);
      await refresh();
      onWalletChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addRecurring(event) {
    event.preventDefault();
    const amountCents = parseCents(recurringForm.amount);
    if (!amountCents) return setError('Informe um valor válido para a despesa recorrente.');
    await perform(() => apiRequest('/planning/recurring', {
      method: 'POST', body: JSON.stringify({ ...recurringForm, amountCents })
    }), 'Despesa recorrente cadastrada.');
    setRecurringForm((old) => ({ ...old, description: '', amount: '' }));
  }

  async function saveBudget(event) {
    event.preventDefault();
    const limitCents = parseCents(budgetForm.limit);
    if (!limitCents) return setError('Informe um limite mensal válido.');
    await perform(() => apiRequest('/planning/budgets', {
      method: 'POST', body: JSON.stringify({
        category: budgetForm.category, limitCents, month: localMonth()
      })
    }), 'Orçamento mensal salvo.');
    setBudgetForm((old) => ({ ...old, limit: '' }));
  }

  async function addGoal(event) {
    event.preventDefault();
    const targetCents = parseCents(goalForm.target);
    if (!targetCents) return setError('Informe um valor válido para a meta.');
    await perform(() => apiRequest('/planning/goals', {
      method: 'POST', body: JSON.stringify({
        name: goalForm.name, targetCents, targetDate: goalForm.targetDate || null
      })
    }), 'Meta criada com sucesso.');
    setGoalForm({ name: '', target: '', targetDate: '' });
  }

  async function contribute(goalId) {
    const amountCents = parseCents(contributions[goalId] || '');
    if (!amountCents) return setError('Informe um valor válido para o aporte.');
    await perform(() => apiRequest(`/planning/goals/${goalId}/contributions`, {
      method: 'POST', body: JSON.stringify({ amountCents })
    }), 'Aporte realizado e registrado no extrato.');
    setContributions((old) => ({ ...old, [goalId]: '' }));
  }

  const maxBar = Math.max(1, ...data.monthly.flatMap((item) => [item.incomeCents, item.expenseCents]));

  if (loading) return <section className="panel planning-loading"><LoaderCircle className="spin" /> Carregando planejamento financeiro...</section>;

  return (
    <div className="planning-area">
      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
      {notice && <div className="alert success dashboard-alert" role="status">{notice}</div>}

      <section className="panel planning-panel">
        <div className="panel-heading planning-title"><div><span className="eyebrow">ACOMPANHAMENTO</span><h3>Fluxo financeiro</h3><p className="muted">Comparativo de entradas e saídas dos últimos seis meses.</p></div><ChartNoAxesColumnIncreasing /></div>
        <div className="chart-legend"><span><i className="legend-income" /> Entradas</span><span><i className="legend-expense" /> Saídas</span></div>
        <div className="monthly-chart">
          {data.monthly.map((item) => (
            <div className="chart-month" key={item.month}>
              <div className="chart-bars">
                <div className="chart-bar income-bar" style={{ height: `${Math.max(3, item.incomeCents / maxBar * 100)}%` }} title={`Entradas: ${money(item.incomeCents)}`} />
                <div className="chart-bar expense-bar" style={{ height: `${Math.max(3, item.expenseCents / maxBar * 100)}%` }} title={`Saídas: ${money(item.expenseCents)}`} />
              </div>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel planning-panel">
        <div className="panel-heading planning-title"><div><h3>Contas fixas e variáveis</h3><p className="muted">Cadastre despesas que se repetem. Elas não são lançadas automaticamente no saldo.</p></div><CalendarClock /></div>
        <form className="planning-form" onSubmit={addRecurring}>
          <label className="field">Descrição<input value={recurringForm.description} onChange={(e) => setRecurringForm({ ...recurringForm, description: e.target.value })} placeholder="Ex.: Aluguel, internet" minLength="2" maxLength="100" required /></label>
          <label className="field">Valor (R$)<input value={recurringForm.amount} onChange={(e) => setRecurringForm({ ...recurringForm, amount: e.target.value })} inputMode="decimal" placeholder="0,00" required /></label>
          <label className="field">Categoria<select value={recurringForm.category} onChange={(e) => setRecurringForm({ ...recurringForm, category: e.target.value })}>{['Moradia','Alimentação','Transporte','Saúde','Lazer','Contas','Compras','Outros'].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="field">Tipo<select value={recurringForm.kind} onChange={(e) => setRecurringForm({ ...recurringForm, kind: e.target.value })}><option value="fixed">Fixa</option><option value="variable">Variável</option></select></label>
          <label className="field">Recorrência<select value={recurringForm.frequency} onChange={(e) => setRecurringForm({ ...recurringForm, frequency: e.target.value })}><option value="weekly">Semanal</option><option value="monthly">Mensal</option><option value="yearly">Anual</option></select></label>
          <label className="field">Próximo vencimento<input type="date" value={recurringForm.nextDueDate} onChange={(e) => setRecurringForm({ ...recurringForm, nextDueDate: e.target.value })} required /></label>
          <button className="button-primary planning-submit" disabled={busy}><Plus size={16} /> Cadastrar conta</button>
        </form>
        {data.recurring.length === 0 ? <p className="planning-empty">Nenhuma conta recorrente cadastrada.</p> : (
          <div className="planning-list">
            {data.recurring.map((item) => (
              <article className="planning-row" key={item.id}>
                <span className="planning-icon"><CalendarClock size={18} /></span>
                <div className="planning-row-info"><strong>{item.description}</strong><span>{item.category} · {item.kind === 'fixed' ? 'Fixa' : 'Variável'} · {item.frequency === 'weekly' ? 'Semanal' : item.frequency === 'monthly' ? 'Mensal' : 'Anual'} · vence {new Intl.DateTimeFormat('pt-BR').format(new Date(`${item.nextDueDate}T12:00:00`))}</span></div>
                <strong>{money(item.amountCents)}</strong>
                <button className="icon-button" title={item.active ? 'Pausar conta' : 'Ativar conta'} onClick={() => perform(() => apiRequest(`/planning/recurring/${item.id}`, { method: 'PATCH', body: JSON.stringify({ active: !item.active }) }), item.active ? 'Conta pausada.' : 'Conta ativada.')}>{item.active ? <Pause size={16} /> : <Play size={16} />}</button>
                <button className="icon-button danger" title="Excluir conta" onClick={() => perform(() => apiRequest(`/planning/recurring/${item.id}`, { method: 'DELETE' }), 'Conta removida.')}><Trash2 size={16} /></button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel planning-panel">
        <div className="panel-heading planning-title"><div><h3>Orçamento por categoria</h3><p className="muted">Defina limites mensais e acompanhe os gastos registrados.</p></div><WalletCards /></div>
        <form className="planning-form budget-form" onSubmit={saveBudget}>
          <label className="field">Categoria<select value={budgetForm.category} onChange={(e) => setBudgetForm({ ...budgetForm, category: e.target.value })}>{['Alimentação','Moradia','Transporte','Saúde','Lazer','Contas','Compras','Outros','Reservas'].map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="field">Limite do mês (R$)<input value={budgetForm.limit} onChange={(e) => setBudgetForm({ ...budgetForm, limit: e.target.value })} inputMode="decimal" placeholder="0,00" required /></label>
          <button className="button-primary planning-submit" disabled={busy}><Plus size={16} /> Salvar orçamento</button>
        </form>
        {data.budgets.length === 0 ? <p className="planning-empty">Nenhum limite definido para este mês.</p> : (
          <div className="budget-list">
            {data.budgets.map((item) => {
              const percent = Math.min(100, item.spentCents / item.limitCents * 100);
              const over = item.spentCents > item.limitCents;
              return <article className="budget-item" key={item.id}>
                <div className="budget-top"><strong>{item.category}</strong><span>{money(item.spentCents)} / {money(item.limitCents)}</span></div>
                <div className="budget-track"><div className={over ? 'budget-fill over' : 'budget-fill'} style={{ width: `${percent}%` }} /></div>
                <div className="budget-bottom"><span>{over ? 'Limite ultrapassado' : `${Math.round(percent)}% utilizado`}</span><button className="text-button" onClick={() => perform(() => apiRequest(`/planning/budgets/${item.id}`, { method: 'DELETE' }), 'Orçamento removido.')}>Remover</button></div>
              </article>;
            })}
          </div>
        )}
      </section>

      <section className="panel planning-panel">
        <div className="panel-heading planning-title"><div><h3>Metas e reservas</h3><p className="muted">Aportes simulados são debitados do saldo e aparecem no extrato.</p></div><Target /></div>
        <form className="planning-form goal-form" onSubmit={addGoal}>
          <label className="field">Nome da meta<input value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder="Ex.: Reserva de emergência" minLength="2" maxLength="80" required /></label>
          <label className="field">Valor desejado (R$)<input value={goalForm.target} onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })} inputMode="decimal" placeholder="0,00" required /></label>
          <label className="field">Data desejada<input type="date" value={goalForm.targetDate} onChange={(e) => setGoalForm({ ...goalForm, targetDate: e.target.value })} /></label>
          <button className="button-primary planning-submit" disabled={busy}><Plus size={16} /> Criar meta</button>
        </form>
        {data.goals.length === 0 ? <p className="planning-empty">Crie uma meta para acompanhar sua reserva.</p> : (
          <div className="goal-grid">
            {data.goals.map((goal) => {
              const percent = Math.min(100, goal.savedCents / goal.targetCents * 100);
              return <article className="goal-card" key={goal.id}>
                <div className="goal-heading"><span><PiggyBank size={18} /></span><button className="icon-button danger" title="Excluir meta" onClick={() => perform(() => apiRequest(`/planning/goals/${goal.id}`, { method: 'DELETE' }), 'Meta removida.')}><Trash2 size={15} /></button></div>
                <strong>{goal.name}</strong>
                <div className="goal-values"><b>{money(goal.savedCents)}</b><span>de {money(goal.targetCents)}</span></div>
                <div className="budget-track"><div className="goal-fill" style={{ width: `${percent}%` }} /></div>
                <small>{Math.round(percent)}% concluído {goal.targetDate ? `· até ${new Intl.DateTimeFormat('pt-BR').format(new Date(`${goal.targetDate}T12:00:00`))}` : ''}</small>
                {percent < 100 && <div className="contribution-row"><input aria-label={`Aporte para ${goal.name}`} placeholder="Valor R$" inputMode="decimal" value={contributions[goal.id] || ''} onChange={(e) => setContributions((old) => ({ ...old, [goal.id]: e.target.value }))} /><button className="button-primary" disabled={busy} onClick={() => contribute(goal.id)}>Aportar</button></div>}
                {percent >= 100 && <span className="goal-complete">Meta alcançada!</span>}
              </article>;
            })}
          </div>
        )}
      </section>
    </div>
  );
}
