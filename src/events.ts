import { OsEventTypeList } from '@evenrealities/even_hub_sdk'

const CLICK = OsEventTypeList.CLICK_EVENT
const DOUBLE_CLICK = OsEventTypeList.DOUBLE_CLICK_EVENT
const SYSTEM_EXIT = OsEventTypeList.SYSTEM_EXIT_EVENT
const ABNORMAL_EXIT = OsEventTypeList.ABNORMAL_EXIT_EVENT

export interface EventEnvelope {
  eventType?: unknown
}

export interface HubEventLike {
  sysEvent?: EventEnvelope
  textEvent?: EventEnvelope
  listEvent?: EventEnvelope
  eventType?: unknown
}

/**
 * Normalize a raw eventType, including the SDK quirk where a click may arrive
 * as undefined or 0 (CLICK_EVENT).
 */
export function normalizeEventType(raw: unknown, missingAsClick = false): OsEventTypeList | null {
  if (raw === undefined || raw === null || raw === '') {
    return missingAsClick ? CLICK : null
  }
  const fromSdk = OsEventTypeList.fromJson(raw)
  if (fromSdk !== undefined) return fromSdk
  if (raw === 0 || raw === '0') return CLICK
  if (typeof raw === 'string') {
    const key = raw.trim().toUpperCase().replace(/[\s-]+/g, '_')
    if (key === 'CLICK' || key === 'CLICK_EVENT' || key === 'SINGLE_CLICK' || key === 'TAP') {
      return CLICK
    }
    if (key === 'DOUBLE_CLICK' || key === 'DOUBLE_CLICK_EVENT' || key === 'DOUBLETAP' || key === 'DOUBLE_TAP') {
      return DOUBLE_CLICK
    }
  }
  return null
}

function typesFromEnvelope(envelope: EventEnvelope | undefined, missingAsClick: boolean): OsEventTypeList[] {
  if (!envelope) return []
  const type = normalizeEventType(envelope.eventType, missingAsClick)
  return type == null ? [] : [type]
}

export function collectEventTypes(event: HubEventLike | null | undefined): OsEventTypeList[] {
  if (!event) return []
  const types: OsEventTypeList[] = []
  // Clicks often come as textEvent / sysEvent with eventType undefined or 0.
  types.push(...typesFromEnvelope(event.sysEvent, true))
  types.push(...typesFromEnvelope(event.textEvent, true))
  types.push(...typesFromEnvelope(event.listEvent, true))
  // Only honor a top-level eventType when it is actually present, so IMU / exit
  // payloads are not treated as clicks.
  const top = normalizeEventType(event.eventType, false)
  if (top != null) types.push(top)
  return types
}

export function isDoubleClick(types: OsEventTypeList[]): boolean {
  return types.includes(DOUBLE_CLICK)
}

export function isClick(types: OsEventTypeList[]): boolean {
  return types.includes(CLICK)
}

export function isExit(types: OsEventTypeList[]): boolean {
  return types.includes(SYSTEM_EXIT) || types.includes(ABNORMAL_EXIT)
}

export const CLICK_DEBOUNCE_MS = 350
