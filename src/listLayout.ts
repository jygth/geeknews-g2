import { getTextWidth } from '@evenrealities/pretext'

/**
 * Topic list drawn in a text container instead of the native list widget,
 * whose items are capped at 63 bytes (~20 Hangul). Titles are wrapped here
 * with the firmware's own font metrics so every line fits and the firmware
 * never has to scroll (a fitting text container reports every swipe as a
 * SCROLL_TOP/BOTTOM event, which moves our cursor).
 */

export const LINE_WIDTH = 576
/** Leave a few pixels so kerning differences never force a firmware wrap. */
const SAFE_WIDTH = LINE_WIDTH - 6
export const LINE_HEIGHT = 27
export const BODY_LINES = 9

const MARK = '▶ '
const MARK_W = getTextWidth(MARK)
const SPACE_W = getTextWidth(' ')
/** Spaces whose width is at least the marker's, so text lines up under it. */
const INDENT = ' '.repeat(Math.ceil(MARK_W / SPACE_W))
const INDENT_W = getTextWidth(INDENT)

/** Greedy wrap at spaces; a word wider than the line is split by characters. */
export function wrap(text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  const push = () => {
    if (line) lines.push(line)
    line = ''
  }
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? line + ' ' + word : word
    if (getTextWidth(candidate) <= maxWidth) {
      line = candidate
      continue
    }
    push()
    if (getTextWidth(word) <= maxWidth) {
      line = word
      continue
    }
    for (const ch of word) {
      if (line && getTextWidth(line + ch) > maxWidth) push()
      line += ch
    }
  }
  push()
  return lines.length ? lines : ['']
}

export type ListEntry = { rank: number; title: string }

/** Wrapped lines for one entry, without the leading marker/indent. */
function entryLines(e: ListEntry): string[] {
  // Hanging indent: continuation lines start under the title, not the number.
  const num = `${e.rank}. `
  const pad = ' '.repeat(Math.ceil(getTextWidth(num) / SPACE_W))
  const room = SAFE_WIDTH - Math.max(MARK_W, INDENT_W) - getTextWidth(pad)
  return wrap(e.title, room).map((line, i) => (i === 0 ? num : pad) + line)
}

/** Split entries into pages that each fit in `maxLines`. Returns [start, end) ranges. */
export function paginate(entries: ListEntry[], maxLines = BODY_LINES): Array<[number, number]> {
  const pages: Array<[number, number]> = []
  let start = 0
  let used = 0
  entries.forEach((e, i) => {
    const n = Math.min(entryLines(e).length, maxLines)
    if (i > start && used + n > maxLines) {
      pages.push([start, i])
      start = i
      used = 0
    }
    used += n
  })
  if (entries.length) pages.push([start, entries.length])
  return pages
}

export function pageOf(pages: Array<[number, number]>, index: number): number {
  const p = pages.findIndex(([s, e]) => index >= s && index < e)
  return p < 0 ? 0 : p
}

/** Body text for the page containing `cursor`, marker on the cursor's entry. */
export function renderListBody(entries: ListEntry[], cursor: number, pages = paginate(entries)): string {
  if (!entries.length) return ''
  const [s, e] = pages[pageOf(pages, cursor)]
  const out: string[] = []
  for (let i = s; i < e; i++) {
    entryLines(entries[i]).forEach((line, j) => {
      out.push((i === cursor && j === 0 ? MARK : INDENT) + line)
    })
  }
  return out.slice(0, BODY_LINES).join('\n')
}

/** "GeekNews 12/08 11:31" on the left, "3/20" pushed to the right edge. */
export function renderHeader(left: string, right: string): string {
  const gap = SAFE_WIDTH - getTextWidth(left) - getTextWidth(right)
  const spaces = Math.max(1, Math.floor(gap / SPACE_W))
  return left + ' '.repeat(spaces) + right
}

export function lineWidth(s: string): number {
  return getTextWidth(s)
}
