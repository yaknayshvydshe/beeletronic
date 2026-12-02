import { useEffect, useState, type FormEvent } from 'react'
import { Footer } from '@/components/Footer'
import { Nav } from '@/components/Nav'

const API = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8791').replace(/\/$/, '')
const TOKEN = import.meta.env.VITE_ADMIN_TOKEN ?? 'dev-admin-token'

type AssetRef = { id: string; width?: number; height?: number }

type Frame = {
  id: string
  idx: number
  kind: string
  descricao: string
  imageUrl: string | null
  is_keyframe: boolean
}

type Job = {
  id: string
  status: string
  error_code: string | null
  analysis: { produto?: string; confianca?: number } | null
  frames: Frame[]
  videoUrl: string | null
  squareUrl: string | null
}

type Account = {
  tier: string
  balance: number
  held: number
}

const terminal = (status: string): boolean =>
  ['done', 'failed', 'cancelled', 'expired'].includes(status)

const statusLabel: Record<string, string> = {
  created: 'criado',
  analyzing: 'analisando e gerando 10 painéis',
  storyboard_ready: 'storyboard pronto para aprovação',
  rendering: 'renderizando no Flow',
  assembling: 'montando o corte final',
  done: 'pronto',
  failed: 'falhou',
  cancelled: 'cancelado',
  expired: 'expirado',
}

const api = (path: string, init: RequestInit = {}): Promise<Response> =>
  fetch(`${API}${path}`, {
    ...init,
    headers: {
      'x-admin-token': TOKEN,
      ...(init.headers ?? {}),
    },
  })

export function BuildingPage() {
  const [product, setProduct] = useState<File | null>(null)
  const [person, setPerson] = useState<File | null>(null)
  const [consent, setConsent] = useState(false)
  const [hint, setHint] = useState('')
  const [tone, setTone] = useState('premium_silencioso')
  const [style, setStyle] = useState('Beeletronic')
  const [cta, setCta] = useState('')
  const [jobId, setJobId] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get('job'),
  )
  const [job, setJob] = useState<Job | null>(null)
  const [keyframes, setKeyframes] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [account, setAccount] = useState<Account | null>(null)

  useEffect(() => {
    api('/api/v1/account')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { account?: Account } | null) => {
        if (data?.account) setAccount(data.account)
      })
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    if (!jobId) return
    let alive = true
    let timer: number | undefined

    const load = async () => {
      try {
        const response = await api(`/api/v1/jobs/${jobId}`)
        if (!response.ok) throw new Error('job não encontrado')
        const data = (await response.json()) as Job
        if (!alive) return
        setJob(data)
        setKeyframes((current) => {
          if (current.length > 0) return current
          return data.frames.filter((frame) => frame.is_keyframe).map((frame) => frame.id)
        })
        if (terminal(data.status) && timer) window.clearInterval(timer)
      } catch (loadError) {
        if (alive) {
          setError(loadError instanceof Error ? loadError.message : 'falha ao consultar job')
        }
      }
    }

    void load()
    timer = window.setInterval(load, 2500)
    return () => {
      alive = false
      if (timer) window.clearInterval(timer)
    }
  }, [jobId])

  const upload = async (file: File, role: 'product' | 'person'): Promise<AssetRef> => {
    const form = new FormData()
    form.append('file', file)
    form.append('role', role)
    form.append('consent', String(consent))
    const response = await api('/api/v1/assets', { method: 'POST', body: form })
    const data = (await response.json()) as { asset?: AssetRef; error?: string }
    if (!response.ok || !data.asset) throw new Error(data.error ?? 'upload falhou')
    return data.asset
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!product) {
      setError('Escolha a foto do produto.')
      return
    }
    if (person && !consent) {
      setError('Confirme o consentimento para usar a foto da pessoa.')
      return
    }

    setBusy(true)
    try {
      const productAsset = await upload(product, 'product')
      const personAsset = person ? await upload(person, 'person') : null
      const response = await api('/api/v1/storyboards', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          productAssetId: productAsset.id,
          personAssetId: personAsset?.id,
          consent,
          brief: {
            produtoHint: hint,
            tom: tone,
            formato: '9:16',
            duracaoAlvoS: 8,
            idioma: 'pt-BR',
            cta,
            estilo: style,
          },
        }),
      })
      const data = (await response.json()) as { jobId?: string; error?: string }
      if (!response.ok || !data.jobId) throw new Error(data.error ?? 'storyboard falhou')
      setJobId(data.jobId)
      window.history.replaceState(null, '', `?job=${data.jobId}`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'falha ao gerar')
    } finally {
      setBusy(false)
    }
  }

  const approveAndRender = async () => {
    if (!jobId || !job) return
    if (keyframes.length !== 5) {
      setError('Selecione exatamente 5 keyframes.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const approve = await api(`/api/v1/jobs/${jobId}/frames`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          approved: job.frames.map((frame) => frame.id),
          keyframes,
        }),
      })
      const approveData = (await approve.json()) as { error?: string }
      if (!approve.ok) throw new Error(approveData.error ?? 'aprovação falhou')

      const render = await api(`/api/v1/jobs/${jobId}/render`, { method: 'POST' })
      const renderData = (await render.json()) as { error?: string }
      if (!render.ok) throw new Error(renderData.error ?? 'render falhou')
    } catch (renderError) {
      setError(renderError instanceof Error ? renderError.message : 'falha no render')
    } finally {
      setBusy(false)
    }
  }

  const toggleKeyframe = (id: string) => {
    setKeyframes((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      if (current.length >= 5) return current
      return [...current, id]
    })
  }

  return (
    <>
      <Nav />
      <main className="building">
        <header className="building__head">
          <p className="building__eyebrow">beeletronic · building</p>
          <h1>Crie um comercial a partir de uma foto.</h1>
          <p className="building__lead">
            Produto + pessoa → 10 painéis no Gemini → aprovação → 1 clipe no Flow.
            O corte final sai em 9:16 e 1:1.
          </p>
          {account && (
            <p className="building__meta">
              plano {account.tier} · {account.balance} créditos · {account.held} retidos
            </p>
          )}
        </header>

        <form className="building__card" onSubmit={submit}>
          <div className="building__grid">
            <label className="building__field">
              Foto do produto
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setProduct(event.target.files?.[0] ?? null)}
              />
            </label>
            <label className="building__field">
              Foto da pessoa (opcional)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setPerson(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {person && (
            <label className="building__check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
              />
              Tenho consentimento para usar o rosto desta pessoa no vídeo.
            </label>
          )}

          <label className="building__field">
            O que é o produto?
            <input
              value={hint}
              onChange={(event) => setHint(event.target.value)}
              placeholder="ex.: fone over-ear de alumínio e couro"
            />
          </label>

          <div className="building__grid">
            <label className="building__field">
              Tom
              <select value={tone} onChange={(event) => setTone(event.target.value)}>
                <option value="premium_silencioso">premium silencioso</option>
                <option value="energetico">energético</option>
                <option value="minimalista">minimalista</option>
                <option value="editorial">editorial</option>
              </select>
            </label>
            <label className="building__field">
              Estilo
              <select value={style} onChange={(event) => setStyle(event.target.value)}>
                <option value="Beeletronic">Beeletronic</option>
                <option value="reel_referencia">reel de referência</option>
                <option value="cinema">cinema</option>
                <option value="produto">produto</option>
              </select>
            </label>
          </div>

          <label className="building__field">
            CTA final (opcional)
            <input
              value={cta}
              onChange={(event) => setCta(event.target.value)}
              placeholder="ex.: conheça a linha"
            />
          </label>

          {error && <p className="building__error" role="alert">{error}</p>}

          <div className="building__actions">
            <button className="building__btn building__btn--solid" type="submit" disabled={busy}>
              {busy ? 'trabalhando…' : 'Gerar storyboard'}
            </button>
            {job && <span className="building__status">{statusLabel[job.status] ?? job.status}</span>}
          </div>
        </form>

        {job && (
          <section className="building__card">
            <div className="building__sectionHead">
              <div>
                <h2>Storyboard</h2>
                <p>
                  {job.analysis?.produto
                    ? `${job.analysis.produto} · confiança ${Math.round((job.analysis.confianca ?? 0) * 100)}%`
                    : '10 painéis gerados pelo Gemini'}
                </p>
              </div>
              <span className={`building__tag building__tag--${job.status}`}>
                {statusLabel[job.status] ?? job.status}
              </span>
            </div>

            {job.frames.length > 0 && (
              <>
                <div className="frames">
                  {job.frames.map((frame) => {
                    const selected = keyframes.includes(frame.id)
                    return (
                      <article className={`frame${selected ? ' is-selected' : ''}`} key={frame.id}>
                        <button
                          className="frame__image"
                          type="button"
                          onClick={() => toggleKeyframe(frame.id)}
                          aria-pressed={selected}
                        >
                          {frame.imageUrl ? (
                            <img src={frame.imageUrl} alt={`Painel ${frame.idx}`} loading="lazy" />
                          ) : (
                            <span>gerando…</span>
                          )}
                        </button>
                        <div className="frame__meta">
                          <span>{String(frame.idx).padStart(2, '0')} · {frame.kind}</span>
                          <span>{selected ? 'keyframe' : 'painel'}</span>
                        </div>
                        <p className="frame__desc">{frame.descricao}</p>
                      </article>
                    )
                  })}
                </div>

                <div className="building__actions">
                  <button
                    className="building__btn building__btn--solid"
                    type="button"
                    disabled={busy || job.status !== 'storyboard_ready' || keyframes.length !== 5}
                    onClick={approveAndRender}
                  >
                    Aprovar {keyframes.length}/5 e renderizar
                  </button>
                  <span className="building__hint">
                    Clique nos painéis para escolher os 5 keyframes.
                  </span>
                </div>
              </>
            )}

            {job.error_code && <p className="building__error">{job.error_code}</p>}
          </section>
        )}

        {job?.videoUrl && (
          <section className="building__card">
            <div className="building__sectionHead">
              <div>
                <h2>Vídeo</h2>
                <p>Clipe único no Flow, com versão 1:1 por crop local.</p>
              </div>
            </div>
            <video className="building__video" src={job.videoUrl} controls playsInline />
            <div className="building__actions">
              <a className="building__btn" href={job.videoUrl} target="_blank" rel="noreferrer">
                abrir 9:16
              </a>
              {job.squareUrl && (
                <a className="building__btn" href={job.squareUrl} target="_blank" rel="noreferrer">
                  abrir 1:1
                </a>
              )}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
