# Estrutura de pastas e arquivos

Este documento funciona como um mapa do repositório. A aplicação está dividida por responsabilidade, sem mover arquivos que já são utilizados por imports ou configurações de publicação.

## Visão geral

- **client:** interface React que roda no navegador.
- **server:** API, regras de negócio, validações e acesso ao banco.
- **api:** função serverless da Vercel que encaminha chamadas para o Render.
- **docs:** anotações e documentação técnica.
- **legacy:** versão antiga em HTML, CSS e JavaScript, preservada como referência.

## Frontend — `client/src`

### `components/`
- `Brand.jsx`: marca E-Wallet e ícone da carteira.
- `Field.jsx`: campo reutilizável para formulários.
- `GuestLayout.jsx`: layout compartilhado por login e cadastro.
- `ProtectedRoute.jsx`: impede acesso ao dashboard sem autenticação.

### `context/`
- `AuthContext.jsx`: mantém o usuário autenticado e disponibiliza login, cadastro e logout às páginas.

### `pages/`
- `LoginPage.jsx`: formulário de login.
- `RegisterPage.jsx`: cadastro e confirmação de senha.
- `DashboardPage.jsx`: estrutura principal após login, menu, avatar, tema e navegação.
- `OverviewPage.jsx`: resumo da carteira e indicadores.
- `TransactionsPage.jsx`: histórico, filtros, busca e paginação.
- `NewTransactionPage.jsx`: formulário de entrada ou despesa.
- `PlanningPage.jsx`: página de planejamento financeiro.
- `PlanningPanel.jsx`: painéis e interações de planejamento.
- `SettingsPage.jsx`: configurações, sessões, segurança e auditoria.
- `dashboard.css` e `planning.css`: estilos específicos das páginas.

### `services/`
- `api.js`: centraliza chamadas HTTP, cookies, CSRF e tratamento de respostas.

### `styles/`
- `global.css`: estilos globais, tipografia, cores e responsividade.

### Arquivos de entrada
- `main.jsx`: monta o React, ativa o roteador e carrega o CSS global.
- `App.jsx`: declara as rotas, layouts e páginas protegidas.

## Backend — `server/`

### Inicialização
- `index.js`: carrega ambiente, inicializa o banco, abre o servidor HTTP e encerra os recursos ao desligar.
- `app.js`: configura Express, middlewares, limites, rotas e tratamento de erros.

### `config/`
- `env.js`: valida variáveis de ambiente, porta, URLs e tamanho mínimo do segredo JWT.

### `database/`
- `db.js`: escolhe PostgreSQL quando existe `DATABASE_URL`; caso contrário usa SQLite. Também oferece funções comuns de consulta e transação.
- `migrate.js`: aplica migrações ainda não executadas.
- `migrations/`: evolução versionada do esquema.
- `import-sqlite-to-postgres.js`: ferramenta de migração pontual com verificações para evitar mistura ou sobrescrita.
- `smoke-test.mjs`: testes de integração em banco temporário isolado.

### `middleware/`
- `auth.js`: valida cookie e sessão.
- `csrf.js`: verifica token CSRF em operações de escrita.
- `origin.js`: valida a origem das requisições que modificam dados.
- `validate.js`: executa schemas de validação.
- `errorHandler.js`: padroniza respostas de erro.

### `modules/`
Os módulos seguem, em geral, o fluxo `routes → controller → service → repository → database`.

- **auth/**: cadastro, login, logout, perfil, senha e sessões.
- **transactions/**: entradas, despesas, saldo, filtros e paginação.
- **planning/**: despesas recorrentes, orçamentos, metas e aportes.
- **audit/**: histórico de ações e conferência do saldo.

Responsabilidades das camadas:
- **routes:** define endpoints e middlewares.
- **controller:** coordena a requisição e a resposta.
- **service:** concentra as regras de negócio.
- **repository:** executa consultas ao banco.

### `shared/`
- `errors/AppError.js`: erro padronizado com status, mensagem e código.

### `routes/`
Pasta mantida por compatibilidade com a organização anterior. O servidor principal importa as rotas dos módulos em `server/modules/`.

## Integração e publicação
- `api/[...path].js`: proxy serverless da Vercel para o Render e repasse de cookies.
- `vite.config.js`: React no Vite e proxy local de `/api` para a porta 3000.
- `vercel.json`: regras de build, proxy de API e rotas da SPA.
- `render.yaml`: configuração do serviço backend no Render.
- `DEPLOYMENT.md`: guia de implantação.
- `.env.example`: nomes das variáveis necessárias, sem credenciais reais.

## Arquivos que não devem ser movidos ou enviados ao Git
- `.env`: contém configurações privadas e permanece ignorado pelo Git.
- `server/database/*.sqlite*`: banco local; não apagar sem backup e autorização.
- `node_modules/`: dependências instaladas.
- `dist/`: resultado gerado pelo build.
- `.git/`: histórico e metadados do Git.

Esses itens não são código-fonte que precise ser reorganizado.