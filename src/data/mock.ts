import type { PlanId } from '@/config/pricing'

export const demoUser = {
  email: 'loja@exemplo.com.br',
  plan: 'starter' as PlanId,
  trialEndsAt: '2026-12-31',
  renewsAt: '2026-12-31',
  requestsUsed: 412,
  requestsLimit: 1000,
  tokensUsed: 6380,
  tokensLimit: 20000,
}

export type DemoKey = {
  readonly name: string
  readonly prefix: string
  readonly last4: string
  readonly createdAt: string
  readonly revoked: boolean
}

export const demoKeys: readonly DemoKey[] = [
  { name: 'produção', prefix: 'bee_live_4f9c', last4: 'a8c3', createdAt: '2026-11-02', revoked: false },
  { name: 'homologação', prefix: 'bee_live_2b71', last4: 'd105', createdAt: '2026-11-02', revoked: false },
  { name: 'planilha antiga', prefix: 'bee_live_9e40', last4: '77ba', createdAt: '2026-10-14', revoked: true },
]

export const demoUsage = [
  { day: '25', requests: 48 },
  { day: '26', requests: 96 },
  { day: '27', requests: 132 },
  { day: '28', requests: 54 },
  { day: '29', requests: 37 },
  { day: '30', requests: 45 },
  { day: '01', requests: 0 },
]

export type DemoInvoice = {
  readonly id: string
  readonly date: string
  readonly cents: number
  readonly status: 'paid' | 'open'
}

export const demoInvoices: readonly DemoInvoice[] = [
  { id: 'INV-2026-003', date: '2026-12-01', cents: 990, status: 'open' },
  { id: 'INV-2026-002', date: '2026-11-01', cents: 990, status: 'paid' },
  { id: 'INV-2026-001', date: '2026-10-01', cents: 2900, status: 'paid' },
]
