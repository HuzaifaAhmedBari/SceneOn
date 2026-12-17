import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, digest, now, ff, probe, ensure, save, requireTrue } from './media-common.mjs'
import { stories } from './media-shots.mjs'

const timestamp = seconds => new Date(seconds * 1000).toISOString().substring(11, 23).replace('.', ',')
const family = name => readFileSync(`node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`, 'base64')
const fonts = () => `@font-face{font-family:DM;src:url(data:font/woff2;base64,${family('dm-sans')})}@font-face{font-family:Bric;src:url(data:font/woff2;base64,${family('bricolage-grotesque')})}`

async function bars(browser, take, work, width, height) {
  const page = await browser.newPage({ viewport: { width, height } })
  const big = width > height * 6
  const label = take.phone ? 'Phone recording' : (take.info.release ? 'Browser recording' : 'Browser backup')
  const chip = stories[take.scenario].simulated ? 'Simulated group and example offer' : (take.info.local ? 'Local build' : 'SceneOn')
  await page.setContent(`<style>${fonts()}${[
    '*{box-sizing:border-box}body{margin:0;background:#261832;color:#fffaf1;font-family:DM;padding:0 48px;display:flex;align-items:center;justify-content:center;flex-direction:column;height:100vh;}',
    `div{display:flex;align-items:center;justify-content:space-between;width:100%;font-weight:700;font-size:${big ? 23 : 27}px;color:#ffebe3;margin-bottom:7px}`,
    `span{color:#d4f376;text-transform:uppercase;letter-spacing:2px}p{width:100%;margin:0;font:650 ${big ? 46 : 52}px/1.06 DM;letter-spacing:-.02em;white-space:pre}`,
  ].join('')}</style><div><span></span><b></b></div><p></p>`)
  await page.locator('b').evaluate((element, text) => element.textContent = text, `${label}   ·   ${chip}`)
  const files = []
  for (const [index, cue] of take.cues.entries()) {
    await page.locator('span').evaluate((el, text) => el.textContent = text, `${String(index + 1).padStart(2, '0')}   /   ${cue.title}`)
    await page.locator('p').evaluate((el, text) => el.textContent = text, cue.text)
    await page.evaluate(() => document.fonts.ready)
    const fits = await page.locator('p').evaluate(el => {
      while (el.scrollWidth > el.clientWidth && parseFloat(getComputedStyle(el).fontSize) > 38)
        el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) - 1}px`
      return el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom < innerHeight - 5
    })
    requireTrue(fits, `Review caption overflow on ${cue.title}`)
    const name = `cue-${index}.png`
    await page.screenshot({ path: join(work, name) })
    files.push(`file '${name}'`, `duration ${cue.end - cue.start}`)
  }
  await page.close()
  files.push(files[files.length - 2])
  const list = join(work, 'bars.ffconcat')
  writeFileSync(list, `${['ffconcat version 1.0', ...files].join('\n')}\n`)
  // FFmpeg's concat demuxer resolves relative frames against POSIX separators.
  return list.replaceAll('\\', '/')
}

export async function thumbnail(browser, take, target, frame) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const demo = stories[take.scenario].simulated
  const main = demo ? 'Dinner for five.<br>Gaming for<br>three<span>.</span>' : 'Five friends.<br>One dinner<br>invite<span>.</span>'
  const note = demo ? 'My estimate &nbsp; Rs 2,050' : (take.scenario === 'sync' ? 'The first reply' : 'The opening build')
  const image = readFileSync(frame, 'base64')
  const css = [
    '*{box-sizing:border-box}body{margin:0;background:#261832;color:#fffaf1;font:750 42px DM;padding:62px;overflow:hidden}',
    `header{display:flex;align-items:center;gap:10px;letter-spacing:-1.5px}i{width:64px;height:64px;background:url(data:image/svg+xml;base64,${readFileSync('public/mark.svg','base64')})}`,
    'h1{font:790 98px/.96 Bric;letter-spacing:-.05em;margin:65px 0 40px}span{color:#ff5b35}',
    'strong{display:inline-block;background:#d4f376;color:#261832;font:790 39px DM;padding:10px 24px 13px;border-radius:42px;letter-spacing:-.03em}',
    'p{font:560 24px DM;color:#ffebe3;margin-top:31px}article{position:absolute;top:48px;right:55px;width:484px;height:624px;transform:rotate(3deg);background:#fffaf1;box-shadow:14px 16px #ff5b35;border-radius:35px;overflow:hidden;border:9px solid #fffaf1}',
    'img{width:100%;height:100%;object-fit:cover;object-position:center top}',
  ].join('')
  await page.setContent(`<style>${fonts()}${css}</style><header><i></i>SceneOn</header><h1>${main}</h1><strong>${note}</strong><p>${demo ? 'Simulated group and example offer' : `Karachi  /  ${take.startedAt.slice(0, 10)}`}</p><article><img src="data:image/png;base64,${image}"></article>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: target })
  await page.close()
}

export async function render(browser, take) {
  const work = ensure(join(take.rawDir, `${take.id}-edit`))
  const source = take.raw
  requireTrue(digest(source) === take.rawHash, 'Raw recording changed')
  const portrait = take.scenario !== 'demo'
  const { duration, captions } = stories[take.scenario]
  const [width, height, band] = portrait ? [1080, 1920, 246] : [1920, 1080, 136]
  const offset = take.offset ?? 0
  const second = take.friend
  if (second) requireTrue(digest(second.raw) === second.rawHash, 'Second source changed')
  requireTrue(take.rawDuration >= duration + offset - 0.1, 'Source shorter than edit')
  take.cues = captions.map(([start, title, text], i) => ({
    start, end: captions[i + 1]?.[0] ?? duration,
    source: second && start >= 9 && start < 18 ? 'friend' : 'raw',
    sourceStart: start + (second && start >= 9 && start < 18 ? second.offset : offset),
    text, title, takeId: take.id, sha: take.info.sha, commitURL: take.info.commitURL,
    verifiedCommit: Boolean(take.info.release && take.info.matches && take.info.remoteVerifiedAt),
  }))
  const track = await bars(browser, take, work, width, band)
  const stem = portrait ? `daily-${take.slot}-${take.startedAt.slice(0, 10)}` : 'sceneon-demo'
  const dir = ensure(join(root, 'exports', take.id))
  const output = join(dir, stem)
  const filters = [
    ...(second ? ["[0:v][2:v]overlay=enable='between(t,9,17.999)'[switch]"] : []),
    `${second ? '[switch]' : '[0:v]'}fps=30,scale=${width}:${height - band}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${width}:${height - band}:(ow-iw)/2:(oh-ih)/2:color=0x261832,setsar=1,format=yuv420p[screen]`,
    '[1:v]fps=30,format=yuv420p[subs]',
    '[screen][subs]vstack=inputs=2,format=yuv420p[out]',
  ]
  ff('-ss', String(offset), '-i', source, '-f', 'concat', '-safe', '1', '-i', track,
    ...(second ? ['-ss', String(second.offset), '-i', second.raw] : []),
    '-filter_complex', filters.join(';'), '-map', '[out]', '-map_metadata', '-1', '-an', '-t', String(duration),
    '-c:v', 'libx264', '-threads', '4', '-preset', 'veryfast', '-crf', '16', '-movflags', '+faststart', `${output}.mp4`)
  const srt = take.cues.map(({ start, end, text }, i) => [i + 1, `${timestamp(start)} --> ${timestamp(end)}`, text, ''].join('\n')).join('\n')
  writeFileSync(`${output}.srt`, srt)
  writeFileSync(`${output}.txt`, `${take.cues.map(({ text }) => text.replaceAll('\n', ' ')).join('\n')}\n`)
  const frame = join(work, 'hero.png')
  if (take.hero) copyFileSync(take.hero, frame)
  else ff('-ss', String(offset + (take.scenario === 'opening' ? 16 : take.scenario === 'sync' ? 21 : 15)), '-i', source, '-frames:v', '1', frame)
  await thumbnail(browser, take, `${output}-thumbnail.png`, frame)
  take.output = output
  take.outputHash = digest(`${output}.mp4`)
  take.duration = Number(probe(`${output}.mp4`).format.duration)
  take.exportedAt = now()
  take.verifiedAt = null
  take.review = 'Pending visual and privacy check'
  take.status = 'rendered'
  save(take)
  console.log(`${output}.mp4`)
}
