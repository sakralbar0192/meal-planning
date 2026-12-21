import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calcSlotShares } from './slot-share-calc.ts'

const papa = { memberId: 'papa', slotTargetKcal: 800 }
const daughter = { memberId: 'daughter', slotTargetKcal: 500 }

describe('calcSlotShares', () => {
  it('matches the lunch fixture: 1.8 / 1.0 portions and P = 2.8', () => {
    const result = calcSlotShares({
      targets: [papa, daughter],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'eaters',
          eaterMemberIds: ['papa', 'daughter'],
        },
      ],
      sidesKcal: 200,
    })

    assert.deepEqual(result.mains[0]?.shares, [
      { memberId: 'papa', portions: 1.8 },
      { memberId: 'daughter', portions: 1 },
    ])
    assert.equal(result.mains[0]?.portionsToCook, 2.8)
    assert.equal(result.sidesKcalEach, 100)
  })
})
