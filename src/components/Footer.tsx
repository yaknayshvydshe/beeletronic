import { profile } from '@/data/profile'
import { t } from '@/i18n'

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <span lang="uk">якнайшвидше</span>

        <nav className="footer__links" aria-label={t.footer.links}>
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
