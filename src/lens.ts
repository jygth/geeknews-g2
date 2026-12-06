import {
  CreateStartUpPageContainer,
  ListContainerProperty,
  ListItemContainerProperty,
  RebuildPageContainer,
  TextContainerProperty,
} from '@evenrealities/even_hub_sdk'

export type LensBridge = {
  createStartUpPageContainer: (page: CreateStartUpPageContainer) => Promise<number>
  rebuildPageContainer: (page: RebuildPageContainer) => Promise<boolean>
}

const W = 576
const H = 288
const HEADER_H = 34

export const LIST_ID = 2
export const LIST_NAME = 'topics'
export const DETAIL_ID = 3
export const DETAIL_NAME = 'detail'

type Page = { containerTotalNum: number; textObject?: TextContainerProperty[]; listObject?: ListContainerProperty[] }

/** Header line + scrollable list of topics. The list takes the input. */
export function listPage(header: string, names: string[]): Page {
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
        containerID: 1,
        containerName: 'header',
        content: header,
        textColor: 2,
        isEventCapture: 0,
      }),
    ],
    listObject: [
      new ListContainerProperty({
        xPosition: 0,
        yPosition: HEADER_H,
        width: W,
        height: H - HEADER_H,
        borderWidth: 0,
        paddingLength: 0,
        containerID: LIST_ID,
        containerName: LIST_NAME,
        itemContainer: new ListItemContainerProperty({
          itemCount: names.length,
          itemWidth: W,
          isItemSelectBorderEn: 1,
          itemName: names,
        }),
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
