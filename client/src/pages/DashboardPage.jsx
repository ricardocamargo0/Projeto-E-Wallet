import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Plus, ReceiptText, Settings, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Brand from '../components/Brand';
import './dashboard.css';

const routeTitles = {
  '/dashboard': 'Visão geral',
  '/dashboard/transacoes': 'Transações',
  '/dashboard/nova-movimentacao': 'Nova movimentação',
  '/dashboard/planejamento': 'Planejamento financeiro',
  '/dashboard/configuracoes': 'Configurações'
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const title = routeTitles[location.pathname] || 'E-Wallet';

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) setUserMenuOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setUserMenuOpen(false);
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  useEffect(() => setUserMenuOpen(false), [location.pathname]);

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
          <div className="user-menu-wrap" ref={userMenuRef}>
            <button className={`user-chip user-menu-trigger ${userMenuOpen ? 'is-open' : ''}`} type="button"
              aria-haspopup="menu" aria-expanded={userMenuOpen} onClick={() => setUserMenuOpen((open) => !open)}>
              <span className="avatar">{user?.fullName?.charAt(0)?.toUpperCase()}</span>
              <span className="user-chip-name">{user?.fullName}</span>
              <ChevronDown size={16} className="user-menu-chevron" />
            </button>
            {userMenuOpen && (
              <div className="user-dropdown" role="menu">
                <div className="user-dropdown-profile">
                  <span className="avatar"><UserRound size={17} /></span>
                  <div><strong>{user?.fullName}</strong><span>{user?.email}</span></div>
                </div>
                <div className="user-dropdown-divider" />
                <button role="menuitem" className="user-dropdown-item" onClick={() => navigate('/dashboard/configuracoes')}>
                  <Settings size={17} /> Configurações da conta
                </button>
                <button role="menuitem" className="user-dropdown-item user-dropdown-logout" onClick={handleLogout}>
                  <LogOut size={17} /> Sair da conta
                </button>
              </div>
            )}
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
