# beeletronic

Site da Abelha Shopping - Beeletronic e protótipo local do gerador de comerciais.
Front-end em React 19 + TypeScript strict + Vite, com versões em português e espanhol.
O backend local usa Bun + Hono + Postgres e orquestra Gemini e Google Flow.

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/` | redireciona para `/pt/` |
| `/pt/` | home em português |
| `/es/` | home em espanhol |
| `/{locale}/api` | landing da API |
| `/{locale}/precos` | planos e comparativo |
| `/{locale}/docs` | documentação e SDK |
| `/{locale}/app` | painel de demonstração |
| `/{locale}/entrar` | login por link mágico (mock) |
| `/en` e `/en/*` | redirecionam para `/es/` |
| `/building` | gerador de storyboard e vídeo (protótipo local) |

## O que existe hoje

- Home em PT/ES com busca local e anexos.
- Páginas de produto restauradas: API, preços, docs/SDK, painel e entrar, com dados de demonstração.
- Gerador `/building`: foto do produto + foto opcional da pessoa → 10 painéis de
  storyboard → aprovação de 5 keyframes → 1 clipe no Flow → corte 9:16 + 1:1.
- Backend local com jobs, créditos, ledger append-only e catálogo de provedores.
- Gemini para análise/visão e fallback de imagem; Flow para imagens e vídeo;
  Kling como fallback pago opcional.
- Servidor MCP próprio por stdio, espelhando a API de jobs.

## Arquitetura do gerador

```text
/building (React)
   │  x-admin-token
   ▼
Bun + Hono (server/, :8791)
   ├── Postgres (jobs, frames, assets, ledger)
   ├── Gemini Interactions API (análise + fallback de imagem)
   ├── flow-mcp (MCP stdio → Chrome → Flow)
   │      ├── imagens Nano Banana (0 créditos)
   │      └── vídeo Omni 1.2 Flash (créditos do Flow)
   └── Kling (HTTP, opcional)
```

O router escolhe o provedor mais barato por `capability`. O Flow entra com custo
`0` e vence o slot de imagem e de vídeo; o Gemini e o Kling ficam como fallback.
O perfil `draft` usa 360p por padrão para gastar menos créditos.

## Toolchain

- Bun `1.4.2`
- Node `26.13.0`
- React 19, Vite 6, TypeScript 5.7
- Hono, Zod, `postgres`, Sharp
- `@upstash/redis` opcional para rate limit distribuído; sem credenciais, cai no limite local.
- Postgres 16 local; schema compatível com Supabase
- `bun.lock` é o único lockfile

## Scripts

| Comando | O que faz |
| --- | --- |
| `bun install` | instala as dependências |
| `bun run dev` | site em `http://localhost:5173` |
| `bun run dev:server` | API em `http://127.0.0.1:8791` |
| `bun run start:server` | API sem watch |
| `bun run db:migrate` | aplica `server/migrations/*.sql` |
| `bun run mcp` | servidor MCP próprio via stdio |
| `bun run typecheck` | typecheck do front-end |
| `bun run typecheck:server` | typecheck do backend |
| `bun run build` | typecheck + build em `dist/` |
| `bun run preview` | serve o build local |

## Banco local

O protótipo usa Postgres 16 em `127.0.0.1:5433`. O cluster local está em
`C:\Users\Gulak\pgsql16\data` e os binários em `C:\Users\Gulak\pgsql16\pgsql\bin`.

```powershell
$bin = "C:\Users\Gulak\pgsql16\pgsql\bin"
& "$bin\pg_ctl.exe" -D "C:\Users\Gulak\pgsql16\data" -l "C:\Users\Gulak\pgsql16\postgres.log" -o "-p 5433" start
& "$bin\createdb.exe" -p 5433 -U postgres beeletronic
bun run db:migrate
```

`DATABASE_URL` padrão: `postgres://postgres@127.0.0.1:5433/beeletronic`.
Em Supabase, troque pela connection string do projeto e rode as migrations.

## Variáveis de ambiente

Copie `server/.env.example` para `.env` e preencha o que for usar. O `.env` é
ignorado pelo git. Principais variáveis:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Postgres local ou Supabase |
| `ADMIN_TOKEN` | header `x-admin-token` do protótipo |
| `GEMINI_API_KEY` | análise/visão e fallback de imagem |
| `GEMINI_TEXT_MODEL` | padrão `gemini-3.1-flash-lite` |
| `GEMINI_IMAGE_MODEL` | padrão `gemini-3.1-flash-lite-image` |
| `FLOW_MCP_ENTRY` | caminho de `flow-mcp/dist/index.js` |
| `FLOW_RESOLUTION` | `360p` no draft; `720p` no final |
| `FLOW_MAX_CREDITS` | teto por clipe (padrão 10) |
| `KLING_AK` / `KLING_SK` | fallback pago opcional |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | rate limit distribuído opcional |

## Google Flow

O Flow não tem API pública. O backend fala MCP via stdio com o
[`flow-mcp`](https://github.com/GTAI-1/flow-mcp), que dirige uma janela Chrome
própria e usa os créditos do plano Google.

```powershell
cd C:\Users\Gulak\flow-mcp
npm run login   # uma vez
npm run studio  # mantém o Chrome/Flow aberto
```

O `flow_status` precisa responder `signedIn: true`. Imagens do Nano Banana custam
0 créditos; vídeo Omni 1.2 Flash 8 s custa 8 créditos em 360p e 24 em 720p.
O backend cria um projeto novo por job e usa a folha de storyboard como referência.

## Gemini

A análise e o storyboard usam a Interactions API
(`generativelanguage.googleapis.com/v1beta/interactions`). O modelo de imagem do
Gemini pode devolver `429` no free tier; por isso o router usa as imagens do Flow
primeiro e deixa o Gemini de imagem como fallback. Texto/visão continuam no Gemini.

## Rodar o gerador

Em três terminais:

```bash
# 1. banco e API
bun run db:migrate
bun run dev:server

# 2. site
bun run dev

# 3. Flow (se ainda não estiver aberto)
cd C:\Users\Gulak\flow-mcp
npm run studio
```

Abra `http://localhost:5173/building/`. O token padrão do protótipo é
`dev-admin-token`; para o site na Vercel, use `VITE_API_URL` e `VITE_ADMIN_TOKEN`
no build e exponha a API por Tailscale.

## Tailscale

O Tailscale está instalado nesta máquina. Rode `tailscale status`; se estiver
`Logged out`, faça `tailscale up` e conclua o login. O backend escuta em
`127.0.0.1:8791`.

Para a Vercel alcançar a API, habilite o Funnel no admin do tailnet e rode:

```powershell
tailscale funnel --bg 8791
tailscale funnel status
```

A URL esperada é `https://desktop-suj64m6.tailaf3858.ts.net`. Configure na Vercel:

| Variável | Valor |
| --- | --- |
| `VITE_API_URL` | `https://desktop-suj64m6.tailaf3858.ts.net` |
| `VITE_ADMIN_TOKEN` | o mesmo `ADMIN_TOKEN` do backend |
| `BUILDING_USER` | usuário do Basic Auth |
| `BUILDING_PASSWORD` | senha do Basic Auth |

O arquivo `middleware.ts` protege `/building` com Basic Auth. O CORS do backend
aceita `https://beeletronic.vercel.app`, previews `beeletronic-*.vercel.app` e
localhost. Não exponha a porta sem `ADMIN_TOKEN`.

## Estrutura

```text
building/index.html        # entrada do gerador
pt/index.html              # entrada PT
es/index.html              # entrada ES
server/
├── migrations/            # 0001 core, 0002 Flow images
└── src/                   # Hono, Gemini, Flow MCP, Kling, jobs, MCP próprio
src/
├── components/            # nav, idioma, footer, splash, malha da abelha
├── pages/                 # ChatHome, BuildingPage
├── styles/                # global.css, building.css
├── App.tsx
└── main.tsx
public/                    # ícones, 404, redirects, sitemap, llms.txt
```

## Deploy

Na Vercel, use `bun run build` e publique `dist/`. O front-end não executa o
pipeline; ele chama a API local/tailnet configurada em `VITE_API_URL`. O backend
continua na máquina com Chrome + Flow + Postgres.
