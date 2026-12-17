/** Exact checkout arithmetic. Rupees never cross this boundary. */
function integer(n: number, label = 'amount') {
  if (!Number.isSafeInteger(n) || n < 0) throw RangeError(`Invalid ${label}`)
  return n
}

export function rate(base: number, bps: number) {
  if (integer(bps, 'basis points') > 10000) throw RangeError('Rate exceeds 100%')
  return Number((BigInt(integer(base)) * BigInt(bps) + 5000n) / 10000n)
}

const sum = (values: number[]) => integer(values.reduce((a, b) => a + integer(b), 0))

/** Largest fractional remainder, stable input order for exact ties. */
export function allocate(amount: number, weights: number[]) {
  const target = BigInt(integer(amount))
  const whole = BigInt(sum(weights))
  if (!target) return weights.map(() => 0)
  if (!whole) throw RangeError('Positive allocation requires a recipient')
  const parts = weights.map(w => target * BigInt(w))
  const shares = parts.map(p => Number(p / whole))
  const extras = amount - sum(shares)
  const ranked = parts.map((p, i) => ({ i, r: p % whole }))
    .sort((a, b) => Number(b.r - a.r) || a.i - b.i)
  for (const { i } of ranked.slice(0, extras)) shares[i] += 1
  return shares
}

export function session(players: number, minutes: number, tariff: {
  perBlock: number; blockMinutes: number; capacity: number; admission: number; equipment: number
}) {
  const { capacity, blockMinutes, admission, equipment, perBlock } = tariff
  if (!integer(capacity) || !integer(blockMinutes) || !integer(minutes)) {
    throw RangeError('Session duration and capacity must be positive')
  }
  const units = Math.ceil(integer(players) / capacity)
  const blocks = Math.ceil(minutes / blockMinutes)
  const shared = integer(units * blocks * integer(perBlock))
  const total = integer(shared + players * sum([admission, equipment]))
  return { units, blocks, total, shares: allocate(total, Array(players).fill(1)) }
}

type Fees = {
  taxBps: number
  taxBase: 'original' | 'discounted'
  serviceBps: number
  fixed: number
}
export type Offer = {
  id: string
  bank: string
  product: string
  branchId: string
  channel: string
  from: string
  through: string
  weekdays: number[] // Sunday = 0
  hours: number[]
  min: number
  cap?: number | null // null = explicitly uncapped, omitted = unknown
  remaining?: number
  partyMax?: number
  saving: { bps: number } | { fixed: number }
  checked: boolean // includes limits, exclusions, POS and merchant checks
  fees: Fees
}
export type Order = {
  date: string
  start: number
  end: number
  branchId: string
  channel: string
  fees: Fees
  people: {
    id: string
    eligible: number
    excluded: number
    card?: { bank: string; product: string; willing: boolean }
  }[]
}

function eligibility(order: Order, offer: Offer, eligible: number) {
  if (offer.branchId !== order.branchId || offer.channel !== order.channel ||
    !offer.checked || offer.cap === undefined || eligible < integer(offer.min) ||
    (offer.partyMax !== undefined && order.people.length > offer.partyMax)) return
  if (order.start < 0 || order.end <= order.start || offer.hours.length !== 2 ||
    !offer.hours.every(h => Number.isInteger(h) && h >= 0 && h <= 1440)) return
  const midnight = (date: string) => Date.parse(`${date}T00:00:00Z`) / 60000
  const day = midnight(order.date)
  if (!(day + order.start >= midnight(offer.from) &&
    day + order.end <= midnight(offer.through) + 1440)) return
  const [open, close] = offer.hours
  const businessDay = Math.floor(order.start / 1440) - Number(order.start % 1440 < open && close < open)
  if (order.start < businessDay * 1440 + open ||
    order.end > businessDay * 1440 + close + (close < open ? 1440 : 0) ||
    !offer.weekdays.includes(new Date((day + businessDay * 1440) * 60000).getUTCDay())) return
  const payer = order.people.find(p => p.card?.willing &&
    p.card.bank === offer.bank && p.card.product === offer.product)
  if (!payer) return
  const raw = 'bps' in offer.saving ? rate(eligible, offer.saving.bps) : integer(offer.saving.fixed)
  const discount = Math.min(raw, eligible, integer(offer.cap ?? eligible), integer(offer.remaining ?? eligible))
  if (discount) return { raw, discount, payer: payer.id }
}

/** Compare each non-stacking offer to the same no-offer basket after method-specific fees. */
export function checkout(order: Order, offers: Offer[]) {
  const eligible = order.people.map(p => integer(p.eligible))
  const base = order.people.map(p => sum([p.eligible, p.excluded]))
  const qualifying = sum(eligible)
  const original = sum(base)
  function calculate(fees: Fees, discount = 0) {
    const discounts = allocate(discount, eligible)
    const net = base.map((b, i) => b - discounts[i])
    const taxWeights = fees.taxBase === 'original' ? base : net
    const tax = rate(sum(taxWeights), fees.taxBps)
    const service = rate(original, fees.serviceBps)
    const taxes = allocate(tax, taxWeights)
    const services = allocate(service, base)
    const fixed = allocate(fees.fixed, base.map(() => 1))
    const shares = net.map((n, i) => sum([n, taxes[i], services[i], fixed[i]]))
    const total = sum(shares)
    if (total !== original - discount + tax + service + fees.fixed) throw Error('Unbalanced allocation')
    return { total, shares, tax, service, discounts, discount }
  }
  const baseline = calculate(order.fees)
  let best = baseline
  let payer: string | undefined
  let offerId: string | undefined
  let raw = 0
  for (const offer of offers) {
    const match = eligibility(order, offer, qualifying)
    if (!match) continue
    const candidate = calculate(offer.fees, match.discount)
    if (candidate.total < best.total) {
      best = candidate
      payer = match.payer
      raw = match.raw
      offerId = offer.id
    }
  }
  return { ...best, qualifying, raw, payer, offerId, saved: baseline.total - best.total,
    full: baseline.total, fullShares: baseline.shares }
}
