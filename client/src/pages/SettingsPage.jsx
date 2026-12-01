/* ANOTAÇÃO DO PROJETO
 * CONFIGURAÇÕES DA CONTA: reúne opções de segurança, sessões, alteração de senha e informações de auditoria.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, BadgeCheck, KeyRound, MonitorSmartphone, RefreshCw, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

function formatDate(value) {
  if (!value) return 'Data indispon?vel';
  const normalized = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const hasTimezone = typeof normalized === 'string' && /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);
  const date = typeof normalized === 'number' ? new Date(normalized) : new Date(hasTimezone ? normalized : `${normalized}Z`);
  if (Number.isNaN(date.getTime())) return 'Data indispon?vel';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [revoking, setRevoking] = useState('');
  const [auditEntries, setAuditEntries] = useState([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [loadingAudit, setLoadingAudit] = useState(true);
  const [auditError, setAuditError] = useState('');
  const [integrity, setIntegrity] = useState(null);
  const [loadingIntegrity, setLoadingIntegrity] = useState(true);

  const formatMoney = (cents) => new Intl.NumberFormat('pt-BR', {
    style: 'currency', currency: 'BRL'
  }).format((cents || 0) / 100);

  function describeAudit(entry) {
    const details = entry.details || {};
    const labels = {
      'transaction.created': details.type === 'income' ? 'Entrada registrada' : 'Saída registrada',
      'goal.created': 'Meta criada',
      'goal.contribution': 'Aporte realizado',
      'goal.deleted': 'Meta removida',
      'budget.saved': 'Orçamento salvo',
      'budget.updated': 'Orçamento atualizado',
      'budget.deleted': 'Orçamento removido',
      'recurring.created': 'Despesa recorrente criada',
      'recurring.paused': 'Despesa recorrente pausada',
      'recurring.activated': 'Despesa recorrente reativada',
      'recurring.deleted': 'Despesa recorrente removida'
    };
    const action = String(entry.action || '');
    const title = labels[action] || 'Atividade da conta';
    let description = details.description || details.name || details.category || '';
    if (action === 'goal.contribution') description = details.name || 'Meta de economia';
    if (action.startsWith('budget.')) description = [details.category, details.month].filter(Boolean).join(' • ');
    const amount = details.amountCents ?? details.addedCents ?? details.limitCents;
    return { title, description, amount: Number.isFinite(amount) ? formatMoney(amount) : '' };
  }

  async function loadFinancialAudit() {
    setLoadingAudit(true);
    setLoadingIntegrity(true);
    setAuditError('');
    try {
      const [auditData, integrityData] = await Promise.all([
        apiRequest('/audit?limit=20'),
        apiRequest('/audit/integrity')
      ]);
      setAuditEntries(Array.isArray(auditData.entries) ? auditData.entries : []);
      setAuditTotal(Number(auditData.pagination?.total || 0));
      setIntegrity(integrityData);
    } catch (error) {
      setAuditError(error.message);
    } finally {
      setLoadingAudit(false);
      setLoadingIntegrity(false);
    }
  }

  async function loadSessions() {
    setLoadingSessions(true);
    setSessionError('');
    try {
      const data = await apiRequest('/auth/sessions');
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
    } catch (error) {
      setSessionError(error.message);
    } finally {
      setLoadingSessions(false);
    }
  }

  useEffect(() => { loadSessions(); loadFinancialAudit(); }, []);

  async function revokeSession(sessionId) {
    setRevoking(sessionId);
    setSessionError('');
    try {
      await apiRequest(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
      await loadSessions();
    } catch (error) {
      setSessionError(error.message);
    } finally {
      setRevoking('');
    }
  }

  async function revokeOthers() {
    setRevoking('others');
    setSessionError('');
    try {
      await apiRequest('/auth/sessions/others', { method: 'DELETE' });
      await loadSessions();
    } catch (error) {
      setSessionError(error.message);
    } finally {
      setRevoking('');
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('A confirmação não corresponde à nova senha.');
      return;
    }
    setPasswordLoading(true);
    try {
      const result = await apiRequest('/auth/password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword
        })
      });
      setPasswordMessage(`Senha alterada. ${result.revokedSessions} outra(s) sessão(ões) encerrada(s).`);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      await loadSessions();
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <section>
      <div className="page-intro">
        <div><h2>Configurações da conta</h2><p>Gerencie seus dados, senha e dispositivos conectados.</p></div>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading"><h3>Dados do perfil</h3><p>Informações utilizadas nesta conta do E-Wallet.</p></div>
        <div className="settings-profile-row"><span className="settings-icon"><UserRound size={20} /></span><div><small>Nome completo</small><strong>{user?.fullName || '—'}</strong></div></div>
        <div className="settings-profile-row"><span className="settings-icon"><UserRound size={20} /></span><div><small>E-mail</small><strong>{user?.email || '—'}</strong></div></div>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading"><h3><KeyRound size={17} /> Alterar senha</h3><p>Use uma senha exclusiva com pelo menos 10 caracteres.</p></div>
        <form className="security-password-form" onSubmit={handlePasswordChange}>
          <label>Senha atual<input type="password" autoComplete="current-password" minLength="8" maxLength="72" required value={passwords.currentPassword} onChange={(event) => setPasswords((value) => ({ ...value, currentPassword: event.target.value }))} /></label>
          <label>Nova senha<input type="password" autoComplete="new-password" minLength="10" maxLength="72" required value={passwords.newPassword} onChange={(event) => setPasswords((value) => ({ ...value, newPassword: event.target.value }))} /></label>
          <label>Confirmar nova senha<input type="password" autoComplete="new-password" minLength="10" maxLength="72" required value={passwords.confirmPassword} onChange={(event) => setPasswords((value) => ({ ...value, confirmPassword: event.target.value }))} /></label>
          {passwordError && <p className="security-feedback error" role="alert">{passwordError}</p>}
          {passwordMessage && <p className="security-feedback success" role="status">{passwordMessage}</p>}
          <button className="button-primary security-submit" type="submit" disabled={passwordLoading}>{passwordLoading ? 'Salvando...' : 'Atualizar senha'}</button>
        </form>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading security-sessions-heading">
          <div><h3><MonitorSmartphone size={17} /> Sessões ativas</h3><p>Confira os dispositivos conectados à sua conta.</p></div>
          <button type="button" className="text-button" onClick={loadSessions} disabled={loadingSessions}>Atualizar</button>
        </div>
        {sessionError && <p className="security-feedback error" role="alert">{sessionError}</p>}
        {loadingSessions ? <p className="security-muted">Carregando sessões...</p> : sessions.length === 0 ? <p className="security-muted">Nenhuma sessão ativa encontrada.</p> : (
          <div className="security-session-list">
            {sessions.map((session) => (
              <div className="security-session-row" key={session.id}>
                <span className="settings-icon"><MonitorSmartphone size={19} /></span>
                <div className="security-session-info">
                  <strong>{session.current ? 'Este dispositivo' : 'Outro dispositivo'}</strong>
                  <span>Iniciada em {formatDate(session.createdAt)}</span>
                  <small>Expira em {formatDate(session.expiresAt)}</small>
                </div>
                {session.current ? <span className="security-current-label">Sessão atual</span> : (
                  <button type="button" className="security-revoke-button" aria-label="Encerrar sessão" disabled={Boolean(revoking)} onClick={() => revokeSession(session.id)}>
                    <Trash2 size={16} /> {revoking === session.id ? 'Encerrando...' : 'Encerrar'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {sessions.some((session) => !session.current) && (
          <button type="button" className="security-revoke-all" disabled={Boolean(revoking)} onClick={revokeOthers}>
            {revoking === 'others' ? 'Encerrando sessões...' : 'Encerrar todas as outras sessões'}
          </button>
        )}
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading security-sessions-heading">
          <div><h3><BadgeCheck size={17} /> Conferência financeira</h3><p>Compara o saldo da carteira com o resultado das movimentações.</p></div>
          <button type="button" className="text-button security-refresh" onClick={loadFinancialAudit} disabled={loadingAudit || loadingIntegrity}>
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>
        {loadingIntegrity ? <p className="security-muted">Conferindo os valores...</p> : integrity && (
          <div className={`integrity-status ${integrity.status}`}>
            {integrity.status === 'consistent' ? <BadgeCheck size={19} /> : <AlertTriangle size={19} />}
            <div><strong>{integrity.status === 'consistent' ? 'Carteira consistente' : 'Divergência encontrada'}</strong>
              <span>{integrity.status === 'consistent' ? 'O saldo confere com o histórico de entradas e saídas.' : 'O saldo atual não corresponde ao resultado do livro de movimentações.'}</span>
            </div>
          </div>
        )}
        {integrity && (
          <div className="integrity-values">
            <div><small>Saldo da carteira</small><strong>{formatMoney(integrity.balanceCents)}</strong></div>
            <div><small>Saldo calculado pelo histórico</small><strong>{formatMoney(integrity.ledgerBalanceCents)}</strong></div>
            <div><small>Diferença</small><strong className={integrity.differenceCents === 0 ? 'integrity-zero' : 'integrity-difference'}>{formatMoney(integrity.differenceCents)}</strong></div>
            <div><small>Movimentações conferidas</small><strong>{integrity.transactionCount}</strong></div>
          </div>
        )}
        <p className="security-audit-note">A conferência apenas identifica diferenças. Ela nunca altera o saldo automaticamente.</p>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading security-sessions-heading">
          <div><h3><Activity size={17} /> Histórico de atividades</h3><p>Últimas alterações e movimentações registradas na conta.</p></div>
          <span className="records-count">Mostrando {auditEntries.length} de {auditTotal}</span>
        </div>
        {auditError && <p className="security-feedback error" role="alert">{auditError}</p>}
        {loadingAudit ? <p className="security-muted">Carregando histórico...</p> : auditEntries.length === 0 ? (
          <p className="security-muted">Ainda não há atividades registradas.</p>
        ) : (
          <div className="audit-entry-list">
            {auditEntries.map((entry) => {
              const item = describeAudit(entry);
              return <div className="audit-entry" key={entry.id}>
                <span className="audit-entry-icon"><Activity size={16} /></span>
                <div className="audit-entry-main"><strong>{item.title}</strong>
                  {item.description && <span>{item.description}</span>}
                  <small>{formatDate(entry.createdAt)}</small>
                </div>
                {item.amount && <strong className="audit-entry-amount">{item.amount}</strong>}
              </div>;
            })}
          </div>
        )}
        <p className="security-audit-note">O registro automático começa nesta versão. Movimentações anteriores continuam no extrato, mas não são retroativamente recriadas neste histórico.</p>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading"><h3>Segurança e ambiente</h3><p>Informações sobre o funcionamento da aplicação.</p></div>
        <div className="settings-profile-row"><span className="settings-icon"><ShieldCheck size={20} /></span><div><small>Tipo de ambiente</small><strong>Modo de simulação</strong><span className="settings-description">Nenhuma operação financeira real é executada.</span></div></div>
      </div>
    </section>
  );
}
