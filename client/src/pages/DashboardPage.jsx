import { useAuth } from '../context/AuthContext';
import { ArrowDownLeft, ArrowUpRight, Bell, CreditCard, LogOut, Plus, Wallet } from 'lucide-react';
import Brand from '../components/Brand';

export default function DashboardPage() {
  const { user, logout } = useAuth();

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
        <a className="nav-link" href="#cartoes"><CreditCard size={18} /> Minha carteira</a>
        <div className="sidebar-bottom">
          <div className="demo-tag">MODO SIMULAÇÃO</div>
          <button className="logout-button" onClick={handleLogout}><LogOut size={18} /> Sair da conta</button>
        </div>
      </aside>
      <main className="dashboard-main" id="resumo">
        <header className="dashboard-header">
          <div><span className="eyebrow">SUA CONTA</span><h1>Visão geral</h1></div>
          <div className="user-chip"><span className="avatar">{user?.fullName?.charAt(0)?.toUpperCase()}</span><span>{user?.fullName}</span><Bell size={18} /></div>
        </header>
        <section className="welcome-row">
          <div><p className="muted">Olá, {user?.fullName?.split(' ')[0]} 👋</p><h2>Vamos cuidar dos seus planos?</h2></div>
          <span className="date-label">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date())}</span>
        </section>
        <section className="balance-card">
          <div className="balance-top"><span>Saldo disponível (simulado)</span><span className="balance-icon"><Wallet size={20} /></span></div>
          <h2>R$ 0,00</h2>
          <p>Seu saldo será atualizado quando adicionarmos as movimentações.</p>
          <button className="balance-action" disabled><Plus size={17} /> Nova movimentação <span>Em breve</span></button>
        </section>
        <section className="metric-grid">
          <article className="metric-card"><span className="metric-icon income"><ArrowDownLeft size={19} /></span><span className="muted">Entradas no mês</span><strong>R$ 0,00</strong><small>Sem movimentações ainda</small></article>
          <article className="metric-card"><span className="metric-icon expense"><ArrowUpRight size={19} /></span><span className="muted">Saídas no mês</span><strong>R$ 0,00</strong><small>Sem movimentações ainda</small></article>
          <article className="metric-card"><span className="metric-icon neutral"><CreditCard size={19} /></span><span className="muted">Lançamentos</span><strong>0</strong><small>Histórico da sua carteira</small></article>
        </section>
        <section className="panel" id="transacoes"><div className="panel-heading"><div><h3>Últimas movimentações</h3><p className="muted">Acompanhe as entradas e saídas da sua carteira.</p></div></div><div className="empty-state"><span><Wallet size={25} /></span><strong>Nenhuma movimentação por enquanto</strong><p>Quando criarmos o módulo de transações, seus lançamentos aparecerão aqui.</p></div></section>
        <footer className="dashboard-footer">E-Wallet · Projeto demonstrativo para controle financeiro pessoal.</footer>
      </main>
    </div>
  );
}
