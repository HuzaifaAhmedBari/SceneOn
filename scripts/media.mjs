import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { copyFileSync, existsSync, readdirSync } from 'node:fs'
import {
  openBrowser, provenance, root, manifest, now, save, digest, probe,
  ensure, json, requireTrue, safeId, trimPoint,
} from './media-common.mjs'
import { stories, prepare, runSteps, monitor } from './media-shots.mjs'
import { render } from './media-render.mjs'

const argv = process.argv.slice(2)
const release = argv.includes('--release')
const baseURL = process.env.BASE_URL || 'http://localhost:4173'
const args = argv.filter(item => !item.startsWith('--'))
const scenarios = args.length ? args : ['opening', 'demo']
const day = () => now().slice(0, 10)
const inbox = ensure(join(root, 'phone'))
const takeId = scenario => [day(), scenario, randomUUID().slice(0, 8)].join('-')

async function run(browser, scenario, info) {
  requireTrue(Object.hasOwn(stories, scenario), 'Choose opening, sync, costs, decision or demo')
  const story = stories[scenario]
  const pair = scenario === 'sync'
  const rawDir = ensure(join(root, 'raw', day(), info.sha))
  const options = {
    viewport: story.view, timezoneId: 'Asia/Karachi', locale: 'en-PK',
    permissions: ['clipboard-write', 'clipboard-read'], serviceWorkers: 'block',
  }
  const take = {
    info, brand: 'SceneOn', id: takeId(scenario), rawDir, scenario, device: `Playwright • Chromium ${browser.version()}`,
    phone: false, slot: story.slot, viewport: story.view, events: [], upload: null, youtubeURL: null,
    dashboardConfirmation: null, status: 'checking', checkedAt: now(),
  }
  save(take)
  console.log('Checking', scenario, take.id, info.release ? 'verified build' : 'browser backup only')
  try {
    const smoke = await browser.newContext(options)
    const guest = pair ? await browser.newContext(options) : null
    try {
      const page = await smoke.newPage()
      const group = monitor(page, baseURL)
      await page.goto(baseURL, { waitUntil: 'domcontentloaded' })
      await page.getByTestId('create').waitFor()
      requireTrue(/scene\s*on/i.test(await page.title()) || /scene\s*on/i.test(await page.locator('body').innerText()), 'Wrong build. SceneOn branding missing.')
      try {
        if (story.simulated) take.hero = join(rawDir, `${take.id}-estimate.png`)
        await runSteps(page, story, performance.now(), [], group, true, await guest?.newPage(), take.hero)
      } finally {
        await group.dispose()
      }
      take.smokePassedAt = now()
    } finally {
      await smoke.close()
      await guest?.close()
    }
    const ctx = await browser.newContext({ ...options, recordVideo: { dir: rawDir, size: story.view } })
    const other = pair ? await browser.newContext({ ...options, recordVideo: { dir: rawDir, size: story.view } }) : null
    take.startedAt = now()
    take.status = 'recording'
    save(take)
    try {
      const page = await ctx.newPage()
      const friend = await other?.newPage()
      if (friend) await prepare(friend)
      const group = monitor(page, baseURL)
      await prepare(page)
      await page.goto(baseURL, { waitUntil: 'domcontentloaded' })
      await page.getByTestId('create').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const screens = [page, friend].filter(Boolean)
      await Promise.all(screens.map(screen => screen.evaluate(() => {
        const mark = document.createElement('div')
        mark.id = 'preroll'
        mark.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#00ff00'
        document.documentElement.append(mark)
      })))
      await page.waitForTimeout(400)
      await Promise.all(screens.map(screen => screen.evaluate(() => document.getElementById('preroll').remove())))
      const stamp = performance.now()
      try {
        await runSteps(page, story, stamp, take.events, group, false, friend)
      } finally {
        await group.dispose()
        take.screenTime = (performance.now() - stamp) / 1000
      }
    } finally {
      const video = ctx.pages()[0]?.video()
      const second = other?.pages()[0]?.video()
      await Promise.all([ctx.close(), other?.close()])
      take.endedAt = now()
      if (video) take.raw = await video.path()
      if (second) {
        const raw = await second.path()
        const duration = Number(probe(raw).format.duration)
        take.friend = { raw, duration, rawHash: digest(raw), offset: trimPoint(raw) }
      }
    }
    take.rawHash = digest(take.raw)
    take.rawDuration = Number(probe(take.raw).format.duration)
    take.offset = trimPoint(take.raw)
    if (release) requireTrue((await provenance(baseURL, true)).sha === info.sha, 'Revision changed during this take')
    take.status = 'captured'
    save(take)
  } catch (error) {
    take.status = 'failed'
    take.failureAt = now()
    save(take)
    throw error
  }
  await render(browser, take)
}

async function ingest(browser) {
  // Reviewed sidecars only. Never auto-publish or open arbitrary dropped URLs.
  for (const name of readdirSync(inbox).filter(name => name.endsWith('.json'))) {
    const id = safeId(`phone-${name.slice(0, -5)}`)
    if (existsSync(manifest(id))) continue
    const clip = json(join(inbox, name))
    if (clip.reviewed !== true || clip.consent !== true) continue
    const file = join(inbox, `${name.slice(0, -5)}.mp4`)
    requireTrue(existsSync(file), 'Pair reviewed JSON with matching MP4')
    const info = await provenance(baseURL, true)
    requireTrue(clip.sha === info.sha && stories[clip.scenario]?.slot, 'Require current recorded build and a daily shot list')
    const { startedAt, endedAt, offset = 0, device } = clip
    requireTrue(typeof device === 'string' && device.length < 100 && device.trim(), 'Enter phone model')
    requireTrue([startedAt, endedAt].every(t => /\+05:00$/.test(t) && Date.parse(t) <= Date.now()), 'Use actual PKT recording times')
    requireTrue(Date.parse(startedAt) >= Date.parse(info.committedAt) && Date.parse(endedAt) > Date.parse(startedAt), 'Invalid capture chronology')
    requireTrue(Number.isFinite(offset) && offset >= 0, 'Choose a nonnegative trim point')
    const rawDir = ensure(join(root, 'raw', startedAt.slice(0, 10), info.sha))
    const raw = join(rawDir, `${id}.mp4`)
    copyFileSync(file, raw)
    const rawDuration = Number(probe(raw).format.duration)
    const take = {
      info, brand: 'SceneOn', id, rawDir, scenario: clip.scenario, slot: stories[clip.scenario].slot, device, phone: true, startedAt, endedAt, offset, raw,
      rawHash: digest(raw), rawDuration, events: [], upload: null, youtubeURL: null, dashboardConfirmation: null, status: 'captured',
    }
    save(take)
    await render(browser, take)
  }
}

const browser = await openBrowser()
try {
  if (argv.includes('--recut')) {
    const take = json(manifest(args[0]))
    requireTrue(take.brand === 'SceneOn', 'Record SceneOn again before editing')
    const offset = Number(args[1])
    requireTrue(take.status === 'rendered' && !take.upload && !take.youtubeURL && Number.isFinite(offset) && offset >= 0, 'Recut an unpublished edit with a measured trim point')
    const id = takeId(take.scenario)
    const recut = { ...take, sourceTake: take.id, id, offset, status: 'captured', playback: null, technical: null, verifiedAt: null }
    save(recut)
    await render(browser, recut)
  } else if (argv.includes('--resume')) {
    const take = json(manifest(args[0]))
    requireTrue(take.brand === 'SceneOn', 'Record SceneOn again before editing')
    requireTrue(take.status === 'captured' && !take.upload && !take.youtubeURL, 'Only an unexported capture may resume')
    await render(browser, take)
  } else if (argv.includes('--inbox') || argv.includes('--watch')) {
    do {
      await ingest(browser)
      if (argv.includes('--watch')) await new Promise(resolve => setTimeout(resolve, 15000))
    } while (argv.includes('--watch'))
  } else {
    for (const scenario of scenarios) await run(browser, scenario, await provenance(baseURL, release))
  }
} finally {
  await browser.close()
}
