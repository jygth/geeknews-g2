# GeekNews G2

GeekNews(news.hada.io)의 최신 토픽 20개와 한글 요약을 Even Realities G2 안경에서 읽는 비공식 Even Hub 앱입니다.

## 안경 조작

| 화면 | 동작 | 결과 |
| --- | --- | --- |
| 목록 | 스와이프 | 커서(▶) 이동. 화면 끝에서 다음/이전 쪽 |
| 목록 | 탭 | 요약 열기 |
| 목록 | 더블탭 | 종료 |
| 요약 | 스와이프 | 스크롤. 끝(처음)에서 한 번 더 넘기면 다음(이전) 토픽 |
| 요약 | 탭 / 더블탭 | 목록으로 (마지막에 읽던 토픽에 커서) |

폰 화면에도 같은 목록이 나오고, 항목을 누르면 안경에 그 요약이 열립니다.

## 데이터

- GeekNews는 CORS 헤더를 보내지 않고, 메인과 토픽 페이지는 자동 요청을 막습니다(403). 그래서 공개 RSS(`https://news.hada.io/rss/news`)를 씁니다.
- RSS에는 **최신순 20개**가 들어 있습니다. 메인 페이지의 점수 순위가 아닙니다.
- 요약은 RSS에 실린 앞부분(약 300자)입니다. 전문은 토픽 페이지에만 있습니다.
- GitHub Actions(`.github/workflows/feed.yml`)가 매시 17분에 RSS를 받아 `feed.json`으로 바꾸고 GitHub Pages에 올립니다. 앱은 `https://jygth.github.io/geeknews-g2/feed.json`을 읽습니다. Pages는 `Access-Control-Allow-Origin: *`를 보냅니다.
- 마지막으로 받은 피드는 Even 앱 저장소에 보관해, 네트워크가 없으면 저장본을 보여 줍니다.

## 개발

```powershell
npm install
npm run feed      # public/feed.json 생성 (개발 서버가 이 파일을 씀)
npm run dev       # http://127.0.0.1:5175
npm run simulate  # 시뮬레이터, 자동화 포트 9900
node scripts/sim-check.mjs   # 목록→요약→스크롤→복귀를 돌리고 docs/screens에 저장
npm test
```

## 배포

```powershell
npm run pack                                   # geeknews-g2-<버전>.ehpk
npx evenhub upload geeknews-g2-0.1.1.ehpk -m "변경 내용"
npx evenhub promote 0.1.1 --to beta
```

`app.json`의 `version`을 올린 뒤 pack 합니다.

## 호스트 제약 (시뮬레이터에서 확인)

- 기본 목록 위젯의 항목은 **63바이트**까지입니다(한글 약 20자). 넘으면 페이지 전체가 거부됩니다. 그래서 0.1.1부터 목록을 텍스트 컨테이너에 직접 그립니다. `@evenrealities/pretext`로 펌웨어 글꼴 폭을 재서 제목을 줄바꿈하고, 화면을 넘치지 않게 쪽을 나눕니다. 넘치지 않는 텍스트 컨테이너는 스와이프마다 SCROLL 이벤트를 주므로 이것으로 커서를 움직입니다.
- 텍스트 컨테이너는 넘치면 펌웨어가 스크롤하고, 경계에서 `SCROLL_TOP/BOTTOM_EVENT`가 `textEvent`로 옵니다.
- 목록 탭은 `listEvent`, 텍스트 화면의 탭은 `sysEvent`로 옵니다.
