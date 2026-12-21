import {
  normalizeFamilyMember,
  type FamilyMember,
  type FamilyMemberDraft,
  type FamilyMemberPatch,
} from './family.ts'

export class FamilyApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'FamilyApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR = 'Не удалось связаться с сервером. Попробуйте ещё раз.'

export async function listFamilyMembers(): Promise<FamilyMember[]> {
  const members = await requestJson<FamilyMember[]>('/family/members')
  return members.map((member) => normalizeFamilyMember(member))
}

export async function getFamilyMember(id: string): Promise<FamilyMember> {
  return normalizeFamilyMember(await requestJson<FamilyMember>(`/family/members/${id}`))
}

export async function createFamilyMember(draft: FamilyMemberDraft): Promise<FamilyMember> {
  return normalizeFamilyMember(
    await requestJson<FamilyMember>('/family/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    }),
  )
}

export async function updateFamilyMember(
  id: string,
  patch: FamilyMemberPatch,
): Promise<FamilyMember> {
  return normalizeFamilyMember(
    await requestJson<FamilyMember>(`/family/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),
  )
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await request(path, init)
  if (!response.ok) throw await errorFromResponse(response)
  return (await response.json()) as T
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(path, init)
  } catch {
    throw new FamilyApiError(0, 'NETWORK_ERROR', NETWORK_ERROR)
  }
}

async function errorFromResponse(response: Response): Promise<FamilyApiError> {
  try {
    const body = (await response.json()) as { code?: unknown; message?: unknown }
    const code = typeof body.code === 'string' ? body.code : 'HTTP_ERROR'
    const message =
      typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message
        : `Ошибка сервера (${response.status})`
    return new FamilyApiError(response.status, code, message)
  } catch {
    return new FamilyApiError(response.status, 'HTTP_ERROR', `Ошибка сервера (${response.status})`)
  }
}
