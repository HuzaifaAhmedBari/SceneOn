import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkout } from '../core/money.ts'
import type { Venue } from '../core/types.ts'

type Line = { name: string; paisa: number }
type Branch = Omit<Venue, 'items'> & {
  items: { name: string; rupees: number; lines: Line[] }[]
  section?: string
  rates?: Line[]
  contact: string
  channel?: 'counter'
  limitedTime?: boolean
  inclusionProof?: string
}
type Deal = (typeof import('../data/offers.json'))[number]
type Check = (typeof import('../data/validation.json'))[number]

const parse = (path: string) => JSON.parse(readFileSync(path, 'utf8'))
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const live = { catalogue: parse('data/catalogue.json') as Branch[], offers: parse('data/offers.json') as Deal[] }
const args = process.argv.slice(2)
const [target, path, approval, reviewer] = args
assert(!args.length || (['catalogue','offers'].includes(target) && [2,4].includes(args.length)),
  'Usage: npm run audit:data -- catalogue|offers <candidate.json> [digest reviewer]')
const candidate = path ? parse(path) : undefined
if (path) assert(Array.isArray(candidate) && candidate.length, 'Expected a nonempty review batch')
const catalogue: Branch[] = target === 'catalogue' ? candidate : live.catalogue
const offers: Deal[] = target === 'offers' ? candidate : live.offers
const revision = hash({catalogue, offers})
const text = (s: unknown) => typeof s === 'string' && s.trim().length > 0 && !/[\u0000-\u001f]/u.test(s)
const money = (n: number) => Number.isSafeInteger(n) && n >= 0
const unique = (list: string[], message: string) => assert.equal(new Set(list).size, list.length, message)
const pkDate = new Date(Date.now()+18_000_000).toISOString().slice(0,10)
const stale: string[] = []

function common(rows: (Branch|Deal)[], days: number) {
  assert(Array.isArray(rows) && rows.length > 0)
  unique(rows.map(r => r.id), 'Duplicate record ID')
  for (const row of rows) {
    assert(/^[a-z][a-z0-9-]*$/.test(row.id) && !/^(demo|fixture|example)/i.test(row.id), row.id)
    const time = Date.parse(row.checkedAt)
    assert(Number.isFinite(time) && time <= Date.now() && row.checkedAt.endsWith('+05:00'), row.id)
    if (Date.now()-time > days*86400000) stale.push(row.id)
    for (const [key, value] of Object.entries(row)) {
      if (/url$/i.test(key)) {
        assert(typeof value === 'string')
        const url = new URL(value)
        assert(url.protocol === 'https:' && !url.username && !url.password && !url.search, row.id)
      }
    }
  }
}
function checkHours(window: number[]) {
  assert(Array.isArray(window) && window.length === 2 && window[0] !== window[1] && window[0] < 1440)
  for (const t of window) assert(Number.isInteger(t) && t >= 0 && t <= 1440)
}
function sum(lines: Line[]) {
  assert(Array.isArray(lines) && lines.length > 0)
  return lines.reduce((acc,line) => {
    assert(text(line.name) && money(line.paisa))
    return acc + line.paisa
  },0)
}
common(catalogue,14)
unique(catalogue.map(v => [v.name,v.address].join('|').toLowerCase()), 'Duplicate branch')
for (const v of catalogue) {
  assert([v.name,v.area,v.address,v.notes,v.contact,v.url].every(text) && v.address.endsWith(', Karachi'),v.id)
  assert(['Dinner','Gaming','Dessert','Coffee','Activity'].includes(v.activity),v.id)
  assert(Number.isInteger(v.minutes) && v.minutes > 0 && v.minutes <= 720,v.id)
  assert(typeof v.chargesIncluded === 'boolean' && Array.isArray(v.items) && v.items.length > 0,v.id)
  if (v.chargesIncluded) assert(v.items.length && !v.channel && !v.limitedTime && text(v.inclusionProof), v.id)
  if (v.items.length) assert(text(v.section),v.id)
  if (v.hours !== undefined) checkHours(v.hours)
  if (v.rates) sum(v.rates)
  for (const [day,hours] of Object.entries(v.exceptions ?? {})) {
    assert.equal(new Date(day).toISOString().slice(0,10),day)
    if (hours !== null) checkHours(hours)
  }
  unique(v.items.map(i=>i.name),v.id)
  for (const item of v.items) {
    assert(text(item.name) && typeof item.rupees === 'number' && money(Math.round(item.rupees*100)))
    assert.equal(sum(item.lines)/100,item.rupees,v.id+' · '+item.name)
  }
}
common(offers,7)
unique(offers.map(o=>[o.bank,o.product,...[...o.branches].sort()].join('|')), 'Duplicate card and branch set')
for (const o of offers) {
  assert([o.bank,o.product,o.issuerUrl,o.merchantUrl,o.merchantSection,o.issues,o.scope].every(text),o.id)
  assert.equal(new Date(o.through).toISOString().slice(0,10),o.through)
  if (o.through < pkDate) stale.push(o.id+' (expired)')
  assert(['potential','conflicting'].includes(o.status) && !('checked' in o),o.id)
  unique(o.branches,o.id)
  assert(o.branches.length && o.branches.every(id=>catalogue.some(v=>v.id===id)),o.id)
  assert(money(o.issuerCapPaisa) && money(o.merchantCapPaisa),o.id)
  assert([o.issuerBps,o.merchantBps].every(b=>b===null || (money(b)&&b>0&&b<=10000)),o.id)
  if (o.issuerCapPaisa!==o.merchantCapPaisa || (o.issuerBps!==null && o.issuerBps!==o.merchantBps))
    assert.equal(o.status,'conflicting',o.id)
}

const checks: Check[]=parse('data/validation.json')
unique(checks.map(c=>[c.branch,c.basket].join('|')),'Repeated validation pair')
assert(checks.length >= 10)
for(const c of checks) {
  const branch=catalogue.find(v=>v.id===c.branch)
  const item=branch?.items.find(i=>i.name===c.basket)
  assert(item && money(c.quantity) && c.quantity>0 && money(c.paisa),c.branch)
  assert.equal(sum(item.lines)*c.quantity,c.paisa,c.branch+' · '+c.basket)
}

// Reviewed numbers only. These artificial checkout conditions never enter real plans.
const limits: Record<string, [number,number]> = {
  'bahl-kababjees-signature':[80000,200000], 'bahl-kababjees-credit':[60000,150000],
  'bahl-kababjees-debit':[60000,150000], 'bahl-bbq-signature':[80000,200000],
  'bahl-bbq-debit':[60000,150000]
}
let scenarios=0
for(const offer of offers) {
  const [regular,cap]=limits[offer.id] ?? []
  assert(regular && cap,'Add independent offer checks for '+offer.id)
  const {bank, product}=offer
  const fees={taxBps:0,serviceBps:0,fixed:0,taxBase:'original' as const}
  const model={bank,product,id:offer.id,fees,from:'2026-12-17',through:offer.through,
    weekdays:[4],hours:[0,1440],branchId:offer.branches[0],channel:'test',min:0,
    saving:{bps:offer.issuerBps??offer.merchantBps},cap:offer.issuerCapPaisa}
  for (const [eligible,consent,checked,expected] of [
    [400000,true,true,regular],[1000000,true,true,cap],[1200000,true,true,cap],
    [400000,false,true,0],[400000,true,false,0]
  ] as const) {
    const result=checkout({date:'2026-12-17',start:1140,end:1230,channel:'test',branchId:model.branchId,
      fees,people:[{id:'sample',eligible,excluded:0,card:{bank,product,willing:consent}}]},[{...model,checked}])
    assert.equal(result.saved,expected,offer.id)
    scenarios++
  }
}
console.log('Data revision',revision)
console.log(catalogue.length,'venues,',new Set(catalogue.map(v=>v.address)).size,'addresses,',
  catalogue.filter(v=>v.items.length).length,'venues with listed baskets,',
  catalogue.flatMap(v=>v.items).length,'baskets,',catalogue.filter(v=>v.chargesIncluded).length,'complete for planning')
console.log(checks.length,'listed-price arithmetic checks passed. Actual-bill accuracy unmeasured.')
console.log(offers.length,'offer leads, 0 active.',scenarios,'simulated arithmetic and rejection checks passed.')
if (stale.length) console.warn('Review required:',stale.join(', '))
if (path) {
  const key=target as 'catalogue'|'offers'
  const old=live[key]
  const dest=resolve('data',target+'.json')
  assert(resolve(path)!==dest)
  const diff=(rows:(Branch|Deal)[], id:string)=>rows.find(r=>r.id===id)??null
  for(const id of new Set([...old,...candidate].map(v=>v.id))) {
    const before=diff(old,id), after=diff(candidate,id)
    if(hash(before)!==hash(after)) console.log(JSON.stringify({id,before,after},null,2))
  }
  assert(hash(old)!==hash(candidate),'Unchanged batch')
  if(!approval) console.log('Preview only. After review, append the displayed data revision and reviewer ID.')
  else {
    assert.equal(approval,revision,'Review the changed batch first')
    assert(/^[a-zA-Z0-9_-]{2,50}$/.test(reviewer),'Use a non-personal reviewer ID')
    assert(!stale.length,'Refresh review or remove expired records first')
    const archive=join('.tmp','catalogue-history')
    mkdirSync(archive,{recursive:true})
    const receipt=join(archive,hash(live)+'-'+revision+'.json')
    if(!existsSync(receipt)) writeFileSync(receipt,JSON.stringify({reviewer,revision,time:new Date(),previous:live}),{flag:'wx'})
    const stage=dest+'.'+revision+'.tmp'
    writeFileSync(stage,JSON.stringify(candidate,null,2)+'\n',{flag:'wx'})
    renameSync(stage,dest)
    console.log('Reviewed import staged on disk. Verify and commit before publishing.')
  }
}

