# Arquitetura do E-Wallet

## 1. Resumo

O projeto separa interface, API e persistência:
- React cuida da apresentação e das interações.
- Express recebe requisições e aplica regras do sistema.
- O banco persiste usuários, sessões e informações financeiras.
- Vercel e Render hospedam partes diferentes da aplicação.

## 2. Caminho de uma requisição

Exemplo: consultar o histórico de transações.

```text
Pessoa usuária
  → React (TransactionsPage)
  → client/src/services/api.js
  → /api/transactions
  → proxy do Vite (local) ou api/[...path].js (produção)
  → API Express no Render
  → middlewares de segurança
  → transactions.routes.js
  → transactions.controller.js
  → transactions.service.js
  → transactions.repository.js
  → banco de dados
  → resposta JSON ao React
```

Operações de escrita também passam pelas validações de origem e CSRF, além da autenticação quando exigida.

## 3. Frontend

O ponto de entrada é `client/src/main.jsx`: monta o React, ativa BrowserRouter e carrega os estilos globais.

`App.jsx` define as páginas. As telas são carregadas com `lazy` e `Suspense`, permitindo carregar uma seção quando necessário.

`AuthProvider` fica acima das rotas. Assim, as páginas consultam o usuário e chamam as funções de autenticação por meio de `useAuth`. `ProtectedRoute` verifica a autenticação antes de exibir o dashboard.

## 4. Camadas do backend

1. **Routes:** define endpoints HTTP e middlewares.
2. **Controller:** recebe os dados validados, chama o serviço e monta a resposta HTTP.
3. **Service:** implementa as regras de negócio.
4. **Repository:** concentra consultas SQL.
5. **Database:** disponibiliza uma interface comum para SQLite e PostgreSQL.

A escolha do banco ocorre em `server/database/db.js`, pela presença da variável `DATABASE_URL`.

## 5. Persistência

SQLite é utilizado no desenvolvimento sem PostgreSQL e nos testes isolados. O ambiente publicado utiliza PostgreSQL no Neon.

Valores financeiros são armazenados em centavos inteiros, evitando imprecisão de ponto flutuante. As migrações numeradas ficam registradas em `schema_migrations`; somente versões ainda não aplicadas são executadas.

## 6. Publicação

### Local
- Vite: frontend em `127.0.0.1:5173`.
- Express: API na porta 3000.
- Vite encaminha `/api` para o Express.

### Produção
- Vercel: frontend e função proxy.
- Render: API Express.
- Neon: PostgreSQL.

O navegador chama `/api` no domínio do frontend. A função Vercel encaminha caminho, dados e cabeçalhos ao Render e repassa os cookies da resposta.

## 7. Como adicionar uma funcionalidade

1. Identificar a página ou módulo responsável.
2. Criar/ajustar o schema de validação.
3. Criar a rota e aplicar os middlewares.
4. Implementar regras no service.
5. Criar consultas no repository.
6. Criar migração se o banco mudar.
7. Consumir o endpoint pelo serviço central do frontend.
8. Criar ou atualizar a tela.
9. Atualizar testes e documentação.
10. Executar `npm run check` antes de publicar.

## 8. Decisão importante

A interface não é autoridade final sobre saldo, permissões ou propriedade dos registros. O backend precisa conferir as informações e aplicar as regras novamente. O navegador pode exibir valores, mas não decide se uma operação é válida.