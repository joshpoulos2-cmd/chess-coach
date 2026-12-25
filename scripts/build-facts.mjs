// Builds public/data/facts/ from the "Did you know" dataset (derenrich/enwiki-did-you-know, CC BY-SA).
// Usage: node scripts/build-facts.mjs <all.jsonl> [--report]
// Rules only: nothing is rewritten by a model. Ids live in scripts/facts/ledger.json so they never change or get reused.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { clean, reject, dullness, topicOf } from './facts/rules.mjs'

const here = path.dirname(new URL(import.meta.url).pathname)
const root = path.join(here, '..')
const src = process.argv[2]
const outDir = path.join(root, 'public/data/facts')
const ledgerF = path.join(here, 'facts/ledger.json')
const TIER = 5000, PER_FILE = 500

const norm = (t) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
const h12 = (t) => crypto.createHash('sha1').update(norm(t)).digest('hex').slice(0, 12)
const shingles = (t) => { const w = norm(t).split(' '); const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(w.slice(i, i + 3).join(' ')); return s }

const reasons = {}
const drop = (why) => { reasons[why] = (reasons[why] || 0) + 1 }
const rows = fs.readFileSync(src, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const kept = []
const seen = new Set()
const byPage = new Map()
for (const r of rows) {
  const ts = String(r.timestamp || '')
  if (/-04-01T/.test(ts)) { drop('april-fools'); continue }
  const c = clean(r.dyk_text, r.y)
  if (!c.text) { drop(c.why); continue }
  const why = reject(c.text)
  if (why) { drop(why); continue }
  const key = norm(c.text)
  if (seen.has(key)) { drop('duplicate'); continue }
  const page = String(r.subject_article || r.subject || '').replace(/_/g, ' ').trim()
  if (!page) { drop('no-page'); continue }
  const sh = shingles(c.text)
  let dup = false
  for (const o of byPage.get(page) || []) {
    let n = 0; for (const x of sh) if (o.has(x)) n++
    if (n / Math.max(1, Math.min(sh.size, o.size)) > 0.5) { dup = true; break }
  }
  if (dup) { drop('near-duplicate'); continue }
  seen.add(key)
  if (!byPage.has(page)) byPage.set(page, [])
  byPage.get(page).push(sh)
  const d0 = r.day_of_views, dbb = r.day_before_before_views
  const uplift = d0 != null && dbb != null ? Math.log((d0 + 30) / (dbb + 30)) : null
  kept.push({ text: c.text, page, topic: topicOf(c.text), dull: dullness(c.text), uplift, h: h12(c.text) })
}

// Order: most surprising first. Views (where they exist) and plain cues are ranked apart, then interleaved by percentile.
const pct = (arr, f) => { const s = arr.map((x) => [f(x), x]).sort((a, b) => a[0] - b[0]); s.forEach(([, x], i) => { x.p = (i + 0.5) / s.length }) }
const withViews = kept.filter((k) => k.uplift != null), without = kept.filter((k) => k.uplift == null)
pct(withViews, (k) => Math.max(0, Math.min(3, k.uplift)) * 0.9 + k.dull * 0.55 + (parseInt(k.h.slice(0, 4), 16) / 65535) * 0.4)
pct(without, (k) => k.dull + (parseInt(k.h.slice(0, 4), 16) / 65535) * 0.4)
kept.sort((a, b) => b.p - a.p || a.h.localeCompare(b.h))
// shuffle within each tier, by hash, so topics mix
const ordered = []
for (let i = 0; i < kept.length; i += TIER) ordered.push(...kept.slice(i, i + TIER).sort((a, b) => a.h.localeCompare(b.h)))

// Ledger: an array of hashes, id = position + 1. New facts are appended in the order above.
const ledger = fs.existsSync(ledgerF) ? JSON.parse(fs.readFileSync(ledgerF, 'utf8')) : []
const idOf = new Map(ledger.map((h, i) => [h, i + 1]))
for (const k of ordered) if (!idOf.has(k.h)) { ledger.push(k.h); idOf.set(k.h, ledger.length) }
const final = ordered.map((k) => ({ id: idOf.get(k.h), text: k.text, topic: k.topic, page: k.page }))
// Existing ids keep their old place; new ones follow. Sort by id so serving order never changes under a listener.
final.sort((a, b) => a.id - b.id)

fs.mkdirSync(outDir, { recursive: true })
for (const f of fs.readdirSync(outDir)) if (/^\d+\.json$/.test(f)) fs.unlinkSync(path.join(outDir, f))
const files = []
for (let i = 0; i < final.length; i += PER_FILE) {
  const name = `${i / PER_FILE + 1}.json`
  fs.writeFileSync(path.join(outDir, name), JSON.stringify(final.slice(i, i + PER_FILE)))
  files.push(name)
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({ version: 1, count: final.length, files }))
fs.writeFileSync(ledgerF, JSON.stringify(ledger))
const by = {}; for (const f of final) by[f.topic] = (by[f.topic] || 0) + 1
console.log(JSON.stringify({ input: rows.length, total: final.length, files: files.length, dropped: reasons, byTopic: by }, null, 1))
