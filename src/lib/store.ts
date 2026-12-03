/**
 * Identificador anônimo da loja, guardado no navegador.
 *
 * Não é login: é o mínimo para o servidor contar cota por origem. Quando o
 * Google Auth entrar, este id passa a ser vinculado à conta no primeiro login
 * e deixa de ser a identidade principal.
 */
const KEY = 'bee-store-id'
const VALID = /^[A-Za-z0-9_-]{8,64}$/

export function storeId(): string {
  try {
    const saved = window.localStorage.getItem(KEY)
    if (saved && VALID.test(saved)) return saved

    const raw =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`

    const id = raw.replace(/-/g, '').slice(0, 32)
    window.localStorage.setItem(KEY, id)
    return id
  } catch {
    // Navegador com storage bloqueado: id fixo por sessão, cota compartilhada.
    return 'anonimo0000000000'
  }
}

/** Cabeçalho pronto para as chamadas que gastam token. */
export const storeHeaders = (): Record<string, string> => ({ 'x-store-id': storeId() })
