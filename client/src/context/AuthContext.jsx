/* ANOTAÇÃO DO PROJETO
 * CONTEXTO DE AUTENTICAÇÃO: mantém o usuário atual e centraliza as ações de consultar sessão, entrar, cadastrar e sair.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    setUser(data.user);
  }

  async function register(details) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details)
    });
    setUser(data.user);
  }

  async function logout() {
    await apiRequest('/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
