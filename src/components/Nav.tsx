import { LangSwitch } from '@/components/LangSwitch'
import { t } from '@/i18n'
import { homeHref } from '@/site/routes'

export function Nav() {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a className="nav__brand" href={homeHref(t.locale)} aria-label={t.nav.home}>
          <img className="nav__mark" src="/abelha.svg" alt="" />
        </a>

        <div className="nav__bar">
          <LangSwitch />
        </div>
      </div>
    </header>
  )
}
