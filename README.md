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

Para validar cadastro, login, sessão, movimentações, planejamento, filtros, paginação, isolamento entre contas e logout: `npm run test:smoke`. O teste inicia uma API em porta aleatória e cria um banco temporário isolado; não precisa iniciar o servidor de desenvolvimento.

O banco SQLite é criado automaticamente em `server/database/ewallet.sqlite`. As alterações de estrutura são controladas por versões em `server/database/migrations`; a migração inicial é compatível com as tabelas existentes e não apaga registros. Em modo de teste (`NODE_ENV=test`), `EWALLET_DB_PATH` é obrigatório e não pode apontar para o banco principal.

## Funcionalidades implementadas
- Cadastro e login locais
- Sessões persistidas e revogáveis
- Dashboard protegido com navegação SPA por rotas aninhadas: o menu, cabeçalho e estrutura principal permanecem montados enquanto apenas o conteúdo central muda, sem recarga completa
- Páginas independentes para visão geral, transações, nova movimentação e planejamento financeiro
- Histórico de transações com filtros no servidor por descrição, tipo, categoria e mês, além de paginação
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
- `server/modules`: módulos de autenticação, transações e planejamento, separados em rotas, controllers, services e repositories
- `server/config`: validação centralizada das variáveis de ambiente
- `server/middleware`: autenticação, validação e tratamento centralizado de erros
- `server/database/migrations`: migrações versionadas do SQLite
- `server/database`: conexão e execução de migrações
- `legacy`: versão HTML/CSS/JS anterior preservada durante a migração

> Projeto educacional/portfólio. Não use dados reais ou senhas reutilizadas.
