import { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, LoaderCircle, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../services/api';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const dateLabel = (value) => new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`));

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('all');

  useEffect(() => {
    let active = true;
    apiRequest('/transactions')
      .then((data) => { if (active) setItems(data.transactions || []); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [items]);
  const months = useMemo(() => [...new Set(items.map((item) => item.occurredAt.slice(0, 7)))].sort().reverse(), [items]);
  const filtered = useMemo(() => items.filter((item) => {
    const matchesSearch = `${item.description} ${item.category}`.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'));
    return matchesSearch && (type === 'all' || item.type === type)
      && (category === 'all' || item.category === category)
      && (month === 'all' || item.occurredAt.startsWith(month));
  }), [items, search, type, category, month]);

  const totalIncome = filtered.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amountCents, 0);
  const totalExpense = filtered.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amountCents, 0);

  return (
    <>
      <section className="page-intro"><div><h2>Histórico de transações</h2><p className="muted">Consulte e filtre os lançamentos da sua carteira.</p></div><span className="records-count">{filtered.length} de {items.length} registros</span></section>
      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
      <section className="transaction-summary-grid">
        <article className="metric-card"><span className="muted">Entradas filtradas</span><strong className="transaction-amount income">{money(totalIncome)}</strong></article>
        <article className="metric-card"><span className="muted">Saídas filtradas</span><strong className="transaction-amount expense">{money(totalExpense)}</strong></article>
        <article className="metric-card"><span className="muted">Resultado do filtro</span><strong>{money(totalIncome - totalExpense)}</strong></article>
      </section>
      <section className="panel transaction-panel">
        <div className="panel-heading"><div><h3>Movimentações</h3><p className="muted">A API disponibiliza os 50 lançamentos mais recentes.</p></div><SlidersHorizontal size={19} /></div>
        <div className="transaction-filters">
          <label className="search-field"><Search size={17} /><input aria-label="Buscar descrição ou categoria" placeholder="Buscar movimentação..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <select aria-label="Filtrar por tipo" value={type} onChange={(e) => setType(e.target.value)}><option value="all">Todos os tipos</option><option value="income">Entradas</option><option value="expense">Saídas</option></select>
          <select aria-label="Filtrar por categoria" value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">Todas as categorias</option>{categories.map((value) => <option key={value}>{value}</option>)}</select>
          <select aria-label="Filtrar por mês" value={month} onChange={(e) => setMonth(e.target.value)}><option value="all">Todos os meses</option>{months.map((value) => <option key={value} value={value}>{new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T12:00:00Z`))}</option>)}</select>
        </div>
        {loading ? <div className="transaction-loading"><LoaderCircle className="spin" /> Carregando transações...</div> :
          filtered.length === 0 ? <div className="empty-state"><span><Search size={24} /></span><strong>Nenhuma transação encontrada</strong><p>Altere os filtros ou registre uma nova movimentação.</p></div> : (
            <div className="transaction-list">
              {filtered.map((item) => (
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
