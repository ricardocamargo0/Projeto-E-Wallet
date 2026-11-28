# E-Wallet

Aplicação demonstrativa de controle financeiro pessoal. Não movimenta dinheiro real e não se conecta a bancos, PIX ou gateways de pagamento.

## Stack
- React + Vite (frontend)
- Node.js + Express (API)
- SQLite (persistência local)
- Autenticação por cookie HTTP-only, senha com hash bcrypt e sessões revogáveis no banco

## Requisitos
- Node.js 20.19+ ou 22.12+
- npm

## Configuração
1. Instale as dependências: `npm install`
2. Copie `.env.example` para `.env`
3. Defina `JWT_SECRET` com uma chave aleatória longa (mínimo 32 caracteres).
4. Inicie em desenvolvimento: `npm run dev`
5. Abra http://127.0.0.1:5173

Para validar cadastro, login, sessão, movimentações, planejamento e logout com uma conta temporária: `npm run test:smoke` (a API precisa estar em execução).

O banco SQLite é criado automaticamente em `server/database/ewallet.sqlite`. As novas tabelas são criadas com migração compatível, sem apagar os dados existentes.

## Funcionalidades implementadas
- Cadastro e login locais
- Sessões persistidas e revogáveis
- Dashboard protegido com navegação SPA por rotas aninhadas: o menu, cabeçalho e estrutura principal permanecem montados enquanto apenas o conteúdo central muda, sem recarga completa
- Páginas independentes para visão geral, transações, nova movimentação e planejamento financeiro
- Histórico de transações com filtros por descrição, tipo, categoria e mês
- Registro de entradas e saídas por categoria, descrição, valor e data
- Saldo calculado e atualizado pelo backend, com valores armazenados em centavos
- Bloqueio de saídas acima do saldo disponível
- Resumo mensal e histórico das movimentações
- Cadastro de contas fixas e variáveis com frequência e próximo vencimento
- Orçamentos mensais por categoria, comparados com despesas registradas
- Metas de economia e reservas com aportes simulados
- Aportes debitam o saldo simulado e entram no extrato como despesa da categoria Reservas
- Gráfico de entradas e saídas dos últimos seis meses

## Observações do modo de simulação
- Contas recorrentes são lembretes de planejamento: não geram débitos automáticos.
- Orçamentos acompanham lançamentos reais dentro do ambiente local da aplicação.
- Aportes para metas transferem valor do saldo simulado para a reserva da meta, sem qualquer movimentação bancária real.

## Estrutura
- `client/src/pages`: páginas independentes e painéis
- `client/src/components`: componentes reutilizáveis
- `client/src/context`: estado global de autenticação
- `server/routes`: rotas da API
- `server/database`: banco e schema
- `legacy`: versão HTML/CSS/JS anterior preservada durante a migração

> Projeto educacional/portfólio. Não use dados reais ou senhas reutilizadas.
