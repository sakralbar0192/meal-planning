export type SlotShareTarget = {
  memberId: string
  slotTargetKcal: number
}

export type SlotSharePortionsMain = {
  id: string
  kcalPerPortion: number
  servingMode: 'portions'
  portions: number
}

export type SlotShareEatersMain = {
  id: string
  kcalPerPortion: number
  servingMode: 'eaters'
  eaterMemberIds: string[]
}

export type SlotShareMain = SlotSharePortionsMain | SlotShareEatersMain

export type SlotShareInput = {
  targets: readonly SlotShareTarget[]
  mains: readonly SlotShareMain[]
  sidesKcal: number
}

export type SlotShareMemberResult = {
  memberId: string
  slotTargetKcal: number
  sidesKcalEach: number
  remainderKcal: number
  sidesExceedTarget: boolean
}

export type SlotShareMainResult = {
  id: string
  servingMode: 'portions' | 'eaters'
  portionsToCook: number
  shares: { memberId: string; portions: number }[]
}

export type SlotShareResult = {
  eaterMemberIds: string[]
  sidesKcalEach: number | null
  warning: boolean
  members: SlotShareMemberResult[]
  mains: SlotShareMainResult[]
}

export function calcSlotShares(input: SlotShareInput): SlotShareResult {
  const sidesKcal = requireNonNegative(input.sidesKcal, 'sidesKcal')
  const targets = readTargets(input.targets)
  const mains = input.mains.map((main, index) => readMain(main, index, targets))

  const eaterMemberIds = collectEaterIds(mains)
  const sidesKcalEach = eaterMemberIds.length === 0 ? null : sidesKcal / eaterMemberIds.length

  const members = eaterMemberIds.map((memberId) => {
    const slotTargetKcal = targets.get(memberId) ?? 0
    const each = sidesKcalEach ?? 0
    const rawRemainder = slotTargetKcal - each
    const sidesExceedTarget = rawRemainder < 0
    return {
      memberId,
      slotTargetKcal,
      sidesKcalEach: each,
      remainderKcal: sidesExceedTarget ? 0 : rawRemainder,
      sidesExceedTarget,
    }
  })
  const remainderByMember = new Map(
    members.map((member) => [member.memberId, member.remainderKcal]),
  )

  const mainResults = mains.map((main) => {
    if (main.servingMode === 'portions') {
      return {
        id: main.id,
        servingMode: 'portions' as const,
        portionsToCook: main.portions,
        shares: [],
      }
    }

    const shares = main.eaterMemberIds.map((memberId) => {
      const mainsForEater = mains.filter(
        (candidate): candidate is SlotShareEatersMain =>
          candidate.servingMode === 'eaters' && candidate.eaterMemberIds.includes(memberId),
      )
      const kcalSum = mainsForEater.reduce((sum, candidate) => sum + candidate.kcalPerPortion, 0)
      const remainder = remainderByMember.get(memberId) ?? 0
      const portions = kcalSum === 0 ? 0 : ceilToTenth(remainder / kcalSum)
      return { memberId, portions }
    })

    return {
      id: main.id,
      servingMode: 'eaters' as const,
      portionsToCook: roundToTenth(shares.reduce((sum, share) => sum + share.portions, 0)),
      shares,
    }
  })

  return {
    eaterMemberIds,
    sidesKcalEach,
    warning: members.some((member) => member.sidesExceedTarget),
    members,
    mains: mainResults,
  }
}

function readTargets(targets: readonly SlotShareTarget[]): Map<string, number> {
  const result = new Map<string, number>()
  for (const target of targets) {
    const memberId = requireId(target.memberId, 'memberId')
    if (result.has(memberId)) {
      throw new Error('цели слота не должны повторять memberId')
    }
    result.set(memberId, requireNonNegative(target.slotTargetKcal, 'slotTargetKcal'))
  }
  return result
}

function readMain(main: SlotShareMain, index: number, targets: Map<string, number>): SlotShareMain {
  const id = requireId(main.id, `mains[${index}].id`)
  const kcalPerPortion = requirePositive(main.kcalPerPortion, `mains[${index}].kcalPerPortion`)
  if (main.servingMode === 'portions') {
    return {
      id,
      kcalPerPortion,
      servingMode: 'portions',
      portions: requirePositiveInteger(main.portions, `mains[${index}].portions`),
    }
  }
  if (main.servingMode !== 'eaters') {
    throw new Error(`mains[${index}].servingMode должен быть portions или eaters`)
  }
  if (!Array.isArray(main.eaterMemberIds) || main.eaterMemberIds.length === 0) {
    throw new Error(`mains[${index}].eaterMemberIds должен быть непустым списком`)
  }

  const eaterMemberIds: string[] = []
  const seen = new Set<string>()
  for (const rawId of main.eaterMemberIds) {
    const memberId = requireId(rawId, `mains[${index}].eaterMemberIds`)
    if (seen.has(memberId)) {
      throw new Error(`mains[${index}].eaterMemberIds не должны повторяться`)
    }
    if (!targets.has(memberId)) {
      throw new Error(`нет цели слота для едока ${memberId}`)
    }
    seen.add(memberId)
    eaterMemberIds.push(memberId)
  }

  return { id, kcalPerPortion, servingMode: 'eaters', eaterMemberIds }
}

function collectEaterIds(mains: readonly SlotShareMain[]): string[] {
  const ids: string[] = []
  const seen = new Set<string>()
  for (const main of mains) {
    if (main.servingMode !== 'eaters') {
      continue
    }
    for (const memberId of main.eaterMemberIds) {
      if (!seen.has(memberId)) {
        seen.add(memberId)
        ids.push(memberId)
      }
    }
  }
  return ids
}

function ceilToTenth(value: number): number {
  const scaled = value * 10
  const nearest = Math.round(scaled)
  if (Math.abs(scaled - nearest) < 1e-10) {
    return nearest / 10
  }
  return Math.ceil(scaled - 1e-10) / 10
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10
}

function requireId(value: string, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${field} должен быть непустой строкой`)
  }
  return value.trim()
}

function requireNonNegative(value: number, field: string): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${field} должен быть конечным числом не меньше 0`)
  }
  return value
}

function requirePositive(value: number, field: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${field} должен быть положительным числом`)
  }
  return value
}

function requirePositiveInteger(value: number, field: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${field} должен быть целым числом не меньше 1`)
  }
  return value
}
