import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { t } from '@/i18n'
import { pageMeta } from '@/site/routes'
import '@/styles/global.css'

const root = document.getElementById('root')

if (!root) throw new Error('Elemento #root não encontrado')

const meta = pageMeta[t.locale]

document.documentElement.lang = t.htmlLang
document.title = meta.title

const description = document.querySelector('meta[name="description"]')
if (description) description.setAttribute('content', meta.description)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
