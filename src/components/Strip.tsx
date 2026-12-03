import { t } from '@/i18n'
import { pageHref } from '@/site/routes'

export function Strip() {
  return (
    <aside className="strip">
      <div className="wrap strip__inner">
        <p className="strip__text">{t.site.strip.text}</p>
        <a className="strip__cta" href={pageHref(t.locale, 'precos')}>
          {t.site.strip.cta} ↗
        </a>
      </div>
    </aside>
  )
}
