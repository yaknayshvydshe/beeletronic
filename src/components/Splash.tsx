import { useEffect, useState } from 'react'

const MIN_VISIBLE_MS = 600

export function Splash() {
  const [done, setDone] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setDone(true), MIN_VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [])

  if (done) return null

  return (
    <div className="splash" role="status" aria-live="polite">
      <img className="splash__mark" src="/abelha.svg" alt="" />
      <span className="splash__bar" aria-hidden="true" />
      <span className="sr-only">Carregando Beeletronic</span>
    </div>
  )
}
