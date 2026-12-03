/**
 * Catalogo de modulos de prompt — fonte unica, como o pricing.ts.
 *
 * Cada modulo declara os campos que o lojista precisa preencher, os SKUs que
 * pode cobrar e os parametros do modelo. A rota so chama o modelo com os campos
 * obrigatorios preenchidos; o resto vira 422 com a lista do que falta.
 */

/** Base de prompt compartilhada por todos os modulos. O texto vive em src/ai/prompts.ts. */
export const PROMPT_BASE = 'prompt-base-v1'

export type ModuleId = 'whatsapp-audit' | 'brand-kit' | 'quote-followup' | 'aviary-pilot'

export type PromptModule = {
  readonly id: ModuleId
  readonly label: string
  /** Campos que precisam vir no corpo da requisicao. */
  readonly required: readonly string[]
  /** Codigos de produto aceitos no campo opcional `sku`. */
  readonly skus: readonly string[]
  readonly temperature: number
  readonly maxTokens: number
}

export const modules: readonly PromptModule[] = [
  {
    id: 'whatsapp-audit',
    label: 'Diagnóstico de atendimento no WhatsApp',
    required: [
      'segmento',
      'volume_atendimentos_dia',
      'quem_responde',
      'horario_cobertura',
      'canal_principal',
    ],
    skus: ['AUDIT-WA', 'AUTO-WA-BASICO', 'AUTO-WA-COMPLETO'],
    temperature: 0.2,
    maxTokens: 2500,
  },
  {
    id: 'brand-kit',
    label: 'Kit de 12 posts + identidade',
    required: [
      'segmento',
      'nome',
      'cidade',
      'diferencial_real',
      'oferta_principal',
      'perfil',
    ],
    skus: ['KIT-BRAND-AGRO', 'KIT-BRAND-CLIN'],
    temperature: 0.7,
    maxTokens: 2500,
  },
  {
    id: 'quote-followup',
    label: 'Automação de orçamento e follow-up',
    required: [
      'processo_orcamento',
      'quem_aprova',
      'validade',
      'volume_mes',
      'ferramenta',
      'comportamento_sem_resposta',
    ],
    skus: ['AUTO-ORC-BASICO', 'AUTO-ORC-COMPLETO'],
    temperature: 0.2,
    maxTokens: 2500,
  },
  {
    id: 'aviary-pilot',
    label: 'Piloto de monitoramento de clima de aviário',
    required: [
      'qtd_avarios',
      'capacidade',
      'idade_aves',
      'temp_atual',
      'umid_atual',
      'distancia_km',
      'operador',
      'internet_local',
    ],
    skus: ['PILOT-AVI-1', 'PILOT-AVI-3', 'MON-AVI'],
    temperature: 0.2,
    maxTokens: 2500,
  },
]

export const findModule = (id: string): PromptModule | undefined =>
  modules.find((module) => module.id === id)

/** Valor aceito no corpo: texto, numero ou booleano. Nada de objeto ou lista. */
export type ModuleValue = string | number | boolean
export type ModuleInput = Readonly<Record<string, ModuleValue>>

/** Teto por campo e teto total: entrada grande e custo que o lojista nao pediu. */
export const MAX_FIELD_CHARS = 2000
export const MAX_INPUT_CHARS = 12_000
export const MAX_INPUT_FIELDS = 40

export type InputCheck =
  | { readonly ok: true; readonly input: ModuleInput }
  | { readonly ok: false; readonly missing: readonly string[]; readonly invalid: readonly string[] }

const isValue = (value: unknown): value is ModuleValue =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'

const isBlank = (value: ModuleValue): boolean =>
  typeof value === 'string' && value.trim().length === 0

const tooLong = (value: ModuleValue): boolean =>
  typeof value === 'string' && value.length > MAX_FIELD_CHARS

/**
 * Confere o `input` do lojista contra os campos obrigatorios do modulo.
 * Campo ausente, vazio, nulo, lista ou maior que o teto entra em `invalid`
 * (ou em `missing`, quando nem veio). Nunca corrige o valor por conta propria.
 */
export function checkInput(module: PromptModule, raw: unknown): InputCheck {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, missing: module.required, invalid: [] }
  }

  const source = raw as Record<string, unknown>
  const missing: string[] = []
  const invalid: string[] = []
  const input: Record<string, ModuleValue> = {}

  for (const field of module.required) {
    const value = source[field]
    if (value === undefined || value === null) {
      missing.push(field)
      continue
    }
    if (!isValue(value) || isBlank(value) || tooLong(value)) {
      invalid.push(field)
      continue
    }
    input[field] = typeof value === 'string' ? value.trim() : value
  }

  // Campos extras sao contexto, nunca requisito: entram, mas com teto.
  let total = 0
  for (const [key, value] of Object.entries(source)) {
    if (key in input || module.required.includes(key)) continue
    if (Object.keys(input).length >= MAX_INPUT_FIELDS) break
    if (!isValue(value) || isBlank(value) || tooLong(value)) continue
    const clean = typeof value === 'string' ? value.trim() : value
    input[key] = clean
    total += String(clean).length
    if (total > MAX_INPUT_CHARS) return { ok: false, missing, invalid: [...invalid, key] }
  }

  if (missing.length > 0 || invalid.length > 0) return { ok: false, missing, invalid }
  return { ok: true, input }
}

/**
 * O max_tokens do modulo nao passa do teto do plano. Sem isso, o Starter
 * (2000 tokens de saida) pediria 2500 e o custo vazaria pelo limite da conta.
 * Teto 0 ou ausente significa "sem freio do plano": vale o do modulo.
 */
export const maxTokensFor = (module: PromptModule, planCeiling: number): number => {
  if (planCeiling <= 0) return module.maxTokens
  return Math.min(module.maxTokens, planCeiling)
}

export const hasSku = (module: PromptModule, sku: string): boolean =>
  module.skus.includes(sku)
