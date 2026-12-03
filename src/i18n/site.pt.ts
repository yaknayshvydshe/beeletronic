import type { SiteCopy } from '@/i18n/types'

export const sitePt: SiteCopy = {
  nav: { api: 'API', pricing: 'preços', docs: 'docs', app: 'painel', signIn: 'entrar' },
  strip: {
    text: 'Beeletronic API — LLM para catálogo. Teste por R$ 9,90 no primeiro mês.',
    cta: 'ver planos',
  },
  api: {
    eyebrow: 'beeletronic api',
    title: 'LLM que escreve catálogo, não preço.',
    lead:
      'Três endpoints de tarefa para e-commerce de moda e calçado em PT-BR. Você envia o produto, recebe descrição, SEO e resposta. O preço vem sempre do seu payload — a IA nunca inventa valor.',
    problemTitle: 'O problema',
    problem: [
      'Catálogo grande com descrição copiada do fornecedor não ranqueia e não converte.',
      'Escrever à mão custa caro e não escala para milhares de SKUs.',
      'Gerar com LLM genérico produz texto igual ao do concorrente, com preço inventado no meio.',
    ],
    endpointsTitle: 'Três endpoints, uma tarefa cada',
    endpoints: [
      { name: 'POST /v1/describe', summary: 'Descrição de produto a partir de atributos, material e medidas.' },
      { name: 'POST /v1/seo', summary: 'Título, meta description e alt text, dentro do limite de cada campo.' },
      { name: 'POST /v1/reply', summary: 'Resposta a review e a mensagem de WhatsApp, no tom do workspace.' },
    ],
    curlTitle: 'Uma chamada',
    curl: `curl https://api.beeletronic.com/v1/describe \\
  -H "Authorization: Bearer bee_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "product": {
      "name": "Tênis de corrida",
      "material": "mesh",
      "price_cents": 34990
    },
    "tone": "direto"
  }'`,
    ctaTitle: 'Comece pelo Starter',
    ctaBody: 'R$ 9,90 no primeiro mês, R$ 49,90 depois. 1.500 requisições por mês e 5 chaves.',
    cta: 'ver preços',
  },
  pricing: {
    eyebrow: 'preços',
    title: 'Quatro planos, sem taxa de setup.',
    lead: 'Cota por requisição e por token de saída. Cache hit consome requisição, não token.',
    perMonth: '/mês',
    perDay: '/dia',
    free: 'grátis',
    trialNote: 'primeiro mês; depois {price}',
    quota: 'Requisições',
    tokens: 'Tokens de saída/mês',
    models: 'Modelos',
    keys: 'Chaves',
    compareTitle: 'Comparativo',
    compareNote:
      'Todos os planos incluem os três endpoints, cache de prompt e histórico de uso de 90 dias. Batch e webhook entram a partir do Pro.',
    faqTitle: 'Perguntas frequentes',
    faq: [
      {
        q: 'A IA pode errar o preço?',
        a: 'Não, porque ela nunca gera preço. O valor sai do seu payload e é ecoado na resposta; qualquer número no texto gerado é removido na revisão.',
      },
      {
        q: 'O que acontece se eu estourar a cota?',
        a: 'A requisição volta 429 com Retry-After e os headers X-RateLimit-Limit, X-RateLimit-Remaining e X-RateLimit-Reset. Não há cobrança automática por excedente.',
      },
      {
        q: 'Posso trocar de plano no meio do mês?',
        a: 'Sim. A cota é recalculada no ciclo seguinte e o valor é proporcional ao período restante.',
      },
      {
        q: 'Vocês treinam modelo com meu catálogo?',
        a: 'Não. O conteúdo enviado é processado para gerar a resposta e não entra em treino.',
      },
    ],
    lgpdTitle: 'LGPD',
    lgpd:
      'Dados de catálogo são tratados como conteúdo do cliente, com base legal de execução de contrato. Não envie dado pessoal de terceiro no payload. Pedido de exclusão é atendido em até 15 dias pelo e-mail de suporte.',
  },
  docs: {
    eyebrow: 'documentação',
    title: 'Do zero à primeira chamada.',
    lead: 'Autenticação por chave, três endpoints, erros previsíveis e limite explícito.',
    quickstartTitle: 'Quickstart',
    quickstart: [
      'Crie uma conta em /entrar e receba o link mágico por e-mail.',
      'No painel, gere uma chave em /app e copie o valor — ele aparece uma vez.',
      'Envie a primeira chamada para /v1/describe com o header Authorization.',
    ],
    authTitle: 'Autenticação',
    authBody:
      'Toda chamada usa Authorization: Bearer bee_live_<32 hex>. A chave é guardada como SHA-256; o texto puro existe só no momento da criação. Busca por prefixo de 13 caracteres, comparação de hash, escopos por chave.',
    authCode: `Authorization: Bearer bee_live_4f9c2a7e1b8d3f60c5a9e2d7b4f1a8c3

# escopos por chave: describe, seo, reply
# fora do escopo -> 403 scope_missing`,
    endpointsTitle: 'Endpoints',
    errorsTitle: 'Erros',
    errors: [
      { code: '401', name: 'unauthorized', body: 'Chave ausente, revogada ou hash divergente.' },
      { code: '403', name: 'scope_missing', body: 'A chave não tem o escopo do endpoint chamado.' },
      { code: '422', name: 'invalid_payload', body: 'Campo obrigatório ausente ou fora do tipo esperado.' },
      { code: '429', name: 'quota_exceeded', body: 'Cota diária ou mensal estourada. Veja Retry-After.' },
    ],
    limitsTitle: 'Limites',
    limits: [
      '50 requisições por dia no Free; 1.000 a 50.000 por mês nos pagos.',
      'Teto de tokens de saída separado por plano.',
      'Cache de prompt não consome token, só requisição.',
      'Chave revogada deixa de valer na hora; rotação dá 24h de sobreposição.',
    ],
    sdkTitle: 'SDK',
    sdkCode: `import { Beeletronic } from '@beeletronic/sdk'

const bee = new Beeletronic({ key: process.env.BEE_KEY })

const { text } = await bee.describe({
  product: { name: 'Tênis de corrida', material: 'mesh', price_cents: 34990 },
  tone: 'direto',
})`,
  },
  app: {
    eyebrow: 'painel',
    title: 'Chaves, uso e faturas.',
    lead: 'Tudo do workspace em uma tela. Dados de demonstração nesta fase.',
    keysTitle: 'Chaves',
    usageTitle: 'Uso do mês',
    planTitle: 'Plano',
    invoicesTitle: 'Faturas',
    labels: {
      name: 'nome',
      prefix: 'prefixo',
      created: 'criada em',
      status: 'status',
      active: 'ativa',
      revoked: 'revogada',
      requests: 'requisições',
      tokens: 'tokens de saída',
      plan: 'plano',
      renews: 'renova em',
      trial: 'teste até',
      invoice: 'fatura',
      amount: 'valor',
      date: 'data',
      open: 'abrir',
    },
  },
  signIn: {
    eyebrow: 'entrar',
    title: 'Um link, sem senha.',
    lead: 'Digite o e-mail da conta. Enviamos um link de uso único, válido por 15 minutos.',
    label: 'E-mail',
    placeholder: 'voce@loja.com.br',
    submit: 'enviar link',
    sentTitle: 'Link enviado.',
    sentBody: 'Se houver conta para este e-mail, o link chega em instantes. Confira o spam.',
    back: 'usar outro e-mail',
    mockNote: 'Fase 1: nenhum e-mail é enviado de fato. O envio real entra com o Worker e o Resend.',
  },
  chat: {
    title: 'Explorar qualquer coisa',
    placeholder: 'Descreva o produto, o review ou a dúvida…',
    attach: 'Anexar arquivo',
    send: 'Enviar',
    remove: 'Remover',
    files: 'Arquivos anexados',
    invalid: 'Formato não aceito. Use .mp4, .mp3, .md, .txt, .jpeg, .png ou .svg.',
    localNote: 'Demonstração local: nenhuma requisição é enviada e os arquivos ficam apenas nesta tela.',
  },
  footerNote: 'Beeletronic API · LLM para catálogo de moda e calçado.',
}
