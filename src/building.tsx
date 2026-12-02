import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BuildingPage } from '@/pages/BuildingPage'
import '@/styles/global.css'
import '@/styles/building.css'

const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root não encontrado')

createRoot(root).render(
  <StrictMode>
    <BuildingPage />
  </StrictMode>,
)
