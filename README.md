# beeletronic

Site da Abelha Shopping - Beeletronic e da Beeletronic API — React 19 + TypeScript strict + Vite,
em português e inglês.

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/{locale}/` | home: faixa da API, hero e estudo de caso |
| `/{locale}/api` | landing do produto: problema, 3 endpoints, curl, CTA |
| `/{locale}/precos` | 4 planos, comparativo, FAQ, nota de LGPD |
| `/{locale}/docs` | quickstart, auth, endpoints, erros, limites, SDK |
| `/{locale}/app` | painel: chaves, uso, plano, faturas |
| `/{locale}/entrar` | magic link |

`locale` é `pt` ou `en`. `/` redireciona para `/pt/`. As páginas de produto são servidas pelo
`index.html` do locale e resolvidas pelo caminho da URL (`src/site/routes.ts`); em produção o
Cloudflare faz o rewrite via `public/_redirects`, e o plugin `routeFallback` faz o mesmo no dev
e no preview.

## Módulos de prompt (API)

Catálogo em `src/config/modules.ts` (fonte única, como `pricing.ts`): 4 módulos, cada um com campos
obrigatórios, SKUs e parâmetros do modelo. O texto da base fica em `src/ai/prompts.ts`.

| Rota | O que faz |
| --- | --- |
| `GET /api/ai/modules` | lista id, label, campos obrigatórios e SKUs; não gasta token |
| `POST /api/ai/modules/:id` | valida `input`, confere `sku` e chama o modelo |

`POST` exige `x-store-id` como as demais rotas de IA e passa pela cota do plano. O `max_tokens`
efetivo é o menor entre o do módulo (2500) e o teto de saída do plano — no Starter (2000) vale
2000. Campo ausente ou vazio responde `422 invalid_payload` com `missing`/`invalid`; SKU fora da
lista responde `422 invalid_sku`.

## Estado da implementação

**Fase 1 concluída: interface com dados de demonstração.** Não há Worker, D1, Durable Object,
Resend ou Mercado Pago neste repositório ainda. Login, chaves, uso e faturas usam
`src/data/mock.ts`.

Preços vêm de `src/config/pricing.ts` — fonte única, como o brief exige. Nenhum valor
hardcoded em página.

## Toolchain

Bun 1.4 para install, scripts e runtime do servidor. O bun.lock e o unico lockfile;
nao ha package-lock.json. O package.json continua compativel com Node, entao CI
que so tenha Node ainda roda os scripts pelo npm.

## Scripts

| Comando | O que faz |
| --- | --- |
| `bun run dev` | servidor local em `http://localhost:5173` |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run build` | typecheck + build em `dist/` |
| `bun run preview` | serve o build local, com o mesmo fallback de rotas |

## Estrutura

```text
pt/index.html        # entrada PT
en/index.html        # entrada EN
index.html           # redireciona para /pt/
src/
├── components/      # nav, hero, faixa, seções, idioma
├── config/          # pricing.ts (fonte única de preço)
├── data/            # profile, mock do painel
├── i18n/            # pt/en da interface e do site
├── pages/           # api, precos, docs, app, entrar
├── site/            # rotas e metadados por página
└── styles/          # global.css
```

## Paleta

Preto `#0a0a0b` e amarelo `#fedd24`, do projeto de identidade "Bee". O amarelo é o único
acento.

## Rodar localmente

### Sem Docker

```bash
bun install
bun run build && bun run build:server
bun dist-server/server.js
```

Sobe o site e `/api/ai/*` na porta 8791. Sem o gateway no ar, `/api/ai/chat` responde
`503 gateway_unreachable` — que é o comportamento esperado.

### Com Docker

```bash
cp .env.example .env   # preencha CLOUD_API_KEY se for usar provedor hospedado
docker compose up --build
```

| Serviço | Porta | Papel |
| --- | --- | --- |
| `app` | 8791 | Fastify + site + `/api/ai/*` |
| `litellm` | 4000 | gateway com as três rotas e fallback |
| `ollama` | 11434 | modelo local |
| `postgres` | interno | chaves virtuais e gasto do LiteLLM |

O modelo local é puxado do HuggingFace (`jedisct1/MiMo-7B-RL-GGUF:Q4_K_M`) e renomeado
para `mimo:7b` no serviço `model-pull`. São ~4 GB de download no primeiro `up`.

## Deploy

Destino definido: Cloudflare para o site; o Worker/D1 ainda não existe. O
`public/_redirects` já está pronto para Cloudflare Pages.

`hreflang`, canonical e sitemap apontam para `https://beeletronic.vercel.app`; troque pelo
domínio final antes de publicar.

## Modelo Gemma 4 E4B

O bucket privado `igorgulak/gemma-4-E4B-it-OBLITERATED-bucket` tem GGUF
Q4/Q5/Q8 e safetensors. A rota `bee-gemma` do LiteLLM espera um endpoint
OpenAI-compatible em `GEMMA_API_BASE` (llama.cpp ou vLLM); sem ele, cai em
`bee-free`. O passo a passo de GPU, download e teste está em
`deploy/gemma/README.md`. Para conferir o endpoint:

```bash
GEMMA_API_BASE=https://seu-host/v1 GEMMA_API_KEY=... npm run test:gemma
```

O padrão continua `BEE_ROUTE=bee-free`; só mude para `bee-gemma` depois que o
smoke passar.

## Design e qualidade (02/12/2026)

- **Tokens:** `design/tokens.json` é a fonte; `npm run tokens` gera
  `src/styles/tokens.css`, importado no topo de `global.css`. Não edite o CSS
  gerado.
- **Marca:** `design/brand.md` fixa paleta, tipo, espaço, movimento, escrita e
  o que é proibido. Toda tela nova segue esse guia.
- **Variantes:** `design/variants/index.html` tem três composições (split,
  centrado, técnico) com a mesma copy; `preview-desktop.png` e
  `preview-mobile.png` mostram o resultado. A escolha é do proprietário.
- **Playwright:** `npm run test:e2e` cobre PT, ES, o selo `bee-1.0-flash` e
  390 px. O CI roda `biome ci`, build, typecheck e Playwright.
- **3D:** `design/3d/sneaker.js` é o modelo em three.js puro;
  `design/3d/viewer.html` abre no Vite. `npm run 3d:validate <arquivo.glb>`
  valida GLB/glTF externo e `npm run 3d:optimize` chama o glTF Transform.
- **Dependências:** Dependabot ativo; Renovate usa `RENOVATE_TOKEN`; Socket usa
  `SOCKET_SECURITY_API_KEY`; auto-merge só com o rótulo `auto-merge` em PR de
  dependência aprovado.
