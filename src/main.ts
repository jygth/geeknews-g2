import { OsEventTypeList, waitForEvenAppBridge, type EvenAppBridge } from '@evenrealities/even_hub_sdk'
import { collectEventTypes, isClick, isDoubleClick, isExit, CLICK_DEBOUNCE_MS } from './events'
import { feedUrl, fetchFeed, parseFeedJson, type Feed } from './feed'
import { detailText, listHeader, listItemName, selectedIndex } from './format'
import { createPage, detailPage, listPage, messagePage, rebuildPage } from './lens'
import { mountPhoneUi } from './phoneUi'

const CACHE_KEY = 'gn.feed.v1'
const REFRESH_AFTER_MS = 30 * 60 * 1000
const BRIDGE_TIMEOUT_MS = 3000
/** Ignore scroll-boundary events right after a page appears (the swipe that got us here). */
const SCROLL_GUARD_MS = 700

type View = { kind: 'loading' } | { kind: 'list' } | { kind: 'detail'; index: number }

let bridge: EvenAppBridge | null = null
let feed: Feed | null = null
let feedError: string | null = null
let offline = false
let loading = false
let lastFetchAt = 0
let view: View = { kind: 'loading' }
let pageCreated = false
let shownAt = 0
let lastClickAt = 0

const root = document.querySelector<HTMLElement>('#app')
if (!root) throw new Error('#app missing')

const ui = mountPhoneUi(root, {
  onRefresh: () => void refresh(true),
  onOpen: (index) => void showDetail(index),
  onBackToList: () => void showList(),
})

function refreshPhone(): void {
  ui.render({ feed, error: feedError, offline, loading, openIndex: view.kind === 'detail' ? view.index : -1 })
}

// ---- glasses rendering: one bridge call at a time ---------------------------

let chain: Promise<unknown> = Promise.resolve()

function withTimeout<T>(p: Promise<T>, label: string): Promise<T | false> {
  return new Promise((resolve) => {
    const t = window.setTimeout(() => {
      console.error('[gn] ' + label + ' timeout')
      resolve(false)
    }, BRIDGE_TIMEOUT_MS)
    p.then(
      (v) => {
        window.clearTimeout(t)
        resolve(v)
      },
      (err) => {
        window.clearTimeout(t)
        console.error('[gn] ' + label + ' failed', err)
        resolve(false)
      },
    )
  })
}

function present(page: ReturnType<typeof listPage>): Promise<void> {
  const run = async () => {
    if (!bridge) return
    const b = bridge
    let ok: boolean | false
    if (!pageCreated) {
      ok = await withTimeout(createPage(b, page), 'createStartUpPageContainer')
      // Even if create failed, never create twice: recover with rebuild.
      pageCreated = true
      if (!ok) ok = await withTimeout(rebuildPage(b, page), 'rebuildPageContainer')
    } else {
      ok = await withTimeout(rebuildPage(b, page), 'rebuildPageContainer')
    }
    if (ok) shownAt = Date.now()
    else console.error('[gn] page update rejected by host')
  }
  const next = chain.then(run, run)
  chain = next
  return next
}

function itemNames(): string[] {
  return feed ? feed.items.map(listItemName) : []
}

async function showList(): Promise<void> {
  if (!feed) {
    view = { kind: 'loading' }
    refreshPhone()
    const msg = feedError ? `GeekNews\n\n불러오기 실패: ${feedError}\n\n탭하면 다시 시도합니다.` : 'GeekNews\n\n불러오는 중…'
    await present(messagePage(msg))
    return
  }
  view = { kind: 'list' }
  refreshPhone()
  await present(listPage(listHeader(feed.fetchedAt, feed.items.length, offline), itemNames()))
}

async function showDetail(index: number): Promise<void> {
  if (!feed || feed.items.length === 0) return
  const i = Math.max(0, Math.min(feed.items.length - 1, index))
  view = { kind: 'detail', index: i }
  refreshPhone()
  await present(detailPage(detailText(feed.items[i], feed.items.length)))
}

// ---- data -------------------------------------------------------------------

async function loadCache(): Promise<void> {
  if (!bridge) return
  try {
    const raw = await bridge.getLocalStorage(CACHE_KEY)
    if (raw) {
      const cached = parseFeedJson(JSON.parse(raw))
      if (cached) {
        feed = cached
        offline = true // until a fresh fetch succeeds
      }
    }
  } catch (err) {
    console.warn('[gn] cache read failed', err)
  }
}

async function refresh(userAsked = false): Promise<void> {
  if (loading) return
  loading = true
  refreshPhone()
  try {
    const fresh = await fetchFeed(feedUrl())
    const changed = !feed || feed.fetchedAt !== fresh.fetchedAt || offline
    feed = fresh
    feedError = null
    offline = false
    lastFetchAt = Date.now()
    void bridge?.setLocalStorage(CACHE_KEY, JSON.stringify(fresh))
    // Do not yank the reader out of an article; the list updates when they return.
    if (view.kind !== 'detail' && (changed || userAsked)) await showList()
  } catch (err) {
    feedError = err instanceof Error ? (err.name === 'AbortError' ? '시간 초과' : err.message) : String(err)
    console.warn('[gn] feed fetch failed:', feedError)
    if (feed) offline = true
    if (view.kind !== 'detail') await showList()
  } finally {
    loading = false
    refreshPhone()
  }
}

// ---- input ------------------------------------------------------------------

function onHubEvent(event: Parameters<Parameters<EvenAppBridge['onEvenHubEvent']>[0]>[0]): void {
  const types = collectEventTypes(event)
  if (types.length === 0) return
  console.log('[gn] event', view.kind, types.join(','))

  if (types.includes(OsEventTypeList.FOREGROUND_ENTER_EVENT)) {
    if (Date.now() - lastFetchAt > REFRESH_AFTER_MS) void refresh()
    return
  }
  if (isExit(types)) return

  const scrollDown = types.includes(OsEventTypeList.SCROLL_BOTTOM_EVENT)
  const scrollUp = types.includes(OsEventTypeList.SCROLL_TOP_EVENT)

  if (view.kind === 'detail') {
    if (scrollDown || scrollUp) {
      // Reached the end (or top) of this summary: swipe again to move on.
      if (Date.now() - shownAt < SCROLL_GUARD_MS) return
      const next = view.index + (scrollDown ? 1 : -1)
      if (feed && next >= 0 && next < feed.items.length) void showDetail(next)
      return
    }
    if (isDoubleClick(types) || isClick(types)) {
      if (debounced()) return
      void showList()
    }
    return
  }

  if (view.kind === 'list') {
    if (isDoubleClick(types)) {
      void bridge?.shutDownPageContainer(1)
      return
    }
    if (isClick(types) && event.listEvent) {
      if (debounced()) return
      void showDetail(selectedIndex(event.listEvent, itemNames()))
    }
    return
  }

  // loading / error screen
  if (isDoubleClick(types)) {
    void bridge?.shutDownPageContainer(1)
    return
  }
  if (isClick(types) && !debounced()) void refresh(true)
}

function debounced(): boolean {
  const now = Date.now()
  if (now - lastClickAt < CLICK_DEBOUNCE_MS) return true
  lastClickAt = now
  return false
}

async function boot(): Promise<void> {
  refreshPhone()
  bridge = await waitForEvenAppBridge()
  await loadCache()
  await showList()
  bridge.onEvenHubEvent(onHubEvent)
  await refresh()
  console.log('[gn] ready', feed ? feed.items.length : 0)
}

void boot()
