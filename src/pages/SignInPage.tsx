import { useState } from 'react'
import { t } from '@/i18n'

export function SignInPage() {
  const copy = t.site.signIn
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <section className="section" aria-labelledby="signin-title">
      <div className="wrap narrow">
        <header className="section__head">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 className="section__title" id="signin-title">
            {copy.title}
          </h1>
          <p className="section__lead">{sent ? copy.sentBody : copy.lead}</p>
        </header>

        {sent ? (
          <div className="panel panel--inline">
            <p className="panel__plan">{copy.sentTitle}</p>
            <button className="btn" type="button" onClick={() => setSent(false)}>
              {copy.back}
            </button>
          </div>
        ) : (
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault()
              if (email.trim().length > 0) setSent(true)
            }}
          >
            <label className="form__label" htmlFor="email">
              {copy.label}
            </label>
            <div className="form__row">
              <input
                className="form__input"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder={copy.placeholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <button className="btn btn--solid" type="submit">
                {copy.submit}
              </button>
            </div>
          </form>
        )}

        <p className="note">{copy.mockNote}</p>
      </div>
    </section>
  )
}
