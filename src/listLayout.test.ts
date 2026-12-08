import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { BODY_LINES, LINE_WIDTH, lineWidth, paginate, renderHeader, renderListBody, wrap } from './listLayout.ts'

const sample = [
  'Show GN: awesome-happywan-prompts — 45초 원테이크 AI 영상 HappyWan 실전 프롬프트 150+ 오픈소스 아카이브',
  '21년 된 Linux 커널 결함, 조작된 IPv6 패킷으로 방화벽 우회 가능',
  'Ask HN: AI "활용 능력"은 별 의미가 없을까요?',
  'Supercalifragilisticexpialidocious-and-a-very-long-unbroken-identifier-name-here',
  '짧은 제목',
]
const fromFeed = existsSync('public/feed.json')
  ? (JSON.parse(readFileSync('public/feed.json', 'utf8')).items as Array<{ title: string }>).map((i) => i.title)
  : []
const entries = [...sample, ...fromFeed, ...sample, ...sample].map((title, i) => ({ rank: i + 1, title }))

test('wrap keeps every line within the width', () => {
  for (const e of entries) for (const line of wrap(e.title, 500)) assert.ok(lineWidth(line) <= 500, line)
})

test('every page fits: line count and pixel width', () => {
  const pages = paginate(entries)
  for (let c = 0; c < entries.length; c++) {
    const lines = renderListBody(entries, c, pages).split('\n')
    assert.ok(lines.length <= BODY_LINES, `cursor ${c}: ${lines.length} lines`)
    for (const l of lines) assert.ok(lineWidth(l) <= LINE_WIDTH, `${lineWidth(l)}px: ${l}`)
    assert.equal(lines.filter((l) => l.startsWith('▶ ')).length, 1)
  }
})

test('pages cover every entry once, in order, and titles appear in full', () => {
  const pages = paginate(entries)
  assert.equal(pages[0][0], 0)
  assert.equal(pages.at(-1)![1], entries.length)
  for (let i = 1; i < pages.length; i++) assert.equal(pages[i][0], pages[i - 1][1])
  for (const [s] of pages) {
    const flat = renderListBody(entries, s, pages).replace(/^▶ /, '').split('\n').map((l) => l.trim()).join(' ')
    const e = entries[s]
    assert.ok(flat.replace(/\s+/g, '').includes(`${e.rank}.${e.title}`.replace(/\s+/g, '')), e.title)
  }
})

test('header fits on one line', () => {
  assert.ok(lineWidth(renderHeader('GeekNews  12/08 11:31 (오프라인)', '5/5')) <= LINE_WIDTH)
})
