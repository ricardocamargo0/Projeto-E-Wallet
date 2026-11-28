import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, Bell, CreditCard, LogOut, Plus, Wallet,
  LoaderCircle, CalendarDays, ReceiptText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import Brand from '../components/Brand';
import './dashboard.css';
import PlanningPanel from './PlanningPanel.jsx';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL'
}).format(cents / 100);

const today = (() => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
})();

const categories = {
  income: ['Salário', 'Freelance', 'Vendas', 'Investimentos', 'Outros'],
  expense: ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Contas', 'Compras', 'Outros']
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState({ summary: null, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    type: 'income', amount: '', description: '', category: 'Salário', occurredAt: today
  });

  const loadTransactions = useCallback(async () => {
    try {
      const result = await apiRequest('/transactions');
      setData(result);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTransactions(); }, [loadTransactions]);

  const summary = data.summary || {
    balanceCents: 0, incomeMonthCents: 0, expenseMonthCents: 0, transactionCount: 0
  };

  const recentTransactions = useMemo(() => data.transactions.slice(0, 12), [data.transactions]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'type' ? { category: categories[value][0] } : {})
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const normalized = form.amount.trim().replace(',', '.');
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) {
      setError('Informe um valor válido, com até duas casas decimais.');
      return;
    }
    const [whole, fraction = ''] = normalized.split('.');
    const amountCents = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
    setSaving(true);
    try {
      await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type: form.type,
          amountCents,
          description: form.description.trim(),
          category: form.category,
          occurredAt: form.occurredAt
        })
      });
      setForm((current) => ({
        ...current, amount: '', description: '', occurredAt: today
      }));
      setNotice(form.type === 'income' ? 'Entrada registrada com sucesso.' : 'Saída registrada com sucesso.');
      await loadTransactions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Brand />
        <span className="nav-caption">MENU PRINCIPAL</span>
        <a className="nav-link active" href="#resumo"><Wallet size={18} /> Visão geral</a>
        <a className="nav-link" href="#transacoes"><ArrowDownLeft size={18} /> Transações</a>
        <a className="nav-link" href="#lancamento"><Plus size={18} /> Nova movimentação</a>
        <a className="nav-link" href="#planejamento"><CalendarDays size={18} /> Planejamento</a>
        <div className="sidebar-bottom">
          <div className="demo-tag">MODO SIMULAÇÃO</div>
          <button className="logout-button" onClick={handleLogout}><LogOut size={18} /> Sair da conta</button>
        </div>
      </aside>

      <main className="dashboard-main" id="resumo">
        <header className="dashboard-header">
          <div><span className="eyebrow">SUA CONTA</span><h1>Visão geral</h1></div>
          <div className="user-chip">
            <span className="avatar">{user?.fullName?.charAt(0)?.toUpperCase()}</span>
            <span>{user?.fullName}</span><Bell size={18} />
          </div>
        </header>

        <section className="welcome-row">
          <div><p className="muted">Olá, {user?.fullName?.split(' ')[0]} 👋</p><h2>Vamos cuidar dos seus planos?</h2></div>
          <span className="date-label">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}</span>
        </section>

        {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
        {notice && <div className="alert success dashboard-alert" role="status">{notice}</div>}

        <section className="balance-card">
          <div className="balance-top"><span>Saldo disponível (simulado)</span><span className="balance-icon"><Wallet size={20} /></span></div>
          <h2>{loading ? 'Carregando...' : money(summary.balanceCents)}</h2>
          <p>Saldo atualizado pelas movimentações registradas nesta carteira.</p>
          <a className="balance-action" href="#lancamento"><Plus size={17} /> Nova movimentação</a>
        </section>

        <section className="metric-grid">
          <article className="metric-card">
            <span className="metric-icon income"><ArrowDownLeft size={19} /></span>
            <span className="muted">Entradas no mês</span>
            <strong>{money(summary.incomeMonthCents)}</strong><small>Somatório do mês atual</small>
          </article>
          <article className="metric-card">
            <span className="metric-icon expense"><ArrowUpRight size={19} /></span>
            <span className="muted">Saídas no mês</span>
            <strong>{money(summary.expenseMonthCents)}</strong><small>Somatório do mês atual</small>
          </article>
          <article className="metric-card">
            <span className="metric-icon neutral"><CreditCard size={19} /></span>
            <span className="muted">Lançamentos</span>
            <strong>{summary.transactionCount}</strong><small>Histórico da sua carteira</small>
          </article>
        </section>

        <section className="panel transaction-panel" id="transacoes">
          <div className="panel-heading"><div><h3>Últimas movimentações</h3><p className="muted">Até 50 lançamentos mais recentes da sua carteira.</p></div></div>
          {loading ? <div className="transaction-loading"><LoaderCircle className="spin" /> Carregando movimentações...</div> :
            recentTransactions.length === 0 ? (
              <div className="empty-state"><span><ReceiptText size={25} /></span><strong>Nenhuma movimentação por enquanto</strong><p>Registre uma entrada ou saída para começar seu controle financeiro.</p></div>
            ) : (
              <div className="transaction-list">
                {recentTransactions.map((item) => (
                  <article className="transaction-row" key={item.id}>
                    <span className={`transaction-symbol ${item.type}`}>{item.type === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
                    <div className="transaction-description"><strong>{item.description}</strong><span>{item.category} · {new Intl.DateTimeFormat('pt-BR').format(new Date(`${item.occurredAt}T12:00:00`))}</span></div>
                    <strong className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '−'} {money(item.amountCents)}</strong>
                  </article>
                ))}
              </div>
            )}
        </section>

        <section className="panel entry-panel" id="lancamento">
          <div className="panel-heading"><div><h3>Nova movimentação</h3><p className="muted">Registre valores fictícios para acompanhar seu orçamento.</p></div><CalendarDays size={20} /></div>
          <form className="transaction-form" onSubmit={handleSubmit}>
            <div className="transaction-type">
              <label className={form.type === 'income' ? 'selected income-choice' : ''}>
                <input type="radio" name="type" value="income" checked={form.type === 'income'} onChange={updateForm} />
                <ArrowDownLeft size={17} /> Entrada
              </label>
              <label className={form.type === 'expense' ? 'selected expense-choice' : ''}>
                <input type="radio" name="type" value="expense" checked={form.type === 'expense'} onChange={updateForm} />
                <ArrowUpRight size={17} /> Saída
              </label>
            </div>
            <div className="form-grid">
              <label className="field">Valor (R$)
                <input name="amount" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={updateForm} required />
              </label>
              <label className="field">Descrição
                <input name="description" placeholder="Ex.: Conta de energia" value={form.description} onChange={updateForm} minLength="2" maxLength="120" required />
              </label>
              <label className="field">Categoria
                <select name="category" value={form.category} onChange={updateForm}>
                  {categories[form.type].map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="field">Data
                <input type="date" name="occurredAt" value={form.occurredAt} onChange={updateForm} required />
              </label>
            </div>
            <button className="button-primary transaction-submit" type="submit" disabled={saving}>
              {saving ? <LoaderCircle size={18} className="spin" /> : <Plus size={18} />}
              {saving ? 'Salvando...' : 'Registrar movimentação'}
            </button>
          </form>
        </section>

        <section id="planejamento"><PlanningPanel onWalletChange={loadTransactions} /></section>

        <footer className="dashboard-footer">E-Wallet · Projeto demonstrativo para controle financeiro pessoal. Nenhuma operação financeira real é realizada.</footer>
      </main>
    </div>
  );
}
