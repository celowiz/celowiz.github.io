// fetch() com retry e backoff exponencial para os scripts de sync do deploy.
//
// Tenta de novo em HTTP 429, HTTP 5xx (ex.: "503 Backend.max_conn reached" do Google Sheets)
// e erros de rede/timeout. Outros status (2xx, 3xx, 4xx) voltam na hora para quem chamou decidir.
// Padrão: 5 tentativas, esperas de ~2s, 4s, 8s e 16s, cada uma com jitter aleatório de até 25%.
// Se a resposta trouxer Retry-After, respeita esse valor (limitado a maxDelayMs).
// Depois da última tentativa, devolve a última resposta HTTP ou relança o último erro de rede.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isRetryableStatus(status) {
  return status === 429 || (status >= 500 && status <= 599);
}

function retryAfterMs(response) {
  const value = response.headers?.get?.('retry-after');
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
}

async function discardBody(response) {
  try {
    await response.body?.cancel();
  } catch {
    // ignora: só estamos liberando a conexão
  }
}

/**
 * @param {string | URL} url
 * @param {RequestInit & { timeoutMs?: number }} [options] opções do fetch; timeoutMs cria um AbortSignal novo por tentativa
 * @param {{ attempts?: number, baseDelayMs?: number, maxDelayMs?: number, jitter?: number, label?: string,
 *           fetchImpl?: typeof fetch, sleepImpl?: (ms: number) => Promise<void>, log?: (msg: string) => void }} [config]
 * @returns {Promise<Response>}
 */
export async function fetchWithRetry(url, options = {}, config = {}) {
  const {
    attempts = 5,
    baseDelayMs = 2000,
    maxDelayMs = 30000,
    jitter = 0.25,
    label = String(url),
    fetchImpl = fetch,
    sleepImpl = sleep,
    log = (msg) => console.warn(msg),
  } = config;
  const { timeoutMs, ...fetchOptions } = options;

  let lastResponse;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let reason;
    let retryAfter = null;
    lastResponse = undefined;
    lastError = undefined;
    try {
      const init = timeoutMs ? { ...fetchOptions, signal: AbortSignal.timeout(timeoutMs) } : fetchOptions;
      const response = await fetchImpl(url, init);
      if (!isRetryableStatus(response.status)) return response;
      lastResponse = response;
      reason = `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`;
      retryAfter = retryAfterMs(response);
    } catch (error) {
      lastError = error;
      reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }

    if (attempt === attempts) break;

    const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
    const wait = retryAfter !== null
      ? Math.min(maxDelayMs, retryAfter)
      : Math.round(backoff + Math.random() * jitter * backoff);
    log(`${label}: tentativa ${attempt}/${attempts} falhou (${reason}); nova tentativa em ${(wait / 1000).toFixed(1)}s`);
    if (lastResponse) await discardBody(lastResponse);
    await sleepImpl(wait);
  }

  if (lastResponse) {
    log(`${label}: tentativa ${attempts}/${attempts} falhou (HTTP ${lastResponse.status}); desistindo`);
    return lastResponse;
  }
  log(`${label}: tentativa ${attempts}/${attempts} falhou; desistindo`);
  throw lastError;
}
