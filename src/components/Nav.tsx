import { LangSwitch } from '@/components/LangSwitch'
import { t } from '@/i18n'
import { pageHref, type PageKey } from '@/site/routes'

const links: readonly { page: Exclude<PageKey, 'home'>; label: string }[] = [
  { page: 'api', label: t.site.nav.api },
  { page: 'precos', label: t.site.nav.pricing },
  { page: 'docs', label: t.site.nav.docs },
  { page: 'entrar', label: t.site.nav.signIn },
]

export function Nav({ current = 'home' }: { current?: PageKey }) {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a className="nav__brand" href={pageHref(t.locale, 'home')} aria-label={t.nav.home}>
          <img className="nav__mark" src="/abelha.svg" alt="" />
        </a>

        <nav className="nav__links" aria-label="Principal">
          {links.map(({ page, label }) => (
            <a
              key={page}
              className={`nav__link${current === page ? ' is-active' : ''}`}
              href={pageHref(t.locale, page)}
              aria-current={current === page ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="nav__bar">
          <LangSwitch page={current} />
        </div>
      </div>
    </header>
  )
}
