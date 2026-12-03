import { Reveal } from '@/components/Reveal'
import { formatBRL, formatNumber, plans } from '@/config/pricing'
import { t } from '@/i18n'

export function PricingPage() {
  const copy = t.site.pricing
  const locale = t.locale

  return (
    <>
      <section className="section" aria-labelledby="pricing-title">
        <div className="wrap">
          <header className="section__head">
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 className="section__title" id="pricing-title">
              {copy.title}
            </h1>
            <p className="section__lead">{copy.lead}</p>
          </header>

          <div className="plans">
            {plans.map((plan) => {
              const name = plan.id === 'free' ? copy.free : plan.id
              return (
                <Reveal key={plan.id}>
                  <article className={`plan${plan.id === 'starter' ? ' plan--featured' : ''}`}>
                    <h2 className="plan__name">{name}</h2>

                    <p className="plan__price">
                      {formatBRL(plan.cents, locale)}
                      {plan.id !== 'free' && <span>{copy.perMonth}</span>}
                    </p>

                    {plan.trialCents !== undefined && (
                      <p className="plan__note">
                        {formatBRL(plan.trialCents, locale)} ·{' '}
                        {copy.trialNote.replace('{price}', formatBRL(plan.cents, locale))}
                      </p>
                    )}

                    <dl className="plan__specs">
                      <div>
                        <dt>{copy.quota}</dt>
                        <dd>
                          {plan.requestsPerMonth !== null
                            ? formatNumber(plan.requestsPerMonth, locale)
                            : `${formatNumber(plan.requestsPerDay ?? 0, locale)}${copy.perDay}`}
                        </dd>
                      </div>
                      <div>
                        <dt>{copy.tokens}</dt>
                        <dd>{formatNumber(plan.tokensOut, locale)}</dd>
                      </div>
                      <div>
                        <dt>{copy.models}</dt>
                        <dd>{plan.models}</dd>
                      </div>
                      <div>
                        <dt>{copy.keys}</dt>
                        <dd>{plan.keys}</dd>
                      </div>
                    </dl>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="compare-title">
        <div className="wrap">
          <h2 className="subhead" id="compare-title">
            {copy.compareTitle}
          </h2>

          <div className="tablewrap" tabIndex={0}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{copy.models}</th>
                  <th scope="col">{copy.quota}</th>
                  <th scope="col">{copy.tokens}</th>
                  <th scope="col">{copy.keys}</th>
                  <th scope="col">batch</th>
                  <th scope="col">webhook</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id}>
                    <th scope="row">{plan.id === 'free' ? copy.free : plan.id}</th>
                    <td>
                      {plan.requestsPerMonth !== null
                        ? formatNumber(plan.requestsPerMonth, locale)
                        : `${formatNumber(plan.requestsPerDay ?? 0, locale)}${copy.perDay}`}
                    </td>
                    <td>{formatNumber(plan.tokensOut, locale)}</td>
                    <td>{plan.keys}</td>
                    <td>{plan.batch ? '✓' : '—'}</td>
                    <td>{plan.webhook ? '✓' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="section__lead">{copy.compareNote}</p>
        </div>
      </section>

      <section className="section" aria-labelledby="faq-title">
        <div className="wrap">
          <h2 className="subhead" id="faq-title">
            {copy.faqTitle}
          </h2>

          <div className="faq">
            {copy.faq.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <aside className="legal">
            <h3>{copy.lgpdTitle}</h3>
            <p>{copy.lgpd}</p>
          </aside>
        </div>
      </section>
    </>
  )
}
