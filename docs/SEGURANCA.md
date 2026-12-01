# Segurança e regras financeiras

Este documento registra as proteções presentes no código. Como o E-Wallet é educacional, essas medidas não significam certificação para operar como instituição financeira.

## Senhas
- Senhas não devem ser armazenadas em texto puro.
- O backend utiliza bcrypt para gerar e conferir hashes.
- O segredo JWT é lido do ambiente e precisa ter pelo menos 32 caracteres.
- A validação do formulário no navegador não substitui a validação do servidor.

## Sessão e cookie
- O token é enviado em cookie HTTP-only, evitando leitura por scripts comuns do navegador.
- Em produção, o cookie utiliza configurações seguras adequadas ao HTTPS.
- O token contém um identificador de sessão, cuja existência e validade também são verificadas no banco.
- Sessões podem ser listadas e revogadas.
- Logout invalida a sessão no servidor e limpa o cookie.
- Sessões expiradas são removidas durante a validação.

## Proteção CSRF
Nas operações que alteram dados, o frontend solicita um token CSRF e o envia no cabeçalho `X-CSRF-Token`. O backend compara o token recebido com o esperado para a sessão usando comparação segura.

## Validação de origem
O middleware confere se operações de escrita vieram do domínio configurado em `CLIENT_ORIGIN`. CORS também é configurado para a origem permitida e para credenciais.

## Validação e limites
- Schemas Zod validam dados recebidos antes das regras de negócio.
- O tamanho máximo do JSON é limitado no Express.
- Rate limit reduz tentativas excessivas, com limites para autenticação e módulos da API.

## Isolamento entre usuários
Consultas financeiras devem considerar o identificador do usuário autenticado. Os testes verificam que uma conta não consegue consultar ou alterar registros de outra.

## Integridade financeira
- Valores são representados em centavos inteiros.
- O backend calcula e atualiza o saldo.
- Despesa acima do saldo disponível deve ser recusada.
- Aportes simulados atualizam meta e carteira.
- Auditoria registra eventos importantes.
- A conferência compara o saldo armazenado com o livro de movimentações.
- A conferência informa divergências; não corrige dados silenciosamente.

## Variáveis e segredos
Nunca adicionar ao GitHub ou ao frontend:
- `DATABASE_URL`
- `JWT_SECRET`
- senhas de banco ou contas
- tokens e cookies
- credenciais de serviços externos

O arquivo `.env` é ignorado pelo Git. `.env.example` deve conter somente nomes e exemplos seguros. Segredos ficam nas variáveis privadas do backend.

## Testes e banco
`npm run test:smoke` exige um banco temporário. O código impede o ambiente de teste de utilizar o banco padrão.

O importador SQLite → PostgreSQL é uma ferramenta pontual: abre o SQLite em modo somente leitura, interrompe se o destino já tiver usuários e confere as quantidades copiadas. Não execute novamente em banco que já contém dados.

## Limites
O E-Wallet não processa pagamentos reais, não armazena dados de cartões e não acessa bancos. Não deve ser utilizado como sistema financeiro de produção sem análise profissional de segurança, privacidade, disponibilidade e conformidade.