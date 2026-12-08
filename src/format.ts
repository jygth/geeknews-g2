import type { FeedItem } from './feed'

/** Docs: create/rebuild accept up to 1000 characters of text content. */
export const TEXT_MAX = 950

export function truncate(s: string, max: number): string {
  const chars = Array.from(s)
  if (chars.length <= max) return s
  return chars.slice(0, max - 1).join('') + '…'
}

/** "2026-12-06T20:32:12+09:00" -> "12/06 20:32" in the phone's local time. */
export function shortTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** Left part of the list header. */
export function listHeaderLeft(fetchedAt: string, stale: boolean): string {
  return `GeekNews  ${shortTime(fetchedAt)}${stale ? ' (오프라인)' : ''}`
}

export function detailText(item: FeedItem, total: number): string {
  const head = `[${item.rank}/${total}] ${shortTime(item.published)}`
  const body = `${head}\n${item.title}\n\n${item.summary}`
  return truncate(body, TEXT_MAX)
}
