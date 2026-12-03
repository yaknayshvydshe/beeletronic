export type PlanId = 'free' | 'starter' | 'pro' | 'business'

export const PRICE_TRIAL_CENTS = 990
/** Teto de tokens do trial: impede que o mes de R$ 9,90 vire prejuizo quando o preco do modelo dobrar. */
export const TRIAL_TOKEN_BUDGET = 50_000
export const PRICE_STARTER_CENTS = 4990
export const TRIAL_DAYS = 30

export const PRICE_PRO_CENTS = 9900
export const PRICE_BUSINESS_CENTS = 29900

export type Plan = {
  readonly id: PlanId
  readonly cents: number
  readonly trialCents?: number
  readonly requestsPerMonth: number | null
  readonly requestsPerDay: number | null
  readonly tokensOut: number
  /** Teto de tokens por dia (free). null = sem teto diario. */
  readonly tokensPerDay: number | null
  /** Teto de tokens por mes (pagos). null = sem teto por token. */
  readonly tokensPerMonth: number | null
  readonly models: string
  readonly keys: number
  readonly batch?: boolean
  readonly webhook?: boolean
  readonly support?: boolean
}

export const plans: readonly Plan[] = [
  {
    id: 'free',
    cents: 0,
    requestsPerMonth: null,
    requestsPerDay: 50,
    tokensOut: 400,
    tokensPerDay: 5_000,
    tokensPerMonth: null,
    models: '8B',
    keys: 1,
  },
  {
    id: 'starter',
    cents: PRICE_STARTER_CENTS,
    trialCents: PRICE_TRIAL_CENTS,
    requestsPerMonth: 1500,
    requestsPerDay: null,
    tokensOut: 2000,
    tokensPerDay: null,
    tokensPerMonth: 250_000,
    models: '8B + 70B',
    keys: 5,
  },
  {
    id: 'pro',
    cents: PRICE_PRO_CENTS,
    requestsPerMonth: 10000,
    requestsPerDay: null,
    tokensOut: 20000,
    tokensPerDay: null,
    tokensPerMonth: null,
    models: '70B',
    keys: 10,
    batch: true,
    webhook: true,
  },
  {
    id: 'business',
    cents: PRICE_BUSINESS_CENTS,
    requestsPerMonth: 50000,
    requestsPerDay: null,
    tokensOut: 100000,
    tokensPerDay: null,
    tokensPerMonth: null,
    models: '70B',
    keys: 25,
    batch: true,
    webhook: true,
    support: true,
  },
]

export const formatBRL = (cents: number, locale: 'pt' | 'es'): string =>
  new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(cents / 100)

export const formatNumber = (value: number, locale: 'pt' | 'es'): string =>
  new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en-US').format(value)
