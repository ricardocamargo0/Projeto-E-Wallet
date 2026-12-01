/* ANOTAÇÃO DO PROJETO
 * ESTRUTURA DO DASHBOARD: reúne navegação, cabeçalho, menu do usuário, avatar com iniciais, alternância de tema e área onde as páginas internas são exibidas.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Plus, ReceiptText, Settings, UserRound, Moon, Sun } from 'lucide-react';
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
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try { return window.localStorage.getItem('ewallet-theme') === 'dark'; }
    catch { return false; }
  });
  const userMenuRef = useRef(null);
  const navigationRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const title = routeTitles[location.pathname] || 'E-Wallet';
  const nameParts = (user?.fullName || '').trim().split(/\s+/).filter(Boolean);
  const userInitials = nameParts.length > 1
    ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
    : (nameParts[0]?.[0] || 'U').toUpperCase();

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

  useEffect(() => {
    try { window.localStorage.setItem('ewallet-theme', isDarkMode ? 'dark' : 'light'); }
    catch { /* O tema continua funcionando durante a sessao mesmo sem armazenamento. */ }
  }, [isDarkMode]);

  async function handleLogout() {
    await logout();
  }

  function handleNavigationPointerDown(event) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const nav = navigationRef.current;
    if (!nav) return;
    dragState.current = { active: true, startX: event.clientX, scrollLeft: nav.scrollLeft, moved: false };
    nav.classList.add('is-dragging');
  }

  function handleNavigationPointerMove(event) {
    const drag = dragState.current;
    const nav = navigationRef.current;
    if (!drag.active || !nav) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 4) drag.moved = true;
    nav.scrollLeft = drag.scrollLeft - delta;
  }

  function handleNavigationPointerUp() {
    dragState.current.active = false;
    navigationRef.current?.classList.remove('is-dragging');
  }

  function preventDraggedNavigation(event) {
    if (!dragState.current.moved) return;
    event.preventDefault();
    event.stopPropagation();
    dragState.current.moved = false;
  }

  return (
    <div className="app-shell" data-theme={isDarkMode ? "dark" : "light"}>
      <aside className="app-sidebar">
        <Brand />
        <span className="nav-caption">MENU PRINCIPAL</span>
        <nav
          ref={navigationRef}
          className="sidebar-navigation"
          aria-label="Menu principal"
          onPointerDown={handleNavigationPointerDown}
          onPointerMove={handleNavigationPointerMove}
          onPointerUp={handleNavigationPointerUp}
          onPointerCancel={handleNavigationPointerUp}
        >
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
              <span className="avatar"><span className="avatar-desktop-initial">{userInitials.charAt(0)}</span><span className="avatar-mobile-initials">{userInitials}</span></span>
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
                <button role="menuitem" className="user-dropdown-item user-theme-toggle" onClick={() => setIsDarkMode((current) => !current)}>
                  {isDarkMode ? <Sun size={17} /> : <Moon size={17} />}
                  {isDarkMode ? 'Tema claro' : 'Tema escuro'}
                </button>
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
