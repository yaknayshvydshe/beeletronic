import { formatBRL, plans } from '@/config/pricing'
import { demoInvoices, demoKeys, demoUsage, demoUser } from '@/data/mock'
import { t } from '@/i18n'

export function AppPage() {
  const copy = t.site.app
  const labels = copy.labels
  const locale = t.locale
  const plan = plans.find((item) => item.id === demoUser.plan)
  const requestsPct = Math.round((demoUser.requestsUsed / demoUser.requestsLimit) * 100)
  const tokensPct = Math.round((demoUser.tokensUsed / demoUser.tokensLimit) * 100)
  const maxRequests = Math.max(...demoUsage.map((day) => day.requests), 1)

  return (
    <section className="section" aria-labelledby="app-title">
      <div className="wrap">
        <header className="section__head">
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 className="section__title" id="app-title">
            {copy.title}
          </h1>
          <p className="section__lead">{copy.lead}</p>
        </header>

        <div className="dash">
          <article className="panel" aria-labelledby="plan-title">
            <h2 className="subhead" id="plan-title">
              {copy.planTitle}
            </h2>
            <p className="panel__plan">{plan ? (plan.id === 'free' ? 'free' : plan.id) : '—'}</p>
            <p className="panel__meta">
              {labels.trial} {demoUser.trialEndsAt} · {labels.renews} {demoUser.renewsAt}
            </p>
            <p className="panel__meta">
              {formatBRL(plan?.cents ?? 0, locale)}
              {t.site.pricing.perMonth}
            </p>
          </article>

          <article className="panel" aria-labelledby="usage-title">
            <h2 className="subhead" id="usage-title">
              {copy.usageTitle}
            </h2>

            <div className="meter">
              <div className="meter__head">
                <span>{labels.requests}</span>
                <span>
                  {demoUser.requestsUsed} / {demoUser.requestsLimit}
                </span>
              </div>
              <div className="meter__track">
                <div className="meter__fill" style={{ width: `${requestsPct}%` }} />
              </div>
            </div>

            <div className="meter">
              <div className="meter__head">
                <span>{labels.tokens}</span>
                <span>
                  {demoUser.tokensUsed} / {demoUser.tokensLimit}
                </span>
              </div>
              <div className="meter__track">
                <div className="meter__fill" style={{ width: `${tokensPct}%` }} />
              </div>
            </div>

            <div className="bars" aria-hidden="true">
              {demoUsage.map((day) => (
                <span key={day.day} style={{ height: `${Math.max(4, (day.requests / maxRequests) * 100)}%` }} />
              ))}
            </div>
          </article>
        </div>

        <h2 className="subhead">{copy.keysTitle}</h2>
        <div className="tablewrap" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{labels.name}</th>
                <th scope="col">{labels.prefix}</th>
                <th scope="col">{labels.created}</th>
                <th scope="col">{labels.status}</th>
              </tr>
            </thead>
            <tbody>
              {demoKeys.map((key) => (
                <tr key={key.prefix + key.last4}>
                  <th scope="row">{key.name}</th>
                  <td>
                    <code>
                      {key.prefix}…{key.last4}
                    </code>
                  </td>
                  <td>{key.createdAt}</td>
                  <td>
                    <span className={`tag${key.revoked ? ' tag--off' : ''}`}>
                      {key.revoked ? labels.revoked : labels.active}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="subhead">{copy.invoicesTitle}</h2>
        <div className="tablewrap" tabIndex={0}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">{labels.invoice}</th>
                <th scope="col">{labels.date}</th>
                <th scope="col">{labels.amount}</th>
                <th scope="col">{labels.status}</th>
              </tr>
            </thead>
            <tbody>
              {demoInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <th scope="row">{invoice.id}</th>
                  <td>{invoice.date}</td>
                  <td>{formatBRL(invoice.cents, locale)}</td>
                  <td>
                    <span className={`tag${invoice.status === 'open' ? ' tag--off' : ''}`}>
                      {invoice.status === 'open' ? 'open' : 'paid'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
