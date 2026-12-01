/* ANOTAÇÃO DO PROJETO
 * ROTAS DA APLICAÇÃO: reúne as páginas, aplica o contexto de autenticação e protege as áreas que exigem login.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const TransactionsPage = lazy(() => import('./pages/TransactionsPage'));
const NewTransactionPage = lazy(() => import('./pages/NewTransactionPage'));
const PlanningPage = lazy(() => import('./pages/PlanningPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<RegisterPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>}>
        <Route index element={<OverviewPage />} />
        <Route path="transacoes" element={<TransactionsPage />} />
        <Route path="nova-movimentacao" element={<NewTransactionPage />} />
        <Route path="planejamento" element={<PlanningPage />} />
        <Route path="configuracoes" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<div className="loading-screen">Carregando página...</div>}>
        <AppRoutes />
      </Suspense>
    </AuthProvider>
  );
}
