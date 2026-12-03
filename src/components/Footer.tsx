import { profile } from '@/data/profile'
import { t } from '@/i18n'

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <nav className="footer__links" aria-label={t.footer.links}>
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href="/privacidade.html">{t.footer.privacy}</a>
          <a href={profile.github} target="_blank" rel="noreferrer noopener">
            GitHub ↗
          </a>
          <a href={profile.instagram} target="_blank" rel="noreferrer noopener">
            @abelharestaura ↗
          </a>
        </nav>
      </div>
    </footer>
  )
}
