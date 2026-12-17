import { join } from 'node:path'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { root, json, requireTrue, manifest, probe, ff, digest, now, save, ensure } from './media-common.mjs'
import { stories } from './media-shots.mjs'

function verify(take) {
  const path = `${take.output}.mp4`
  const expected = stories[take.scenario]
  const portrait = take.scenario !== 'demo'
  requireTrue(digest(path) === take.outputHash && digest(take.raw) === take.rawHash, 'Source or edit modified since export')
  if (take.friend) requireTrue(digest(take.friend.raw) === take.friend.rawHash, 'Second source modified since export')
  const meta = probe(path)
  const [video] = meta.streams
  const dimensions = portrait ? [1080, 1920] : [1920, 1080]
  requireTrue(video.width === dimensions[0] && video.height === dimensions[1], 'Dimensions incorrect')
  requireTrue(video.codec_name === 'h264' && video.pix_fmt === 'yuv420p' && video.avg_frame_rate === '30/1', 'Expected H.264 YUV420P at 30 fps')
  requireTrue(meta.streams.length === 1 && video.codec_type === 'video', 'Expected intentional silence')
  requireTrue(Math.abs(Number(meta.format.duration) - expected.duration) < .05, 'Unexpected duration')
  const mp4 = readFileSync(path)
  requireTrue(mp4.indexOf('moov') > 0 && mp4.indexOf('moov') < mp4.indexOf('mdat'), 'Fast start missing')
  for (const suffix of ['.srt', '.txt', '-thumbnail.png']) requireTrue(statSync(take.output + suffix).size > 30, 'Missing sidecar')
  requireTrue(take.cues.length === expected.captions.length && take.cues.every(cue => cue.sha === take.info.sha && cue.takeId === take.id), 'Incomplete segment mapping')
  if (take.scenario === 'demo') {
    const prices = take.events.flatMap(event => event.price ? [event.price] : [])
    requireTrue(JSON.stringify(prices) === '[2050,2550,2050,1450,2050]', 'Unexpected price sequence')
  }
  ff('-xerror', '-i', path, '-f', 'null', '-')
  const review = ensure(join(root, 'review', take.id))
  const points = new Set([.6, expected.duration / 2, expected.duration - .5, ...take.cues.map(cue => (cue.start + cue.end) / 2)])
  for (const event of take.events) if (event.price) points.add(event.checked + .7)
  const times = Array.from(points).sort((a, b) => a - b)
  const select = times.map(time => `eq(n\\,${Math.round(time * 30)})`).join('+')
  const columns = portrait ? 4 : 3
  const rows = Math.ceil(times.length / columns)
  const filter = `select=${select},scale=${portrait ? '324:576' : '640:360'},tile=${columns}x${rows}:padding=4:color=white`
  ff('-i', path, '-vf', filter, '-frames:v', '1', join(review, 'proof.png'))
  take.verifiedAt = now()
  take.technical = { codec: video.codec_name, fps: video.avg_frame_rate, dimensions, seconds: Number(meta.format.duration), decodable: true, audio: 'silent', reviewFramesAt: times }
  save(take)
  console.log(take.id, video.codec_name, dimensions.join('×'), `${meta.format.duration}s`, take.review)
  console.log(join(review, 'proof.png'))
}

const args = process.argv.slice(2)
requireTrue(existsSync(join(root, 'manifest')), 'No footage. Run npm run capture first.')
const takes = readdirSync(join(root, 'manifest')).filter(file => file.endsWith('.json'))
  .map(file => json(manifest(file.slice(0, -5))))
  .filter(take => take.status === 'rendered').sort((a, b) => b.exportedAt.localeCompare(a.exportedAt))
for (const id of args.length ? args : ['opening', 'demo']) {
  const take = takes.find(take => take.brand === 'SceneOn' && (take.scenario === id || take.id === id))
  requireTrue(take, `No completed ${id} edit`)
  verify(take)
}
