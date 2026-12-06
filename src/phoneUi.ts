import type { Feed } from './feed'
import { shortTime } from './format'

export type PhoneState = {
  feed: Feed | null
  error: string | null
  offline: boolean
  loading: boolean
  openIndex: number
}

type Handlers = {
  onRefresh: () => void
  onOpen: (index: number) => void
  onBackToList: () => void
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export function mountPhoneUi(root: HTMLElement, h: Handlers) {
  root.innerHTML = `
    <div class="panel">
      <header class="hero">
        <div>
          <h1>GeekNews G2</h1>
          <p class="sub" id="status">불러오는 중…</p>
        </div>
        <button id="refresh" type="button">새로고침</button>
      </header>
      <section class="help">
        <b>안경 조작</b> 스와이프: 목록 이동 · 탭: 요약 열기<br />
        요약에서 스와이프: 스크롤, 끝에서 한 번 더 넘기면 다음 토픽 · 탭: 목록으로 · 목록에서 더블탭: 종료
      </section>
      <ol id="items" class="items"></ol>
      <p class="foot">GeekNews 공식 RSS의 최신 토픽 20개입니다. 요약은 RSS에 실린 앞부분입니다. 비공식 앱입니다.</p>
    </div>`
  const status = root.querySelector<HTMLElement>('#status')!
  const list = root.querySelector<HTMLOListElement>('#items')!
  const btn = root.querySelector<HTMLButtonElement>('#refresh')!
  btn.addEventListener('click', () => h.onRefresh())
  list.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]')
    if (!li) return
    const i = Number(li.dataset.i)
    if (li.classList.contains('open')) h.onBackToList()
    else h.onOpen(i)
  })

  let lastKey = ''

  return {
    render(s: PhoneState): void {
      btn.disabled = s.loading
      const parts: string[] = []
      if (s.loading) parts.push('갱신 중…')
      if (s.feed) parts.push(`${shortTime(s.feed.fetchedAt)} 기준 ${s.feed.items.length}개`)
      if (s.offline) parts.push('저장본 표시')
      if (s.error) parts.push(`오류: ${s.error}`)
      status.textContent = parts.join(' · ') || '불러오는 중…'

      const key = (s.feed?.fetchedAt ?? '') + '|' + s.openIndex
      if (key === lastKey) return
      lastKey = key
      list.innerHTML = (s.feed?.items ?? [])
        .map(
          (it, i) => `
          <li data-i="${i}" class="${i === s.openIndex ? 'open' : ''}">
            <div class="t"><span class="r">${it.rank}</span>${esc(it.title)}</div>
            <div class="m">${esc(shortTime(it.published))} · ${esc(it.author)}</div>
            <div class="s">${esc(it.summary)}</div>
          </li>`,
        )
        .join('')
      list.querySelector('li.open')?.scrollIntoView({ block: 'nearest' })
    },
  }
}
