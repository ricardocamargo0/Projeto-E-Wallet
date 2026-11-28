# Guia de implantação — E-Wallet

## Estado e limites do produto

O E-Wallet é uma fintech **inteiramente simulada**. Não integra bancos, PIX, cartões, instituições financeiras ou gateways. Não processa nem movimenta dinheiro real.

A aplicação está preparada para build e execução da API, mas este guia não significa que exista uma hospedagem configurada ou que a aplicação já esteja publicada na internet.

## Arquitetura recomendada

Use um único domínio HTTPS com proxy reverso:

- Navegador: `https://seu-dominio.example/`
- Frontend: arquivos estáticos gerados em `dist/`
- API: processo Node.js interno, por exemplo em `127.0.0.1:3000`
- Proxy: encaminha `/api/*` para a API e as demais rotas para o frontend SPA
- SQLite: diretório persistente, fora de diretórios temporários ou efêmeros

Servir frontend e API sob a mesma origem simplifica cookies HTTP-only, SameSite=Strict, CORS e proteção CSRF. Se for usado outro domínio, revise cuidadosamente cookies, CORS e política de origem antes de publicar.

## Requisitos do servidor

- Node.js 22.12+ recomendado (20.19+ compatível)
- npm
- HTTPS válido
- Processo Node gerenciado por serviço de sistema ou supervisor de processos
- Volume persistente e protegido para o arquivo SQLite
- Proxy reverso configurado para preservar os cabeçalhos necessários
- Política de backup e restauração testada

## Variáveis de ambiente

Configure no ambiente do servidor, sem versionar segredos:

| Variável | Produção |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Porta interna da API, por exemplo `3000` |
| `JWT_SECRET` | Segredo aleatório exclusivo, mínimo 32 caracteres |
| `CLIENT_ORIGIN` | Origem pública exata, incluindo HTTPS e sem caminho |
| `EWALLET_DB_PATH` | Caminho absoluto para o SQLite persistente |

Gere um segredo forte fora do repositório. Não reutilize o segredo de desenvolvimento, não o coloque no frontend e não o envie em logs ou commits.

Exemplo de origem: `https://seu-dominio.example`.

## Preparação e build

Na cópia de implantação:

1. Instale a versão suportada do Node.js.
2. Execute `npm ci` para instalar exatamente o lockfile.
3. Configure as variáveis de ambiente no gerenciador de segredos do servidor.
4. Execute `npm run check`.
5. Execute `npm run build`.
6. Publique o conteúdo de `dist/` no servidor de arquivos estáticos.
7. Inicie a API com `npm start`, supervisionada por serviço apropriado.
8. Encaminhe `/api` para a API e configure fallback SPA para as rotas do frontend.

O backend aplica as migrações pendentes na inicialização. Garanta que o usuário do processo tenha permissão de escrita no diretório do banco, e limite o acesso ao arquivo e ao diretório.

## Banco SQLite, persistência e backup

- Não armazene o banco em filesystem efêmero de container ou plataforma serverless.
- Não inclua `server/database/*.sqlite` no Git.
- Use `EWALLET_DB_PATH` para apontar a um volume persistente.
- Restrinja permissões do diretório e do arquivo ao usuário do serviço.
- Faça backup consistente usando a API de backup do SQLite ou uma rotina que coordene o checkpoint/WAL.
- Armazene cópias criptografadas fora do servidor e defina retenção.
- Teste a restauração em ambiente separado antes de qualquer atualização.
- Nunca use a suíte de testes contra o banco de produção.

## HTTPS, cookies e proxy

Em `NODE_ENV=production`, o cookie de sessão recebe a flag Secure, além de HTTP-only e SameSite=Strict. Portanto, sirva a aplicação exclusivamente por HTTPS.

Configure o proxy para encaminhar corretamente o caminho `/api`, os métodos HTTP e os cabeçalhos. Não exponha diretamente a porta interna da API à internet. Não habilite confiança indiscriminada em cabeçalhos de proxy sem configurar explicitamente a topologia confiável.

O valor de `CLIENT_ORIGIN` deve corresponder exatamente à origem do navegador. A API rejeita origens não autorizadas em operações de escrita.

## Health check e observabilidade

- Health check: `GET /api/health`
- Resposta esperada: HTTP 200 com `status: ok`
- Monitore reinícios, disponibilidade, espaço em disco e falhas de backup.
- Não registre cookies, tokens, senhas, segredos ou payloads financeiros sensíveis.
- Configure alertas para falhas repetidas de inicialização e indisponibilidade.

## Checklist antes de abrir ao público

- [ ] Domínio e HTTPS ativos
- [ ] `NODE_ENV=production`
- [ ] Segredo JWT exclusivo e forte configurado fora do Git
- [ ] `CLIENT_ORIGIN` conferido com a origem pública
- [ ] Banco SQLite em volume persistente com permissões restritas
- [ ] Backup e restauração testados
- [ ] `npm ci` e `npm run check` concluídos
- [ ] Proxy reverso encaminha `/api` e fallback SPA corretamente
- [ ] Health check responde HTTP 200
- [ ] Logs não expõem credenciais ou tokens
- [ ] Fluxos de cadastro, login, CSRF, movimentação simulada, auditoria e logout validados no ambiente publicado
- [ ] Aviso de que o produto é simulado e não movimenta dinheiro real está visível

## Atualizações

1. Faça backup consistente do SQLite.
2. Publique o código revisado em uma versão/commit identificado.
3. Execute `npm ci` e `npm run check`.
4. Reinicie o serviço para aplicar migrações pendentes.
5. Verifique `/api/health`, login, leitura da carteira e integridade financeira.
6. Se houver falha, restaure a versão anterior do código e siga o procedimento de restauração do banco compatível com a migração. Não apague ou recrie o banco para contornar falhas.
