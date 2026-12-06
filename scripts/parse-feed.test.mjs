import { test } from 'node:test'
import assert from 'node:assert/strict'
import { htmlToText, parseFeed } from './parse-feed.mjs'

const xml = `<feed><entry>
  <title><![CDATA[Show GN: 테스트 &amp; 제목]]></title>
  <id>https://news.hada.io/topic?id=123</id>
  <published>2026-12-06T19:44:17+09:00</published>
  <author><name>neo</name></author>
  <content type='html'><![CDATA[<ul><li>첫째 &amp; <b>굵게</b></li><li>둘째<ul><li>하위</li></ul></li></ul>…]]></content>
</entry></feed>`

test('parses entries into items', () => {
  const [it] = parseFeed(xml)
  assert.equal(it.rank, 1)
  assert.equal(it.id, '123')
  assert.equal(it.title, 'Show GN: 테스트 & 제목')
  assert.equal(it.author, 'neo')
  assert.equal(it.link, 'https://news.hada.io/topic?id=123')
  assert.equal(it.summary, '• 첫째 & 굵게\n• 둘째\n  - 하위…')
})

test('paragraphs become lines', () => {
  assert.equal(htmlToText('<p>가</p><p>나&#x41;</p>'), '가\n나A')
})
