import {
  CreateStartUpPageContainer,
  RebuildPageContainer,
  TextContainerProperty,
  TextContainerUpgrade,
} from '@evenrealities/even_hub_sdk'

export type LensBridge = {
  createStartUpPageContainer: (page: CreateStartUpPageContainer) => Promise<number>
  rebuildPageContainer: (page: RebuildPageContainer) => Promise<boolean>
  textContainerUpgrade: (update: TextContainerUpgrade) => Promise<boolean>
}

const W = 576
const H = 288
/** One text line (27px) plus a little air. */
const HEADER_H = 30

export const HEADER_ID = 1
export const HEADER_NAME = 'header'
export const LIST_ID = 2
export const LIST_NAME = 'topics'
export const DETAIL_ID = 3
export const DETAIL_NAME = 'detail'

export type Page = { containerTotalNum: number; textObject: TextContainerProperty[] }

/** Dim header line + topic list body. The body takes the input. */
export function listPage(header: string, body: string): Page {
  return {
    containerTotalNum: 2,
    textObject: [
      new TextContainerProperty({
        xPosition: 0,
        yPosition: 0,
        width: W,
        height: HEADER_H,
        borderWidth: 0,
        paddingLength: 0,
        containerID: HEADER_ID,
        containerName: HEADER_NAME,
        content: header,
        textColor: 2,
        isEventCapture: 0,
      }),
      new TextContainerProperty({
        xPosition: 0,
        yPosition: HEADER_H,
        width: W,
        height: H - HEADER_H,
        borderWidth: 0,
        paddingLength: 0,
        containerID: LIST_ID,
        containerName: LIST_NAME,
        content: body,
        textColor: 4,
        isEventCapture: 1,
      }),
    ],
  }
}

/** Full-screen text. Overflow is scrolled by the firmware; boundaries come back as SCROLL events. */
export function detailPage(text: string): Page {
  return {
    containerTotalNum: 1,
    textObject: [
      new TextContainerProperty({
        xPosition: 0,
        yPosition: 0,
        width: W,
        height: H,
        borderWidth: 0,
        paddingLength: 0,
        containerID: DETAIL_ID,
        containerName: DETAIL_NAME,
        content: text,
        textColor: 4,
        isEventCapture: 1,
      }),
    ],
  }
}

export function messagePage(text: string): Page {
  return detailPage(text)
}

export async function createPage(bridge: LensBridge, page: Page): Promise<boolean> {
  const r = await bridge.createStartUpPageContainer(new CreateStartUpPageContainer(page))
  return r === 0
}

export async function rebuildPage(bridge: LensBridge, page: Page): Promise<boolean> {
  const ok = await bridge.rebuildPageContainer(new RebuildPageContainer(page))
  return ok !== false
}

/** Replace the text of one container on the current page. */
export async function updateText(bridge: LensBridge, id: number, name: string, content: string): Promise<boolean> {
  const ok = await bridge.textContainerUpgrade(new TextContainerUpgrade({ containerID: id, containerName: name, content }))
  return ok !== false
}
