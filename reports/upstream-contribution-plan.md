# FaceClaw 원본 기여 계획 (laerad777/faceclaw → jimrandomh/faceclaw)

작성: 2026-12-04 · 기준: `upstream/main` 9d8d2509, `origin/main` 4d30a5e9 (원본보다 16커밋 앞, 101파일 +4076/−166)
원본 저장소에는 아무것도 올리지 않았다. 초안은 포크 브랜치와 이 문서뿐이다.

## 1. 원본의 기여 관행 (공개 자료)

### README "Contributing"
| 항목 | 원문 요지 | 우리에게 뜻하는 것 |
|---|---|---|
| 태도 | "Be bold… without worrying about whether other people will like your version", 쓸모 있으면 PR | 포크 운영 자체는 환영. 보낼 것만 고르면 된다 |
| 저작권 | "only contribute code that you wrote (or prompted an agent to write), hold the copyright to" | AI가 쓴 코드도 허용. 형님 명의로 저작권을 가져야 함 |
| 실기기 | "have tested on physical hardware under real-world conditions" | 앱 동작이 바뀌는 PR은 형님 실기기 확인 필수 |
| 개인정보 | 제3자 API·서비스 연동 시 PRIVACY 수정, 제공자 정책 링크 | 아래 후보 중 해당 없음(음성 언어 설정도 기존 제공자만 사용) |
| 소통 | Discord 서버(https://discord.gg/XVFDFSwek3) | 큰 설계는 이슈/Discord로 먼저 묻는 편이 안전 |
| 펌웨어 | g2flash 쪽은 "more caution" | 이번 계획은 펌웨어를 건드리지 않음 |

CLAUDE.md 규칙 중 PR에 직접 걸리는 것: 매직 넘버 금지(상수/enum), 화면 문구 최소화, 다른 코드베이스와 공유하는 값은 양쪽에 동기화 주석. AGENTS.md는 없음.
CI(`.github/workflows/tests.yml`): `npm ci && npm test`, `npm run test:kotlin`(JDK 17), stats-server. 외부 PR은 CI 실행에 승인이 필요하다(#72 리뷰에 "waiting for approval").

### 최근 병합된 외부 PR 10건
| PR | 제목 | 크기 | 생성→병합 | 리뷰 방식 |
|---|---|---|---|---|
| #72 | Draw Persian/Arabic/Hebrew text in EvenHub containers | 6파일 +474/−7 | 1일 | Claude 리뷰 `<details>`, "small fixes before merge" 2건 |
| #69 | Android document picker for EvenHub apps | 6파일 +642/−7 | 당일 | Claude Code 리뷰, tsc/test/lint/Kotlin 컴파일 확인 후 병합 |
| #68 | Calendar: include the end of each event… | 8파일 +211/−30 | 2일 | Claude 리뷰, "looks good, merging" |
| #64 | Glanceboard: configurable head-tilt angle… | 21파일 +960/−36 | 10일 | 버그 6건 지적 → 저자가 UI를 직접 단순화해 병합 |
| #61 | Don't need an Activity to check granted permissions | 4파일 +90/−1 | 당일 | 짧은 Claude Code 리뷰 |
| #60 | Read and show the charging case battery | 20파일 +511/−11 | 1일 | 리뷰 → 기여자가 실기기 후속 보고 |
| #57 | OpenAI-compatible assistant providers + Venice | 25파일 +1887/−41 | 1일 | PRIVACY·문서 갱신 포함 |
| #55 | fix(notifications): rebind the listener… | 1파일 +40 | 2일 | "Opus 5.5 PR review" 10건 지적 뒤 병합 |
| #54 | fix(notifications): keep the colors… | 1파일 +74/−7 | 2일 | 변경 요청 후 병합 |
| #51 | Fix the Android build on Windows | 4파일 +23/−5 | 당일 | 코멘트 없이 병합 |

관찰:
- 병합까지 중앙값 약 1일. 작은 수정은 당일.
- 저자는 거의 모든 PR에 AI(Claude Code / Opus) 리뷰를 `<details>` 블록으로 붙인다. 리뷰는 줄 번호까지 짚는 꼼꼼한 형식이고 "fix before merge"와 "can follow later"를 나눈다.
- 본문 형식: 문제 → 해결 → 검증. 검증에는 실기기 모델명("Verified by build and install on a OnePlus 13")이나 테스트 수를 적는다. 스크린샷 표(#54)도 쓰인다.
- 제목: 문장형 명령문, 마침표 없음. 접두어(`fix(...)`)는 일부만 쓴다.
- 저자가 직접 단순화하거나 rebase해서 병합하기도 한다(#64, #30, #26). GitHub에 merged로 안 잡히는 경우가 있다.

### 닫힌(미병합) 외부 PR과 이유
| PR | 크기 | 결과·이유 | 교훈 |
|---|---|---|---|
| #25 독립 APK 앱/SDK | 240파일 +15k | "hefty piece of architecture… premature", ios-port·on-glasses animation 계획과 충돌 | 큰 구조 변경은 먼저 묻는다 |
| #52 Open-Meteo 날씨 | 16파일 +1.1k | 저자가 같은 기능을 먼저 구현해 중복 | 겹치는 작업은 이슈/Discord로 먼저 확인 |
| #65/#66 Amazfit 리모컨 | 55파일 +16.8k | 당일 닫힘, 코멘트 없음(이유 미공개) | 지나치게 큰 PR은 피한다 |
| #58 Android file picker | 5파일 +181 | 빈 본문, 당일 닫힘. 이후 #69가 같은 기능으로 병합 [추정: 대체됨] | 본문 없는 PR은 피한다 |
| #30, #26 | — | 닫혔지만 실제로는 저자가 rebase해서 반영 | "닫힘"이 곧 거절은 아님 |

### 우리 변경과 겹치는 열린 PR·이슈
| 번호 | 내용 | 겹침 |
|---|---|---|
| 이슈 #53 (2026-10-23, 열림, 답 없음) | "Localization (i18n) support": 문자열 추출, Crowdin 제안, zh-CN 번역 자원 | (가) 다국어와 정면으로 겹침. 우리 사전 문의의 근거 |
| PR #72 (병합) | TtfFont에 RTL 셰이핑 추가 | (나) 글꼴: 스크립트 지원을 받아들인 선례이자 같은 파일(ttf-font.ts)을 고친 기록 |
| PR #73 (열림) | HMR, 88파일. 런처·셸·앱 표시 코드를 건드림 | (다) 런처, (라) 테마와 충돌 위험 |
| 이슈 #2 (닫힘) | 컨테이너 애니메이션·스타일 맞추기 | (라) 테마: 저자가 화면 스타일을 직접 다루는 중 |
| 이슈 #38 (열림) | lint·strict TS·300줄 제한 제안 | 직접 겹침 없음 |
| 런처 폴더(원본 기능) | `launcher-folders.ts`, Games/Prototypes 기본 폴더 | (다): 원본은 "숨김" 대신 "폴더로 치우기"를 이미 제공 |
| 테마/글꼴/설정 관련 열린 PR | 없음 | — |

## 2. 포크 차이를 기능 덩어리로 나누기

| 덩어리 | 주요 파일 | 대략 크기 | 성격 |
|---|---|---|---|
| (가) 다국어 틀 + 한국어 표 | `app/i18n/ko.ts`(450), `i18n/phone-localize.ts`(43), `phone-ui/*.ts` 13곳(각 +2), `ui/menu.ts`, `shell/chrome-layer.ts`, `shell/shell.ts`, `dashboard-settings.ts`의 `tr()` | ~25파일 ~650줄 | 틀은 누구에게나 유용. 한국어 기본값은 형님용 |
| (가-2) 음성 인식 언어 설정 | `ui/speech-language.ts`(37), 두 컨트롤러 1줄씩 | 3~5파일 ~60줄 | 누구에게나 유용(원본은 Whisper 서버만 언어 지정 가능) |
| (나) UI 글꼴의 한글 | `graphics/hangul-glyphs.ts`(137), `bdffont.ts`/`ttf-font.ts`/`ui-fonts.ts`(+34), `tests/helpers/lvgl-font.cjs`(97). 작업 브랜치 `feat/korean-ttf-font`(포크 PR #8): Noto Sans KR 굵기 2종, 24파일 +993, TTF 각 ~490KB | 1단계 ~270줄 / 2단계 +1MB | 한국어(나아가 CJK) 사용자 모두에게 유용 |
| (다) 런처 앱 표시·숨김 | `apps/launcher/app-visibility.ts`(111), 컨트롤러, `settings-menus.ts`, 폰 설정 스위치 | ~10파일 ~300줄 | 숨김 기능은 보편적. "기본 7개만" 설정은 형님용 |
| (라) 화면 모양 | `ui/fork-hud/*` 9파일(~880줄), `settings-layout.ts`, 아이콘 그리드 | ~1000줄 | 이 모양 자체는 형님 취향. 바꿀 "지점"만 제안 가치 있음 |
| (마) 버그·테스트 수정 | Kotlin 테스트 경쟁 상태 2건(+51/−11), route-follower 이분 탐색 + Windows 테스트(4파일 +65/−13), 포크 PR #1·#2(Windows·추종 지도) | 작음 | 누구에게나 유용 |
| (마′) iOS 순환 import | 포크 main에서만 발생(다른 작업이 수정 중) | — | 포크 변경이 만든 결함 [추정]. 원본 main에는 해당 코드가 없어 원본에 보낼 것이 없음 |
| (바) 형님 전용 | 한국어 기본값, R1 기본 입력, popup 스위처 기본값, 기본 7앱, 간결 HUD·R1 빠른 메뉴, "Advanced" 접기(`settings-layout.ts`), 비서 한국어 응답(`prompts.ts`), 청취 민감도, 미리보기 스크립트·PNG(~770줄), iOS 시뮬레이터 CI(297줄) | ~2000줄 | 포크에만 둠 |

## 3. 덩어리별 판단

| 덩어리 | 원본에 보낼 가치 | 원본 설계와 맞나 | 크기 | 선행 조건 | 거절 위험 | 권장 순서 |
|---|---|---|---|---|---|---|
| (마) Kotlin 테스트 경쟁 상태 수정 | 중: CI 불안정 해소 | 맞음. 테스트만 바뀌고 앱 코드는 그대로 | 2파일 +51/−11 | 없음 | **낮음** | **1** (초안 완료) |
| (다) 런처 앱 숨김 | 중상: 앱이 30개에 가까워 정리 수요가 있음 | 대체로 맞음. 폴더와 같은 settings-store JSON, 같은 변경 브로드캐스트를 씀. 기본값은 숨김 없음 | 11파일 +169/−16 | 형님 실기기 확인 | **낮음~중**(저자가 "폴더로 충분" 판단 가능) | **2** (초안 완료) |
| (마) route-follower 이분 탐색, Windows 테스트 | 중: 긴 경로에서 매 GPS마다 전체 재탐색을 없앰. #51처럼 Windows 수정이 병합된 선례 | 맞음 | 4~6파일 ~60줄 | Windows 실행 확인, 실제 내비 1회 | 낮음 | 3 |
| (가-2) 음성 인식 언어 설정 | 높음: 비영어 사용자의 클라우드 STT 정확도 | 맞음. `ConfigSettingEnum` 하나. 기본값은 "자동"(현재 동작 유지)으로 바꿔서 보냄 | ~5파일 ~80줄 | 형님 한국어 받아쓰기 실기기 확인 | 낮음 | 4 |
| (나) 1단계: UI 글꼴에서 번들 Source Han Sans로 한글 대체 | 높음: 지금 원본 UI는 한글 알림·제목이 깨짐 [추정: BDF/TTF에 한글이 없음] | 맞음. 원본이 이미 번들한 `SourceHanSansSC-Light-20.lvgl.bin`(EvenHub CJK용)을 재사용하고 #72의 스크립트 지원 선례가 있음 | ~6파일 ~270줄 | (가) 없이도 독립. 실기기 한글 알림 확인 | 낮음~중 | 5 (사전 문의 답 받은 뒤) |
| (나) 2단계: Noto Sans KR 굵기·크기 | 중: 큰 글씨·굵은 한글 | 부분적으로 맞음. APK가 ~1MB 커짐, OFL 라이선스·ACKNOWLEDGEMENTS 필요 | 24파일 +993, TTF 2개 | 1단계 병합 | 중(용량) | 6 (저자 의견 따라) |
| (가) 다국어 틀 + 한국어 | 높음: 이슈 #53 수요 | 방향은 맞지만 설계 합의가 필요함: 영어 원문을 키로 쓰는 `tr()`, 표 위치, 기본 언어(시스템 따름), 폰 XML 처리 방식. 포크 구현은 `ko` 하드코딩이라 일반화해야 함 | 일반화하면 ~30파일 ~700줄 | **사전 문의**, (나) 1단계 | 중: 많은 파일을 건드려 #73과 충돌 | 7 (이슈 #53 댓글로 설계 합의 뒤) |
| (라) 테마 지점 | 중 | 원본에는 아직 이런 개념이 없음. 회색 값 리터럴이 수백 곳에 흩어져 있음(아래 4절) | 1차 PR ~150줄 | **이슈로 먼저 문의** | 중~높음(저자가 애니메이션·스타일 작업 중, #73과 충돌) | 8 |
| (바) 형님 전용 | 없음 | — | — | — | — | 포크에만 둠 |

## 4. (라) 테마 지점 설계안 (원본 코드 구조 기준)

현재 원본 구조:
| 요소 | 지금 위치 | 바꾸기 쉬운가 |
|---|---|---|
| 색(회색 단계) | `drawText(font, x, y, text, 220)` 같은 리터럴. `app/ui`·`app/apps`에 `drawText` 593곳. 많이 쓰는 값: 220(52회), 110(50), 150(35), 140(26) | 어렵다. 의미 없는 숫자가 흩어져 있고, CLAUDE.md "매직 넘버 금지" 규칙과도 어긋난다 |
| 글꼴 | `graphics/ui-fonts.ts` `getDefaultSmallFont/Medium/Large`, 글꼴 선택기(`ui/font-picker.ts`) | 이미 한곳에서 바뀜 |
| 아이콘 | `graphics/icons.ts` `ICON_SVGS`, `renderIcon(name, size)` | 이름→SVG 표 하나라서 덮어쓰기 지점만 추가하면 됨 |
| 조작 표기 | `ui/gestures.ts` `GESTURE_*` 상수, `gestureHints(pairs)` | 한곳이지만 글자(●, ▲▼)로 고정돼 있음 |

제안하는 최소 구조(1차 PR):
1. `app/ui/palette.ts`: 의미 이름이 붙은 회색 단계. `text`(200), `textSelected`(255), `textDim`(150), `textDisabled`(70), `border`(72) 등을 `as const` 객체로 두고 `currentPalette()`로 읽는다. 1차 PR은 `menu.ts`·`menu-core.ts`·`launcher-app.ts`의 리터럴만 이 이름으로 바꾸고 **화면 결과는 바이트 단위로 같게** 한다(테스트가 증명). 이것만으로도 매직 넘버 정리라는 원본 규칙에 맞는 리팩터다.
2. `gestureHints`에 표기 방식 하나를 둔다: 기호(기본) / 단어. 단어 표기는 (가) 번역 표와 연결된다. 포크의 `trHints()`가 이 방식을 이미 쓰고 있다.
3. `renderIcon`의 덮어쓰기 표(`registerIconOverride(name, svg)`)는 2차로 미룬다. 수요가 확인되면 추가한다.
4. 간결 HUD 같은 화면 배치 자체는 테마에 넣지 않는다. 포크 전용으로 남긴다.

**권고: 이슈로 먼저 묻는다.**
근거:
- #25가 "premature architecture… clash with animation plans"로 거절됐다. 저자는 on-glasses 애니메이션·display-list 작업을 진행 중이고, 스타일 맞추기도 직접 다룬다(#2).
- 회색 리터럴 정리는 많은 파일을 건드린다. 열린 #73(88파일)과 충돌할 가능성이 크다.
- 반면 "매직 넘버를 이름 있는 상수로" 바꾸는 작은 리팩터는 CLAUDE.md 규칙에 맞는다. 그래서 동의를 받으면 1번만 담은 작은 PR로 시작하는 것이 안전하다.
- 사전 문의 메시지(`upstream-pr-drafts/preliminary-inquiry.md`)에 이 질문을 함께 넣었다.

## 5. 각 PR이 원본 규칙을 지키려면

| PR | 형님이 직접 할 실기기 테스트 | PRIVACY | 저작권·AI 고지 |
|---|---|---|---|
| `upstream/kotlin-test-races` | 해당 없음(테스트 코드만 바뀜). 본문에 그렇게 밝힘 | 수정 없음 | 아래 공통 |
| `upstream/launcher-hide-apps` | G2+Android: ① 설정 > Customization > Launcher apps에서 앱 2개 끄기 → 그리드에서 사라짐 ② 폴더(Games) 안 앱을 모두 끄면 폴더 칸이 사라짐 ③ 다시 켜면 돌아옴 ④ 앱 재시작 뒤에도 유지 ⑤ 워치 리모컨 목록 반영(워치가 있으면) ⑥ 숨긴 앱을 음성 비서로 열기 ⑦ 숨긴 앱의 백그라운드 기능(예: 타이머 알람)이 계속 동작. iPhone이 있으면 ①·④ 반복 | 수정 없음 | 아래 공통 |
| route-follower / Windows | 실제 경로 안내 1회, Windows에서 `npm test` | 없음 | 공통 |
| 음성 인식 언어 | 한국어로 클라우드 STT(ElevenLabs/OpenAI/Soniox 중 쓰는 것) 받아쓰기 | 기존 제공자에 언어 코드만 추가로 보냄. 수정 불필요 [판단] | 공통 |
| (나) 글꼴 | 한글 알림·앱 제목이 안경에 제대로 보이는지 사진으로 남기기 | 없음. 2단계는 ACKNOWLEDGEMENTS.md에 OFL 추가 | 공통 + 글꼴 출처·라이선스 |
| (가) 다국어 | 한국어/영어 전환, 폰 화면 전부 훑기 | 없음 | 공통 |

공통 저작권·AI 고지:
- 초안 브랜치의 커밋 작성자는 `Jerome <221477575+laerad777@users.noreply.github.com>`로 바꿨다. 포크 원 커밋은 작성자가 `Cursor Agent`였다. 개인 메일(naver) 노출을 피하려고 GitHub noreply를 골랐다.
- PR 본문 끝에 한 줄을 넣는다: "Written with an AI coding agent at my direction; I reviewed it and hold the copyright. Contributed under GPLv3." README 문구 "prompted an agent to write"와 맞춘 것이다. 저자도 리뷰에 Claude를 쓰고 있어 숨길 이유가 없다.

## 6. 포크 유지 전략

| 원본에 반영되면 | 포크 차이 변화 |
|---|---|
| (마) 테스트·버그 수정 | 해당 커밋이 그대로 사라짐(~120줄) |
| (다) 숨김 | 포크의 `app-visibility.ts`를 원본 `hidden-apps.ts` 위에 얹는다. 첫 실행 때 "기본 7앱 외 숨김"을 한 번 써 넣는 몇 줄과 숨긴 앱 boot 생략(포크 전용)만 남는다. ~300줄 → ~60줄 |
| (가-2)(나)(가) | `tr()` 틀·글꼴·폰 지역화가 원본으로 가면 포크에는 한국어 기본값과 포크 전용 문구 번역만 남는다. ~1000줄 → ~150줄 + 번역 표 |
| (라) 지점 | 간결 HUD가 팔레트·힌트 지점을 쓰게 바꾸면 포크 HUD가 원본 화면 코드를 덜 고치게 된다(충돌 감소) |
| 전부 반영 시 [추정] | 추가 4076줄 중 약 40~45%가 줄어든다. 남는 것은 (바) 형님 전용(HUD, 기본값, 미리보기 도구, iOS CI) |

반영되지 않을 때:
- 그대로 포크에 둔다. 원본 동기화는 지금처럼 `sync/upstream-*` 병합 브랜치로 한다.
- 충돌을 줄이려고 포크 변경을 새 파일(`fork-hud/`, `fork-settings.ts`, `i18n/`)에 몰고, 원본 파일에는 훅 한 줄만 두는 현재 방식을 유지한다.
- (가)가 거절되면 `tr()` 호출 지점을 최소화하고, 번역 표를 `i18n/`에만 두는 구조를 지킨다.
- (다)가 거절되면 원본 폴더 기능에 "숨김" 폴더를 두는 방식으로 대체할 수 있다.

## 7. 초안 상태

| 브랜치(포크) | 기반 | 내용 | 검증 |
|---|---|---|---|
| `upstream/kotlin-test-races` | upstream/main 9d8d2509 | 커밋 2개, 2파일 +51/−11. 포크 dd376d68·b7db1d3b를 재작성(작성자·메시지만 바꿈) | `npm test` 1524건 중 통과 1520·건너뜀 4·실패 0. `npm run test:kotlin`(testAndroidHostTest) BUILD SUCCESSFUL |
| `upstream/launcher-hide-apps` | upstream/main 9d8d2509 | 커밋 1개, 11파일 +169/−16. 원본 구조에 맞춰 새로 씀(숨김 집합 저장, 기본 숨김 없음, boot 생략 없음, Settings 패널은 앱 목록을 컨텍스트로 받음. 순환 import 없음) | `tsc --noEmit` 통과. `npm test` 1527건 중 통과 1523·건너뜀 4·실패 0(새 테스트 3건). `lint.sh`는 바꾼 파일에서 경고 0 |

- 두 브랜치 모두 `upstream/main`에서 새로 만들었다. 포크 main의 한국어·HUD 변경과 iOS 순환 import 결함은 들어 있지 않다.
- 펌웨어 파일은 건드리지 않았다.
- PR 본문 초안은 `reports/upstream-pr-drafts/`에 있다.

## 8. 형님이 정할 것
1. 커밋·PR 작성자 표기: `Jerome <…noreply…>`(현재)로 할지, 다른 이름이나 메일로 할지.
2. 실기기 테스트: 5절의 launcher 항목 ①~⑦을 해 주실지. 결과는 PR 본문의 "Tested on" 칸에 넣는다.
3. 사전 문의를 보낼지, 보낸다면 어디로 보낼지: 이슈 #53 댓글(공개, 다국어 수요자 zh-CN도 봄) / Discord / 새 이슈.
4. (다) 숨김에서 숨긴 앱의 백그라운드 동작을 원본 초안처럼 유지할지, 포크처럼 boot까지 생략하는 안을 저자에게 선택지로 제시할지.
5. (나) 2단계(Noto Sans KR, APK ~1MB 증가)를 원본에 제안할지, 포크에만 둘지.
6. 보내는 순서: 권장은 테스트 수정 → 런처 숨김 → (사전 문의 답) → 음성 언어 → 글꼴 1단계 → 다국어 → 테마.
