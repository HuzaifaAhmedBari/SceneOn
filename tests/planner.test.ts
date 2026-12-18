import listings from "../data/catalogue.json" with {type:"json"}
import type { Venue } from "../core/types.ts"
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demo, exampleOffer } from '../core/demo.ts'
import { allocate, checkout, rate, session, type Order, type Offer } from '../core/money.ts'
import { plan } from '../core/planner.ts'
import type { Input, Plan } from '../core/types.ts'

const date = '2026-12-19'
const noFees = { taxBps: 0, taxBase: 'original' as const, serviceBps: 0, fixed: 0 }
const card = { bank: 'Example Bank', product: 'Demo Gold', willing: true }
function order(eligible: number, excluded = 0): Order {
  return { branchId: 'example:saffron', date, start: 1140, end: 1230, channel: 'dine-in',
    fees: noFees, people: [{ id: 'a', eligible, excluded, card }] }
}
function deal(bps: number, cap: number | null, override: Partial<Offer> = {}): Offer {
  return { ...exampleOffer, cap, saving: { bps }, ...override }
}
function checkSum(p: Plan) {
  const shares = Object.entries(p.shares)
  assert.equal(p.total, shares.reduce((s, [, x]) => s + Number(x.total), 0))
  assert.equal(p.full, shares.reduce((s, [, x]) => s + Number(x.full), 0))
  assert.equal(p.total, Number(p.full) - p.saved)
  for (const [id, share] of shares) {
    assert.equal(share.total, share.byStop.reduce<number>((s, value) => s + Number(value), 0))
    for (const [i, cost] of share.byStop.entries()) {
      assert.ok(cost !== null && cost >= 0)
      if (!p.stops[i].ids.includes(id)) assert.equal(cost, 0)
    }
  }
  for (const [i, stop] of p.stops.entries()) {
    assert.equal(stop.total, shares.reduce((s, [, x]) => s + Number(x.byStop[i]), 0))
    if (i) assert.ok(stop.start >= p.stops[i - 1].end)
  }
}

test('judge baseline, cap, skipped gaming, withdrawn consent and reversible edits', () => {
  const input = demo(date)
  const [p] = plan(input)
  checkSum(p)
  assert.deepEqual(p.stops.map(s => [s.start, s.end, s.ids.length, s.full, s.total]), [
    [1140, 1230, 5, 975000, 725000],
    [1260, 1320, 3, 180000, 180000]
  ])
  assert.equal(checkout(order(975000), [exampleOffer]).raw, 292500)
  assert.equal(p.saved, 250000)
  assert.equal(p.total, 905000)
  assert.equal(p.full, 1155000)
  assert.equal(p.payer, 'hira')
  assert.equal(p.shares.hira.advance, 725000)
  assert.equal(p.shares.judge.advance, undefined)
  assert.deepEqual(Object.values(p.shares).map(x => x.total), [145000, 145000, 205000, 205000, 205000])
  assert.equal(Object.values(p.shares).filter(x => !x.over).length, 5)
  assert.equal(p.lockable, true)
  input.replies[4].interests.Gaming = 'skip'
  const [skip] = plan(input)
  checkSum(skip)
  assert.equal(skip.stops[1].ids.length, 2)
  assert.equal(skip.shares.judge.total, 145000)
  assert.equal(skip.total, 845000)
  input.replies[2].card = { ...card, willing: false }
  const [without] = plan(input)
  checkSum(without)
  assert.equal(without.total, 1095000)
  assert.equal(without.saved, 0)
  assert.equal(without.shares.judge.total, 195000)
  assert.equal(Object.values(without.shares).filter(x => !x.over).length, 3)
  input.replies[2].card = card
  input.replies[4].interests.Gaming = 'yes'
  assert.deepEqual(plan(input)[0], p)
})

test('basis point rounding, excluded spend, minimum equality, fixed cap and remaining balance', () => {
  assert.equal(rate(1, 5000), 1)
  assert.equal(rate(1, 4999), 0)
  const mixed = checkout(order(400000, 50000), [deal(2000, 100000)])
  assert.equal(mixed.saved, 80000)
  assert.equal(mixed.total, 370000)
  const minimum = deal(2000, 125000, { min: 500000 })
  assert.equal(checkout(order(499900, 10000), [minimum]).saved, 0)
  assert.equal(checkout(order(500000), [minimum]).saved, 100000)
  const a = deal(4000, 150000, { id: 'a' })
  const b = deal(2500, 300000, { id: 'b' })
  const result = checkout(order(1000000), [a, b])
  assert.equal(result.offerId, 'b')
  assert.equal(result.saved, 250000)
  assert.equal(checkout(order(300000), [{ ...a, remaining: 759 }]).saved, 759)
  assert.equal(checkout(order(100), [{ ...b, saving: { fixed: 300 } }]).total, 0)
  assert.equal(checkout(order(2000000), [deal(3000, null)]).saved, 600000)
})

test('payment method can reverse savings, tax bases change the bill', () => {
  const cart = order(100000)
  const fees = { ...noFees, taxBps: 1000 }
  cart.fees = fees
  assert.equal(checkout(cart, [deal(1000, null, { fees })]).total, 100000)
  assert.equal(checkout(cart, [deal(1000, null, {
    fees: { ...fees, taxBase: 'discounted' }
  })]).total, 99000)
  const costly = deal(1000, null, { fees: { ...fees, fixed: 11000, serviceBps: 500 } })
  const base = checkout(cart, [costly])
  assert.equal(base.offerId, undefined)
  assert.equal(base.total, 110000)
})

test('unknown or inapplicable terms never reduce the payable amount', () => {
  for (const invalid of [
    { cap: undefined }, { checked: false }, { product: 'Platinum' }, { bank: 'Other Bank' },
    { partyMax: 0 }, { branchId: 'wrong' }, { weekdays: [0, 1] }, { channel: 'delivery' },
    { hours: [1140, 1229] }, { hours: [] }, { through: '2025-01-01' }, { from: '2027-01-01' }
  ]) assert.equal(checkout(order(400000), [{ ...exampleOffer, ...invalid }]).saved, 0)
  const overnight = { ...order(400000), start: 1410, end: 1470 }
  const late = { ...exampleOffer, hours: [1200, 60] }
  assert.equal(checkout(overnight, [late]).saved, 120000)
  assert.equal(checkout(overnight, [{ ...late, through: date }]).saved, 0)
})

test('integer residual allocation, unequal baskets, party size and shared lanes', () => {
  for (let i = 0; i < 5; i++) assert.deepEqual(allocate(100000, [1, 1, 1]), [33334, 33333, 33333])
  const mixed = order(200000, 10000)
  mixed.people.push({ id: 'b', eligible: 100000, excluded: 0 }, { id: 'c', eligible: 0, excluded: 20000 })
  const result = checkout(mixed, [deal(3000, 50000)])
  assert.deepEqual(result.discounts, [33333, 16667, 0])
  assert.deepEqual(result.shares, [176667, 83333, 20000])
  assert.equal(result.total, 280000)
  assert.throws(() => allocate(5, [0, 0]))
  assert.throws(() => rate(2.1, 1500))
  assert.throws(() => rate(-5, 2000))
  const tariff = { capacity: 6, blockMinutes: 60, perBlock: 180000, admission: 10000, equipment: 5000 }
  const lanes = session(7, 61, tariff)
  assert.equal(lanes.units, 2)
  assert.equal(lanes.blocks, 2)
  assert.equal(lanes.total, 825000)
  assert.equal(lanes.shares.reduce((a, b) => a + b), 825000)
  assert.equal(session(6, 60, tariff).total, 270000)
  const d = demo(date)
  d.replies.pop()
  const [four] = plan(d)
  assert.equal(four.stops[0].saved, 234000)
  assert.equal(four.shares.ayesha.total, 136500)
  checkSum(four)
})

test('hard maximum uses full price, even if the payer is willing', () => {
  const d = demo(date)
  d.replies[0].max = 1500
  assert.deepEqual(plan(d), [])
  d.replies[0].max = 1950
  d.replies[4].max = 2400
  const [result] = plan(d)
  assert.equal(result.shares.judge.high, 195000)
  assert.equal(result.stops[0].ids.length, 5)
  assert.equal(result.stops[1].ids.length, 2)
  checkSum(result)
})

test('silent, unavailable and maybe replies remain distinct from definite attendance', () => {
  const d = demo(date)
  assert.deepEqual(plan({ ...d, replies: [] }), [])
  d.replies.pop()
  d.replies[0].windows = []
  d.replies[1].interests.Dinner = 'maybe'
  const [p] = plan(d)
  assert.equal(p.stops[0].ids.length, 3)
  assert.equal(p.shares.bilal.tentative, true)
  assert.ok(p.warnings.some(w => w.includes('Tentative')))
  assert.equal(p.shares.ayesha, undefined)
  assert.equal(p.shares.judge, undefined)
  d.replies[2].windows = []
  assert.equal(plan(d)[0].saved, 0)
})

test('closing time, holiday closure, overnight hours and home-by trip', () => {
  const d = demo(date)
  d.venues[0].exceptions = { [date]: null }
  assert.deepEqual(plan(d), [])
  d.venues[0].exceptions = { [date]: [1380, 60] }
  d.replies = d.replies.slice(0, 1)
  d.replies[0].windows = [{ date, start: 1380, end: 60 }]
  d.replies[0].homeBy = 60
  d.replies[0].homeMinutes = 30
  const [p] = plan(d)
  assert.equal(p.stops[0].end, 1470)
  d.venues[0].exceptions['2026-12-20'] = null
  assert.deepEqual(plan(d), [])
  delete d.venues[0].exceptions['2026-12-20']
  d.replies[0].homeMinutes = 31
  assert.deepEqual(plan(d), [])
  d.replies[0].homeMinutes = undefined
  assert.equal(plan(d)[0].lockable, true)
})

test('limited departure windows and directed transfer conflicts prune stops', () => {
  const d = demo(date)
  for (const r of d.replies) r.windows = [{ date, start: 1140, end: 1320 }]
  d.replies[3].windows[0].end = 1319
  const [p] = plan(d)
  assert.deepEqual(p.stops[1].ids, ['hira', 'judge'])
  d.travel = { 'example:saffron:example:pier': 31 }
  assert.equal(plan(d)[0].stops.length, 1)
  d.travel = { 'example:pier:example:saffron': 5 }
  const maybe = plan(d).find(x => x.stops.length === 2)
  assert.ok(maybe)
  assert.equal(maybe.lockable, true)
  assert.equal(maybe.stops[1].transfer, null)
  d.replies[2].transferMinutes = 30
  d.replies[4].transferMinutes = 30
  const [estimated] = plan(d)
  assert.equal(estimated.lockable, true)
  assert.deepEqual(estimated.shares.judge.transfers, [0, 30])
  assert.equal(estimated.stops[1].transfer, null)
})

test('late arrival and rejoining from a personal previous stop', () => {
  const d = demo(date)
  d.venues[0].hours = [1140, 1230]
  d.optional.push('Dessert')
  d.venues.push({ ...d.venues[1], id: 'example:dessert', activity: 'Dessert', minutes: 30,
    items: [{ name: 'Example tea', rupees: 50 }] })
  d.travel = { ...d.travel, 'example:saffron:example:dessert': 60, 'example:pier:example:dessert': 15 }
  for (const r of d.replies) {
    r.interests.Dessert = 'yes'
    r.budget = 5000
    r.windows[0].start = 1140
  }
  d.replies[4].windows[0].start = 1260
  const [p] = plan(d)
  assert.equal(p.stops.length, 3)
  assert.deepEqual(p.shares.judge.byStop, [0, 60000, 5000])
  assert.deepEqual(p.shares.ayesha.transfers, [0, 0, 60])
  assert.deepEqual(p.shares.hira.transfers, [0, 30, 15])
  checkSum(p)
})

function catalogue(): Input {
  const d = demo(date)
  d.simulation = false
  d.optional = []
  d.now = Date.parse('2026-12-18')
  d.venues = [{ ...d.venues[0], id: 'a', checkedAt: '2026-12-17' }]
  return d
}

test('demo fixtures isolated, listed prices stay estimates without a quote', () => {
  assert.deepEqual(plan({ ...demo(date), simulation: false }), [])
  const d = catalogue()
  assert.equal(plan(d)[0].saved, 0)
  d.venues[0].chargesIncluded = false
  assert.equal(plan(d)[0].shares.judge.total, 195000)
  d.venues[0].chargesIncluded = true
  d.venues[0].checkedAt = '2026-11-17'
  const [stale] = plan(d)
  assert.equal(stale.lockable, true)
  assert.equal(stale.complete, true)
  assert.equal(stale.stops[0].hoursKnown, false)
  d.branchId = 'a'
  d.quoteRupees = 1300
  const [priced] = plan(d)
  assert.equal(priced.shares.judge.full, 130000)
  assert.equal(priced.stops[0].source, 'group')
  assert.equal(priced.lockable, true)
  d.quoteHours = [1050, 1380]
  assert.equal(plan(d)[0].lockable, true)
  d.replies[2].needs = 'Private test'
  const [restricted] = plan(d)
  assert.equal(restricted.lockable, false)
  assert.equal(restricted.warnings.join().includes('Private test'), false)
})

test('overrun size and equal-score alternatives are deterministic', () => {
  const input = catalogue()
  for (const r of input.replies) r.budget = 1150
  const cheaper = { ...input.venues[0], id: 'z', items: [{ name: 'A', rupees: 1200 }] }
  input.venues.push(cheaper)
  assert.equal(plan(input)[0].stops[0].venue.id, 'z')
  input.venues[0].items = cheaper.items
  const first = plan(input)
  assert.equal(first[0].stops[0].venue.id, 'a')
  input.venues.reverse()
  assert.deepEqual(plan(input), first)
  assert.ok(first.length <= 3)
})

test('small search matches an exhaustive schedule and optional subset reference', () => {
  // Three diners with no budget pressure. The reference maximizes attendance then served requests.
  for (const end of [1245, 1290, 1320, 1365]) {
    const d = demo(date)
    d.expected = 3
    d.replies = d.replies.slice(2)
    for (const [i, r] of d.replies.entries()) {
      r.windows = [{ date, start: 1080 + i * 30, end: end + i * 15 }]
      r.budget = 5000
    }
    let best = 0
    for (let t = 1080; t <= 1380; t++) {
      const attendance = d.replies.filter(r => r.windows[0].start <= t && t + 90 <= r.windows[0].end).length
      if (!attendance) continue
      for (let mask = 0; mask < 8; mask++) {
        const gamers = d.replies.filter((_, i) => (mask & 2 ** i) > 0)
        if (gamers.every(r => t + 180 <= r.windows[0].end)) best = Math.max(best, attendance * 10 + gamers.length)
      }
    }
    const [p] = plan(d)
    assert.equal(p.stops[0].ids.length * 10 + (p.stops[1]?.ids.length ?? 0), best)
    checkSum(p)
  }
})

test('expired times are not offered to a real party and exact arrivals respect origin buffers', () => {
  const input = catalogue()
  input.now = Date.parse('2026-12-19T19:01:00+05:00')
  assert.equal(plan(input)[0].stops[0].start, 1170)
  input.replies[0].origin = 'North'
  input.travel = { 'North:a': 103 }
  const [p] = plan(input)
  assert.equal(p.stops[0].start, 1183)
  assert.equal(p.shares.ayesha.transfers[0], 103)
  input.now = Date.parse('2026-12-19T22:01:00+05:00')
  assert.deepEqual(plan(input), [])
})

test('selected item reprices a fixed menu, stale prices remain estimates, and needs remain private', () => {
  const d = catalogue()
  d.branchId = 'a'
  d.venues[0].items.push({ name: 'Alternate', rupees: 1299.5 })
  d.itemIndex = 1
  const [p] = plan(d)
  assert.equal(p.total, 649750)
  assert.equal(p.stops[0].item, 'Alternate')
  d.itemIndex = 2
  assert.equal(plan(d)[0].total, null)
  d.itemIndex = 1
  d.now = Date.parse('2026-12-19')
  d.venues[0].checkedAt = '2026-12-04'
  assert.equal(plan(d)[0].lockable, true)
})

test('full feasible attendance outranks an attractive partial offer for 8 people', () => {
  const input = demo(date)
  input.expected = 8
  for (const id of ['f', 'g', 'h']) {
    input.replies.push({ ...input.replies[4], id, windows: [{ date, start: 1290, end: 1410 }] })
  }
  const options = plan(input)
  assert.ok(options.length)
  for (const p of options) {
    assert.equal(p.stops[0].ids.length, 8)
    assert.equal(p.stops.length, 1)
    checkSum(p)
  }
})

test('allocation stress across every supported group size with a remainder and mixed tax', () => {
  for (let n = 1; n <= 25; n++) {
    for (let spent = 0; spent < 100; spent += 7) {
      const cart = order(spent)
      cart.fees = { serviceBps: 750, taxBase: 'discounted', taxBps: 1500, fixed: 3 }
      for (let i = 1; i < n; i++) cart.people.push({ id: String(i), eligible: i * 101, excluded: 53 })
      const payment = checkout(cart, [deal(5500, 407, { fees: cart.fees })])
      assert.equal(payment.shares.reduce((a, b) => a + b, 0), payment.total)
      assert.equal(payment.fullShares.reduce((a, b) => a + b, 0), payment.full)
      for (const [i, charge] of payment.shares.entries()) {
        assert.ok(charge >= 0)
        assert.ok(payment.discounts[i] <= cart.people[i].eligible)
      }
    }
  }
})

test('quoted optional branch uses only the named venue with individual travel buffers', () => {
  const input = catalogue()
  input.branchId = 'a'
  input.quoteRupees = 1350
  input.optional = ['Gaming']
  input.venues.push({ ...input.venues[0], id: 'b', activity: 'Gaming', minutes: 30, hours: undefined })
  input.venues.push({ ...input.venues[0], id: 'c', activity: 'Gaming', minutes: 30, hours: [900, 1440] })
  input.additionalQuotes = [{ branchId: 'b', quoteRupees: 450, quoteHours: [1200, 1440] }]
  for (const r of input.replies) r.transferMinutes = 20
  const [chosen] = plan(input)
  assert.deepEqual(chosen.stops.map(s => s.venue.id), ['a', 'b'])
  assert.deepEqual(chosen.stops.map(s => s.source), ['group', 'group'])
  assert.equal(chosen.stops[1].start, 1250)
  assert.equal(chosen.shares.judge.total, 180000)
  assert.equal(chosen.total, 810000)
  assert.equal(chosen.lockable, true)
  checkSum(chosen)
  input.additionalQuotes[0].quoteHours = undefined
  const pending = plan(input).find(p => p.stops.length === 2)
  assert.equal(pending?.lockable, true)
  assert.equal(pending?.stops[1].venue.id, 'b')
})

test('a published subtotal beats a branch with no menu', () => {
  const input = catalogue()
  input.venues[0].chargesIncluded = false
  input.venues.push({ ...input.venues[0], id: 'z-listed' })
  input.venues[0].items = []
  const [best] = plan(input)
  assert.equal(best.stops[0].venue.id, 'z-listed')
  assert.equal(best.total, 975000)
  assert.equal(best.lockable, true)
})

test('one person gets dinner, gaming and dessert, or a reason for missing stops', () => {
  const input: Input = {
    now: Date.parse('2026-12-18T12:00:00Z'), dates: [date], expected: 1, start: 1140,
    anchor: 'Dinner', optional: ['Gaming', 'Dessert'], branchId: 'kababjees-do-darya',
    venues: listings as Venue[], replies: [{ id: 'a', name: 'Guest', budget: 2000,
      windows: [{ date, start: 1080, end: 1410 }],
      interests: { Dinner: 'yes', Gaming: 'yes', Dessert: 'yes' } }]
  }
  const [best] = plan(input)
  assert.deepEqual(best.stops.map(s => s.venue.activity), ['Dinner', 'Gaming', 'Dessert'])
  checkSum(best)
  assert.ok(best.stops.every(s => s.venue.area === 'DHA'))
  for (const [i,s] of best.stops.entries()) {
    if (!i) continue
    assert.ok(s.transfer && s.start >= best.stops[i-1].end + s.transfer)
  }
  input.replies[0].budget = 1550
  assert.ok(plan(input)[0].stops.every(s => s.venue.area === 'DHA'))
  input.replies[0].budget = 1189
  input.replies[0].max = 1189
  const [limited] = plan(input)
  assert.equal(limited.stops.length, 1)
  assert.equal(limited.warnings.filter(w => w.includes('spending limits')).length, 2)
  input.replies[0].max = undefined
  input.replies[0].windows[0].end = 1170
  assert.ok(plan(input)[0].warnings.some(w => w.includes('available hours')))
  input.replies[0].interests.Gaming = 'skip'
  assert.ok(plan(input)[0].warnings.some(w => w.includes('Nobody opted in')))
})
