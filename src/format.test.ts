import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detailText, truncate, TEXT_MAX } from './format.ts'

const item = { rank: 3, id: '1', title: '아주 긴 제목 '.repeat(10), author: 'neo', published: '2026-12-06T20:32:12+09:00', link: '', summary: '• 요약 '.repeat(400) }

test('truncate counts code points and adds ellipsis', () => {
  assert.equal(truncate('가나다라', 4), '가나다라')
  assert.equal(truncate('가나다라마', 4), '가나다…')
})

test('detail text stays under the container limit', () => {
  const t = detailText(item, 20)
  assert.ok(t.startsWith('[3/20] '))
  assert.ok(Array.from(t).length <= TEXT_MAX)
})
