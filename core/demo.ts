import type { Input, Venue, Reply } from './types.ts'
import type { Offer } from './money.ts'

export const exampleOffer: Offer = {
  id: 'example:cap', bank: 'Example Bank', product: 'Demo Gold', branchId: 'example:saffron',
  channel: 'dine-in', from: '2000-01-01', through: '2099-12-31', weekdays: [6],
  hours: [0, 1440], min: 0, cap: 250000, saving: { bps: 3000 }, checked: true,
  fees: { taxBps: 0, taxBase: 'original', serviceBps: 0, fixed: 0 }
}

export function demo(date: string): Input {
  const venue = (id: string, name: string, area: string, activity: Venue['activity'],
    minutes: number, item: string, rupees: number): Venue => ({
    id, name, area, activity, minutes, items: [{ name: item, rupees }],
    address: `Fictional venue · ${area}`, url: '', hours: [960, 1440], chargesIncluded: true,
    checkedAt: '', notes: 'Example price includes all mandatory charges.'
  })
  const person = (name: string, budget: number, gaming: boolean): Reply => ({
    id: name.toLowerCase(), name, budget, windows: [{ date, start: 1080, end: 1410 }],
    interests: { Dinner: 'yes', Gaming: gaming ? 'yes' : 'skip' }
  })
  return {
    simulation: true, dates: [date], expected: 5, anchor: 'Dinner', optional: ['Gaming'],
    travel: { 'example:saffron:example:pier': 30 },
    venues: [
      venue('example:saffron', 'Saffron Club', 'Clifton', 'Dinner', 90, 'Set dinner with drink', 1950),
      venue('example:pier', 'Pixel Pier', 'DHA', 'Gaming', 60, 'One hour of gaming', 600)
    ],
    replies: [
      person('Ayesha', 1500, false), person('Bilal', 1600, false),
      { ...person('Hira', 2600, true), card: { bank: exampleOffer.bank,
        product: exampleOffer.product, willing: true } },
      person('Omar', 2700, true), person('Judge', 2600, true)
    ]
  }
}
