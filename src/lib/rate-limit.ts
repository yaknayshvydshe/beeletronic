import { Redis } from '@upstash/redis'

/**
 * Limite por janela fixa, contado no Upstash Redis para valer entre instâncias.
 * Chave por IP: `rl:<ip>`. A primeira incrementação da janela cria o TTL; as
 * seguintes só contam.
 */
const url = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN

const redis = url && token ? new Redis({ url, token }) : null

export type Limite = { readonly ok: boolean; readonly retryAfter: number }

type Janela = { contagem: number; expira: number }

/** Reserva local: só entra quando o Redis falha, para o gerador não cair junto. */
const memoria = new Map<string, Janela>()

const local = (chave: string, max: number, janelaMs: number): Limite => {
  const agora = Date.now()
  const atual = memoria.get(chave)

  if (!atual || atual.expira < agora) {
    memoria.set(chave, { contagem: 1, expira: agora + janelaMs })
    return { ok: true, retryAfter: 0 }
  }

  if (atual.contagem >= max) {
    return { ok: false, retryAfter: Math.ceil((atual.expira - agora) / 1000) }
  }

  atual.contagem++
  return { ok: true, retryAfter: 0 }
}

export async function limitar(chave: string, max: number, janelaMs: number): Promise<Limite> {
  if (!redis) {
    // Sem credencial configurada: o limite local ainda protege uma instância.
    return local(chave, max, janelaMs)
  }

  const key = `rl:${chave}`

  try {
    const contagem = await redis.incr(key)
    if (contagem === 1) await redis.pexpire(key, janelaMs)

    if (contagem > max) {
      const ttl = await redis.pttl(key)
      return { ok: false, retryAfter: Math.max(1, Math.ceil(ttl / 1000)) }
    }

    return { ok: true, retryAfter: 0 }
  } catch (error) {
    console.error('[rate-limit] upstash falhou, usando reserva local', {
      erro: error instanceof Error ? error.message : String(error),
    })
    return local(chave, max, janelaMs)
  }
}
