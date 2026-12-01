/* ANOTAÇÃO DO PROJETO
 * PROTEÇÃO DE ROTAS: aguarda a verificação da sessão e só exibe o conteúdo privado quando existe um usuário autenticado.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Carregando sua carteira...</div>;
  return user ? children : <Navigate to="/login" replace />;
}
