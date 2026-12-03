import { t } from '@/i18n'

export function DocsPage() {
  const copy = t.site.docs

  return (
    <>
      <section className="section" aria-labelledby="docs-title">
        <div className="wrap">
          <header className="section__head">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 className="section__title" id="docs-title">
              {copy.title}
            </h1>
            <p className="section__lead">{copy.lead}</p>
          </header>

          <div className="docs">
            <aside className="docs__nav" aria-label="documentação">
              <a href="#quickstart">{copy.quickstartTitle}</a>
              <a href="#auth">{copy.authTitle}</a>
              <a href="#endpoints">{copy.endpointsTitle}</a>
              <a href="#errors">{copy.errorsTitle}</a>
              <a href="#limits">{copy.limitsTitle}</a>
              <a href="#sdk">{copy.sdkTitle}</a>
            </aside>

            <div className="docs__body">
              <section id="quickstart">
                <h2 className="subhead">{copy.quickstartTitle}</h2>
                <ol className="steps">
                  {copy.quickstart.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>

              <section id="auth">
                <h2 className="subhead">{copy.authTitle}</h2>
                <p className="section__lead">{copy.authBody}</p>
                <figure className="codeblock">
                  <pre tabIndex={0}>
                    <code>{copy.authCode}</code>
                  </pre>
                </figure>
              </section>

              <section id="endpoints">
                <h2 className="subhead">{copy.endpointsTitle}</h2>
                <div className="tablewrap" tabIndex={0}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">endpoint</th>
                        <th scope="col">scope</th>
                        <th scope="col">tokens</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">POST /v1/describe</th>
                        <td>
                          <code>describe</code>
                        </td>
                        <td>≤ 900</td>
                      </tr>
                      <tr>
                        <th scope="row">POST /v1/seo</th>
                        <td>
                          <code>seo</code>
                        </td>
                        <td>≤ 400</td>
                      </tr>
                      <tr>
                        <th scope="row">POST /v1/reply</th>
                        <td>
                          <code>reply</code>
                        </td>
                        <td>≤ 500</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="errors">
                <h2 className="subhead">{copy.errorsTitle}</h2>
                <div className="tablewrap" tabIndex={0}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">status</th>
                        <th scope="col">code</th>
                        <th scope="col">quando</th>
                      </tr>
                    </thead>
                    <tbody>
                      {copy.errors.map((error) => (
                        <tr key={error.code}>
                          <th scope="row">{error.code}</th>
                          <td>
                            <code>{error.name}</code>
                          </td>
                          <td>{error.body}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="limits">
                <h2 className="subhead">{copy.limitsTitle}</h2>
                <ul className="dashlist">
                  {copy.limits.map((limit) => (
                    <li key={limit}>{limit}</li>
                  ))}
                </ul>
              </section>

              <section id="sdk">
                <h2 className="subhead">{copy.sdkTitle}</h2>
                <figure className="codeblock">
                  <pre tabIndex={0}>
                    <code>{copy.sdkCode}</code>
                  </pre>
                </figure>
              </section>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
