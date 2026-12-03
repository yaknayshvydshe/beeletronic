import type { Dict } from '@/i18n/types'
import { sitePt } from '@/i18n/site.pt'

export const pt: Dict = {
  locale: 'pt',
  htmlLang: 'pt-BR',
  meta: {
    title: 'Beeletronic API — catálogo de moda e calçado',
    description:
      'API que escreve descrição, SEO e resposta a review a partir do catálogo da sua loja. O preço vem do seu payload; a IA não inventa valor.',
  },
  skip: 'Pular para o conteúdo',
  nav: {
    home: 'Início',
  },
  lang: {
    pt: 'Português (Brasil)',
    es: 'Español',
  },
  hero: {
    title: 'A melhor forma de prever o futuro é ',
    accent: 'criá-lo.',
    lead:
      'Front-end e edge com TypeScript. Construo vitrines rápidas, checkouts transparentes e APIs tipadas que aguentam tráfego real — sem framework pesado no caminho.',
  },
  case: {
    eyebrow: 'estudo de caso / new tenis store',
    title: 'Como manter preço e cobrança em paridade',
    lead:
      'O risco de um marketplace é o cliente pagar um valor e a loja registrar outro. A arquitetura foi desenhada para tornar essa divergência estruturalmente improvável.',
    diagram: `navegador
   │  POST /api/orders  (mesma origem)
   ▼
worker vitrine ──proxy──▶ worker API ──▶ D1
                              │
                              ├─▶ Mercado Pago (cobrança)
                              └─▶ Melhor Envio (frete)
                                     │
                    webhook ◀────────┘  assinatura + idempotência`,
    caption:
      'Superfície pública mínima: a API só aceita origem da loja e não confia em valor enviado pelo cliente.',
    decisions: [
      {
        title: 'Preço nunca vem do cliente',
        body: 'O valor cobrado sai exclusivamente do catálogo gerado no build. O front só envia produto, tamanho e forma de pagamento — divergência entre anunciado e cobrado deixa de ser possível.',
      },
      {
        title: 'Dois Workers, uma origem',
        body: 'A vitrine faz proxy de /api/*. Isso mata preflight de CORS, evita bloqueio de cookies no Safari iOS e dá um domínio canônico para o Mercado Pago entregar webhook.',
      },
      {
        title: 'Webhook idempotente por assinatura',
        body: 'Cada evento é validado por assinatura e gravado em webhook_events antes de qualquer efeito. Notificação repetida não duplica pedido nem move status duas vezes.',
      },
      {
        title: 'Reconciliação como fallback',
        body: 'Se o webhook atrasa, a consulta de status reconcilia direto na API do Mercado Pago. O pedido nunca fica preso esperando uma notificação que não veio.',
      },
      {
        title: 'Teste que compara tela e cobrança',
        body: 'A suíte pré-deploy cruza o total calculado no front com o total gerado pela API, além de validar paridade de catálogo, taxas e frete fixo por CEP.',
      },
    ],
    foot: 'Resultado: checkout completo em uma única origem, com Pix, boleto, débito e crédito em até 3x — e um pedido que nunca fica órfão.',
  },
  footer: {
    badge: 'Conexão HTTPS · TLS 1.3',
    links: 'Perfis',
    privacy: 'Privacidade',
  },
  site: sitePt,
}
