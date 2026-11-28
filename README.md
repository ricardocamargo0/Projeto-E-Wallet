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

Para validar cadastro, login, sessão e logout com uma conta temporária: `npm run test:smoke` (a API precisa estar em execução).

O banco SQLite é criado automaticamente em `server/database/ewallet.sqlite`.

## Estrutura
- `client/src/pages`: páginas independentes
- `client/src/components`: componentes reutilizáveis
- `client/src/context`: estado global de autenticação
- `server/routes`: rotas da API
- `server/database`: banco e schema
- `legacy`: versão HTML/CSS/JS anterior preservada durante a migração

## Estado atual
- Cadastro e login locais
- Sessões persistidas e revogáveis
- Dashboard inicial protegido
- Saldo e movimentações serão implementados nos próximos módulos

> Projeto educacional/portfólio. Não use dados reais ou senhas reutilizadas.
