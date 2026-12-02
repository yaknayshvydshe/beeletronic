import { Nav } from '@/components/Nav'
import { Splash } from '@/components/Splash'
import { Footer } from '@/components/Footer'
import { ChatHome } from '@/pages/ChatHome'
import { t } from '@/i18n'

export default function App() {
  return (
    <>
      <Splash />
      <a className="skip" href="#conteudo">
        {t.skip}
      </a>

      <Nav />

      <main id="conteudo">
        <ChatHome />
      </main>

      <Footer />
    </>
  )
}
