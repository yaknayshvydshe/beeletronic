import { Reveal } from '@/components/Reveal'
import { t } from '@/i18n'
import { pageHref } from '@/site/routes'

export function ApiPage() {
  const copy = t.site.api

  return (
    <>
      <section className="section" aria-labelledby="api-title">
        <div className="wrap">
          <header className="section__head">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 className="section__title" id="api-title">
              {copy.title}
            </h1>
            <p className="section__lead">{copy.lead}</p>
          </header>

          <div className="split">
            <div>
              <h2 className="subhead">{copy.problemTitle}</h2>
              <ul className="dashlist">
                {copy.problem.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <Reveal>
              <figure className="codeblock">
                <figcaption>{copy.curlTitle}</figcaption>
                <pre tabIndex={0}>
                  <code>{copy.curl}</code>
                </pre>
              </figure>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="endpoints-title">
        <div className="wrap">
          <h2 className="subhead" id="endpoints-title">
            {copy.endpointsTitle}
          </h2>
          <div className="grid grid--3">
            {copy.endpoints.map((endpoint) => (
              <Reveal key={endpoint.name}>
                <article className="card card--flat">
                  <code className="card__endpoint">{endpoint.name}</code>
                  <p className="card__summary">{endpoint.summary}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap cta">
          <div>
            <h2 className="subhead">{copy.ctaTitle}</h2>
            <p className="section__lead">{copy.ctaBody}</p>
          </div>
          <a className="btn btn--solid" href={pageHref(t.locale, 'precos')}>
            {copy.cta}
          </a>
        </div>
      </section>
    </>
  )
}
