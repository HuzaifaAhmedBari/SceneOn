import { randomUUID } from 'node:crypto'
import { requireTrue } from './media-common.mjs'

export const stories = {
  opening: {
    slot: 1,
    duration: 25, view: { width: 480, height: 744 },
    captions: [
      [0, 'The problem', 'Picking dinner can take\nlonger than dinner itself.'],
      [4, 'One organizer', 'Start with a date and\nhow many friends can join.'],
      [10, 'The first build', 'One dinner plan.\nOne link for everyone.'],
      [15, 'Invite', 'Copy the invite to send it\nback to the group chat.'],
      [20, 'Next test', 'Can a friend reply quickly\nand keep their budget private?'],
    ],
    steps: [[3.5, 'create'], [7.5, '@create-submit'], [12, 'create-submit'], [15, '@copy-invite'], [17.5, 'copy-invite']],
  },
  sync: {
    slot: 1, duration: 25, view: { width: 480, height: 744 },
    captions: [
      [0, 'Organizer', 'How can a friend reply\nwithout posting a budget?'],
      [4, 'Organizer', 'Create dinner for five\nand copy the invite.'],
      [9, 'Second browser', 'Open that link and choose\na nickname.'],
      [14, 'Second browser', 'Save a private reply.'],
      [18, 'Back with the host', 'The reply count updates.\nThe friend’s budget stays private.'],
      [22, 'Next test', 'Which offers change\nwhat we’d actually pay?'],
    ],
    steps: [[1.5, 'create'], [3, '@create-submit'], [4.5, 'create-submit'], [6.2, 'copy-invite'], [18.5, '@count']],
  },
  costs: {
    slot: 2, simulated: true, duration: 25, view: { width: 480, height: 744 },
    captions: [
      [0, 'The problem', 'How much does a 30% offer\nactually save us?'],
      [5, 'The cap', 'On Rs 9,750 of dinners,\nthe card saves up to Rs 2,500.'],
      [10, 'Full price', 'Without it, my share\njumps to Rs 2,550.'],
      [14, 'With the offer', 'With the card I save Rs 500.\nThat leaves Rs 2,050.'],
      [19, 'My choice', 'Skip gaming and I owe\njust Rs 1,450 for dinner.'],
    ],
    steps: [[1.4, 'demo'], [3, '@save'], [4.5, 'save', 2050], [5.7, 'breakdown'], [9.8, 'offer', 2550], [12, '@offer'], [14, 'offer', 2050], [17, '@gaming'], [19.4, 'gaming', 1450]],
  },
  decision: {
    slot: 3, simulated: true, duration: 25, view: { width: 480, height: 744 },
    captions: [
      [0, 'The problem', 'How do five friends agree\nwithout a long group chat?'],
      [4, 'One link', 'Choose a time and a budget.\nMy reply stays private.'],
      [9, 'My estimate', 'Dinner and gaming\ncome to Rs 2,050 for me.'],
      [14, 'Everyone included', 'Dinner fits all five.\nOnly three of us play.'],
      [19, 'Decision', 'Approve and copy the plan\nback to the chat.'],
    ],
    steps: [[2.5, 'demo'], [5, '@save'], [7.8, 'save', 2050], [13, 'why'], [16, '@approve'], [18.8, 'approve'], [21.8, 'copy-plan']],
  },
  demo: {
    simulated: true,
    duration: 57, view: { width: 1440, height: 708 },
    captions: [
      [0, 'The problem', 'Five friends. Who wants to share their budget in a group chat?'],
      [4, 'One link', 'Four friends have replied. I’m the fifth.'],
      [9, 'Private reply', 'Saturday works for me. Dinner and gaming, please.'],
      [14, 'My estimate', 'My share is Rs 2,050, including Rs 600 for gaming.'],
      [19, 'Full price', 'Without the card, I’d pay Rs 2,550.'],
      [24, 'The cap', '30% of Rs 9,750 is Rs 2,925. The card caps it at Rs 2,500.'],
      [29, 'The split', 'That saves Rs 500 each. Dinner comes to Rs 1,450.'],
      [33, 'My choice', 'I can skip gaming and pay just my dinner share.'],
      [38, 'Back in', 'Count me in again. Now three of us can play.'],
      [42, 'Why it fits', 'All five friends can make dinner together.'],
      [46, 'The route', 'I can see where we’re going before I commit.'],
      [51, 'Decision', 'Approve the plan and copy it back to the group chat.'],
    ],
    steps: [
      [3, 'demo'], [6.5, '@budget'], [9, '@save'], [11.5, 'save', 2050], [16, '@offer'],
      [18.7, 'offer', 2550], [22, '@offer'], [23.8, 'offer', 2050],
      [25, 'breakdown'], [30, '@gaming'], [32.8, 'gaming', 1450], [36, '@gaming'], [37.8, 'gaming', 2050],
      [41.5, 'why'], [45.6, 'route'], [49.2, '@approve'], [51, 'approve'], [54.2, 'copy-plan'],
    ],
  },
}

// Keep test groups out of real pilots. Only dispose groups created in this
// isolated recording session, with a version check and the owner's cookie.
export function monitor(page, origin) {
  let createdId
  page.on('response', async response => {
    if (!response.ok() || response.url() !== new URL('/api', origin).href) return
    const request = response.request()
    if (request.method() !== 'POST' || !['create', 'demo'].includes(request.postDataJSON().action)) return
    const state = await response.json().catch(() => null)
    if (state?.owner) createdId = state.id
  })
  const call = async (action, rev) => {
    requireTrue(createdId, 'No newly created test group in this session')
    const res = await page.request.post(new URL('/api', origin).href, {
      headers: { 'x-groupsync': '1', 'content-type': 'application/json' },
      data: { action, id: createdId, rev, value: null, key: randomUUID().replaceAll('-', '') },
    })
    requireTrue(res.ok(), 'Could not verify this test group')
    return res.json()
  }
  return {
    async check(price) {
      const state = await call('read')
      const plan = state.plans[state.chosen]
      const gaming = price === 1450 ? 2 : 3
      const savings = price === 2550 ? 0 : 250000
      requireTrue(state.demo && plan?.mine?.total === price * 100 && plan.saved === savings &&
        plan.stops[0].count === 5 && plan.stops[0].full === 975000 &&
        plan.stops[1].count === gaming && plan.stops[1].full === gaming * 60000, 'Demo numbers changed. Revisit the script.')
    },
    async dispose() {
      if (!createdId) return
      const state = await call('read')
      requireTrue(state.owner && state.id === createdId, 'Unexpected group identity')
      requireTrue((await call('leave', state.rev)).left, 'Capture cleanup failed')
    },
  }
}

// Only the pointer and sensitive-field masking are injected. No network interception,
// clock changes, simulated user data or UI replacements are part of capture.
export async function prepare(page) {
  page.setDefaultTimeout(7000)
  await page.addInitScript(() => {
    const marker = document.createElement('style')
    marker.textContent = [
      '[data-private], [data-testid="invite-url"], [data-testid="qr-code"], a[href*="invite="], input[readonly], input[type=url], textarea[readonly] { color: transparent !important; text-shadow: none !important; background: #261832 !important; filter: blur(12px) !important; }',
      '@keyframes mediaTap { from{opacity:1;transform:scale(.2)} to{opacity:0;transform:scale(1.5)} }',
    ].join('\n')
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return
      observer.disconnect()
      document.documentElement.append(marker)
    })
    observer.observe(document, { childList: true })
    document.addEventListener('pointerdown', e => {
      const tap = document.createElement('i')
      tap.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;width:60px;height:60px;border-radius:100%;background:#d4f37688;outline:3px solid #261832;box-shadow:0 0 0 7px #fffaf1;animation:mediaTap .78s ease-out forwards;left:${e.clientX - 30}px;top:${e.clientY - 30}px`
      document.documentElement.append(tap)
      setTimeout(() => tap.remove(), 850)
    }, true)
  })
}

export async function runSteps(page, story, stamp, events, group, smoke = false, friend, hero) {
  const wait = async seconds => {
    if (!smoke) await page.waitForTimeout(Math.max(0, stamp + seconds * 1000 - performance.now()))
  }
  const elapsed = () => Math.round(performance.now() - stamp) / 1000
  for (const [seconds, action, price] of story.steps) {
    const reveal = action.startsWith('@')
    const target = action === 'breakdown' ? page.getByText('Bill breakdown', { exact: true })
      : action === '@budget' ? page.locator('#budget') : page.getByTestId(action.replace('@', ''))
    await target.waitFor()
    await wait(seconds)
    if (reveal) {
      await target.evaluate((el, nearest) => el.scrollIntoView({ behavior: 'smooth', block: nearest ? 'nearest' : 'center' }), ['@gaming', '@offer'].includes(action))
      if (smoke) await page.waitForTimeout(350)
      continue
    }
    const started = elapsed()
    await target.click()
    if (['breakdown', 'why', 'route'].includes(action)) {
      const details = target.locator('..')
      await details.evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      if (action === 'breakdown') requireTrue(/2,925[\s\S]*2,500/.test(await details.innerText()), 'Unexpected offer breakdown')
      if (smoke) await page.waitForTimeout(450)
    }
    if (action === 'approve') await page.getByText('Everyone included has approved').waitFor()
    if (price) {
      const number = new RegExp(`(^|\\D)${price.toLocaleString('en-US').replace(',', ',?')}(?!\\d)`)
      const total = page.getByTestId('total').filter({ hasText: number })
      await total.waitFor()
      await group.check(price)
      if (smoke && action === 'save' && hero) {
        await page.setViewportSize({ width: 432, height: 562 })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(360)
        await total.evaluate(el => {
          if (el.getBoundingClientRect().bottom > innerHeight - 30) el.scrollIntoView({ block: 'center', behavior: 'instant' })
        })
        await page.screenshot({ path: hero })
        await page.setViewportSize(story.view)
      }
      await total.evaluate(el => {
        const bounds = el.getBoundingClientRect()
        if (bounds.top < 70 || bounds.bottom > innerHeight - 40) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
    if (action.startsWith('copy-')) {
      await page.getByText('Copied to clipboard', { exact: true }).waitFor()
      const copied = await page.evaluate(async () => {
        const text = await navigator.clipboard.readText()
        return { origin: text.includes(location.origin), size: text.length, token: /[a-zA-Z\d_-]{24,}/.test(text), agreed: text.includes('Agreed') }
      })
      requireTrue(copied.size > 15 && (action === 'copy-invite' ? copied.origin : copied.agreed && !copied.token), 'Clipboard did not contain the expected safe text')
    }
    events.push({ action, started, checked: elapsed(), ...(price ? { price } : {}) })
    requireTrue(smoke || elapsed() < seconds + 2.6, `Action fell behind the edit at ${action}. Retake required.`)
    if (friend && action === 'copy-invite') {
      const count = page.getByTestId('count')
      const initial = await count.innerText()
      const link = await page.evaluate(async () => {
        const url = (await navigator.clipboard.readText()).match(/https?:\/\/\S+/)?.[0]
        return url && new URL(url).origin === location.origin ? url : null
      })
      requireTrue(link, 'Invite lacks a same-origin link')
      await friend.goto(link, { waitUntil: 'domcontentloaded' }).catch(() => { throw new Error('Invite navigation failed') })
      await friend.getByTestId('name').waitFor()
      requireTrue(smoke || elapsed() <= 9, 'Friend arrived late. Retake required.')
      await wait(10)
      await friend.getByTestId('name').fill('Sana')
      await wait(12.5)
      await friend.getByTestId('save').evaluate(el => el.scrollIntoView({ behavior: 'smooth', block: 'center' }))
      await wait(15)
      await friend.getByTestId('save').click()
      await count.filter({ hasNotText: initial }).waitFor()
      const updated = await count.innerText()
      requireTrue(updated !== initial && /\b1\b/.test(updated), 'Reply count did not update to one')
      events.push({ action: 'friend-reply', checked: elapsed() })
    }
  }
  await wait(story.duration + .5)
}
