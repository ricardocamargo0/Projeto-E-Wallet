# E-Wallet — Projeto de estudo

> **Meu caderno de desenvolvimento:** este arquivo reúne o que construí, as tecnologias utilizadas e como navegar pelo código.

O E-Wallet é uma aplicação web de controle financeiro pessoal em **modo de simulação**. O objetivo é praticar frontend, backend, banco de dados, autenticação, segurança e publicação de aplicações.

**Importante:** o sistema não movimenta dinheiro real e não se conecta a bancos, PIX, cartões ou gateways de pagamento.

## O que a aplicação faz

- Cadastro, login, logout e gerenciamento de sessões.
- Carteira com saldo calculado no servidor.
- Registro de entradas e despesas.
- Histórico com filtros, busca e paginação.
- Planejamento com contas recorrentes, orçamentos e metas de economia.
- Aportes simulados em metas.
- Auditoria de atividades e conferência da integridade financeira.
- Interface responsiva com tema claro e escuro.

## Tecnologias utilizadas

| Tecnologia | Utilização |
|---|---|
| React 19 | Construção das telas e componentes. |
| Vite 7 | Desenvolvimento e build do frontend. |
| React Router | Navegação entre páginas sem recarregar o site. |
| JavaScript / Node.js | Linguagem do frontend e ambiente do backend. |
| Express 5 | Criação da API HTTP. |
| PostgreSQL (Neon) | Banco utilizado no ambiente publicado. |
| SQLite | Banco local e banco temporário dos testes. |
| better-sqlite3 / pg | Acesso aos bancos SQLite e PostgreSQL. |
| Zod | Validação dos dados recebidos pela API. |
| bcryptjs | Hash das senhas. |
| JSON Web Token | Assinatura do identificador de sessão. |
| Helmet, CORS e express-rate-limit | Cabeçalhos de segurança, origem permitida e limites de requisição. |
| Lucide React | Ícones da interface. |
| Vercel | Hospedagem do frontend e proxy da API. |
| Render | Hospedagem da API Express. |
| Neon | Hospedagem do PostgreSQL. |
| Git / GitHub | Versionamento do projeto. |

## Estrutura do projeto

```text
Projeto-E-Wallet/
├── api/                         # Proxy serverless da Vercel
├── client/
│   └── src/
│       ├── components/          # Componentes reutilizáveis
│       ├── context/             # Estado global de autenticação
│       ├── pages/               # Páginas da aplicação
│       ├── services/            # Comunicação com a API
│       └── styles/              # Estilos globais
├── docs/                        # Documentação e anotações
├── legacy/                      # Versão anterior preservada
├── server/
│   ├── config/                  # Configurações e variáveis de ambiente
│   ├── database/                # Conexões, migrações e importação
│   ├── middleware/              # Segurança e validações compartilhadas
│   ├── modules/                 # Auth, transações, planejamento e auditoria
│   ├── routes/                  # Rotas mantidas por compatibilidade
│   └── shared/                  # Recursos compartilhados
├── package.json                 # Dependências e scripts
├── vite.config.js               # Configuração do Vite
├── vercel.json                  # Regras de publicação na Vercel
├── render.yaml                  # Configuração do Render
├── README.md                    # Apresentação do projeto
└── DEPLOYMENT.md                # Guia de implantação
```

A estrutura detalhada de cada arquivo está em [docs/ESTRUTURA.md](./docs/ESTRUTURA.md). Mantive os caminhos existentes para não quebrar imports e configurações de deploy. `node_modules/` e `dist/` são pastas geradas e ignoradas pelo Git.

## Como as partes se comunicam

1. O React exibe a tela e recebe a interação do usuário.
2. `client/src/services/api.js` envia a chamada para `/api`.
3. Em desenvolvimento, o Vite encaminha a chamada para a API local.
4. Em produção, a função `api/[...path].js` encaminha a chamada para o Render.
5. O Express valida a requisição, executa a regra de negócio e consulta o banco.
6. A resposta retorna ao frontend em JSON.

O ambiente publicado utiliza Vercel (frontend/proxy), Render (backend) e Neon (PostgreSQL). O projeto também mantém suporte a SQLite para desenvolvimento e testes.

## Executar localmente

**Pré-requisitos:** Node.js compatível, npm e Git.

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie `.env.example` para `.env` e configure as variáveis necessárias. O segredo JWT deve ser forte e possuir pelo menos 32 caracteres.

3. Inicie frontend e backend:

   ```bash
   npm run dev
   ```

4. Acesse http://127.0.0.1:5173

O arquivo `.env` é privado e não deve ser enviado ao GitHub.

## Comandos disponíveis

| Comando | Função |
|---|---|
| `npm run dev` | Inicia frontend e backend juntos. |
| `npm run dev:client` | Inicia somente o Vite. |
| `npm run dev:server` | Inicia a API com reinicialização automática. |
| `npm run build` | Gera o build de produção em `dist/`. |
| `npm run test:smoke` | Executa testes de integração em banco temporário. |
| `npm run check` | Executa testes e build em sequência. |
| `npm start` | Inicia somente a API. |

## O que aprendi

Durante o desenvolvimento, pratiquei a separação entre interface, API e persistência. Também entendi que não basta validar formulários no navegador: o servidor precisa validar os dados e ser responsável pelas regras financeiras.

A segurança também faz parte da arquitetura. O projeto utiliza cookies HTTP-only, hash de senha, sessões revogáveis, validação de origem, proteção CSRF, limites de requisições e isolamento dos dados por usuário.

## Documentação complementar

- [Mapa de pastas e arquivos](./docs/ESTRUTURA.md)
- [Arquitetura e fluxo das requisições](./docs/ARQUITETURA.md)
- [Segurança e regras financeiras](./docs/SEGURANCA.md)
- [Caderno de estudo](./docs/CADERNO-DE-ESTUDO.md)
- [Implantação em produção](./DEPLOYMENT.md)

## Atenção ao banco de dados

As migrações são versionadas e aplicadas sem apagar os registros existentes. Não execute novamente o importador SQLite → PostgreSQL em um banco Neon que já contém usuários ou dados que precisam ser mantidos.

Projeto educacional e de portfólio. Não utilize dados pessoais reais nem senhas reutilizadas.
