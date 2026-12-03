import type { Dict } from '@/i18n/types'
import { siteEs } from '@/i18n/site.es'

export const es: Dict = {
  locale: 'es',
  htmlLang: 'es',
  meta: {
    title: 'Beeletronic API — catálogo de moda y calzado',
    description:
      'API que escribe descripción, SEO y respuesta a reseñas a partir del catálogo de tu tienda. El precio viene de tu payload; la IA no inventa valores.',
  },
  skip: 'Saltar al contenido',
  nav: {
    home: 'Inicio',
  },
  lang: {
    pt: 'Portugués (Brasil)',
    es: 'Español',
  },
  hero: {
    title: 'La mejor forma de prever el futuro es ',
    accent: 'crearlo.',
    lead:
      'Front-end y edge con TypeScript. Construyo escaparates rápidos, checkouts transparentes y APIs tipadas que aguantan tráfico real, sin framework pesado en el camino.',
  },
  case: {
    eyebrow: 'caso de estudio / new tenis store',
    title: 'Cómo mantener precio y cobro en paridad',
    lead:
      'El riesgo de un marketplace es que el cliente pague un importe y la tienda registre otro. La arquitectura se diseñó para que esa divergencia sea estructuralmente improbable.',
    diagram: `navegador
   │  POST /api/orders  (mismo origen)
   ▼
worker escaparate ─proxy──▶ worker API ──▶ D1
                                │
                                ├─▶ Mercado Pago (cobro)
                                └─▶ Melhor Envio (envío)
                                       │
                      webhook ◀────────┘  firma + idempotencia`,
    caption:
      'Superficie pública mínima: la API solo acepta el origen de la tienda y no confía en el importe enviado por el cliente.',
    decisions: [
      {
        title: 'El precio nunca viene del cliente',
        body: 'El importe cobrado sale exclusivamente del catálogo generado en el build. El front solo envía producto, talla y forma de pago: la divergencia entre lo anunciado y lo cobrado deja de ser posible.',
      },
      {
        title: 'Dos Workers, un solo origen',
        body: 'El escaparate hace proxy de /api/*. Eso elimina el preflight de CORS, evita el bloqueo de cookies en Safari iOS y da un dominio canónico para que Mercado Pago entregue el webhook.',
      },
      {
        title: 'Webhook idempotente por firma',
        body: 'Cada evento se valida por firma y se guarda en webhook_events antes de cualquier efecto. Una notificación repetida no duplica el pedido ni mueve el estado dos veces.',
      },
      {
        title: 'Reconciliación como respaldo',
        body: 'Si el webhook se retrasa, la consulta de estado reconcilia directamente contra la API de Mercado Pago. El pedido nunca queda atrapado esperando una notificación que no llegó.',
      },
      {
        title: 'Una prueba que compara pantalla y cobro',
        body: 'La suite previa al deploy cruza el total calculado en el front con el total generado por la API, además de validar paridad de catálogo, tasas y envío fijo por código postal.',
      },
    ],
    foot: 'Resultado: checkout completo en un solo origen, con Pix, boleto, débito y crédito en hasta 3 cuotas, y un pedido que nunca queda huérfano.',
  },
  footer: {
    badge: 'Conexión HTTPS · TLS 1.3',
    links: 'Perfiles',
    privacy: 'Privacidad',
  },
  site: siteEs,
}
