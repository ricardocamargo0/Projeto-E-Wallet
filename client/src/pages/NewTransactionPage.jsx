/* ANOTAÇÃO DO PROJETO
 * NOVA MOVIMENTAÇÃO: coleta os dados de uma entrada ou despesa e envia o registro para validação do backend.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, LoaderCircle, Plus } from 'lucide-react';
import { apiRequest } from '../services/api';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const categories = {
  income: ['Salário', 'Freelance', 'Vendas', 'Investimentos', 'Outros'],
  expense: ['Alimentação', 'Moradia', 'Transporte', 'Saúde', 'Lazer', 'Contas', 'Compras', 'Outros']
};

export default function NewTransactionPage() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ type: 'income', amount: '', description: '', category: 'Salário', occurredAt: today() });

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === 'type' ? { category: categories[value][0] } : {}) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const normalized = form.amount.trim().replace(',', '.');
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) {
      setError('Informe um valor válido, com até duas casas decimais.');
      return;
    }
    const [whole, fraction = ''] = normalized.split('.');
    const amountCents = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
    setSaving(true);
    try {
      await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify({ type: form.type, amountCents, description: form.description.trim(), category: form.category, occurredAt: form.occurredAt })
      });
      setNotice(form.type === 'income' ? 'Entrada registrada com sucesso.' : 'Saída registrada com sucesso.');
      setForm((current) => ({ ...current, amount: '', description: '', occurredAt: today() }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="page-intro"><div><h2>Registrar movimentação</h2><p className="muted">Adicione uma entrada ou saída à sua carteira simulada.</p></div></section>
      {error && <div className="alert error dashboard-alert" role="alert">{error}</div>}
      {notice && <div className="alert success dashboard-alert" role="status"><CheckCircle2 size={17} /> {notice} <button className="text-button" onClick={() => navigate('/dashboard/transacoes')}>Ver transações</button></div>}
      <section className="panel entry-panel standalone-entry">
        <div className="panel-heading"><div><h3>Dados da movimentação</h3><p className="muted">Os valores são fictícios e não movimentam dinheiro real.</p></div></div>
        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="transaction-type">
            <label className={form.type === 'income' ? 'selected income-choice' : ''}><input type="radio" name="type" value="income" checked={form.type === 'income'} onChange={updateForm} /><ArrowDownLeft size={17} /> Entrada</label>
            <label className={form.type === 'expense' ? 'selected expense-choice' : ''}><input type="radio" name="type" value="expense" checked={form.type === 'expense'} onChange={updateForm} /><ArrowUpRight size={17} /> Saída</label>
          </div>
          <div className="form-grid">
            <label className="field">Valor (R$)<input name="amount" inputMode="decimal" placeholder="0,00" value={form.amount} onChange={updateForm} required /></label>
            <label className="field">Descrição<input name="description" placeholder="Ex.: Conta de energia" value={form.description} onChange={updateForm} minLength="2" maxLength="120" required /></label>
            <label className="field">Categoria<select name="category" value={form.category} onChange={updateForm}>{categories[form.type].map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="field">Data<input type="date" name="occurredAt" value={form.occurredAt} onChange={updateForm} required /></label>
          </div>
          <button className="button-primary transaction-submit" type="submit" disabled={saving}>{saving ? <LoaderCircle size={18} className="spin" /> : <Plus size={18} />}{saving ? 'Salvando...' : 'Registrar movimentação'}</button>
        </form>
      </section>
    </>
  );
}
