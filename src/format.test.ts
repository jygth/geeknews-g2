import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byteLength, detailText, listItemName, selectedIndex, truncate, truncateBytes, TEXT_MAX, LIST_ITEM_MAX_BYTES } from './format.ts'

const item = { rank: 3, id: '1', title: '아주 긴 제목 '.repeat(10), author: 'neo', published: '2026-12-06T20:32:12+09:00', link: '', summary: '• 요약 '.repeat(400) }

test('truncate counts code points and adds ellipsis', () => {
  assert.equal(truncate('가나다라', 4), '가나다라')
  assert.equal(truncate('가나다라마', 4), '가나다…')
})

test('list item names fit the list limit', () => {
  const name = listItemName(item)
  assert.ok(name.startsWith('3. '))
  assert.ok(byteLength(name) <= LIST_ITEM_MAX_BYTES)
})

test('detail text stays under the container limit', () => {
  const t = detailText(item, 20)
  assert.ok(t.startsWith('[3/20] '))
  assert.ok(Array.from(t).length <= TEXT_MAX)
})

test('selected index falls back to name, then 0', () => {
  const names = ['a', 'b', 'c']
  assert.equal(selectedIndex({ currentSelectItemIndex: 2 }, names), 2)
  assert.equal(selectedIndex({ currentSelectItemName: 'b' }, names), 1)
  assert.equal(selectedIndex({}, names), 0)
  assert.equal(selectedIndex({ currentSelectItemIndex: 9, currentSelectItemName: 'c' }, names), 2)
})

test('truncateBytes respects UTF-8 byte budget', () => {
  assert.equal(truncateBytes('abc', 63), 'abc')
  const cut = truncateBytes('가'.repeat(30), 63)
  assert.ok(byteLength(cut) <= 63)
  assert.ok(cut.endsWith('…'))
})
