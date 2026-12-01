/* ANOTAÇÃO DO PROJETO
 * TELA DE CADASTRO: coleta os dados, confere se as senhas coincidem e solicita a criação da conta pela API.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import GuestLayout from '../components/GuestLayout';
import Field from '../components/Field';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    setBusy(true);
    try {
      await register({ fullName: form.fullName, email: form.email, password: form.password });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <GuestLayout title="Crie sua conta" subtitle="Comece a organizar sua vida financeira.">
      <form className="auth-form" onSubmit={submit}>
        {error && <div className="alert error" role="alert">{error}</div>}
        <Field label="Nome completo" id="fullName" value={form.fullName} onChange={update} placeholder="Como podemos chamar você?" autoComplete="name" />
        <Field label="E-mail" id="email" type="email" value={form.email} onChange={update} placeholder="voce@email.com" autoComplete="email" />
        <Field label="Senha (mínimo 8 caracteres)" id="password" type="password" value={form.password} onChange={update} placeholder="Crie uma senha" autoComplete="new-password" />
        <Field label="Confirmar senha" id="confirmPassword" type="password" value={form.confirmPassword} onChange={update} placeholder="Digite novamente" autoComplete="new-password" />
        <button className="button-primary" disabled={busy}>
          {busy ? <LoaderCircle className="spin" size={18} /> : <>Criar minha conta <ArrowRight size={18} /></>}
        </button>
      </form>
      <p className="auth-switch">Já tem cadastro? <Link to="/login">Fazer login</Link></p>
    </GuestLayout>
  );
}
