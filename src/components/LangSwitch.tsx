import { FlagBR, FlagES } from '@/components/Flags'
import { locale, t } from '@/i18n'
import type { Locale } from '@/i18n/types'
import { homeHref } from '@/site/routes'

const options: readonly { id: Locale; label: string; Flag: () => React.JSX.Element }[] = [
  { id: 'pt', label: t.lang.pt, Flag: FlagBR },
  { id: 'es', label: t.lang.es, Flag: FlagES },
]

export function LangSwitch() {
  return (
    <div className="lang" role="group" aria-label="Idioma">
      {options.map((option) => {
        const current = option.id === locale
        return (
          <a
            key={option.id}
            className={`lang__btn${current ? ' is-current' : ''}`}
            href={homeHref(option.id)}
            hrefLang={option.id}
            aria-current={current ? 'true' : undefined}
          >
            <option.Flag />
            <span className="lang__code">{option.id}</span>
            <span className="sr-only">{option.label}</span>
          </a>
        )
      })}
    </div>
  )
}
