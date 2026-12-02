import type { Locale } from '@/i18n/types'

export const homeHref = (locale: Locale): string => `/${locale}/`

export const pageMeta: Record<Locale, { title: string; description: string }> = {
  pt: {
    title: 'Beeletronic API — catálogo de moda e calçado',
    description:
      'API que escreve descrição, SEO e resposta a review a partir do catálogo da sua loja. O preço vem do seu payload; a IA não inventa valor.',
  },
  es: {
    title: 'Beeletronic API — catálogo de moda y calzado',
    description:
      'API que escribe descripción, SEO y respuesta a reseñas a partir del catálogo de tu tienda. El precio viene de tu payload; la IA no inventa valores.',
  },
}
