import { ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <section>
      <div className="page-intro">
        <div><h2>Configurações da conta</h2><p>Consulte as informações do seu perfil e da sua sessão.</p></div>
      </div>
      <div className="panel settings-panel">
        <div className="panel-heading"><h3>Dados do perfil</h3><p>Informações utilizadas nesta conta do E-Wallet.</p></div>
        <div className="settings-profile-row"><span className="settings-icon"><UserRound size={20} /></span><div><small>Nome completo</small><strong>{user?.fullName || '—'}</strong></div></div>
        <div className="settings-profile-row"><span className="settings-icon"><UserRound size={20} /></span><div><small>E-mail</small><strong>{user?.email || '—'}</strong></div></div>
      </div>
      <div className="panel settings-panel">
        <div className="panel-heading"><h3>Segurança e ambiente</h3><p>Informações sobre o funcionamento da aplicação.</p></div>
        <div className="settings-profile-row"><span className="settings-icon"><ShieldCheck size={20} /></span><div><small>Tipo de ambiente</small><strong>Modo de simulação</strong><span className="settings-description">Nenhuma operação financeira real é executada.</span></div></div>
      </div>
    </section>
  );
}
