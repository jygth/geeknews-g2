// Fetches the official GeekNews RSS (Atom) feed and writes feed.json for the
// G2 app. GeekNews sends no CORS headers, so the app reads this file from
// GitHub Pages instead of the feed itself.
//
// Usage: node scripts/build-feed.mjs [outFile]   (default: public/feed.json)

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseFeed } from './parse-feed.mjs'

const FEED_URL = 'https://news.hada.io/rss/news'
const out = process.argv[2] ?? 'public/feed.json'

const res = await fetch(FEED_URL, {
  redirect: 'follow',
  headers: { 'User-Agent': 'geeknews-g2-feed/1.0 (+https://github.com/jygth/geeknews-g2)' },
})
if (!res.ok) {
  console.error('feed fetch failed:', res.status, res.statusText)
  process.exit(1)
}
const xml = await res.text()
const items = parseFeed(xml)
if (items.length === 0) {
  console.error('feed had no entries; not overwriting')
  process.exit(1)
}

const feed = {
  schema: 'geeknews-g2.v1',
  source: FEED_URL,
  fetchedAt: new Date().toISOString(),
  items,
}
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(feed, null, 1) + '\n')
console.log(`wrote ${items.length} items to ${out}`)
