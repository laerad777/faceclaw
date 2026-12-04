# PR draft: upstream/launcher-hide-apps

- Fork branch: `laerad777/faceclaw:upstream/launcher-hide-apps` (1 commit on jimrandomh/faceclaw `main` 9d8d2509)
- Target: `jimrandomh/faceclaw:main`
- Status: **not sent**. The hardware test section must be filled in by 형님 first.

---

## Title

Settings > Customization > Launcher apps: hide built-in apps from the launcher

## Body

With close to thirty built-in apps, the launcher grid gets long for people who use a handful daily. Folders help, but some apps you never open. You just want them gone from the grid.

### What

- **Settings > Customization > Launcher apps**: a toggle for each built-in app the paired glasses can run, in the launcher's label order.
- **What hiding does**: a hidden app leaves the launcher grid and the watch remote's app list. A folder whose apps are all hidden disappears, as it already does for removed apps.
- **What hiding does not do**: a hidden app still boots and keeps any open window. The assistant's `apps.launch` can still open it. Hiding only declutters, so background work such as timer alarms and notifications keeps running.
- **Defaults**: nothing is hidden by default, so existing installs are unchanged. An app added in a later release shows until it is hidden.
- **Installed EvenHub apps** are not affected. They can already be uninstalled from the grid.

### How

- `app/apps/launcher/hidden-apps.ts` stores the hidden ids as one JSON array under `launcher.hiddenApps`, following `launcher-folders.ts`. The launcher already repaints on the settings broadcast, so changes show right away. A malformed value hides nothing.
- `launcherEntries()` and both hosts' `WearRemote` app lists drop hidden apps. `launchableApps`, which `apps.launch` uses, does not.
- `createSettingsPanelLayer()` now takes the app list from the Settings app's `AppContext` (`ctx.apps`), so the settings menus don't import the app registry.

### Tests

- `tests/launcher-hidden-apps.test.cjs` covers:
  - hiding and showing an app changes the grid;
  - installed EvenHub apps stay;
  - unreadable stored values hide nothing.
- `tests/assistant-settings-visibility.test.cjs` covers the Settings rows: label order, unsupported apps left out, and toggling.
- Results on this branch (based on `main` at 9d8d2509):
  - `tsc --noEmit` is clean.
  - `npm test`: 1523 pass, 4 skipped, 0 fail.
  - `./lint.sh` reports nothing in the changed files.

### Tested on hardware

<!-- 형님 확인 필요: fill in after testing, e.g. "Pixel 8 + G2 (firmware …)" -->
- Device:
- [ ] Hiding two apps removes them from the grid; showing them puts them back
- [ ] Hiding every app in the Games folder removes the folder cell
- [ ] The setting survives an app restart
- [ ] The watch remote's app list follows (if a watch is paired)
- [ ] The assistant can still open a hidden app
- [ ] A hidden app's background work still runs (e.g. a timer alarm)

Written with an AI coding agent at my direction; I reviewed it and hold the copyright. Contributed under GPLv3.

---

## Notes for 형님 (not part of the PR)

- 포크 main의 런처 표시 기능과 다른 점:
  - 포크는 "보이는 앱 집합"을 저장하고 기본 7앱만 보여 준다. 숨긴 앱은 boot도 생략한다.
  - 원본 초안은 "숨긴 앱 집합"을 저장하고 기본으로 아무것도 숨기지 않는다. boot도 생략하지 않는다.
  - 원본 사용자의 동작을 바꾸지 않고, 타이머 알람처럼 boot에 기대는 기능이 깨질 위험을 없애려고 이렇게 정했다.
- 폰 설정 화면 스위치(포크에 있음)는 넣지 않았다. 작은 PR을 유지하려는 것이다. 저자가 원하면 후속 PR로 낸다.
- 열린 PR #73(HMR, 런처 코드 수정)과 같은 파일을 건드릴 수 있다. 보내기 직전에 원본 main 위로 rebase하고 테스트를 다시 돌린다.
