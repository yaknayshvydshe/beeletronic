/*
 * tools/gemma-smoke.mjs
 * Confere o endpoint OpenAI-compatible do Gemma 4 E4B antes de ligar
 * BEE_ROUTE=bee-gemma. Sem GEMMA_API_BASE, sai 0 com "skip".
 */
const base = (process.env.GEMMA_API_BASE || '').replace(/\/+$/, '');
const key = process.env.GEMMA_API_KEY || '';

if (!base) {
  console.log('gemma: skip (GEMMA_API_BASE ausente)');
  process.exit(0);
}

try {
  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(key ? { authorization: `Bearer ${key}` } : {})
    },
    body: JSON.stringify({
      model: 'gemma-4-e4b-it',
      messages: [{ role: 'user', content: 'Responda só: ok' }],
      max_tokens: 16,
      temperature: 0
    }),
    signal: AbortSignal.timeout(120_000)
  });

  const text = await response.text();
  if (!response.ok) {
    console.error(`gemma: HTTP ${response.status} ${text.slice(0, 400)}`);
    process.exit(1);
  }
  const data = JSON.parse(text);
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    console.error('gemma: resposta sem conteúdo');
    process.exit(1);
  }
  console.log(`gemma: ok (${data.model || 'modelo'}): ${answer.slice(0, 80)}`);
} catch (error) {
  console.error(`gemma: falhou (${error.message})`);
  process.exit(1);
}
