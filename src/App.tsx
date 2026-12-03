import { Nav } from '@/components/Nav'
import { Splash } from '@/components/Splash'
import { Footer } from '@/components/Footer'
import { ChatHome } from '@/pages/ChatHome'
import { ApiPage } from '@/pages/ApiPage'
import { PricingPage } from '@/pages/PricingPage'
import { DocsPage } from '@/pages/DocsPage'
import { AppPage } from '@/pages/AppPage'
import { SignInPage } from '@/pages/SignInPage'
import { t } from '@/i18n'
import type { PageKey } from '@/site/routes'

const pages: Record<Exclude<PageKey, 'home'>, () => React.JSX.Element> = {
  api: ApiPage,
  precos: PricingPage,
  docs: DocsPage,
  app: AppPage,
  entrar: SignInPage,
}

export default function App({ page }: { page: PageKey }) {
  const Page = page === 'home' ? null : pages[page]

  return (
    <>
      <Splash />
      <a className="skip" href="#conteudo">
        {t.skip}
      </a>

      <Nav current={page} />

      <main id="conteudo">{page === 'home' ? <ChatHome /> : Page && <Page />}</main>

      <Footer />
    </>
  )
}
