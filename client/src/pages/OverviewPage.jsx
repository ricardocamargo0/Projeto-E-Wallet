import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, CreditCard, LoaderCircle, Plus, ReceiptText, Wallet } from 'lucide-react';
import { apiRequest } from '../services/api';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const dateLabel = (value) => new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`));

export default function OverviewPage() {
  const [data, setData] = useState({ summary: null, transactions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/transactions')
      .then((result) => { if (active) setData(result); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const summary = data.summary || { balanceCents: 0, incomeMonthCents: 0, expenseMonthCents: 0, transactionCount: 0 };

  return (
    <>
      <section className="welcome-row">
        <div><p className="muted">Olá, vamos organizar suas finanças 👋</p><h2>Resumo da sua carteira</h2></div>
        <span className="date-label">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}</span>
      </section>
      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
      <section className="balance-card">
        <div className="balance-top"><span>Saldo disponível (simulado)</span><span className="balance-icon"><Wallet size={20} /></span></div>
        <h2>{loading ? 'Carregando...' : money(summary.balanceCents)}</h2>
        <p>Saldo atualizado pelas movimentações registradas nesta carteira.</p>
        <Link className="balance-action" to="/dashboard/nova-movimentacao"><Plus size={17} /> Nova movimentação</Link>
      </section>
      <section className="metric-grid">
        <article className="metric-card"><span className="metric-icon income"><ArrowDownLeft size={19} /></span><span className="muted">Entradas no mês</span><strong>{money(summary.incomeMonthCents)}</strong><small>Somatório do mês atual</small></article>
        <article className="metric-card"><span className="metric-icon expense"><ArrowUpRight size={19} /></span><span className="muted">Saídas no mês</span><strong>{money(summary.expenseMonthCents)}</strong><small>Somatório do mês atual</small></article>
        <article className="metric-card"><span className="metric-icon neutral"><CreditCard size={19} /></span><span className="muted">Lançamentos</span><strong>{summary.transactionCount}</strong><small>Histórico da sua carteira</small></article>
      </section>
      <section className="panel transaction-panel">
        <div className="panel-heading overview-panel-heading"><div><h3>Últimas movimentações</h3><p className="muted">Os cinco lançamentos mais recentes.</p></div><Link className="text-link" to="/dashboard/transacoes">Ver todas</Link></div>
        {loading ? <div className="transaction-loading"><LoaderCircle className="spin" /> Carregando movimentações...</div> :
          data.transactions.length === 0 ? (
            <div className="empty-state"><span><ReceiptText size={25} /></span><strong>Nenhuma movimentação por enquanto</strong><p>Registre uma entrada ou saída para começar seu controle financeiro.</p></div>
          ) : (
            <div className="transaction-list">
              {data.transactions.slice(0, 5).map((item) => (
                <article className="transaction-row" key={item.id}>
                  <span className={`transaction-symbol ${item.type}`}>{item.type === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
                  <div className="transaction-description"><strong>{item.description}</strong><span>{item.category} · {dateLabel(item.occurredAt)}</span></div>
                  <strong className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '−'} {money(item.amountCents)}</strong>
                </article>
              ))}
            </div>
          )}
      </section>
    </>
  );
}
