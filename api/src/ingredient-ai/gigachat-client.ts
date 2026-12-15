import https from 'node:https'
import { URL } from 'node:url'

const OAUTH_URL = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth'
const CHAT_URL = 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions'
const DEFAULT_TIMEOUT_MS = 20_000

export type GigaChatConfig = {
  credentials: string
  scope: string
  model: string
  verifySsl: boolean
  timeoutMs: number
}

export type GigaChatMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

type TokenCache = {
  accessToken: string
  expiresAtMs: number
}

let tokenCache: TokenCache | null = null

export function readGigaChatConfig(): GigaChatConfig | null {
  const credentials = process.env.GIGACHAT_CREDENTIALS?.trim() ?? ''
  if (credentials === '') return null
  return {
    credentials,
    scope: process.env.GIGACHAT_SCOPE?.trim() || 'GIGACHAT_API_PERS',
    model: process.env.GIGACHAT_MODEL?.trim() || 'GigaChat-2',
    verifySsl: ['1', 'true', 'yes'].includes(
      (process.env.GIGACHAT_VERIFY_SSL_CERTS ?? 'false').trim().toLowerCase(),
    ),
    timeoutMs: DEFAULT_TIMEOUT_MS,
  }
}

export async function chatCompletion(
  config: GigaChatConfig,
  messages: readonly GigaChatMessage[],
): Promise<string> {
  const accessToken = await getAccessToken(config)
  const body = JSON.stringify({
    model: config.model,
    messages,
    temperature: 0.1,
  })
  const response = await httpsJson<{
    choices?: Array<{ message?: { content?: string } }>
  }>(CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body,
    verifySsl: config.verifySsl,
    timeoutMs: config.timeoutMs,
  })
  const content = response.choices?.[0]?.message?.content
  if (typeof content !== 'string' || content.trim() === '') {
    throw new Error('GigaChat вернул пустой ответ')
  }
  return content
}

async function getAccessToken(config: GigaChatConfig): Promise<string> {
  const now = Date.now()
  if (tokenCache && tokenCache.expiresAtMs > now + 30_000) {
    return tokenCache.accessToken
  }

  const response = await httpsJson<{ access_token?: string; expires_at?: number }>(OAUTH_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${config.credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      RqUID: crypto.randomUUID(),
    },
    body: `scope=${encodeURIComponent(config.scope)}`,
    verifySsl: config.verifySsl,
    timeoutMs: config.timeoutMs,
  })

  if (typeof response.access_token !== 'string' || response.access_token === '') {
    throw new Error('GigaChat OAuth не вернул access_token')
  }

  const expiresAtMs =
    typeof response.expires_at === 'number' && Number.isFinite(response.expires_at)
      ? response.expires_at * (response.expires_at < 1e12 ? 1000 : 1)
      : now + 25 * 60_000

  tokenCache = { accessToken: response.access_token, expiresAtMs }
  return response.access_token
}

function httpsJson<T>(
  url: string,
  options: {
    method: string
    headers: Record<string, string>
    body?: string
    verifySsl: boolean
    timeoutMs: number
  },
): Promise<T> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    const req = https.request(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method,
        headers: {
          ...options.headers,
          ...(options.body
            ? { 'Content-Length': Buffer.byteLength(options.body).toString() }
            : {}),
        },
        rejectUnauthorized: options.verifySsl,
      },
      (res) => {
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => {
          chunks.push(chunk)
        })
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8')
          if ((res.statusCode ?? 500) >= 400) {
            reject(new Error(`GigaChat HTTP ${res.statusCode}: ${raw.slice(0, 300)}`))
            return
          }
          try {
            resolve(JSON.parse(raw) as T)
          } catch {
            reject(new Error('GigaChat вернул не-JSON ответ'))
          }
        })
      },
    )
    req.setTimeout(options.timeoutMs, () => {
      req.destroy(new Error('GigaChat timeout'))
    })
    req.on('error', reject)
    if (options.body) req.write(options.body)
    req.end()
  })
}
