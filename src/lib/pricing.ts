import type { GenerateRequest, ModuloId } from './schemas'

type Sku = {
  id: string
  modulo: ModuloId
  min: number
  max: number
  prazo_dias: number
  mensal?: { min: number; max: number }
}

export const CATALOGO: Sku[] = [
  { id: 'AUDIT-WA', modulo: 'whatsapp-audit', min: 600, max: 1200, prazo_dias: 3 },
  {
    id: 'AUTO-WA-BASICO',
    modulo: 'whatsapp-audit',
    min: 1200,
    max: 1800,
    prazo_dias: 10,
    mensal: { min: 400, max: 400 },
  },
  {
    id: 'AUTO-WA-COMPLETO',
    modulo: 'whatsapp-audit',
    min: 1800,
    max: 2500,
    prazo_dias: 15,
    mensal: { min: 400, max: 400 },
  },

  { id: 'KIT-BRAND-AGRO', modulo: 'brand-kit', min: 900, max: 1800, prazo_dias: 7 },
  { id: 'KIT-BRAND-CLIN', modulo: 'brand-kit', min: 900, max: 1800, prazo_dias: 7 },

  {
    id: 'AUTO-ORC-BASICO',
    modulo: 'quote-followup',
    min: 1200,
    max: 1800,
    prazo_dias: 10,
    mensal: { min: 400, max: 400 },
  },
  {
    id: 'AUTO-ORC-COMPLETO',
    modulo: 'quote-followup',
    min: 1800,
    max: 2500,
    prazo_dias: 15,
    mensal: { min: 500, max: 500 },
  },

  {
    id: 'PILOT-AVI-1',
    modulo: 'aviary-pilot',
    min: 2500,
    max: 4000,
    prazo_dias: 25,
    mensal: { min: 400, max: 400 },
  },
  {
    id: 'PILOT-AVI-3',
    modulo: 'aviary-pilot',
    min: 6000,
    max: 8000,
    prazo_dias: 30,
    mensal: { min: 800, max: 1200 },
  },
]

export const skusDoModulo = (m: ModuloId): string[] =>
  CATALOGO.filter((sku) => sku.modulo === m).map((sku) => sku.id)

/** modificadores derivados da entrada, nunca do modelo */
export function modificadores(req: GenerateRequest): string[] {
  const mods: string[] = []
  if (req.urgencia_dias !== undefined && req.urgencia_dias < 7) mods.push('urgencia')
  if (req.distancia_km !== undefined && req.distancia_km > 30) mods.push('deslocamento')
  if (req.integracao_sistema) mods.push('integracao_sistema')
  if (req.escopo_ampliado) mods.push('escopo_ampliado')
  return mods
}

const FATOR: Record<string, number> = {
  urgencia: 1.25,
  deslocamento: 1.15,
  integracao_sistema: 1.2,
  escopo_ampliado: 1.3,
}

const brl = (v: number): number => Math.round(v / 50) * 50

export type Preco = {
  readonly min: number
  readonly max: number
  readonly prazo_dias: number
  readonly mensal: { readonly min: number; readonly max: number } | null
  readonly moeda: 'BRL'
}

export function preco(
  skuId: string,
  mods: readonly string[],
): Preco | null {
  const sku = CATALOGO.find((item) => item.id === skuId)
  if (!sku) return null

  const fator = mods.reduce((acc, m) => acc * (FATOR[m] ?? 1), 1)

  return {
    min: brl(sku.min * fator),
    max: brl(sku.max * fator),
    prazo_dias: Math.max(2, Math.round(sku.prazo_dias / Math.min(fator, 1.3))),
    mensal: sku.mensal
      ? { min: brl(sku.mensal.min * fator), max: brl(sku.mensal.max * fator) }
      : null,
    moeda: 'BRL',
  }
}
