/* ANOTAÇÃO DO PROJETO
 * HISTÓRICO DE MOVIMENTAÇÕES: consulta transações e apresenta busca, filtros e paginação dos resultados.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, LoaderCircle, Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiRequest } from '../services/api';

const money = (cents = 0) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const dateLabel = (value) => new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`));

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [months, setMonths] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, totalPages: 0 });
  const [totals, setTotals] = useState({ incomeCents: 0, expenseCents: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('all');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(pagination.page), limit: String(pagination.limit) });
    if (search.trim()) params.set('search', search.trim());
    if (type !== 'all') params.set('type', type);
    if (category !== 'all') params.set('category', category);
    if (month !== 'all') params.set('month', month);
    setLoading(true);
    apiRequest(`/transactions?${params.toString()}`)
      .then((data) => {
        if (!active) return;
        setItems(data.transactions || []);
        setPagination((current) => ({ ...current, ...(data.pagination || {}) }));
        setCategories(data.filters?.categories || []);
        setMonths(data.filters?.months || []);
        setTotals(data.filteredTotals || { incomeCents: 0, expenseCents: 0 });
        setError('');
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, type, category, month, pagination.page, pagination.limit]);

  function changeFilter(setter, value) {
    setter(value);
    setPagination((current) => ({ ...current, page: 1 }));
  }

  const totalPages = pagination.totalPages || 0;
  return (
    <>
      <section className="page-intro"><div><h2>Histórico de transações</h2><p className="muted">Consulte e filtre todos os lançamentos da sua carteira.</p></div><span className="records-count">{pagination.total} registros</span></section>
      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
      <section className="transaction-summary-grid">
        <article className="metric-card"><span className="muted">Entradas filtradas</span><strong className="transaction-amount income">{money(totals.incomeCents)}</strong></article>
        <article className="metric-card"><span className="muted">Saídas filtradas</span><strong className="transaction-amount expense">{money(totals.expenseCents)}</strong></article>
        <article className="metric-card"><span className="muted">Resultado do filtro</span><strong>{money(totals.incomeCents - totals.expenseCents)}</strong></article>
      </section>
      <section className="panel transaction-panel">
        <div className="panel-heading"><div><h3>Movimentações</h3><p className="muted">Filtros e paginação processados pela API.</p></div><SlidersHorizontal size={19} /></div>
        <div className="transaction-filters">
          <label className="search-field"><Search size={17} /><input aria-label="Buscar descrição ou categoria" placeholder="Buscar movimentação..." value={search} onChange={(e) => changeFilter(setSearch, e.target.value)} /></label>
          <select aria-label="Filtrar por tipo" value={type} onChange={(e) => changeFilter(setType, e.target.value)}><option value="all">Todos os tipos</option><option value="income">Entradas</option><option value="expense">Saídas</option></select>
          <select aria-label="Filtrar por categoria" value={category} onChange={(e) => changeFilter(setCategory, e.target.value)}><option value="all">Todas as categorias</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <select aria-label="Filtrar por mês" value={month} onChange={(e) => changeFilter(setMonth, e.target.value)}><option value="all">Todos os meses</option>{months.map((value) => <option key={value} value={value}>{new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}-01T12:00:00Z`))}</option>)}</select>
        </div>
        {loading ? <div className="transaction-loading"><LoaderCircle className="spin" /> Carregando transações...</div> :
          items.length === 0 ? <div className="empty-state"><span><Search size={24} /></span><strong>Nenhuma transação encontrada</strong><p>Altere os filtros ou registre uma nova movimentação.</p></div> : (
            <div className="transaction-list">
              {items.map((item) => (
                <article className="transaction-row" key={item.id}>
                  <span className={`transaction-symbol ${item.type}`}>{item.type === 'income' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
                  <div className="transaction-description"><strong>{item.description}</strong><span>{item.category} · {dateLabel(item.occurredAt)}</span></div>
                  <strong className={`transaction-amount ${item.type}`}>{item.type === 'income' ? '+' : '−'} {money(item.amountCents)}</strong>
                </article>
              ))}
            </div>
          )}
        <div className="transaction-pagination">
          <span className="muted">Página {pagination.page} de {Math.max(1, totalPages)} · {pagination.total} registros</span>
          <div>
            <button type="button" className="icon-button" aria-label="Página anterior" disabled={loading || pagination.page <= 1} onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}><ChevronLeft size={18} /></button>
            <button type="button" className="icon-button" aria-label="Próxima página" disabled={loading || pagination.page >= totalPages} onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}><ChevronRight size={18} /></button>
          </div>
        </div>
      </section>
    </>
  );
}
