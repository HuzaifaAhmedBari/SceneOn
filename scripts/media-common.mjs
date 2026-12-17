import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'

export const root = resolve('media')
export const now = (time = Date.now()) => new Date(time + 5 * 3600000).toISOString().replace('Z', '+05:00')
export const digest = file => createHash('sha256').update(readFileSync(file)).digest('hex')
export function ensure(path) {
  mkdirSync(path, { recursive: true })
  return path
}
export const json = path => JSON.parse(readFileSync(path, 'utf8'))
export function persist(file, object) {
  writeFileSync(`${file}.pending`, `${JSON.stringify(object, null, 2)}\n`)
  renameSync(`${file}.pending`, file)
}
export function requireTrue(condition, message) {
  if (!condition) throw new Error(message)
}
export function safeId(id) {
  requireTrue(/^[a-z0-9-]{1,100}$/i.test(id), 'Expected a simple take ID')
  return id
}
export const manifest = id => join(ensure(join(root, 'manifest')), `${safeId(id)}.json`)
export const save = take => persist(manifest(take.id), take)
export const ff = (...args) => execFileSync(ffmpeg.path, ['-v', 'error', '-nostdin', '-y', ...args], { stdio: 'inherit', windowsHide: true })
export const probe = path => JSON.parse(execFileSync(ffprobe.path, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', path], { windowsHide: true }))

// Playwright can append a still tail when video encoding runs behind real time.
// Locate the actual end of the green preroll, independent of that extra duration.
export function trimPoint(file) {
  const pixels = execFileSync(ffmpeg.path, [
    '-v', 'error', '-i', file, '-t', '40', '-vf', 'fps=25,crop=20:20:4:4,scale=1:1',
    '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1',
  ], { windowsHide: true })
  let last = -1
  for (let i = 0; i < pixels.length; i += 3) {
    if (pixels[i] < 40 && pixels[i + 1] > 220 && pixels[i + 2] < 40) last = i / 3
    else if (last >= 0) break
  }
  requireTrue(last >= 0, 'Missing preroll marker. Retake required.')
  return (last + 3) / 25
}
export const openBrowser = () => chromium.launch({
  channel: process.env.MEDIA_BROWSER || (existsSync(chromium.executablePath()) ? 'chromium' : 'chrome'),
  headless: true,
})
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', windowsHide: true, timeout: 25000, stdio: ['ignore', 'pipe', 'pipe'] }).trim()

export async function provenance(baseURL, release) {
  const origin = new URL(baseURL)
  requireTrue(origin.href === `${origin.origin}/`, 'Use the bare origin without a secret path, credentials or query string')
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)
  requireTrue(local || origin.protocol === 'https:', 'Public recordings require HTTPS')
  const sha = git('rev-parse', '--verify', 'HEAD')
  const committedAt = now(Date.parse(git('show', '-s', '--format=%cI', sha)))
  const clean = git('status', '--porcelain').length === 0
  const info = { sha, committedAt, clean, baseURL, local, release, remoteVerifiedAt: null, commitURL: null, buildId: null, evidence: null }
  if (release) {
    requireTrue(clean, 'Commit or isolate outstanding changes before a verified recording')
    const url = git('remote', 'get-url', 'origin')
    const match = /^(?:git@github\.com:|https:\/\/github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(url)
    requireTrue(match, 'Expected a GitHub origin without embedded credentials')
    const branch = process.env.MEDIA_BRANCH || git('branch', '--show-current')
    requireTrue(/^[\w./-]+$/.test(branch), 'Specify MEDIA_BRANCH for detached builds')
    requireTrue(git('ls-remote', '--exit-code', 'origin', `refs/heads/${branch}`).startsWith(`${sha}\t`), 'Remote tip differs from HEAD')
    const urlCommit = `https://github.com/${match[1]}/commit/${sha}`
    const res = await fetch(urlCommit, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(15000) })
    requireTrue(res.ok, 'Public commit inaccessible')
    info.commitURL = urlCommit
    info.remoteVerifiedAt = now()
    const testFile = process.env.MEDIA_TEST_REPORT || '.tmp/e2e.json'
    requireTrue(existsSync(testFile), 'Run npm run test:e2e or set MEDIA_TEST_REPORT to the passing evidence JSON')
    const test = json(testFile)
    requireTrue(test.sha === sha && test.passed === true && test.completedAt && Date.parse(test.completedAt) <= Date.now(), 'Missing passing report for this revision')
    info.evidence = { sha, completedAt: test.completedAt, sha256: digest(testFile) }
  }
  const response = await fetch(new URL('/api/health', baseURL), { signal: AbortSignal.timeout(8000) })
  const body = response.ok ? await response.json().catch(() => ({})) : {}
  const reported = body.revision || body.build || body.sha || body.commit
  if (typeof reported === 'string' && /^[\da-f]{7,40}$/i.test(reported)) info.buildId = reported
  info.matches = info.buildId === sha
  if (release) requireTrue(info.matches, 'Running build does not match the full GitHub SHA')
  return info
}
