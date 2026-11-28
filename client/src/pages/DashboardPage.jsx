import { Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Plus, ReceiptText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Brand from '../components/Brand';
import './dashboard.css';

const routeTitles = {
  '/dashboard': 'Visão geral',
  '/dashboard/transacoes': 'Transações',
  '/dashboard/nova-movimentacao': 'Nova movimentação',
  '/dashboard/planejamento': 'Planejamento financeiro'
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const title = routeTitles[location.pathname] || 'E-Wallet';

  async function handleLogout() {
    await logout();
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Brand />
        <span className="nav-caption">MENU PRINCIPAL</span>
        <nav className="sidebar-navigation" aria-label="Menu principal">
          <NavLink end to="/dashboard" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <LayoutDashboard size={18} /> Visão geral
          </NavLink>
          <NavLink to="/dashboard/transacoes" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <ReceiptText size={18} /> Transações
          </NavLink>
          <NavLink to="/dashboard/nova-movimentacao" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <Plus size={18} /> Nova movimentação
          </NavLink>
          <NavLink to="/dashboard/planejamento" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <CalendarDays size={18} /> Planejamento
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-tag">MODO SIMULAÇÃO</div>
          <button className="logout-button" onClick={handleLogout}><LogOut size={18} /> Sair da conta</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div><span className="eyebrow">SUA CONTA</span><h1>{title}</h1></div>
          <div className="user-chip">
            <span className="avatar">{user?.fullName?.charAt(0)?.toUpperCase()}</span>
            <span>{user?.fullName}</span>
          </div>
        </header>

        <div className="dashboard-content">
          <Suspense fallback={<div className="page-loading">Carregando seção...</div>}>
            <Outlet />
          </Suspense>
        </div>

        <footer className="dashboard-footer">E-Wallet · Projeto demonstrativo para controle financeiro pessoal. Nenhuma operação financeira real é realizada.</footer>
      </main>
    </div>
  );
}
