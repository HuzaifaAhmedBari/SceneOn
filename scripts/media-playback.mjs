import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { manifest, json, digest, save, now, root, requireTrue, openBrowser, ff } from './media-common.mjs'

// Rehearse actual Chromium playback at phone size in both audio-control states.
// This automated test is separate from the visual and privacy review.
const ids = process.argv.slice(2)
requireTrue(ids.length > 0, 'Pass one or more technically verified take IDs')
const browser = await openBrowser()
try {
  for (const id of ids) {
    const take = json(manifest(id))
    const path = `${take.output}.mp4`
    requireTrue(take.verifiedAt && digest(path) === take.outputHash, 'Run video:verify on the current MP4 first')
    const portrait = take.scenario !== 'demo'
    const view = portrait ? { width: 390, height: 844 } : { width: 844, height: 390 }
    const data = readFileSync(path, 'base64')
    const results = await Promise.all([true, false].map(async muted => {
      const page = await browser.newPage({ viewport: view })
      await page.setContent('<style>body{margin:0;background:black}video{width:100vw;height:100vh;object-fit:contain}</style><video playsinline></video>')
      await page.evaluate(({ data, muted }) => {
        const video = document.querySelector('video')
        video.muted = muted
        video.src = `data:video/mp4;base64,${data}`
      }, { data, muted })
      await page.evaluate(() => document.querySelector('video').play())
      await page.waitForFunction(() => document.querySelector('video').ended, undefined, { timeout: 120000 })
      const result = await page.evaluate(() => {
        const video = document.querySelector('video')
        return { muted: video.muted, played: video.played.end(0), decoded: video.getVideoPlaybackQuality().totalVideoFrames, dropped: video.getVideoPlaybackQuality().droppedVideoFrames }
      })
      await page.close()
      requireTrue(result.muted === muted && result.played >= take.duration - .1 && result.decoded > 0, 'Playback interrupted')
      return result
    }))
    take.playback = { at: now(), engine: browser.version(), view, results }
    save(take)
    console.log(id, take.playback)
    const out = join(root, 'review', id, 'second-%02d.png')
    ff('-i', path, '-vf', portrait ? 'fps=1,scale=252:448,tile=5x5:padding=3' : 'fps=1,scale=480:270,tile=3x5:padding=3', '-vsync', '0', out)
  }
} finally {
  await browser.close()
}
