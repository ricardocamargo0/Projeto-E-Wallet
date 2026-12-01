/* ANOTAÇÃO DO PROJETO
 * VISÃO GERAL: apresenta o resumo financeiro e as informações principais da carteira consultadas na API.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft, ArrowUpRight, ArrowUpRightFromSquare, Eye, EyeOff,
  LoaderCircle, Plus, ReceiptText, Wallet, ChartNoAxesColumnIncreasing,
  CalendarDays, ArrowRight
} from 'lucide-react';
import { apiRequest } from '../services/api';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL'
}).format(cents / 100);
const dateLabel = (value) => new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`));
const monthLabel = (value) => new Intl.DateTimeFormat('pt-BR', {
  month: 'long', year: 'numeric', timeZone: 'UTC'
}).format(new Date(`${value}-01T12:00:00Z`));

export default function OverviewPage() {
  const [data, setData] = useState({ summary: null, transactions: [] });
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [balanceVisible, setBalanceVisible] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([apiRequest('/transactions'), apiRequest('/planning')])
      .then(([transactionsResult, planningResult]) => {
        if (!active) return;
        if (transactionsResult.status === 'fulfilled') {
          setData(transactionsResult.value);
        } else {
          setError(transactionsResult.reason?.message || 'Não foi possível carregar o resumo da carteira.');
        }
        if (planningResult.status === 'fulfilled') {
          setMonthly(planningResult.value.monthly || []);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const summary = data.summary || {
    balanceCents: 0, incomeMonthCents: 0, expenseMonthCents: 0, transactionCount: 0
  };
  const monthResult = summary.incomeMonthCents - summary.expenseMonthCents;
  const maxBar = useMemo(() => Math.max(
    1, ...monthly.flatMap((item) => [item.incomeCents || 0, item.expenseCents || 0])
  ), [monthly]);

  return (
    <>
      <section className="overview-welcome">
        <div>
          <span className="eyebrow">PAINEL FINANCEIRO</span>
          <h2>Bom ter você por aqui.</h2>
          <p>Acompanhe sua carteira e mantenha suas finanças em ordem.</p>
        </div>
        <span className="overview-date"><CalendarDays size={15} />
          {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}
        </span>
      </section>

      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}

      <section className="overview-balance-card">
        <div className="overview-balance-top">
          <div><span className="overview-balance-label">Saldo disponível</span><span className="overview-simulation-tag">SIMULADO</span></div>
          <button className="balance-visibility" type="button" onClick={() => setBalanceVisible((value) => !value)}
            aria-label={balanceVisible ? 'Ocultar saldo' : 'Mostrar saldo'} aria-pressed={!balanceVisible}>
            {balanceVisible ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>
        <div className="overview-balance-value">
          {loading ? <LoaderCircle className="spin" size={24} /> : balanceVisible ? money(summary.balanceCents) : '••••••••'}
        </div>
        <p>Saldo atualizado pelas movimentações registradas nesta carteira.</p>
        <div className="overview-balance-footer">
          <Link className="overview-primary-action" to="/dashboard/nova-movimentacao"><Plus size={17} /> Nova movimentação</Link>
          <Link className="overview-secondary-action" to="/dashboard/transacoes">Ver extrato <ArrowUpRightFromSquare size={15} /></Link>
        </div>
      </section>

      <section className="overview-metric-grid" aria-label="Indicadores do mês">
        <article className="overview-metric-card">
          <span className="overview-metric-icon income"><ArrowDownLeft size={18} /></span>
          <span className="overview-metric-label">Entradas no mês</span>
          <strong>{loading ? '—' : money(summary.incomeMonthCents)}</strong>
          <small>Valores recebidos neste mês</small>
        </article>
        <article className="overview-metric-card">
          <span className="overview-metric-icon expense"><ArrowUpRight size={18} /></span>
          <span className="overview-metric-label">Saídas no mês</span>
          <strong>{loading ? '—' : money(summary.expenseMonthCents)}</strong>
          <small>Valores gastos neste mês</small>
        </article>
        <article className="overview-metric-card">
          <span className="overview-metric-icon result"><Wallet size={18} /></span>
          <span className="overview-metric-label">Resultado do mês</span>
          <strong className={monthResult >= 0 ? 'positive-value' : 'negative-value'}>{loading ? '—' : money(monthResult)}</strong>
          <small>{monthResult >= 0 ? 'Entradas acima das saídas' : 'Saídas acima das entradas'}</small>
        </article>
      </section>

      <section className="overview-lower-grid">
        <article className="panel overview-chart-panel">
          <div className="overview-section-heading">
            <div><span className="eyebrow">VISÃO DE 6 MESES</span><h3>Fluxo financeiro</h3><p>Comparativo entre entradas e saídas.</p></div>
            <span className="overview-heading-icon"><ChartNoAxesColumnIncreasing size={19} /></span>
          </div>
          <div className="overview-chart-legend"><span><i className="income-dot" /> Entradas</span><span><i className="expense-dot" /> Saídas</span></div>
          {monthly.length ? (
            <div className="overview-monthly-chart" role="img" aria-label="Gráfico de barras comparando entradas e saídas dos últimos seis meses">
              {monthly.map((item) => (
                <div className="overview-chart-month" key={item.month}>
                  <div className="overview-chart-bars">
                    <span className="overview-chart-bar income" style={{ height: `${Math.max(3, (item.incomeCents || 0) / maxBar * 100)}%` }}
                      title={`Entradas: ${money(item.incomeCents)}`} />
                    <span className="overview-chart-bar expense" style={{ height: `${Math.max(3, (item.expenseCents || 0) / maxBar * 100)}%` }}
                      title={`Saídas: ${money(item.expenseCents)}`} />
                  </div>
                  <span className="overview-chart-month-label">{item.label}</span>
                </div>
              ))}
            </div>
          ) : <div className="overview-chart-empty">O histórico mensal aparecerá aqui quando houver movimentações.</div>}
          <div className="overview-chart-footnote">Dados calculados a partir das movimentações registradas.</div>
        </article>

        <article className="panel overview-quick-panel">
          <div className="overview-section-heading"><div><span className="eyebrow">ATALHOS</span><h3>Acesso rápido</h3><p>O que você deseja fazer agora?</p></div></div>
          <Link className="overview-quick-link" to="/dashboard/nova-movimentacao">
            <span className="overview-quick-icon"><Plus size={18} /></span><span><strong>Nova movimentação</strong><small>Registre uma entrada ou saída</small></span><ArrowRight size={17} />
          </Link>
          <Link className="overview-quick-link" to="/dashboard/transacoes">
            <span className="overview-quick-icon"><ReceiptText size={18} /></span><span><strong>Consultar extrato</strong><small>Pesquise e filtre lançamentos</small></span><ArrowRight size={17} />
          </Link>
          <Link className="overview-quick-link" to="/dashboard/planejamento">
            <span className="overview-quick-icon"><ChartNoAxesColumnIncreasing size={18} /></span><span><strong>Planejamento</strong><small>Metas, orçamentos e contas</small></span><ArrowRight size={17} />
          </Link>
        </article>
      </section>

      <section className="panel overview-recent-panel">
        <div className="overview-section-heading overview-recent-heading">
          <div><span className="eyebrow">ATIVIDADE DA CONTA</span><h3>Últimas movimentações</h3><p>Seus lançamentos mais recentes.</p></div>
          <Link className="overview-view-all" to="/dashboard/transacoes">Ver todas <ArrowRight size={15} /></Link>
        </div>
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
