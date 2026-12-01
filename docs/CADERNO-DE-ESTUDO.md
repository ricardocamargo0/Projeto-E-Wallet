# Caderno de estudo — desenvolvimento do E-Wallet

## Objetivo

Minha intenção foi desenvolver uma aplicação web que simulasse uma carteira financeira pessoal. O objetivo foi praticar como uma aplicação completa funciona, desde a tela no navegador até a persistência dos dados. O sistema é demonstrativo e não movimenta dinheiro real.

## Etapa 1 — Interface e navegação

Estruturei as telas e componentes visuais. Com React, separei peças reutilizáveis, como campos de formulário, marca e layout de autenticação. Com React Router, organizei as páginas sem recarregar todo o site.

**O que aprendi:** dividir a interface em componentes facilita manutenção, reaproveitamento e leitura.

## Etapa 2 — Estado de autenticação

Criei um contexto global para manter o usuário e disponibilizar login, cadastro e logout. Ao abrir a aplicação, ela consulta o endpoint do usuário atual para recuperar a sessão existente.

**O que aprendi:** Context ajuda a compartilhar estado entre componentes distantes na árvore.

## Etapa 3 — API e regras de negócio

Organizei o backend com Express e separei funcionalidades em rotas, controllers, services e repositories.

**O que aprendi:** a rota recebe a chamada, o controller coordena a resposta, o service aplica regras e o repository conversa com o banco. Separar responsabilidades evita concentrar tudo em um arquivo.

## Etapa 4 — Banco de dados

Preparei suporte a SQLite em desenvolvimento/testes e PostgreSQL no ambiente publicado. As migrações numeradas registram a evolução do esquema. Valores financeiros ficam em centavos inteiros.

**O que aprendi:** mudanças de banco precisam ser controladas para preservar os registros existentes.

## Etapa 5 — Segurança

O projeto utiliza hash de senha, cookie HTTP-only, sessões persistidas e revogáveis, validação de origem, proteção CSRF, validação de dados e limites de requisição. Também garante isolamento dos dados por usuário.

**O que aprendi:** não se deve confiar no navegador; a API precisa validar dados e aplicar regras novamente.

## Etapa 6 — Funcionalidades financeiras

Implementei entradas, despesas, histórico, filtros, planejamento, orçamentos, contas recorrentes e metas de economia. O backend calcula o saldo e a auditoria registra ações importantes.

**O que aprendi:** regras financeiras devem ser centralizadas no servidor.

## Etapa 7 — Publicação

Separei a publicação em Vercel (frontend e proxy), Render (API) e Neon (PostgreSQL). O navegador chama `/api` no domínio do frontend e a função serverless encaminha a requisição ao backend.

**O que aprendi:** publicar frontend e backend separadamente exige configurar URLs, variáveis, cookies e rotas.

## Etapa 8 — Testes

Criei testes de integração com banco temporário para verificar autenticação, sessões, movimentações, planejamento, isolamento e integridade. `npm run check` executa testes e build.

**O que aprendi:** testar fluxos completos encontra problemas que não aparecem ao analisar apenas uma função.

## Ordem sugerida para estudar o código

1. `client/src/main.jsx` — inicialização do React.
2. `client/src/App.jsx` — rotas.
3. `client/src/context/AuthContext.jsx` — autenticação no frontend.
4. `client/src/services/api.js` — comunicação com a API.
5. `server/index.js` e `server/app.js` — inicialização do backend.
6. `server/modules/auth/` — cadastro e login.
7. `server/modules/transactions/` — regras de movimentação.
8. `server/database/db.js` — conexão e consultas.
9. `server/database/migrations/` — evolução do banco.
10. `server/middleware/` — proteções da API.

## Próximos estudos
- Criar testes unitários para regras dos services.
- Adicionar documentação interativa da API.
- Melhorar acessibilidade dos componentes.
- Criar logs estruturados sem dados sensíveis.
- Estudar backup e recuperação do banco.
- Estudar testes automatizados de interface.

## Registro final

Com este projeto pratiquei React, JavaScript, Node.js, Express, SQL, autenticação, segurança web, organização de código, testes, Git e implantação em nuvem. A principal lição foi entender que uma aplicação completa depende da comunicação entre várias camadas, da consistência dos dados e de cuidados com segurança e manutenção.