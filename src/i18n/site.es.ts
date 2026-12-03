import type { SiteCopy } from '@/i18n/types'

export const siteEs: SiteCopy = {
  nav: { api: 'API', pricing: 'precios', docs: 'docs', app: 'panel', signIn: 'entrar' },
  strip: {
    text: 'Beeletronic API — LLM para catálogo. Pruébalo por R$ 9,90 el primer mes.',
    cta: 'ver planes',
  },
  api: {
    eyebrow: 'beeletronic api',
    title: 'Un LLM que escribe catálogo, no precios.',
    lead:
      'Tres endpoints de tarea para e-commerce de moda y calzado en portugués de Brasil. Envías el producto, recibes descripción, SEO y respuesta. El precio siempre viene de tu payload: el modelo nunca inventa un valor.',
    problemTitle: 'El problema',
    problem: [
      'Un catálogo grande con descripciones copiadas del proveedor no posiciona ni convierte.',
      'Escribir a mano cuesta caro y no escala a miles de SKU.',
      'Generar con un LLM genérico produce el mismo texto que el competidor, con un precio inventado en medio.',
    ],
    endpointsTitle: 'Tres endpoints, una tarea cada uno',
    endpoints: [
      { name: 'POST /v1/describe', summary: 'Descripción de producto a partir de atributos, material y medidas.' },
      { name: 'POST /v1/seo', summary: 'Título, meta description y alt text, dentro del límite de cada campo.' },
      { name: 'POST /v1/reply', summary: 'Respuesta a reseñas y a mensajes de WhatsApp, en el tono del workspace.' },
    ],
    curlTitle: 'Una llamada',
    curl: `curl https://api.beeletronic.com/v1/describe \\
  -H "Authorization: Bearer bee_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "product": {
      "name": "Zapatilla de running",
      "material": "mesh",
      "price_cents": 34990
    },
    "tone": "directo"
  }'`,
    ctaTitle: 'Empieza por el Starter',
    ctaBody: 'R$ 9,90 el primer mes, R$ 49,90 después. 1.500 peticiones al mes y 5 claves.',
    cta: 'ver precios',
  },
  pricing: {
    eyebrow: 'precios',
    title: 'Cuatro planes, sin costo de alta.',
    lead: 'Cuota por petición y por token de salida. Un acierto de caché consume petición, no token.',
    perMonth: '/mes',
    perDay: '/día',
    free: 'gratis',
    trialNote: 'primer mes; luego {price}',
    quota: 'Peticiones',
    tokens: 'Tokens de salida/mes',
    models: 'Modelos',
    keys: 'Claves',
    compareTitle: 'Comparativo',
    compareNote:
      'Todos los planes incluyen los tres endpoints, caché de prompt y 90 días de historial de uso. Batch y webhook empiezan en Pro.',
    faqTitle: 'Preguntas frecuentes',
    faq: [
      {
        q: '¿El modelo puede equivocarse con el precio?',
        a: 'No, porque nunca lo genera. El valor sale de tu payload y se devuelve tal cual; cualquier número en el texto generado se elimina en la revisión.',
      },
      {
        q: '¿Qué pasa si supero la cuota?',
        a: 'La petición devuelve 429 con Retry-After y los encabezados X-RateLimit-Limit, X-RateLimit-Remaining y X-RateLimit-Reset. No hay cobro automático por excedente.',
      },
      {
        q: '¿Puedo cambiar de plan a mitad de mes?',
        a: 'Sí. La cuota se recalcula en el ciclo siguiente y el importe se prorratea por el periodo restante.',
      },
      {
        q: '¿Entrenan modelos con mi catálogo?',
        a: 'No. El contenido enviado se procesa para generar la respuesta y nunca entra en entrenamiento.',
      },
    ],
    lgpdTitle: 'RGPD',
    lgpd:
      'Los datos del catálogo se tratan como contenido del cliente, con base legal de ejecución de contrato. No envíes datos personales de terceros en el payload. Las solicitudes de eliminación se atienden en un plazo de 15 días por el correo de soporte.',
  },
  docs: {
    eyebrow: 'documentación',
    title: 'De cero a la primera llamada.',
    lead: 'Autenticación por clave, tres endpoints, errores previsibles y límite explícito.',
    quickstartTitle: 'Inicio rápido',
    quickstart: [
      'Crea una cuenta en /entrar y recibe el enlace mágico por correo.',
      'En el panel, genera una clave en /app y cópiala: se muestra una sola vez.',
      'Envía la primera llamada a /v1/describe con el encabezado Authorization.',
    ],
    authTitle: 'Autenticación',
    authBody:
      'Cada llamada usa Authorization: Bearer bee_live_<32 hex>. La clave se guarda como SHA-256; el texto plano solo existe en el momento de la creación. Búsqueda por prefijo de 13 caracteres, comparación de hash y scopes por clave.',
    authCode: `Authorization: Bearer bee_live_4f9c2a7e1b8d3f60c5a9e2d7b4f1a8c3

# scopes por clave: describe, seo, reply
# fuera del scope -> 403 scope_missing`,
    endpointsTitle: 'Endpoints',
    errorsTitle: 'Errores',
    errors: [
      { code: '401', name: 'unauthorized', body: 'Clave ausente, revocada o hash distinto.' },
      { code: '403', name: 'scope_missing', body: 'La clave no tiene el scope del endpoint llamado.' },
      { code: '422', name: 'invalid_payload', body: 'Campo obligatorio ausente o de tipo incorrecto.' },
      { code: '429', name: 'quota_exceeded', body: 'Cuota diaria o mensual superada. Revisa Retry-After.' },
    ],
    limitsTitle: 'Límites',
    limits: [
      '50 peticiones al día en el plan Free; de 1.000 a 50.000 al mes en los planes pagos.',
      'Techo de tokens de salida separado por plan.',
      'La caché de prompt consume petición, no token.',
      'Una clave revocada deja de funcionar al instante; la rotación da 24 h de solapamiento.',
    ],
    sdkTitle: 'SDK',
    sdkCode: `import { Beeletronic } from '@beeletronic/sdk'

const bee = new Beeletronic({ key: process.env.BEE_KEY })

const { text } = await bee.describe({
  product: { name: 'Zapatilla de running', material: 'mesh', price_cents: 34990 },
  tone: 'directo',
})`,
  },
  app: {
    eyebrow: 'panel',
    title: 'Claves, uso y facturas.',
    lead: 'Todo el workspace en una pantalla. Datos de demostración en esta fase.',
    keysTitle: 'Claves',
    usageTitle: 'Uso del mes',
    planTitle: 'Plan',
    invoicesTitle: 'Facturas',
    labels: {
      name: 'nombre',
      prefix: 'prefijo',
      created: 'creada',
      status: 'estado',
      active: 'activa',
      revoked: 'revocada',
      requests: 'peticiones',
      tokens: 'tokens de salida',
      plan: 'plan',
      renews: 'renueva el',
      trial: 'prueba hasta',
      invoice: 'factura',
      amount: 'importe',
      date: 'fecha',
      open: 'abrir',
    },
  },
  signIn: {
    eyebrow: 'entrar',
    title: 'Un enlace, sin contraseña.',
    lead: 'Escribe el correo de la cuenta. Enviamos un enlace de un solo uso, válido por 15 minutos.',
    label: 'Correo',
    placeholder: 'tu@tienda.com',
    submit: 'enviar enlace',
    sentTitle: 'Enlace enviado.',
    sentBody: 'Si existe una cuenta con este correo, el enlace llega en unos instantes. Revisa el spam.',
    back: 'usar otro correo',
    mockNote: 'Fase 1: no se envía ningún correo real. El envío entra con el Worker y Resend.',
  },
  chat: {
    title: 'Explorar cualquier cosa',
    placeholder: 'Describe el producto, la reseña o la duda…',
    attach: 'Adjuntar archivo',
    send: 'Enviar',
    remove: 'Quitar',
    files: 'Archivos adjuntos',
    invalid: 'Formato no aceptado. Usa .mp4, .mp3, .md, .txt, .jpeg, .png o .svg.',
    localNote: 'Demostración local: no se envía ninguna petición y los archivos quedan solo en esta pantalla.',
  },
  footerNote: 'Beeletronic API · LLM para catálogo de moda y calzado.',
}
