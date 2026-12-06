import type { FeedItem } from './feed'

/** Host limit for a list item is 63 UTF-8 bytes (about 20 Hangul). */
export const LIST_ITEM_MAX_BYTES = 63
/** Docs: create/rebuild accept up to 1000 characters of text content. */
export const TEXT_MAX = 950
export const LIST_MAX = 20

export function truncate(s: string, max: number): string {
  const chars = Array.from(s)
  if (chars.length <= max) return s
  return chars.slice(0, max - 1).join('') + '…'
}

const utf8 = new TextEncoder()
export function byteLength(s: string): number {
  return utf8.encode(s).length
}

/** Cut to at most maxBytes of UTF-8, ending with "…" when cut. */
export function truncateBytes(s: string, maxBytes: number): string {
  if (byteLength(s) <= maxBytes) return s
  const budget = maxBytes - byteLength('…')
  let out = ''
  let used = 0
  for (const ch of s) {
    const n = byteLength(ch)
    if (used + n > budget) break
    out += ch
    used += n
  }
  return out.replace(/\s+$/, '') + '…'
}

/** "2026-12-06T20:32:12+09:00" -> "12/06 20:32" in the phone's local time. */
export function shortTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function listItemName(item: FeedItem): string {
  return truncateBytes(`${item.rank}. ${item.title.replace(/\s+/g, ' ')}`, LIST_ITEM_MAX_BYTES)
}

export function listHeader(fetchedAt: string, count: number, stale: boolean): string {
  const t = shortTime(fetchedAt)
  return `GeekNews 최신 ${count}  ${t}${stale ? ' (오프라인)' : ''}`
}

export function detailText(item: FeedItem, total: number): string {
  const head = `[${item.rank}/${total}] ${shortTime(item.published)}`
  const body = `${head}\n${item.title}\n\n${item.summary}`
  return truncate(body, TEXT_MAX)
}

/** Resolve which list row was tapped. Index 0 may arrive as undefined (protobuf default). */
export function selectedIndex(
  ev: { currentSelectItemIndex?: number; currentSelectItemName?: string },
  names: string[],
): number {
  const idx = ev.currentSelectItemIndex
  if (typeof idx === 'number' && idx >= 0 && idx < names.length) return idx
  if (ev.currentSelectItemName) {
    const byName = names.indexOf(ev.currentSelectItemName)
    if (byName >= 0) return byName
  }
  return 0
}
