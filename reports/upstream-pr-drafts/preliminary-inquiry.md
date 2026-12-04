# 사전 문의 메시지 초안 (보내지 않음)

받는 곳 후보: 이슈 #53 "Localization (i18n) support" 댓글(권장. 공개라서 zh-CN 번역 희망자도 봄) / Discord / 새 이슈. 형님이 정한다.

---

## English (to send)

Hi Jim, I run a Korean fork of Faceclaw (laerad777/faceclaw) on a G2 with an R1 ring. Before opening PRs, I'd like to check whether two things would be welcome upstream, so I don't build something that clashes with your plans.

**1. Localization, as in #53.** My fork has three pieces:
- a small `tr()` layer: call sites keep their English text, and a per-language table maps it, so a missing entry stays English;
- Korean tables for the glasses UI and the phone pages;
- Hangul in the UI fonts, drawn from the Source Han Sans face Faceclaw already bundles for EvenHub.

If you're interested, I'd split this into small PRs: Hangul in the UI fonts first, then the `tr()` layer with the language following the phone's language, then the Korean table. Would you rather have the string tables in TS (as now) or JSON? And would you want a different approach for the phone XML pages?

**2. One place to change the look.** Gray levels are mostly literals at each `drawText` call. I'd like to propose named levels (text, selected, dim, disabled, border) in one module, plus a choice in `gestureHints` between glyphs and words. The first PR would only rename literals in the menu code, with pixel-identical output. I know you're working on animations and style matching, so tell me if this is better left alone for now.

Small, unrelated fixes (two Kotlin test races, launcher app hiding) will come as separate PRs either way.

Thanks for Faceclaw!

---

## 한국어 번역 (참고용)

짐, 안녕하세요. G2와 R1 링으로 Faceclaw 한국어 포크(laerad777/faceclaw)를 쓰고 있습니다. PR을 열기 전에, 두 가지를 원본에서 받아 주실 생각이 있는지 여쭤 봅니다. 계획과 부딪치는 것을 만들고 싶지 않아서입니다.

**1. 다국어 지원(#53).** 포크에는 세 부분이 있습니다.
- 작은 `tr()` 층: 호출 지점은 영어 문구를 그대로 두고, 언어별 표가 이를 바꿉니다. 표에 없는 문구는 영어로 남습니다.
- 안경 UI와 폰 화면의 한국어 표.
- UI 글꼴의 한글: Faceclaw가 EvenHub용으로 이미 번들한 Source Han Sans 글꼴로 그립니다.

관심이 있으시면 작은 PR로 나누겠습니다. 먼저 UI 글꼴의 한글, 다음으로 폰 언어를 따르는 `tr()` 층, 마지막으로 한국어 표입니다. 문자열 표는 지금처럼 TS가 좋으실지 JSON이 좋으실지, 폰 XML 화면은 다른 방식을 원하시는지 알려 주세요.

**2. 화면 모양을 한곳에서 바꾸는 지점.** 회색 단계가 대부분 `drawText` 호출마다 숫자로 적혀 있습니다. 이름 있는 단계(본문, 선택, 흐림, 비활성, 테두리)를 한 모듈에 모으고, `gestureHints`에서 기호 표기와 단어 표기를 고를 수 있게 하자고 제안하고 싶습니다. 첫 PR은 메뉴 코드의 숫자만 이름으로 바꾸고, 화면 결과는 픽셀 단위로 같게 하겠습니다. 애니메이션과 스타일 맞추기 작업을 하고 계신 것을 알고 있으니, 지금은 건드리지 않는 편이 낫다면 말씀해 주세요.

작고 관련 없는 수정(Kotlin 테스트 경쟁 상태 2건, 런처 앱 숨기기)은 어느 쪽이든 별도 PR로 보내겠습니다.

Faceclaw를 만들어 주셔서 고맙습니다!
