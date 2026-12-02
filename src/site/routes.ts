import type { Locale } from '@/i18n/types'

export const homeHref = (locale: Locale): string => `/${locale}/`

export const pageMeta: Record<Locale, { title: string; description: string }> = {
  pt: {
    title: 'Abelha Shopping - Beeletronic',
    description:
      'Agência de sites, reparo de eletrônicos e soluções em software. Interface de demonstração local.',
  },
  es: {
    title: 'Abelha Shopping - Beeletronic',
    description:
      'Agencia de sitios web, reparación de electrónica y soluciones de software. Interfaz de demostración local.',
  },
}
