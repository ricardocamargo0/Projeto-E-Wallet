/* ANOTAÇÃO DO PROJETO
 * TELA DE LOGIN: controla os campos, envia as credenciais ao contexto de autenticação e apresenta erros ou estado de carregamento.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GuestLayout from '../components/GuestLayout';
import Field from '../components/Field';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <GuestLayout title="Bem-vindo de volta" subtitle="Entre na sua conta para continuar.">
      <form className="auth-form" onSubmit={submit}>
        {error && <div className="alert error" role="alert">{error}</div>}
        <Field label="E-mail" id="email" type="email" value={form.email} onChange={update} placeholder="voce@email.com" autoComplete="email" />
        <Field label="Senha" id="password" type="password" value={form.password} onChange={update} placeholder="Sua senha" autoComplete="current-password" />
        <button className="button-primary" disabled={busy}>
          {busy ? <LoaderCircle className="spin" size={18} /> : <>Acessar minha conta <ArrowRight size={18} /></>}
        </button>
      </form>
      <p className="auth-switch">Ainda não tem conta? <Link to="/cadastro">Criar cadastro</Link></p>
    </GuestLayout>
  );
}
