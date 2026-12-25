// Pack the curated conspiracy-theory pool into public/data/theories/<n>.json (500 entries each) + index.json.
// Source: data-src/theories/*.jsonl, one {text, topic, page, rank} per line (higher rank = more gripping).
// Order: tiers of 1,000 by rank, shuffled inside a tier with a fixed seed; ids follow that order.
// Ids live in scripts/theories/ledger.json (text hash -> id): an id never changes and is never reused, so
// entries added later get the next ids (they come after everything already heard) and dropped ones stay retired.
// Usage: node scripts/theories/build.mjs
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { check } from './rules.mjs'

const here = path.dirname(new URL(import.meta.url).pathname)
const root = path.join(here, '../..')
const srcDir = path.join(root, 'data-src/theories')
const ledgerF = path.join(here, 'ledger.json')
const hash = (t) => crypto.createHash('sha1').update(t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()).digest('hex').slice(0, 16)
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// Every data-src/theories/*.jsonl is read (pool.jsonl from finalize.py, dyk.jsonl, r2_*.jsonl for round 2), so a re-run of finalize.py never loses the others.
const rows = fs.readdirSync(srcDir).filter((f) => f.endsWith('.jsonl')).sort().flatMap((f) => fs.readFileSync(path.join(srcDir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
const ledger = fs.existsSync(ledgerF) ? JSON.parse(fs.readFileSync(ledgerF, 'utf8')) : { next: 1, ids: {}, retired: {} }
const seen = new Set()
const good = []
const dropped = {}
for (const r of rows) {
  const h = hash(r.text)
  const bad = check(r)
  if (bad) { dropped[bad] = (dropped[bad] || 0) + 1; continue }
  if (seen.has(h)) { dropped.duplicate = (dropped.duplicate || 0) + 1; continue }
  seen.add(h)
  good.push({ ...r, h })
}
for (const h of Object.keys(ledger.ids)) if (!seen.has(h)) { ledger.retired[h] = ledger.ids[h]; delete ledger.ids[h] }
const fresh = good.filter((g) => !(g.h in ledger.ids) && !(g.h in ledger.retired)).sort((a, b) => b.rank - a.rank || a.h.localeCompare(b.h))
const rand = rng(20261224)
for (let i = 0; i < fresh.length; i += 1000) {
  const tier = fresh.slice(i, i + 1000)
  for (let j = tier.length - 1; j > 0; j--) { const k = Math.floor(rand() * (j + 1)); [tier[j], tier[k]] = [tier[k], tier[j]] }
  for (const g of tier) ledger.ids[g.h] = ledger.next++
}
const keep = good.filter((g) => g.h in ledger.ids).map((g) => ({ id: ledger.ids[g.h], text: g.text, topic: g.topic, page: g.page })).sort((a, b) => a.id - b.id)
const outDir = path.join(root, 'public/data/theories')
fs.mkdirSync(outDir, { recursive: true })
for (const f of fs.readdirSync(outDir)) if (/^\d+\.json$/.test(f)) fs.unlinkSync(path.join(outDir, f))
const byFile = new Map()
for (const k of keep) { const n = Math.floor((k.id - 1) / 500) + 1; if (!byFile.has(n)) byFile.set(n, []); byFile.get(n).push(k) }
const files = []
for (const [n, arr] of [...byFile].sort((a, b) => a[0] - b[0])) { fs.writeFileSync(path.join(outDir, `${n}.json`), JSON.stringify(arr)); files.push(`${n}.json`) }
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify({ version: keep.length, kind: 'theory', count: keep.length, files }))
fs.writeFileSync(ledgerF, JSON.stringify(ledger))
const by = {}; for (const k of keep) by[k.topic] = (by[k.topic] || 0) + 1
console.log(JSON.stringify({ total: keep.length, files: files.length, by, dropped }))
