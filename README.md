# beeletronic

Interface de página única da Abelha Shopping - Beeletronic, em React 19 + TypeScript
strict + Vite, com versões em português e espanhol.

Este repositório é somente front-end. Não há backend, gateway, banco,
autenticação real ou chamadas de IA. A busca é uma demonstração local e os arquivos
anexados ficam apenas na memória da página.

## Rotas

| Rota | Conteúdo |
| --- | --- |
| `/` | redireciona para `/pt/` |
| `/pt/` | home em português |
| `/es/` | home em espanhol |
| `/en` e `/en/*` | redirecionam para `/es/` |

## Funcionalidades

- Campo de busca com envio local, sem requisição de rede.
- Botão de anexo com seleção múltipla de arquivos.
- Lista compacta de anexos com nome, tamanho e botão de remover.
- Validação de extensão: `.mp4`, `.mp3`, `.md`, `.txt`, `.jpeg`, `.png` e `.svg`.
- Nenhum arquivo é enviado, salvo ou processado fora do navegador.
- Navegação entre português e espanhol.

## Toolchain

- Bun `1.4.2`
- Node `26.13.0`
- React 19, Vite 6 e TypeScript 5.7
- `bun.lock` é o único lockfile
- As versões de Bun e Node estão fixadas em `.bun-version`, `.node-version`,
  `packageManager` e `engines`

## Scripts

| Comando | O que faz |
| --- | --- |
| `bun install` | instala as dependências |
| `bun run dev` | servidor local em `http://localhost:5173` |
| `bun run typecheck` | roda `tsc --noEmit` |
| `bun run build` | typecheck + build em `dist/` |
| `bun run preview` | serve o build local |

## Estrutura

```text
index.html           # redireciona para /pt/
pt/index.html        # entrada PT
es/index.html        # entrada ES
src/
├── components/      # nav, idioma, bandeiras, footer, splash, malha da abelha
├── data/            # perfil usado no footer
├── i18n/            # textos pt/es
├── pages/           # ChatHome
├── site/            # metadados e link da home
├── styles/          # global.css
├── App.tsx
└── main.tsx
public/              # ícones, 404, redirecionamentos, sitemap e llms.txt
```

## Rodar localmente

```bash
bun install
bun run dev
```

Para testar o build:

```bash
bun run build
bun run preview
```

Nenhuma variável de ambiente é necessária. O `.env` local é ignorado pelo git e não
é lido pela interface.

## Deploy

Na Vercel, use `bun run build` e publique `dist/`. No Cloudflare Pages, o mesmo build
e o arquivo `public/_redirects` cuidam do redirecionamento de idioma. Os endereços
canônicos continuam apontando para `https://beeletronic.vercel.app`; troque pelo
domínio final antes de publicar.
