# Gean Bebidas

Plataforma web de catálogo e pedidos online para o depósito Gean Bebidas. Projeto final da disciplina Desenvolvimento Web 2.

O cliente navega pelo catálogo, filtra por categoria, busca por nome, monta o carrinho e finaliza o pedido pelo WhatsApp da loja. O lojista gerencia os produtos por um painel administrativo protegido por login.

## Fotos dos produtos

No painel, ao cadastrar ou editar um produto, preencha o nome e clique em **Buscar imagens**. Escolha uma foto de embalagem do Open Food Facts e confira a prévia antes de salvar. **Enviar do computador** permite usar uma foto própria, inclusive se a busca não retornar uma imagem adequada.

## Registro de vendas

No painel, abra **Vendas → Nova venda**. Informe a data, o comprador, um ou mais produtos com suas quantidades e o valor total cobrado. É possível selecionar produtos do catálogo ou digitar os nomes. O total é somado pelos preços cadastrados e pode ser alterado (promoção, desconto); **Usar soma** volta ao valor calculado.

O recebimento inicial é opcional: sem ele a venda fica **Não pago**. Para registrar um pagamento posterior, abra os detalhes da venda e informe valor, data e forma de pagamento. O histórico mantém os recebimentos parciais e o saldo a receber até a quitação. A lista permite buscar pelo comprador e combinar os filtros **Não pago**, **Parcial** e **Pago**.

### Pedidos do WhatsApp

Cada clique em **Finalizar Pedido no WhatsApp** grava o pedido com os produtos e preços do momento. Ele aparece em **Vendas → Pendente de confirmação**, onde o lojista confirma (informando o comprador e ajustando itens ou total) ou descarta. Só os pedidos confirmados viram venda.

## Financeiro

Em **Financeiro**, escolha um período de até um ano para ver o total vendido, o dinheiro recebido, o valor em aberto, os produtos mais vendidos, as vendas do período e quantos cliques no WhatsApp foram confirmados ou descartados.

## Stack

| Camada   | Tecnologias                                            |
| -------- | ------------------------------------------------------ |
| Frontend | React, TypeScript, Vite, Axios (mobile-first)          |
| Backend  | Node.js, NestJS (Express), TypeScript, Mongoose        |
| Banco    | MongoDB (MongoDB Atlas)                                |
| Auth     | JWT + bcrypt                                           |
| Docs     | Swagger (OpenAPI), disponível em `/docs`               |
| Deploy   | API no Render ou Railway, frontend na Vercel           |

## Estrutura

```
gean-bebidas/
├── backend/            # API REST (NestJS + Mongoose)
├── frontend/           # SPA (Vite + React + TypeScript)
├── docker-compose.yml  # MongoDB local + API
└── .github/workflows/  # CI (lint e build)
```

## Como rodar

Pré-requisito: Node.js 22 ou superior.

### Backend

```bash
cd backend
cp .env.example .env   # preencha MONGODB_URI e JWT_SECRET
npm install
npm run start:dev      # http://localhost:3000
```

A documentação interativa da API (Swagger) fica em `http://localhost:3000/docs`.

Scripts disponíveis:

| Script               | O que faz                               |
| -------------------- | --------------------------------------- |
| `npm run start:dev`  | Sobe a API com recarga automática       |
| `npm run build`      | Compila o TypeScript para `dist/`       |
| `npm run start:prod` | Roda a versão compilada                 |
| `npm run lint`       | Verifica o código com o oxlint          |
| `npm test`           | Roda os testes unitários                |
| `npm run test:e2e`   | Roda os testes e2e (MongoDB em memória) |
| `npm run seed`       | Cria índices, o admin e 10 produtos de exemplo |
| `npm run seed:admin` | Cria índices e cria/atualiza apenas o admin (seguro para produção) |

O `npm run seed` **substitui todos os produtos** da coleção pelos de exemplo (3 deles esgotados) e cria ou atualiza o admin com `ADMIN_EMAIL` e `ADMIN_PASSWORD` — use apenas em desenvolvimento. Em produção, use `npm run seed:admin`.

Os testes e2e sobem um MongoDB em memória (`mongodb-memory-server`) e nunca usam o banco do `.env`. A primeira execução baixa o binário do MongoDB, então demora um pouco mais.

> No Windows, rode os testes a partir de um caminho com a letra do drive em maiúsculo (`D:\...`, como no PowerShell). Se o terminal abrir em `d:\...`, o Vitest carrega o próprio runner duas vezes e todas as suítes falham com `Cannot read properties of undefined (reading 'config')`.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev            # http://localhost:5173
```

### Com Docker

Sobe um MongoDB local e a API juntos, sem precisar do Atlas:

```bash
docker compose up --build
```

A API fica em `http://localhost:3000` e o banco em `mongodb://localhost:27017/gean-bebidas`.

## Variáveis de ambiente

### Backend (`backend/.env`)

| Variável         | Descrição                                                      | Exemplo                         |
| ---------------- | -------------------------------------------------------------- | ------------------------------- |
| `MONGODB_URI`    | String de conexão do MongoDB (Atlas ou local)                  | `mongodb+srv://...`             |
| `JWT_SECRET`     | Segredo usado para assinar os tokens                           | uma string longa e aleatória    |
| `JWT_EXPIRES_IN` | Validade do token                                              | `1d`                            |
| `PORT`           | Porta da API                                                   | `3000`                          |
| `CORS_ORIGIN`                 | Origens permitidas do frontend (separadas por vírgula ou `*`)       | `http://localhost:5173`         |
| `LOGIN_RATE_LIMIT_MAX`        | Máximo de tentativas de login por IP na janela (padrão: `10`)       | `10`                            |
| `LOGIN_RATE_LIMIT_WINDOW_MS`  | Janela do rate limit de login em ms (padrão: `60000`)               | `60000`                         |
| `ADMIN_EMAIL`          | E-mail do admin criado pelo `seed` / `seed:admin`                  | `admin@geanbebidas.com`         |
| `ADMIN_PASSWORD`       | Senha do admin criado pelo `seed` / `seed:admin`                   | uma senha forte                 |
| `R2_ACCOUNT_ID`        | ID da conta Cloudflare (opcional em dev; exigido para upload)      | `abc123...`                     |
| `R2_ACCESS_KEY_ID`     | Access Key ID do token R2                                          | `...`                           |
| `R2_SECRET_ACCESS_KEY` | Secret Access Key do token R2                                      | `...`                           |
| `R2_BUCKET_NAME`       | Nome do bucket no Cloudflare R2                                    | `gean-bebidas`                  |
| `R2_PUBLIC_URL`        | URL pública base do bucket R2 (r2.dev ou domínio próprio)          | `https://pub-xxx.r2.dev`        |

No Atlas, mantenha o nome do banco (`gean-bebidas`) logo antes do `?` na URI. Sem ele o Mongo usa o banco `test`.

### Frontend (`frontend/.env`)

| Variável       | Descrição              | Exemplo                 |
| -------------- | ---------------------- | ----------------------- |
| `VITE_API_URL` | URL base da API        | `http://localhost:3000` |

## API

A documentação completa e interativa está no Swagger: **`http://localhost:3000/docs`** (JSON em `/docs-json`).
Para testar as rotas protegidas, faça login em `POST /auth/login`, copie o `token` e clique em **Authorize** no Swagger.

Rotas protegidas exigem o header `Authorization: Bearer <token>`. Sem token válido, respondem `401`.

| Método | Rota                          | Acesso    | Descrição                                                                 |
| ------ | ----------------------------- | --------- | ------------------------------------------------------------------------- |
| GET    | `/health`                     | Público   | Estado da API e da conexão com o banco                                    |
| GET    | `/products`                   | Público   | Lista só produtos `available`. Filtros: `?category=` e `?search=` (nome)  |
| GET    | `/products/:id`               | Público   | Detalhe de um produto `available` (esgotado retorna 404)                  |
| POST   | `/auth/login`                 | Público   | Recebe `{ email, password }` e retorna `{ token }`                        |
| GET    | `/auth/me`                    | Protegido | Retorna `{ id, email }` do admin autenticado                              |
| GET    | `/admin/products`             | Protegido | Lista todos os produtos. Filtros: `?category=`, `?status=` e `?search=`   |
| GET    | `/admin/products/image-suggestions` | Protegido | Sugere até seis fotos de embalagens do Open Food Facts. Busca: `?q=` |
| GET    | `/admin/products/:id`         | Protegido | Detalhe de qualquer produto por ID, inclusive esgotados                   |
| POST   | `/admin/products/upload`      | Protegido | Upload de imagem (`multipart/form-data`, campo `file`, até 5 MB) para R2  |
| POST   | `/admin/products`             | Protegido | Cria produto                                                              |
| PUT    | `/admin/products/:id`         | Protegido | Atualiza produto                                                          |
| PATCH  | `/admin/products/:id/status`  | Protegido | Altera o status (`available` ou `out-of-stock`)                           |
| DELETE | `/admin/products/:id`         | Protegido | Remove produto                                                            |
| GET    | `/admin/sales`                | Protegido | Lista vendas por data. Filtros: `?buyer=`, `?status=` (aceita vários, separados por vírgula), `?from=`, `?to=` e `?page=` |
| GET    | `/admin/sales/:id`            | Protegido | Detalha a venda, incluindo o histórico de recebimentos                    |
| POST   | `/admin/sales`                | Protegido | Registra a venda com um recebimento inicial opcional                      |
| POST   | `/admin/sales/:id/payments`   | Protegido | Registra um recebimento parcial ou integral                               |
| POST   | `/orders`                     | Público   | Grava o pedido enviado ao WhatsApp (`{ items: [{ productId, quantity }] }`), com limite por IP |
| GET    | `/admin/orders`               | Protegido | Lista os pedidos aguardando confirmação                                   |
| POST   | `/admin/orders/:id/confirm`   | Protegido | Transforma o pedido em venda (mesmo corpo de `POST /admin/sales`)         |
| POST   | `/admin/orders/:id/discard`   | Protegido | Descarta o pedido, mantendo o registro do clique                          |
| GET    | `/admin/finance`              | Protegido | Resumo do período: `?from=` e `?to=`                                      |

Categorias válidas: `beers`, `spirits`, `soft-drinks`, `snacks`, `ice`.

Vendas usam valores em centavos e datas no formato `YYYY-MM-DD`. As situações da API são `pending`, `partial` e `paid`. `POST /orders` é pública porque o cliente não tem login: ela não cria venda e os preços são sempre calculados pelo servidor.

## Deploy (produção)

### Backend (Render ou Railway com Docker)

1. Crie o banco no **MongoDB Atlas** e um bucket público no **Cloudflare R2** (para upload de imagens).
2. No Render/Railway, aponte o serviço para o diretório `backend/` usando o `Dockerfile`.
3. Configure as variáveis de ambiente: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (URL do frontend, `https://gean-bebidas.pages.dev`), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`, além de `ADMIN_EMAIL` e `ADMIN_PASSWORD`.
4. Defina o health check como `GET /health`.
5. Após o primeiro deploy, crie o usuário administrador sem apagar produtos rodando `npm run seed:admin` no ambiente do backend.

### Frontend (Cloudflare Pages)

O site fica no projeto `gean-bebidas` do Cloudflare Pages. A cada push na `main`, o GitHub Actions publica o frontend, desde que os testes do backend e o lint/build do frontend passem.

O repositório precisa dos secrets `CLOUDFLARE_API_TOKEN` (permissão **Cloudflare Pages: Edit**) e `CLOUDFLARE_ACCOUNT_ID`. A URL da API usada no build está no arquivo `.github/workflows/ci.yaml`.

## Fluxo de trabalho

- `main`: apenas a base estável do projeto.
- `develop`: integração do que está em desenvolvimento. Funcionalidades novas saem dela em branches `feature/*`.
- Commits seguem o padrão Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`...).

## Equipe

Gabriel, Guilherme e Lucas.
