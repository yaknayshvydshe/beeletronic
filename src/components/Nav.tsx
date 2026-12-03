import { LangSwitch } from '@/components/LangSwitch'
import { t } from '@/i18n'
import { pageHref, type PageKey } from '@/site/routes'

export function Nav({ current = 'home' }: { current?: PageKey }) {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a className="nav__brand" href={pageHref(t.locale, 'home')} aria-label={t.nav.home}>
          <img className="nav__mark" src="/abelha.svg" alt="" />
        </a>

        <div className="nav__bar">
          <LangSwitch page={current} />
        </div>
      </div>
    </header>
  )
}
