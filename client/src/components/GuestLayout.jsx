/* ANOTAÇÃO DO PROJETO
 * LAYOUT DE ACESSO: estrutura visual compartilhada pelas páginas públicas de login e cadastro.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import Brand from './Brand';

export default function GuestLayout({ children, title, subtitle }) {
  return (
    <main className="guest-shell">
      <section className="guest-aside">
        <Brand />
        <div className="guest-message">
          <span className="eyebrow">SUA VIDA FINANCEIRA, EM EQUILÍBRIO</span>
          <h1>Clareza para suas escolhas. Controle para seus planos.</h1>
          <p>Organize entradas, despesas e objetivos em um só lugar.</p>
          <div className="guest-note"><ShieldCheck size={18} /> Ambiente demonstrativo. Nenhum dinheiro real é movimentado.</div>
        </div>
        <span className="guest-decoration"><ArrowUpRight size={90} /></span>
      </section>
      <section className="guest-content">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">E-WALLET / CONTA PESSOAL</span>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
