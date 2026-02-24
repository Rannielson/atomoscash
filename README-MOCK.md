# Modo Mock - Validação do Frontend

Para rodar o frontend com **dados fictícios** (sem banco de dados nem autenticação real):

1. Crie ou edite o arquivo `.env` na raiz do projeto
2. Adicione ou altere:
   ```
   NEXT_PUBLIC_USE_MOCK_DATA=true
   ```
3. Execute: `pnpm dev`
4. Acesse `http://localhost:3000/dashboard` diretamente (o login é bypassado em modo mock)

## O que funciona em modo mock

- **Dashboard** – Métricas, cards, widgets com dados de exemplo
- **Lançamentos** – Lista de transações mockadas
- **Contas** – Contas fictícias (Conta Corrente, Poupança)
- **Layout** – Sidebar, header, navegação
- **Preferências de widgets** – Alterações são simuladas (não persistidas)

## Rotas com suporte a mock

- `/dashboard`
- `/lancamentos`
- `/contas`

Outras rotas (calendário, cartões, categorias, etc.) ainda dependem do backend real e podem gerar erro ao acessar.
