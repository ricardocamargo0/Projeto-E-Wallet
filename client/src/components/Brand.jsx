/* ANOTAÇÃO DO PROJETO
 * COMPONENTE DE MARCA: mostra o nome E-Wallet e o ícone da carteira. A opção compact permite ocultar o texto.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import { Wallet } from 'lucide-react';

export default function Brand({ compact = false }) {
  return (
    <div className="brand">
      <span className="brand-mark"><Wallet size={22} /></span>
      {!compact && <span>E-Wallet</span>}
    </div>
  );
}
