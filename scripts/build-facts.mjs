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
const examples = {}
const drop = (why, text) => {
  reasons[why] = (reasons[why] || 0) + 1
  if (text) { const e = (examples[why] ??= []); e.push([h12(text), text]); e.sort((a, b) => a[0].localeCompare(b[0])); if (e.length > 5) e.pop() }
}
const rows = fs.readFileSync(src, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const kept = []
const seen = new Set()
const byPage = new Map()
for (const r of rows) {
  const ts = String(r.timestamp || '')
  if (/-04-01T/.test(ts)) { drop('april-fools'); continue }
  const c = clean(r.dyk_text, r.y)
  if (!c.text) { drop(c.why, String(r.dyk_text).replace(/^\.+\s*(that\s+)?/i, '')); continue }
  const why = reject(c.text)
  if (why) { drop(why, c.text); continue }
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

// Ledger: an array of hashes, id = position + 1. New facts are appended in the order above, so an id never changes.
const ledger = fs.existsSync(ledgerF) ? JSON.parse(fs.readFileSync(ledgerF, 'utf8')) : []
const idOf = new Map(ledger.map((h, i) => [h, i + 1]))
for (const k of ordered) if (!idOf.has(k.h)) { ledger.push(k.h); idOf.set(k.h, ledger.length) }
const rank = new Map(ordered.map((k, i) => [idOf.get(k.h), i / ordered.length]))
const final = ordered.map((k) => ({ id: idOf.get(k.h), text: k.text, topic: k.topic, page: k.page }))

// Placement: a fact already in a file stays in that file (so cached files and the order the phone has seen hold).
// Facts with no file yet go into new files of 500, in rank order. Files are then listed by their average rank,
// so new files are mixed in among the old ones, best first, and the old ones never move.
fs.mkdirSync(outDir, { recursive: true })
const placed = new Map()
let maxNo = 0
const idxF = path.join(outDir, 'index.json')
if (fs.existsSync(idxF)) {
  for (const f of JSON.parse(fs.readFileSync(idxF, 'utf8')).files) {
    maxNo = Math.max(maxNo, parseInt(f))
    for (const x of JSON.parse(fs.readFileSync(path.join(outDir, f), 'utf8'))) placed.set(x.id, f)
  }
}
const byFile = new Map()
const fresh = []
for (const f of final) { const home = placed.get(f.id); if (home) { if (!byFile.has(home)) byFile.set(home, []); byFile.get(home).push(f) } else fresh.push(f) }
const lost = [...placed.keys()].filter((id) => !rank.has(id)).length
fresh.sort((a, b) => rank.get(a.id) - rank.get(b.id))
for (let i = 0; i < fresh.length; i += PER_FILE) byFile.set(`${++maxNo}.json`, fresh.slice(i, i + PER_FILE))
for (const f of fs.readdirSync(outDir)) if (/^\d+\.json$/.test(f)) fs.unlinkSync(path.join(outDir, f))
const mean = (arr) => arr.reduce((t, x) => t + rank.get(x.id), 0) / arr.length
const files = [...byFile.keys()].sort((a, b) => mean(byFile.get(a)) - mean(byFile.get(b)) || parseInt(a) - parseInt(b))
for (const f of files) { byFile.get(f).sort((a, b) => a.id - b.id); fs.writeFileSync(path.join(outDir, f), JSON.stringify(byFile.get(f))) }
fs.writeFileSync(idxF, JSON.stringify({ version: final.length, count: final.length, files }))
fs.writeFileSync(ledgerF, JSON.stringify(ledger))
const by = {}; for (const f of final) by[f.topic] = (by[f.topic] || 0) + 1
console.log(JSON.stringify({ input: rows.length, total: final.length, newFacts: fresh.length, oldIdsNoLongerServed: lost, files: files.length, dropped: reasons, byTopic: by, examples: Object.fromEntries(Object.entries(examples).map(([k, v]) => [k, v.map((x) => x[1].slice(0, 160))])) }, null, 1))
