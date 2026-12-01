/* ANOTAÇÃO DO PROJETO
 * PÁGINA DE PLANEJAMENTO: organiza a área de planejamento financeiro e seus painéis.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

import PlanningPanel from './PlanningPanel.jsx';

export default function PlanningPage() {
  return (
    <>
      <section className="page-intro"><div><h2>Planejamento financeiro</h2><p className="muted">Organize despesas recorrentes, limites mensais e metas de economia.</p></div></section>
      <PlanningPanel />
    </>
  );
}
