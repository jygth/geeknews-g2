// Atom feed -> plain items. No dependencies: the GeekNews feed is small and
// regular (every field is CDATA or a plain element).

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : m
    }
    return ENTITIES[code.toLowerCase()] ?? m
  })
}

function unwrap(s) {
  const m = s.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/)
  return m ? m[1] : decodeEntities(s)
}

function field(entry, tag) {
  const m = entry.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))
  return m ? unwrap(m[1]) : ''
}

/** GeekNews summary HTML -> readable plain text with bullets and line breaks. */
export function htmlToText(html) {
  let depth = 0
  let s = html.replace(/<(\/?)(ul|ol|li|p|div|h[1-6]|br|blockquote)\b[^>]*>/gi, (_, close, tag) => {
    tag = tag.toLowerCase()
    if (tag === 'ul' || tag === 'ol') {
      depth += close ? -1 : 1
      return '\n'
    }
    if (tag === 'li') return close ? '\n' : '\n' + '  '.repeat(Math.max(0, depth - 1)) + (depth > 1 ? '- ' : '• ')
    if (tag === 'br') return '\n'
    return '\n'
  })
  s = decodeEntities(s.replace(/<[^>]+>/g, ''))
  return s
    .split('\n')
    .map((line) => line.replace(/(\S)[ \t\u00a0]+/g, '$1 ').replace(/\s+$/, '').replace(/^(?!\s*- )\s+/, ''))
    .filter((line) => line.trim() !== '' && line.trim() !== '•' && line.trim() !== '-')
    .join('\n')
    .replace(/\n(…|\.\.\.)$/, '$1')
    .trim()
}

function topicId(id) {
  const m = id.match(/[?&]id=(\d+)/)
  return m ? m[1] : id
}

export function parseFeed(xml) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []
  return entries.map((entry, i) => {
    const id = topicId(field(entry, 'id'))
    return {
      rank: i + 1,
      id,
      title: decodeEntities(field(entry, 'title')).trim(),
      author: field(entry, 'name').trim(),
      published: field(entry, 'published') || field(entry, 'updated'),
      link: `https://news.hada.io/topic?id=${id}`,
      summary: htmlToText(field(entry, 'content')),
    }
  })
}
