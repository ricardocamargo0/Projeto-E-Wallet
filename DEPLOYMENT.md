# Implantação — E-Wallet (Vercel + Render + Neon)

## Arquitetura de produção

- **Vercel:** frontend React/Vite e proxy same-origin para /api.
- **Render:** API Node.js/Express.
- **Neon:** PostgreSQL persistente.
- O navegador chama sempre /api no domínio Vercel. A função serverless em api/[...path].js encaminha a requisição ao Render e repassa cookies HTTP-only. Isso mantém os cookies same-site e evita depender de cookies de terceiros.

O E-Wallet continua sendo uma fintech simulada: não integra bancos, PIX, cartões ou movimentação de dinheiro real.

## Preparação local

1. Configure DATABASE_URL no .env local apenas quando for executar a importação do SQLite.
2. Configure um JWT_SECRET aleatório com pelo menos 32 caracteres.
3. Execute npm ci.
4. Execute npm run check.
5. Para copiar os dados locais ao Neon, confirme primeiro que o projeto Neon está vazio e execute npm run db:import:sqlite. O script é somente leitura no SQLite, recusa um Neon que já tenha usuários, faz a importação em transação e compara as quantidades por tabela. Não execute duas vezes.

## Render

O arquivo render.yaml cria o serviço de API. Configure no painel do Render:

- NODE_ENV=production
- PORT=10000 (ou mantenha a porta gerenciada pelo Render)
- JWT_SECRET: gere um segredo exclusivo de pelo menos 32 caracteres
- CLIENT_ORIGIN: URL pública exata do projeto Vercel, sem barra final
- DATABASE_URL: URL PostgreSQL do Neon, preferencialmente a conexão pooled
- DB_POOL_MAX=5

Build command: npm ci
Start command: npm start
Health check: /api/health

## Vercel

- Root directory: raiz do repositório.
- Framework preset: Vite.
- Build command: npm run build.
- Output directory: dist.
- Configure a variável de ambiente RENDER_API_URL com a URL pública do serviço Render, sem barra final (ex.: https://nome-do-servico.onrender.com).
- O proxy em api/[...path].js encaminha os pedidos /api ao Render; não configure VITE_API_BASE_URL para apontar diretamente ao Render.
- Faça novo deploy depois de configurar RENDER_API_URL.

## Migração e segurança

- Não apague o SQLite local nem os backups.
- O script de importação só copia; não remove nem altera o arquivo original.
- Faça a importação antes de abrir o site ao público.
- Não coloque DATABASE_URL, JWT_SECRET ou qualquer senha no GitHub, Vercel frontend, logs ou código.
- Se a URL do Neon tiver sido exposta com senha real, gere uma nova senha no Neon.
- Não execute a importação se o banco Neon já tiver usuários ou dados que precisem ser mantidos.
- Depois do deploy, valide health check, cadastro, login, sessão, CSRF, transações, planejamento e auditoria.

## Limites do plano gratuito

Render Free pode suspender o serviço após inatividade e apresentar demora no primeiro acesso. Verifique os limites e políticas atuais dos provedores antes de depender do serviço em produção.
