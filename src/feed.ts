export type FeedItem = {
  rank: number
  id: string
  title: string
  author: string
  published: string
  link: string
  summary: string
}

export type Feed = {
  schema: string
  source: string
  fetchedAt: string
  items: FeedItem[]
}

export const PAGES_FEED_URL = 'https://jygth.github.io/geeknews-g2/feed.json'
const FETCH_TIMEOUT_MS = 10000

export function feedUrl(): string {
  const override = new URLSearchParams(window.location.search).get('feed')
  if (override) return override
  return import.meta.env.DEV ? '/feed.json' : PAGES_FEED_URL
}

export function parseFeedJson(raw: unknown): Feed | null {
  if (!raw || typeof raw !== 'object') return null
  const f = raw as Partial<Feed>
  if (!Array.isArray(f.items)) return null
  const items = f.items
    .filter((i): i is FeedItem => !!i && typeof i.title === 'string' && typeof i.summary === 'string')
    .slice(0, 20)
    .map((i, idx) => ({ ...i, rank: idx + 1 }))
  if (items.length === 0) return null
  return {
    schema: String(f.schema ?? ''),
    source: String(f.source ?? ''),
    fetchedAt: String(f.fetchedAt ?? ''),
    items,
  }
}

export async function fetchFeed(url: string): Promise<Feed> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    // GitHub Pages caches for ~10 minutes; a coarse cache-buster keeps it fresh
    // without defeating the CDN.
    const bust = Math.floor(Date.now() / 300000)
    const sep = url.includes('?') ? '&' : '?'
    const res = await fetch(`${url}${sep}t=${bust}`, { signal: ctrl.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const feed = parseFeedJson(await res.json())
    if (!feed) throw new Error('피드 형식 오류')
    return feed
  } finally {
    window.clearTimeout(timer)
  }
}
