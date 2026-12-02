export type Locale = 'pt' | 'es'

export type SiteCopy = {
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
  readonly footer: {
    readonly links: string
  }
  readonly site: SiteCopy
}
