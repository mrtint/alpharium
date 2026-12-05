# Tasks: 스토어 등록 에셋 마무리

**Input**: `specs/152-store-screenshots/`의 plan·spec·research·data-model·contracts·quickstart

## Phase 1: Setup

- [X] T001 기기의 되돌릴 값(`wm size`, `sysui_demo_allowed`, 엣지 패널, `files/diary`·`files/vision-cache` 목록, 날짜별 사진 수)과 모델 지문 대조 결과를 `specs/152-store-screenshots/quickstart.md` 「기록」에 적는다. 지문이 `src/models/roster.ts`·`src/vision/roster.ts`와 다르면 멈추고 소유자에게 알린다

## Phase 2: Foundational (계약과 테스트 먼저)

- [X] T002 `__tests__/store/assets.test.ts`에 계약 P1(Play 폴더의 PNG가 `01-written`·`02-map`·`03-home`·`04-writing`·`05-calendar`·`06-settings` 정확히 6개)·P2(각 1080x2160, 색 유형 2) 검사를 더하고 지금 파일에서 실패하는 것을 확인한다
- [X] T003 [P] `__tests__/store/listing.test.ts`에 계약 P3(`full.txt`의 지도 문장) 검사를 더하고 실패를 확인한다

## Phase 3: User Story 1 - 스토어에서 지금 앱을 본다 (P1)

**Independent Test**: 6장을 눈으로 보고 `npx jest __tests__/store`

- [X] T004 [US1] 저장소 밖 임시 폴더의 도구로 `scripts/e2e-sample/.cache/`의 CC0 JPEG에 `writeExif`로 시각·좌표를 새로 써 `/sdcard/Pictures/PocketlogSeed/Camera/s330-*.jpg`에 올리고 파일마다 `scan_file`한다. 12-04에 `commons-street-20`·`commons-food-06`·`commons-landscape-14`·`commons-street-22`·`commons-landscape-15` 5장, 12-02·12-03에 사람 얼굴·번호판·개인 글자가 없음을 눈으로 확인한 CC0 표본을 쓴다
- [X] T005 [US1] (결과는 `specs/152-store-screenshots/quickstart.md`) `wm size 1080x2160`, Metro, `adb reverse tcp:8081 tcp:8081`, 앱 열기, 데모 모드(12:00·알림 숨김·배터리 100·충전 아님·Wi-Fi와 모바일 신호 가득)를 켜고 상태 표시줄과 오른쪽 가장자리를 눈으로 확인한다. 엣지 손잡이가 보이면 현재 값을 적고 끈다. 데모 모드로 FR-003을 만들 수 없으면 알림·설정을 건드리기 전에 소유자에게 묻는다
- [X] T006 [US1] 12-04 홈(사진 5장·장소 수)을 `03-home`으로 캡처하고 쓰기를 시작해 `04-writing`을 캡처한다
- [X] T007 [US1] 12-04 일기의 본문·제목을 사진 5장과 문장마다 대조한다. 사진을 잘못 읽었거나 어색하거나 일기의 사진이 5장보다 적으면 버리고 다시 쓴다(같은 구성 3회까지, 넘으면 사진 교체와 기록, 홈·쓰는 중도 다시 찍는다)
- [X] T008 [US1] 12-04의 `01-written`과 지도 면 `02-map`(첫 진입 애니메이션이 끝난 뒤)을 캡처한다
- [X] T009 [US1] `npm run device:write-day -- <날짜> --wait --adb <경로>`로 12-02·12-03을 쓰고(이 두 편의 본문은 어느 스크린샷에도 읽히게 싣지 않으므로 검수 기준은 저장 성공이다. 화면에 본문이 보이면 T007 기준을 적용한다) 12-04를 고른 달력 `05-calendar`와 설정 `06-settings`를 캡처한다
- [X] T010 [US1] 6장을 `scripts/store/prepare-screenshot.mts`로 알파 없이 `store/ko/screenshots/play-phone/`에 쓰고 옛 5장 중 이름이 남지 않는 것을 지운 뒤, 6장을 눈으로 확인한다(실제 사진·알림·개인 정보 0, 지금 앱에 없는 행·문구 0)

## Phase 4: 되돌림 (US1의 마무리)

- [X] T011 [US1] `s330-` 파일과 12-02~12-04 일기·사진 사본을 지우고 `scan`한 뒤 데모 모드 종료, `sysui_demo_allowed`·엣지 패널·`wm size 1080x2400` 복원, `adb reverse` 제거, Metro 종료. T001의 값과 대조하고 홈 화면을 확인해 `quickstart.md`에 적는다

## Phase 5: User Story 2 - 콘솔에서 확인할 것 (P2)

**Independent Test**: 다섯 항목과 상태 칸

- [X] T012 [US2] `specs/152-store-screenshots/quickstart.md`에 콘솔 체크리스트(키워드 글자·바이트, 두 글자 키워드, 앱 이름 사용 가능, Play 글자 수, 입력된 문구와 저장소 일치)를 볼 곳·저장소의 값(새 `full.txt` 기준 글자·바이트를 다시 센다)·상태 `못 본 것`·관측 칸으로 쓴다. 콘솔 값은 바꾸지 않는다

## Phase 6: User Story 3 - 설명문 (P3)

**Independent Test**: `npx jest __tests__/store/listing.test.ts`

- [X] T013 [US3] `store/ko/full.txt` 「이렇게 써요」의 「지난날은 달력에서 골라 다시 읽어요.」 다음 줄에 P3의 문장을 `- ` 항목으로 더한다
- [X] T014 [US3] `title`·`subtitle`·`short`·`full`·`keywords`를 현재 앱(`src/i18n/catalogs/ko/`·`site/privacy`·`site/support`)과 문장별로 대조해 결과를 `quickstart.md`에 적는다. 지도 문장 밖에서 어긋남이 나오면 고치지 않고 소유자에게 묻는다(FR-006)

## Phase 7: Polish

- [X] T015 `quickstart.md`에 촬영 조건·심은 사진 표(원본·라이선스·시각)·일기 본문 대조·버린 회차·하루가 합성임·iPhone [미촬영]과 「`ios-6.5/` 5장은 낡아 제출하지 않는다」·대안을 적는다
- [X] T016 `npm test`·`npm run lint`를 돌린다. 이 PC에서 main에서도 실패하는 5개 스위트 밖의 실패가 없어야 한다(최종 판정은 CI). 새 검사는 위반 주입(파일 이름 바꾸기·치수 어긋남·문장 제거)으로 한 번씩 실패시키고 되돌린다
- [X] T017 `AGENTS.md` 「아이콘·스토어 등록 에셋(102)」 항목에 스크린샷 구성과 기록 위치를 반영한다(수치·상태는 최소로)
- [X] T018 공개되는 새 파일(`store/ko/`·`specs/152-store-screenshots/`·`docs/superpowers/specs/2026-12-05-store-screenshots-design.md`·`AGENTS.md`의 바뀐 줄)에 기기 일련번호·무선 디버깅 주소·계정·개인 폴더 경로가 없음을 검색으로, PNG에 실제 사진이 없음을 눈으로 확인한다(SC-004)

## Dependencies

T001 → T002·T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011. T012~T014는 기기 작업과 무관하다(T012·T014는 `quickstart.md`를 함께 쓰므로 차례로 한다). T015~T017, T018 순으로 마지막이다.

## Implementation Strategy

US1(스크린샷)이 MVP다. US2·US3은 기기 대기 시간(일기 생성)에 함께 할 수 있다.

## 실행하며 바뀐 것

- T004·T007: 12-04의 사진 구성은 회차를 거치며 세 번 바뀌었다(`quickstart.md` 「12-04 일기 회차」).
- T005: 데모 모드 대신 소유자가 승인한 설정으로 상태 표시줄을 만들었다.
- T006~T009: 실제 순서는 12-02·12-03 → 12-04(회차마다 홈·쓰는 중) → 쓴 날·지도·달력·설정이다.
