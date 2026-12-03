import { z } from 'zod'

/* ---------- entrada ---------- */

export const ModuloId = z.enum([
  'whatsapp-audit',
  'brand-kit',
  'quote-followup',
  'aviary-pilot',
])
export type ModuloId = z.infer<typeof ModuloId>

export const GenerateRequest = z.object({
  modulo: ModuloId,
  /** respostas do intake, chave = campo do módulo */
  respostas: z.record(z.string(), z.string().max(600)).default({}),
  /** histórico de perguntas já feitas, para limitar rodadas */
  rodada: z.coerce.number().int().min(1).max(4).default(1),
  cidade: z.string().max(80).optional(),
  urgencia_dias: z.coerce.number().int().min(1).max(90).optional(),
  distancia_km: z.coerce.number().min(0).max(2000).optional(),
  integracao_sistema: z.boolean().default(false),
  escopo_ampliado: z.boolean().default(false),
})
export type GenerateRequest = z.infer<typeof GenerateRequest>

/* ---------- saída ---------- */

const Base = z.object({
  confianca: z.enum(['alta', 'media', 'baixa']),
  ressalvas: z.array(z.string().max(220)).max(8).default([]),
})

const Intake = Base.extend({
  status: z.literal('intake'),
  perguntas: z.array(z.string().min(10).max(180)).min(1).max(3),
})

const PropostaBase = Base.extend({
  status: z.literal('proposta'),
  sku: z.string().min(3).max(32),
  resumo: z.string().min(40).max(700),
  proximo_passo: z.string().min(10).max(220),
})

/* módulo 1 */
const M1Intake = Intake.extend({ modulo: z.literal('whatsapp-audit') })
const M1Proposta = PropostaBase.extend({
  modulo: z.literal('whatsapp-audit'),
  fluxo_atual: z
    .array(
      z.object({
        passo: z.string().max(160),
        responsavel: z.string().max(60),
        origem: z.enum(['informado', 'estimativa']),
      }),
    )
    .min(4)
    .max(7),
  pontos_de_perda: z
    .array(
      z.object({
        onde: z.string().max(160),
        custo: z.enum(['dinheiro', 'tempo', 'reputacao']),
        severidade: z.enum(['baixa', 'media', 'alta']),
      }),
    )
    .min(1)
    .max(5),
  score: z
    .array(
      z.object({
        dimensao: z.enum([
          'primeira_resposta',
          'cobertura_horario',
          'registro',
          'follow_up',
          'handoff',
          'consistencia_preco',
          'pos_venda',
        ]),
        nota: z.number().int().min(0).max(10),
        justificativa: z.string().max(180),
      }),
    )
    .length(7),
  automacoes: z
    .array(
      z.object({
        ordem: z.number().int().min(1).max(3),
        entrada: z.string().max(160),
        processamento: z.string().max(220),
        saida: z.string().max(160),
        risco: z.string().max(180),
      }),
    )
    .min(1)
    .max(3),
})

/* módulo 2 */
const M2Intake = Intake.extend({ modulo: z.literal('brand-kit') })
const M2Proposta = PropostaBase.extend({
  modulo: z.literal('brand-kit'),
  segmento: z.enum(['agroloja', 'clinica']),
  marca: z.object({
    racional: z.string().max(500),
    paleta: z
      .array(
        z.object({
          hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
          uso: z.string().max(80),
        }),
      )
      .length(5),
    tipografia: z
      .array(
        z.object({
          familia: z.string().max(60),
          papel: z.enum(['titulo', 'corpo', 'destaque']),
        }),
      )
      .min(2)
      .max(3),
    regras: z.array(z.string().max(140)).min(2).max(5),
    proibicoes: z.array(z.string().max(140)).min(2).max(4),
    prompt_logo: z.string().max(400),
  }),
  posts: z
    .array(
      z.object({
        numero: z.number().int().min(1).max(12),
        pilar: z.enum([
          'autoridade',
          'produto',
          'prova_social',
          'educativo',
          'oferta',
          'institucional',
        ]),
        formato: z.enum(['feed', 'story', 'carrossel']),
        headline: z.string().max(60),
        legenda: z.string().max(280),
        prompt_imagem: z.string().max(400),
        cta: z.string().max(80),
      }),
    )
    .length(12),
})

/* módulo 3 */
const M3Intake = Intake.extend({ modulo: z.literal('quote-followup') })
const M3Proposta = PropostaBase.extend({
  modulo: z.literal('quote-followup'),
  processo_atual: z
    .array(
      z.object({
        passo: z.string().max(160),
        responsavel: z.string().max(60),
        tempo_min: z.number().int().min(0).max(600),
        origem: z.enum(['informado', 'estimativa']),
      }),
    )
    .min(5)
    .max(8),
  gargalos: z
    .array(
      z.object({
        onde: z.string().max(160),
        tipo: z.enum([
          'demora',
          'erro_preco',
          'falta_aprovacao',
          'sem_lembrete',
          'validade_vencida',
        ]),
        impacto: z.string().max(180),
      }),
    )
    .min(1)
    .max(5),
  fluxo_novo: z
    .array(
      z.object({
        etapa: z.string().max(140),
        gatilho: z.string().max(120),
        automatico: z.boolean(),
      }),
    )
    .min(4)
    .max(9),
  excecoes: z
    .array(
      z.object({
        caso: z.string().max(160),
        tratamento: z.string().max(180),
      }),
    )
    .length(5),
  sla: z
    .array(
      z.object({
        etapa: z.string().max(120),
        horas: z.number().int().min(1).max(240),
        dono: z.string().max(60),
      }),
    )
    .min(2)
    .max(6),
})

/* módulo 4 */
const M4Intake = Intake.extend({ modulo: z.literal('aviary-pilot') })
const M4Proposta = PropostaBase.extend({
  modulo: z.literal('aviary-pilot'),
  arquitetura: z.object({
    bom: z
      .array(
        z.object({
          item: z.string().max(120),
          qtd: z.number().int().min(1).max(200),
          funcao: z.string().max(140),
        }),
      )
      .min(3)
      .max(12),
    gateway: z.string().max(180),
    broker: z.string().max(120),
  }),
  limiares: z
    .array(
      z.object({
        idade_dias: z.string().max(40),
        alvo_c: z.string().max(20),
        atencao_c: z.string().max(20),
        critico_c: z.string().max(20),
        histerese_c: z.number().min(0.2).max(3),
        confirmacao_min: z.number().int().min(1).max(30),
      }),
    )
    .min(3)
    .max(5),
  alertas: z
    .array(
      z.object({
        faixa: z.enum(['atencao', 'critico', 'falha']),
        destinatario: z.string().max(80),
        canal: z.enum(['whatsapp', 'sms', 'ligacao', 'painel']),
        mensagem: z.string().max(220),
        acao: z.string().max(180),
      }),
    )
    .min(2)
    .max(8),
  falhas: z
    .array(
      z.object({
        caso: z.string().max(140),
        deteccao: z.string().max(160),
        comportamento: z.string().max(160),
      }),
    )
    .min(3)
    .max(6),
  instalacao: z.array(z.string().max(160)).min(3).max(8),
  metrica_sucesso: z.string().max(220),
})

/* ---------- união final ---------- */

/**
 * A grade de 12 posts é conferida depois do parse: um superRefine devolve
 * ZodEffects, que o discriminatedUnion não aceita como membro.
 */
const checarGrade = (v: z.infer<typeof M2Proposta>, ctx: z.RefinementCtx): void => {
  const esperado: Record<string, number> = {
    autoridade: 3,
    produto: 3,
    prova_social: 2,
    educativo: 2,
    oferta: 1,
    institucional: 1,
  }
  const contagem = v.posts.reduce<Record<string, number>>((acc, post) => {
    acc[post.pilar] = (acc[post.pilar] ?? 0) + 1
    return acc
  }, {})

  for (const [pilar, qtd] of Object.entries(esperado)) {
    if ((contagem[pilar] ?? 0) !== qtd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['posts'],
        message: `distribuicao de pilares errada em "${pilar}": esperado ${qtd}, veio ${contagem[pilar] ?? 0}`,
      })
    }
  }

  const numeros = v.posts.map((post) => post.numero).sort((a, b) => a - b)
  if (numeros.some((n, i) => n !== i + 1)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['posts'],
      message: 'numeracao dos posts deve ser 1..12 sem buraco',
    })
  }
}

const M1 = z.discriminatedUnion('status', [M1Intake, M1Proposta])
const M2 = z
  .discriminatedUnion('status', [M2Intake, M2Proposta])
  .superRefine((v, ctx) => {
    if (v.status === 'proposta') checarGrade(v, ctx)
  })
const M3 = z.discriminatedUnion('status', [M3Intake, M3Proposta])
const M4 = z.discriminatedUnion('status', [M4Intake, M4Proposta])

export const SaidaPorModulo = {
  'whatsapp-audit': M1,
  'brand-kit': M2,
  'quote-followup': M3,
  'aviary-pilot': M4,
} as const

export const Saida = z.union([M1, M2, M3, M4])
export type Saida = z.infer<typeof Saida>

export function schemaDoModulo(m: ModuloId) {
  return SaidaPorModulo[m]
}
