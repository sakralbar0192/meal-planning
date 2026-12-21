import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calcSlotShares } from './slot-share-calc'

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

    assert.deepEqual(result.eaterMemberIds, ['papa', 'daughter'])
    assert.equal(result.sidesKcalEach, 100)
    assert.equal(result.warning, false)
    assert.equal(result.members[0]?.remainderKcal, 700)
    assert.equal(result.members[1]?.remainderKcal, 400)
    assert.deepEqual(result.mains[0]?.shares, [
      { memberId: 'papa', portions: 1.8 },
      { memberId: 'daughter', portions: 1 },
    ])
    assert.equal(result.mains[0]?.portionsToCook, 2.8)
  })

  it('splits one eater remainder across several eaters mains by portion kcal', () => {
    const result = calcSlotShares({
      targets: [papa],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'eaters',
          eaterMemberIds: ['papa'],
        },
        {
          id: 'cutlet',
          kcalPerPortion: 200,
          servingMode: 'eaters',
          eaterMemberIds: ['papa'],
        },
      ],
      sidesKcal: 0,
    })

    // R = 800, sum K = 600, p = ceil(800/600 * 10) / 10 = 1.4 on each main
    assert.deepEqual(result.mains[0]?.shares, [{ memberId: 'papa', portions: 1.4 }])
    assert.deepEqual(result.mains[1]?.shares, [{ memberId: 'papa', portions: 1.4 }])
    assert.equal(result.mains[0]?.portionsToCook, 1.4)
    assert.equal(result.mains[1]?.portionsToCook, 1.4)
  })

  it('gives each eater only the mains where that member is selected', () => {
    const result = calcSlotShares({
      targets: [papa, daughter],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'eaters',
          eaterMemberIds: ['papa', 'daughter'],
        },
        {
          id: 'salad',
          kcalPerPortion: 200,
          servingMode: 'eaters',
          eaterMemberIds: ['daughter'],
        },
      ],
      sidesKcal: 200,
    })

    assert.equal(result.sidesKcalEach, 100)
    // papa R = 700, only borscht: p = 1.8
    assert.deepEqual(result.mains[0]?.shares, [
      { memberId: 'papa', portions: 1.8 },
      { memberId: 'daughter', portions: 0.7 },
    ])
    // daughter R = 400, K sum = 600, p = ceil(400/600 * 10) / 10 = 0.7
    assert.deepEqual(result.mains[1]?.shares, [{ memberId: 'daughter', portions: 0.7 }])
    assert.equal(result.mains[0]?.portionsToCook, 2.5)
    assert.equal(result.mains[1]?.portionsToCook, 0.7)
  })

  it('cooks a portions main from N and does not spend eater remainders on it', () => {
    const result = calcSlotShares({
      targets: [papa, daughter],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'eaters',
          eaterMemberIds: ['papa', 'daughter'],
        },
        {
          id: 'garnish',
          kcalPerPortion: 150,
          servingMode: 'portions',
          portions: 3,
        },
      ],
      sidesKcal: 200,
    })

    assert.equal(result.mains[0]?.portionsToCook, 2.8)
    assert.deepEqual(result.mains[1], {
      id: 'garnish',
      servingMode: 'portions',
      portionsToCook: 3,
      shares: [],
    })
  })

  it('uses the same shares for a product main', () => {
    const result = calcSlotShares({
      targets: [papa, daughter],
      mains: [
        {
          id: 'cottage-cheese',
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
  })

  it('clamps a negative remainder and warns when sides cover the target', () => {
    const result = calcSlotShares({
      targets: [{ memberId: 'papa', slotTargetKcal: 80 }],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'eaters',
          eaterMemberIds: ['papa'],
        },
      ],
      sidesKcal: 200,
    })

    assert.equal(result.warning, true)
    assert.equal(result.members[0]?.remainderKcal, 0)
    assert.equal(result.members[0]?.sidesExceedTarget, true)
    assert.deepEqual(result.mains[0]?.shares, [{ memberId: 'papa', portions: 0 }])
    assert.equal(result.mains[0]?.portionsToCook, 0)
  })

  it('does not spread sides across targets when the slot has no eaters', () => {
    const result = calcSlotShares({
      targets: [papa, daughter],
      mains: [
        {
          id: 'borscht',
          kcalPerPortion: 400,
          servingMode: 'portions',
          portions: 4,
        },
      ],
      sidesKcal: 200,
    })

    assert.deepEqual(result.eaterMemberIds, [])
    assert.equal(result.sidesKcalEach, null)
    assert.equal(result.warning, false)
    assert.deepEqual(result.members, [])
    assert.equal(result.mains[0]?.portionsToCook, 4)
  })

  it('rejects an eater without a slot target', () => {
    assert.throws(
      () =>
        calcSlotShares({
          targets: [papa],
          mains: [
            {
              id: 'borscht',
              kcalPerPortion: 400,
              servingMode: 'eaters',
              eaterMemberIds: ['daughter'],
            },
          ],
          sidesKcal: 0,
        }),
      /нет цели слота для едока daughter/,
    )
  })
})
