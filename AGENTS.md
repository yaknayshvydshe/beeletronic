# AGENTS.md — beeletronic / igorgulak

## Estado atual

- Projeto ativo neste diretório: site Beeletronic + protótipo local do gerador de comerciais.
- Git em `main`, repositório `github.com/yaknayshvydshe/beeletronic`, produção na Vercel em `https://beeletronic.vercel.app`.
- Front-end React 19 + TypeScript strict + Vite, PT/ES.
- Páginas de produto restauradas: API, preços, docs/SDK, painel e entrar, com dados de demonstração.
- Backend local em Bun + Hono + Postgres 16.
- Gerador em `/building`: foto do produto + foto opcional da pessoa → 10 painéis → aprovação de 5 keyframes → 1 clipe no Flow → 9:16 + 1:1.
- O backend roda localmente porque o Google Flow é dirigido pelo `flow-mcp` via Chrome. A Vercel chama a API local pelo Tailscale Funnel.

## Comandos verificados

```powershell
bun install
bun run typecheck
bun run typecheck:server
bun run build
bun run db:migrate
bun run dev:server        # API em 127.0.0.1:8791
bun run start:server      # API sem watch
bun run dev               # site em localhost:5173
bun run preview           # build local
bun run mcp               # servidor MCP próprio via stdio
```

## Banco local

- Postgres 16 em `127.0.0.1:5433`.
- Dados: `C:\Users\Gulak\pgsql16\data`.
- Binários: `C:\Users\Gulak\pgsql16\pgsql\bin`.
- `DATABASE_URL` padrão: `postgres://postgres@127.0.0.1:5433/beeletronic`.
- Migrations: `server/migrations/0001_init.sql` e `0002_flow_images.sql`.
- O runner `bun run db:migrate` controla `schema_migrations` e não reaplica migrations já rodadas.

```powershell
$bin = "C:\Users\Gulak\pgsql16\pgsql\bin"
& "$bin\pg_ctl.exe" -D "C:\Users\Gulak\pgsql16\data" -l "C:\Users\Gulak\pgsql16\postgres.log" -o "-p 5433" start
```

## Variáveis e segredos

O `.env` local é ignorado pelo git. Nunca versionar valores.

Chaves esperadas no `.env`:

```env
DATABASE_URL=postgres://postgres@127.0.0.1:5433/beeletronic
ADMIN_TOKEN=...
ADMIN_USER_ID=00000000-0000-0000-0000-000000000001
VITE_API_URL=http://127.0.0.1:8791
VITE_ADMIN_TOKEN=...
BUILDING_USER=beeletronic
BUILDING_PASSWORD=...
GEMINI_API_KEY=...
FLOW_MCP_ENTRY=C:\Users\Gulak\flow-mcp\dist\index.js
KLING_AK=
KLING_SK=
KLING_BASE=https://api-singapore.klingai.com
KLING_MODEL=kling-v1-6
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
FFMPEG_PATH=ffmpeg
FFMPEG_VIDEO_CODEC=h264_mf
```

- `ADMIN_TOKEN` autentica a API local no header `x-admin-token`.
- `VITE_ADMIN_TOKEN` é o mesmo token no bundle público; o `/building` é protegido por Basic Auth na Vercel.
- `BUILDING_USER`/`BUILDING_PASSWORD` são secrets da Vercel usados pelo `middleware.ts`. Não colocar a senha neste arquivo.
- `KLING_AK`/`KLING_SK` estão vazios. O Kling permanece como fallback do Flow e fica desligado até as chaves existirem; isso não bloqueia o deploy.
- `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` são opcionais; sem eles, `src/lib/rate-limit.ts` usa limite local.
- `server/.env.example` tem o modelo sem valores.

## Vercel

Projeto: `abelhashopping/beeletronic`.

Envs configuradas em Production, Preview e Development:

- `VITE_API_URL=https://desktop-suj64m6.tailaf3858.ts.net`
- `VITE_ADMIN_TOKEN` (mesmo `ADMIN_TOKEN`)
- `BUILDING_USER=beeletronic`
- `BUILDING_PASSWORD` (secret)

Comandos:

```powershell
vercel link --yes --scope abelhashopping --project beeletronic
vercel env ls
vercel --prod --yes
```

- `middleware.ts` protege `/building` com Basic Auth.
- O bundle usa o Funnel; não usar `127.0.0.1` no build de produção.
- O CORS do backend aceita `https://beeletronic.vercel.app`, previews `beeletronic-*.vercel.app` e localhost.

## Tailscale

- Nó logado: `desktop-suj64m6`, IP `100.105.156.19`.
- DNS: `desktop-suj64m6.tailaf3858.ts.net`.
- **Funnel habilitado e rodando** em `https://desktop-suj64m6.tailaf3858.ts.net` → `http://127.0.0.1:8791`.

Comandos:

```powershell
tailscale status
tailscale funnel status
tailscale funnel --bg 8791
```

Validação verificada:

```powershell
curl.exe -s https://desktop-suj64m6.tailaf3858.ts.net/health
```

Resposta: `{"ok":true,"service":"beeletronic-media"}`.

- `/api/v1/account` via Funnel respondeu com o token novo.
- CORS para `https://beeletronic.vercel.app` retornou `Access-Control-Allow-Origin` correto.
- `/building` sem Basic Auth: `401`; com Basic Auth: `200`.
- Tailscale/Funnel validado pelo agente em 2026-12-02.

## Flow / Gemini / Kling

- `flow-mcp`: `C:\Users\Gulak\flow-mcp`; manter Chrome/Flow aberto.
- `npm run login` uma vez; `npm run studio` mantém o Chrome.
- Imagens do storyboard: Flow Agent/Nano Banana, 0 créditos.
- Vídeo: Omni 1.2 Flash; draft usa 360p/8 s (8 créditos). `FLOW_MAX_CREDITS` limita o gasto.
- Gemini texto/visão funciona. A imagem via API pode retornar `429` no free tier; o router usa Flow primeiro e Gemini de imagem como fallback.
- Kling é fallback quando o Flow falha. Sem `KLING_AK`/`KLING_SK`, o fallback fica desligado; por enquanto ele permanece apenas como fallback, sem bloquear o deploy.
- `KLING_BASE`/`KLING_MODEL` default: Singapore + `kling-v1-6`.

## Segurança

- Não expor `8791` sem `ADMIN_TOKEN`.
- Não commitar `.env`, `server/data`, `.vercel` ou `.env.local`.
- O token `VITE_ADMIN_TOKEN` é público no bundle; o Basic Auth do `/building` é a barreira. Para segurança real, migrar para Supabase Auth ou proxy server-side.
- Rotação de token: gerar novo `ADMIN_TOKEN`, atualizar `.env`, `VITE_ADMIN_TOKEN` na Vercel, reiniciar a API e redeployar.

## Pendências para a próxima execução (OpenBot)

1. ~~Habilitar Funnel no admin Tailscale e rodar `tailscale funnel --bg 8791`.~~ Concluído; Funnel on e validado pelo agente.
2. ~~Validar `https://desktop-suj64m6.tailaf3858.ts.net/health`.~~ Concluído.
3. **Opcional:** adicionar `KLING_AK` e `KLING_SK` no `.env` (console da Kling). O Kling fica como fallback e pode permanecer desligado por enquanto.
4. Confirmar com:
   ```powershell
   bun -e "console.log(Boolean(process.env.KLING_AK), Boolean(process.env.KLING_SK))"
   ```
5. Reiniciar `bun run start:server`.
6. Validar `/building` em produção:
   - sem Basic Auth: `401`
   - com Basic Auth: `200`
   - job de teste: `https://beeletronic.vercel.app/building/?job=<id>` (protegido)
7. Se houver mudança de token/env: `vercel --prod --yes`.
8. Não colocar segredos neste arquivo.

## Estrutura

```text
building/index.html        # entrada do gerador
server/
├── migrations/
└── src/                   # Hono, Gemini, Flow MCP, Kling, jobs, MCP próprio
src/
├── pages/BuildingPage.tsx
├── pages/ApiPage.tsx | PricingPage.tsx | DocsPage.tsx | AppPage.tsx | SignInPage.tsx
├── config/               # pricing e módulos de prompt
├── lib/                  # schemas, rate limit e store
├── styles/building.css
├── App.tsx
└── main.tsx
middleware.ts              # Basic Auth do /building na Vercel
```
