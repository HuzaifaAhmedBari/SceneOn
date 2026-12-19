import { approachMinutes, driveMinutes } from './travel.ts'
import { defaultItemIndex } from './venues.ts'
import offers from '../data/offers.json' with {type:'json'}
import type {Offer} from './money.ts'
import { exampleOffer } from './demo.ts'
import { checkout } from './money.ts'
import type { Activity, Input, Plan, Reply, Share, Stop, Venue } from './types.ts'

const after = (start: number, end: number) => end < start ? end + 1440 : end
const add = (a: number | null, b: number | null) => a === null || b === null ? null : a + b
const day = 86400000
const nextDate = (date: string, diff: number) =>
  new Date(Date.parse(date) + diff * day).toISOString().slice(0, 10)
const fresh = (venue: Venue, now = Date.now()) => {
  const age = now - Date.parse(venue.checkedAt)
  return age >= 0 && age <= 14 * day
}
const interest = (input: Input, r: Reply, activity: Activity) =>
  r.interests[activity] ?? (activity === input.anchor ? 'yes' : 'skip')
const quote = (input: Input, v: Venue) => input.simulation ? undefined :
  v.activity === input.anchor ? (v.id === input.branchId ? input : undefined) :
    input.additionalQuotes?.find(q => q.branchId === v.id)
const transfer = (input: Input, from: string, to: string) => {
  if (from === to) return 0
  return input.travel?.[from + ':' + to] ?? null
}

function hours(input: Input, v: Venue, date: string) {
  if (v.exceptions && Object.hasOwn(v.exceptions, date)) return v.exceptions[date]
  const supplied = quote(input, v)?.quoteHours
  if (supplied) return supplied
  if (input.simulation || fresh(v, input.now)) return v.hours
}

/** Resolve the business day, including spill into the following calendar day. */
function open(input: Input, v: Venue, date: string, start: number, end: number) {
  const d = Math.floor(start / 1440)
  const at = nextDate(date, d)
  const regular = hours(input, v, at)
  if (regular === null || (end > (d + 1) * 1440 && hours(input, v, nextDate(at, 1)) === null)) return false
  if (regular === undefined) return null
  for (const offset of [d, d - 1]) {
    const h = hours(input, v, nextDate(date, offset))
    if (h && h.length === 2 && h[0] + offset * 1440 <= start &&
        after(h[0], h[1]) + offset * 1440 >= end) return true
  }
  return false
}

function available(r: Reply, date: string, start: number, end: number) {
  return r.windows.some(w => {
    if (w.date !== date || w.start > start || after(w.start, w.end) < end) return false
    if (r.homeBy === undefined) return true
    const deadline = r.homeBy < 720 && w.start >= 720 ? r.homeBy + 1440 : r.homeBy
    return end + (r.homeMinutes ?? 0) <= deadline
  })
}

function basket(input: Input, v: Venue) {
  const supplied = quote(input, v)?.quoteRupees
  if (supplied !== undefined) {
    return { source: 'group' as const, item: 'Group quote · all charges included',
      cost: Math.round(supplied * 100) }
  }
  const selected = input.choiceItems?.[v.activity] ?? (input.branchId === v.id ? input.itemIndex : undefined)
  const item = v.items.length ? v.items[selected ?? defaultItemIndex(v.items)] : undefined
  if (!item) {
    return { source: 'unknown' as const, item: 'Price not listed', cost: null }
  }
  return { source: input.simulation ? 'example' as const : 'catalogue' as const,
    item: item.name, cost: Math.round(item.rupees * 100) }
}

type Leg = { person: Reply; ready: number; minutes: number | null; approach: number }
function legs(input: Input, venue: Venue, previous: Stop[]): Leg[] {
  const out: Leg[] = []
  for (const person of input.replies) {
    if (interest(input, person, venue.activity) === 'skip') continue
    const last = previous.findLast(s => s.ids.includes(person.id))
    const route = last ? transfer(input, last.venue.id, venue.id) : null
    const minutes = last ? route === null ? person.transferMinutes ?? null : Math.max(route, person.transferMinutes ?? 0) :
      person.origin ? transfer(input, person.origin, venue.id) ?? approachMinutes(person.origin, venue) : 0
    // Reserve 30 minutes for an unverified connection. Never use it as a route estimate.
    out.push({ person, minutes, approach: last ? 0 : (minutes ?? 30),
      ready: last ? last.end + (minutes ?? 30) : 0 })
  }
  return out
}

function starts(input: Input, date: string, v: Venue, candidates: Leg[], previous: Stop[]) {
  const last = previous.at(-1)
  const earliest = last ? last.end + (transfer(input,last.venue.id,v.id) ?? 0) : 0
  const first = hours(input, v, date)?.[0]
  const times = new Set<number>([earliest, first ?? earliest])
  if (!previous.length) times.add(input.start ?? 1140)
  for (const { person, ready, approach } of candidates) {
    for (const w of person.windows) {
      if (w.date !== date) continue
      const from = Math.max(earliest, w.start + approach, ready)
      const until = after(w.start, w.end) - v.minutes
      times.add(from)
      if (!previous.length) {
        times.add(until)
        for (let t = Math.ceil(from / 30) * 30; t <= until; t += 30) times.add(t)
      }
    }
  }
  const midnight = Date.parse(date) - 5 * 3600000
  return [...times].filter(t => t >= earliest && t < 2880 &&
    (input.simulation || midnight + t * 60000 >= (input.now ?? Date.now()))).sort((a, b) => a - b)
}

function score(input: Input, stops: Stop[], shares: Record<string, Share>) {
  let requested = 0
  let served = 0
  let fit = 0
  const travel: number[] = []
  let participants = 0
  for (const person of input.replies) {
    for (const activity of [input.anchor, ...input.optional]) {
      const intent = interest(input, person, activity)
      const weight = intent === 'yes' ? 1 : intent === 'maybe' ? 0.5 : 0
      requested += weight
      if (stops.some(s => s.venue.activity === activity && s.ids.includes(person.id))) served += weight
    }
    const share = shares[person.id]
    if (!share) continue
    participants++
    if (share.total !== null) {
      const limit = person.budget * 100
      fit += share.total <= limit ? 1 : 0.5 * limit / share.total
    }
    const minutes = share.transfers.reduce<number>((n, t) => n + (t ?? 120), 0)
    if (minutes) travel.push(minutes)
  }
  if (!travel.length) travel.push(0)
  travel.sort((a, b) => a - b)
  const n = travel.length
  const median = (travel[Math.floor((n - 1) / 2)] + travel[Math.floor(n / 2)]) / 2
  const transit = Math.max(0, 1 - (median + travel[n - 1]) / 480)
  const reliability = stops.reduce((total, s) => {
    const listed = s.venue.items.length > 0 && fresh(s.venue, input.now)
    return total + (s.total !== null ? 0.7 : listed ? 0.35 : 0) + (s.hoursKnown ? 0.3 : 0)
  }, 0) / stops.length
  return 30 * stops[0].ids.length / input.expected + 25 * fit / participants +
    20 * served / Math.max(0.5, requested) + 15 * transit + 10 * reliability
}

const fees = { taxBps: 0, taxBase: 'original' as const, serviceBps: 0, fixed: 0 }
// Apply only a matching, unexpired, user-confirmed card estimate, once per dinner.
function dinnerOffers(v: Venue, group: Leg[], date: string, now: number): Offer[] {
 if(v.activity!=='Dinner') return []
 return offers.flatMap(o=>{
  if(!o.issuerBps || o.status!=='potential' || o.issuerBps!==o.merchantBps ||
    o.issuerCapPaisa!==o.merchantCapPaisa || !o.branches.includes(v.id) || date>o.through ||
    Date.parse(o.checkedAt)>now || Date.parse(o.through)+day<=now+18000000 ||
    !group.some(({person:{card:c}})=>c?.willing&&c.confirmed&&c.bank===o.bank&&c.product===o.product)) return []
  return [{id:o.id,bank:o.bank,product:o.product,branchId:v.id,channel:'dine-in',from:o.checkedAt.slice(0,10),through:o.through,weekdays:[0,1,2,3,4,5,6],hours:[0,1440],min:0,cap:o.issuerCapPaisa,saving:{bps:o.issuerBps},checked:true,fees}]
 })
}
function evaluate(input: Input, date: string, base: Plan | undefined, venue: Venue, order: ReturnType<typeof basket>,
  start: number, group: Leg[], hoursKnown: boolean): Plan {
  const prior = base?.stops ?? []
  const end = start + venue.minutes
  const { cost, source, item } = order
  const bill = cost === null ? null : checkout({
    date, start, end, branchId: venue.id, channel: 'dine-in', fees,
    people: group.map(({ person }) => ({
      id: person.id, eligible: cost, excluded: 0, card: input.simulation || person.card?.confirmed ? person.card : undefined
    }))
  }, input.simulation ? (input.disableOffer?[]:[exampleOffer]) : source==="catalogue" && !input.disableOffer ? dinnerOffers(venue,group,date,input.now??Date.now()) : [])
  const ids = group.map(l => l.person.id)
  const stop: Stop = {
    venue, start, end, ids, item, source, hoursKnown,
    transfer: base ? transfer(input, prior[prior.length - 1].venue.id, venue.id) : 0,
    total: bill?.total ?? null, full: bill?.full ?? null, saved: bill?.saved ?? 0
  }
  const stops = [...prior, stop]
  const shares: Record<string, Share> = Object.create(null)
  let constrained = false
  let maybe = false
  let unknownTransfer = false
  for (const person of input.replies) {
    const i = ids.indexOf(person.id)
    const old = base?.shares[person.id]
    if (i < 0 && !old) continue
    const portion = i < 0 ? 0 : bill?.shares[i] ?? null
    const total = add(old ? old.total : 0, portion)
    const full = add(old ? old.full : 0, i < 0 ? 0 : bill?.fullShares[i] ?? null)
    const tentative = !!old?.tentative || (i >= 0 && interest(input, person, venue.activity) === 'maybe')
    const transfers = [...(old?.transfers ?? prior.map(() => 0)), i < 0 ? 0 : group[i].minutes]
    shares[person.id] = {
      total, full, high: full, transfers, tentative,
      byStop: [...(old?.byStop ?? prior.map(() => 0)), portion],
      over: total !== null && total > person.budget * 100,
      advance: person.id === bill?.payer ? bill.total : old?.advance
    }
    if (person.needs?.trim()) constrained = true
    if (tentative) maybe = true
    if (transfers.includes(null)) unknownTransfer = true
  }
  const total = add(base ? base.total : 0, stop.total)
  const full = add(base ? base.full : 0, stop.full)
  const warnings: string[] = []
  if (total === null) warnings.push('No menu price for this stop. You can still agree on the outing.')
  if (stops.some(s => !s.hoursKnown)) warnings.push('Check opening hours with the venue.')
  if (unknownTransfer) warnings.push('Allow 30 minutes for unverified travel. Check the route before leaving.')
  if (constrained) warnings.push('Private requirements still need confirmation.')
  const lockable = !constrained
  if (maybe) warnings.push('Tentative stops need confirmation at approval.')
  const why = `${stops.map(s => s.ids.length + ' of ' + input.expected + ' for ' +
    s.venue.activity.toLowerCase()).join(', ')}.`
  if (stops[0].ids.length < input.expected) warnings.push('Some friends are missing. Check replies or try another time.')
  return {
    date, stops, shares, full, total, saved: (base?.saved ?? 0) + stop.saved,
    complete: total !== null, payer: base?.payer ?? bill?.payer,
    lockable, warnings, why,
    score: score(input, stops, shares)
  }
}

function* subsets(legs: Leg[], exhaustive: boolean) {
  if (legs.length === 0) return
  yield legs
  if (exhaustive) {
    const max = 2 ** legs.length - 1
    for (let mask = max - 1; mask > 0; mask--) yield legs.filter((_, i) => mask & (1 << i))
  } else {
    // Keep the full group, the definite attendees, and single omissions in the beam.
    const definite = legs.filter(l => !l.person.needs && l.minutes !== null)
    if (definite.length && definite.length !== legs.length) yield definite
    if (legs.length > 1 && legs.length <= 8) for (const leg of legs) yield legs.filter(l => l !== leg)
  }
}

// In the final optional round, only the number of served requests can improve
// when every candidate has the same new trip, no prior trips, and no new cost
// penalty. Any non-empty proper subset then has a strictly lower score.
function fullDominates(base: Plan, group: Leg[], cost: number | null) {
  if (Object.values(base.shares).some(s => s.transfers.some(t => t !== 0))) return false
  return group.every(({person, minutes}) => {
    const prior = base.shares[person.id]
    if (!prior || minutes !== group[0].minutes) return false
    if (prior.total === null) return true
    return cost !== null && prior.total + cost <= person.budget * 100
  })
}

function expand(input: Input, date: string, activity: Activity, base?: Plan, checks?: Set<string>) {
  const out: Plan[] = []
  const previous = base?.stops ?? []
  const chosen = input.choices?.[activity] ?? (base ? input.venues.find(v => v.activity === activity && quote(input,v))?.id : input.branchId)
  for (const venue of input.venues) {
    if (venue.activity !== activity || (chosen && venue.id !== chosen)) continue
    checks?.add("venue")
    const candidates = legs(input, venue, previous)
    if (candidates.length) checks?.add("interest")
    const order = basket(input, venue)
    const { cost } = order
    const seen = new Set<string>()
    for (const start of starts(input, date, venue, candidates, previous)) {
      const end = start + venue.minutes
      const ready = candidates.filter(l => start >= l.ready &&
        available(l.person, date, start - l.approach, end))
      if (!ready.length) continue
      checks?.add("time")
      const status = open(input, venue, date, start, end)
      if (status === false) continue
      checks?.add("open")
      const included = ready.filter(({ person }) => {
        if (person.max === undefined) return true
        const known = base?.shares[person.id]?.byStop.reduce<number>((a, b) => a + (b ?? 0), 0) ?? 0
        const risk = base?.shares[person.id]?.high ?? known
        return risk + (cost ?? 0) <= person.max * 100
      })
      // A hard ceiling rules out this anchor for the whole group, never just the cheapest-to-drop person.
      if (!included.length || (!base && included.length !== ready.length)) continue
      if (!base) {
        out.push(evaluate(input, date, base, venue, order, start, included, status === true))
        continue
      }
      const key = JSON.stringify([status, included.map(l => l.person.id)])
      if (seen.has(key)) continue
      seen.add(key)
      if (activity === input.optional.at(-1) && fullDominates(base, included, cost)) {
        out.push(evaluate(input, date, base, venue, order, start, included, status === true))
        continue
      }
      for (const group of subsets(included, input.replies.length <= 5)) {
        out.push(evaluate(input, date, base, venue, order, start, group, status === true))
      }
    }
  }
  return out
}

function rank(preferred: number) {
  const attendance = (p: Plan) => p.stops.reduce((sum, stop) => sum + stop.ids.length, 0)
  const local = (p: Plan) => p.stops.filter(s => s.venue.area === p.stops[0].venue.area).length
  const transit = (p: Plan) => p.stops.reduce((n,s) => n + (s.transfer ?? 30),0)
  const over = (p: Plan) => Object.values(p.shares).filter(s=>s.over).length
  // A flexible target should never send someone across town to save a few rupees.
  // Strict ceilings have already ruled out unaffordable stops in expand().
  const journey = (p: Plan) => transit(p) + 10 * over(p) / Math.max(1,Object.keys(p.shares).length)
  const deviation = (p: Plan) => Math.abs(p.stops[0].start - preferred)
  return (a: Plan, b: Plan) => b.stops[0].ids.length - a.stops[0].ids.length ||
    b.stops.length - a.stops.length || attendance(b) - attendance(a) ||
    Number(b.lockable) - Number(a.lockable) || Number(b.complete) - Number(a.complete) ||
    journey(a) - journey(b) || local(b) - local(a) ||
    b.score - a.score || deviation(a) - deviation(b) ||
    (a.total ?? Infinity) - (b.total ?? Infinity) ||
    a.date.localeCompare(b.date) || a.stops[0].start - b.stops[0].start ||
    a.stops[0].venue.id.localeCompare(b.stops[0].venue.id)
}

function distinct(p: Plan, best: Plan) {
  if (p.date !== best.date || Math.abs(p.stops[0].start - best.stops[0].start) >= 60) return true
  if (p.stops.length !== best.stops.length ||
      p.stops.some((s, i) => s.venue.activity !== best.stops[i].venue.activity)) return true
  return p.total !== null && best.total !== null && p.total < best.total && p.total <= best.total * 0.9 &&
    p.stops.every((s, i) => s.ids.length === best.stops[i].ids.length &&
      s.ids.every(id => best.stops[i].ids.includes(id)))
}

/** Pure search against the server's snapshot. Keep the returned allocations private. */
export function plan(snapshot: Input): Plan[] {
  if (!snapshot.replies.length || snapshot.replies.length > 25) return []
  const input = {
    ...snapshot, now: snapshot.now ?? Date.now(),
    venues: snapshot.venues.filter(v => v.id.startsWith('example:') === !!snapshot.simulation),
    optional: [...new Set(snapshot.optional)].filter(a => a !== snapshot.anchor)
  }
  const travel = {...input.travel}
  if (!input.simulation) {
    const active = input.venues.filter(v => v.activity === input.anchor || input.optional.includes(v.activity))
    for (const v of active) for (const other of active) {
      if (v.activity === other.activity) continue
      const minutes = driveMinutes(v,other)
      if (minutes !== null) travel[v.id + ':' + other.id] ??= minutes
    }
  }
  input.travel = travel
  const compare = rank(input.start ?? 1140)
  const search = (input: Input) => {
    const all: Plan[] = []
    for (const date of input.dates) {
      let options = expand(input, date, input.anchor).sort(compare)
      for (const activity of input.optional) {
        if (!options.length) break
        const beam = input.replies.length <= 5 && input.optional.length === 1 ? 64 : 16
        const branches: Plan[] = []
        // Avoid spending the whole beam on time shifts at the same address.
        const routes = new Set<string>()
        for (const option of options) {
          const key = option.stops.map(s=>s.venue.id).join(':')
          if (routes.has(key)) continue
          routes.add(key)
          branches.push(option)
          if (branches.length >= beam) break
        }
        for (const option of options) {
          if (branches.length >= beam) break
          if (!branches.includes(option)) branches.push(option)
        }
        // Keep an early start for each activity sequence, even if it still needs a quoted price.
        for (const length of new Set(options.map(p => p.stops.length))) {
          const earliest = options.filter(p => p.stops.length === length)
            .sort((a,b) => a.stops[length-1].end - b.stops[length-1].end)[0]
          if (!branches.includes(earliest)) branches.push(earliest)
        }
        const expanded = branches.flatMap(p => expand(input, date, activity, p))
        options = [...options.slice(0, 64), ...expanded.sort(compare).slice(0, 64)].sort(compare)
      }
      all.push(...options)
    }
    return all.sort(compare)
  }
  const all = search(input)
  if (!all.length) return []
  // Preserve the chosen order unless reversing the extras fits more of the outing.
  if (input.optional.length === 2 && all[0].stops.length < 3) {
    const other = search({...input, optional: [...input.optional].reverse()})
    if (other[0]?.stops.length > all[0].stops.length) {
      all.push(...other)
      all.sort(compare)
    }
  }
  const best = all[0]
  for (const activity of input.optional) {
    if (best.stops.some(s => s.venue.activity === activity)) continue
    const checks = new Set<string>()
    const possible = expand(input, best.date, activity, best, checks)
    const reason = !checks.has('venue') ? 'No matching venue. Try a different area.'
      : !checks.has('interest') ? 'Nobody opted in. Check the activity choices.'
      : !checks.has('time') ? 'The stop and travel time don’t fit the available hours. Try starting earlier or staying later.'
      : !checks.has('open') ? 'No matching venue is open for the full stop. Try a different time.'
      : !possible.length ? 'No available option fits the spending limits. Try a lower-priced order.'
      : 'Try changing the order or start time.'
    best.warnings.push(activity + ' left out · ' + reason)
  }
  const selected: Plan[] = [best]
  const sameAttendance = all.filter(p => p.stops[0].ids.length === best.stops[0].ids.length)
  // Show a change of itinerary before filling every slot with near-identical time shifts.
  const variation = sameAttendance.find(p => p.stops.length !== best.stops.length)
  if (variation) selected.push(variation)
  const longest = sameAttendance.reduce((a,b) => a.stops.length >= b.stops.length ? a : b)
  if (selected.every(p => longest.stops.length > p.stops.length)) selected.push(longest)
  for (const candidate of sameAttendance) {
    if (selected.length === 3) break
    if (selected.every(p => distinct(candidate, p))) selected.push(candidate)
  }
  return selected
}
