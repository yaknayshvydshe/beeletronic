export type Locale = 'pt' | 'es'

export type SiteCopy = {
  readonly nav: {
    readonly api: string
    readonly pricing: string
    readonly docs: string
    readonly app: string
    readonly signIn: string
  }
  readonly strip: { readonly text: string; readonly cta: string }
  readonly api: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly problemTitle: string
    readonly problem: readonly string[]
    readonly endpointsTitle: string
    readonly endpoints: readonly { readonly name: string; readonly summary: string }[]
    readonly curlTitle: string
    readonly curl: string
    readonly ctaTitle: string
    readonly ctaBody: string
    readonly cta: string
  }
  readonly pricing: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly perMonth: string
    readonly perDay: string
    readonly free: string
    readonly trialNote: string
    readonly quota: string
    readonly tokens: string
    readonly models: string
    readonly keys: string
    readonly compareTitle: string
    readonly compareNote: string
    readonly faqTitle: string
    readonly faq: readonly { readonly q: string; readonly a: string }[]
    readonly lgpdTitle: string
    readonly lgpd: string
  }
  readonly docs: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly quickstartTitle: string
    readonly quickstart: readonly string[]
    readonly authTitle: string
    readonly authBody: string
    readonly authCode: string
    readonly endpointsTitle: string
    readonly errorsTitle: string
    readonly errors: readonly { readonly code: string; readonly name: string; readonly body: string }[]
    readonly limitsTitle: string
    readonly limits: readonly string[]
    readonly sdkTitle: string
    readonly sdkCode: string
  }
  readonly app: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly keysTitle: string
    readonly usageTitle: string
    readonly planTitle: string
    readonly invoicesTitle: string
    readonly labels: {
      readonly name: string
      readonly prefix: string
      readonly created: string
      readonly status: string
      readonly active: string
      readonly revoked: string
      readonly requests: string
      readonly tokens: string
      readonly plan: string
      readonly renews: string
      readonly trial: string
      readonly invoice: string
      readonly amount: string
      readonly date: string
      readonly open: string
    }
  }
  readonly signIn: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly label: string
    readonly placeholder: string
    readonly submit: string
    readonly sentTitle: string
    readonly sentBody: string
    readonly back: string
    readonly mockNote: string
  }
  readonly chat: {
    readonly title: string
    readonly placeholder: string
    readonly attach: string
    readonly send: string
    readonly remove: string
    readonly files: string
    readonly invalid: string
    readonly localNote: string
  }
  readonly footerNote: string
}

export type Dict = {
  readonly locale: Locale
  readonly htmlLang: string
  readonly meta: {
    readonly title: string
    readonly description: string
  }
  readonly skip: string
  readonly nav: {
    readonly home: string
  }
  readonly lang: {
    readonly pt: string
    readonly es: string
  }
  readonly hero: {
    readonly title: string
    readonly accent: string
    readonly lead: string
  }
  readonly case: {
    readonly eyebrow: string
    readonly title: string
    readonly lead: string
    readonly diagram: string
    readonly caption: string
    readonly decisions: readonly { readonly title: string; readonly body: string }[]
    readonly foot: string
  }
  readonly footer: {
    readonly badge: string
    readonly links: string
    readonly privacy: string
  }
  readonly site: SiteCopy
}
