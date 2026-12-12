import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Loads KEY=VALUE from the first existing .env without overriding process.env. */
export function loadEnvFiles(candidates: readonly string[]): void {
  for (const candidate of candidates) {
    const path = resolve(candidate)
    if (!existsSync(path)) continue
    applyEnvFile(path)
    return
  }
}

function applyEnvFile(path: string): void {
  const text = readFileSync(path, 'utf8')
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (line === '' || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    if (key === '' || process.env[key] !== undefined) continue
    process.env[key] = stripQuotes(line.slice(eq + 1).trim())
  }
}

function stripQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  return value
}
