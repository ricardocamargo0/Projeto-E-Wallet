# E-Wallet

Aplicação demonstrativa de controle financeiro pessoal. **Não movimenta dinheiro real e não se conecta a bancos, PIX ou gateways de pagamento.**

## Stack

- React 19 + Vite 7 (frontend)
- Node.js + Express 5 (API)
- SQLite + better-sqlite3 (persistência local)
- Autenticação por cookie HTTP-only, senha com hash bcrypt e sessões revogáveis
- Validação de payloads com Zod

## Requisitos

- Node.js 22.12+ (recomendado para implantação) ou 20.19+
- npm
- Git

## Configuração local

1. Instale as dependências: `npm install`
2. Copie `.env.example` para `.env`
3. Defina `JWT_SECRET` com uma chave aleatória forte de pelo menos 32 caracteres.
4. Inicie frontend e API: `npm run dev`
5. Acesse http://127.0.0.1:5173

O frontend usa o proxy do Vite para encaminhar `/api` à API local na porta 3000.

## Comandos de validação

- `npm run test:smoke`: inicia API em porta aleatória e executa testes de integração usando SQLite temporário isolado.
- `npm run build`: gera o frontend de produção em `dist/`.
- `npm run check`: executa a suíte smoke e o build de produção em sequência.
- `npm start`: inicia somente a API.

O teste exige `NODE_ENV=test` e um `EWALLET_DB_PATH` temporário; a proteção impede que a suíte abra o banco principal.

## Funcionalidades

- Cadastro, login, logout e sessões persistidas/revogáveis
- Proteção CSRF, validação estrita de origem e limites de requisições
- Gerenciamento de sessões e alteração de senha
- Dashboard com saldo, indicadores mensais, gráfico de seis meses e atividade recente
- Navegação SPA por páginas independentes sem recarga completa
- Histórico de transações com filtros, busca e paginação no servidor
- Entradas e saídas por categoria, descrição, valor e data
- Saldo calculado no backend e valores monetários armazenados em centavos
- Bloqueio de saídas acima do saldo disponível
- Auditoria de atividades e conciliação de saldo
- Contas fixas e variáveis, despesas recorrentes e vencimentos
- Orçamentos mensais por categoria
- Metas de economia e reservas com aportes simulados

## Regras do ambiente simulado

- O saldo é calculado e persistido pelo backend; não confie em valores enviados pelo navegador.
- Contas recorrentes são lembretes de planejamento e não geram débitos automáticos.
- Orçamentos acompanham despesas registradas no ambiente local.
- Aportes debitam a carteira simulada e são registrados no extrato como despesa da categoria Reservas.
- Nenhuma operação representa transferência, pagamento ou depósito bancário real.

## Banco de dados e migrações

O SQLite é criado automaticamente em `server/database/ewallet.sqlite`. O caminho pode ser substituído por `EWALLET_DB_PATH` para separar ambientes. As migrações versionadas ficam em `server/database/migrations` e são aplicadas na inicialização sem apagar os registros existentes.

Em testes (`NODE_ENV=test`), `EWALLET_DB_PATH` é obrigatório e não pode apontar para o banco padrão. Nunca execute testes contra uma cópia de produção sem isolamento.

## Estrutura

- `client/src/pages`: páginas e painéis React
- `client/src/components`: componentes reutilizáveis
- `client/src/context`: estado global de autenticação
- `server/modules`: módulos de autenticação, transações, planejamento e auditoria
- `server/config`: validação de variáveis de ambiente
- `server/middleware`: autenticação, CSRF, origem, validação e erros
- `server/database/migrations`: migrações versionadas
- `legacy`: versão HTML/CSS/JS anterior preservada

## Implantação

Consulte [DEPLOYMENT.md](./DEPLOYMENT.md) para requisitos de produção, configuração HTTPS, proxy, persistência do SQLite, backup e checklist pré-publicação.

## Aviso

Projeto educacional/portfólio. Não utilize dados pessoais reais nem senhas reutilizadas. Para produção pública, siga o checklist de implantação e mantenha o banco em armazenamento persistente e protegido.
