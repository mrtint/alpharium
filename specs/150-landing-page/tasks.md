# Tasks: 소개 페이지 랜딩화

**Input**: [spec.md](spec.md) · [plan.md](plan.md) · [research.md](research.md) · [data-model.md](data-model.md) · [contracts/landing-page.md](contracts/landing-page.md) · [quickstart.md](quickstart.md)

계약 테스트를 먼저 쓴다(헌법 「개발 방식」).

## Phase 1: Setup

- [X] T001 `site/assets/img/`를 만들고 화면 `written.png`·`home.png`·`writing.png`·`map.png`(540×1152, 임시 폴더의 잘라 둔 결과)와 `store/ko/store-icon-512.png`의 바이트 사본 `icon.png`를 둔다. 복사 뒤 네 화면을 눈으로 다시 본다(상태 표시줄 없음, 표본 사진만)

## Phase 2: Foundational

- [X] T002 `__tests__/design/landing.test.ts`를 새로 쓴다 — contracts/landing-page.md의 LD1~LD11. 실행해 실패를 확인한다
- [X] T003 `__tests__/design/site-hardcode.test.ts`의 `ALLOWED_CLASSES`에 `wide`·`brand`·`hero`·`mark`·`shot`·`step`·`num`을 더한다

## Phase 3: User Story 1 — 앱이 무엇을 하는지 안다 (P1) 🎯 MVP

**Independent Test**: LD1~LD3·LD7·LD8 통과

- [X] T004 [US1] `site/index.html`을 다시 쓴다 — 머리(아이콘·「포켓로그」), `header.hero`(h1·소개 두 문단·출시 전 안내·`written.png`), 번호 1·2·3의 `section.step`(`home.png`·`writing.png`·`map.png`; 지도 단계의 글은 「위치 정보가 있으면」 조건을 단다). 모든 `img`에 `alt`(머리 아이콘만 빈 alt)·`width`·`height`, 단계 이미지에 `loading="lazy"`. 스타일시트 링크 셋의 순서는 그대로

## Phase 4: User Story 2 — 개인정보와 주의점 (P2)

**Independent Test**: LD4~LD6·LD10, `site-pages`·`guidance-lock` 통과, 방침 대조

- [X] T005 [US2] `site/index.html`에 `section.summary` 「휴대폰 안에서 써요」(방침 링크, 백업에 담길 수 있음), `section.section` 「알아 두세요」(약 1.7GB·Wi-Fi 권장, 앱을 지우면 일기도 지워짐), `ul.links` 셋, 꼬리 `p.meta`(Android·CC0 표본 사진·임의로 정한 시각·위치·일기는 그 휴대폰이 실제로 씀·「지도 데이터 © OpenStreetMap contributors」 — 출처는 `licenses/` 링크로 잇는다)
- [X] T006 [US2] 요약 상자의 문장을 `site/privacy/index.html`의 `summary`·`on-device`·`outbound`·`retention`과 한 문장씩 대조해 `specs/150-landing-page/quickstart.md` 「기록」에 표로 남긴다

## Phase 5: User Story 3 — 휴대폰·컴퓨터에서 깨지지 않는다 (P3)

**Independent Test**: `site-hardcode`·`fonts-budget` 통과, quickstart의 폭 확인

- [X] T007 [US3] `site/assets/site.css`에 랜딩 클래스(`.page.wide`·`.brand`·`.hero`·`.mark`·`.shot`·`.step`·`.num`)를 더한다 — 색·글자·여백은 토큰 변수(와 정수배)만, 표식은 `border-top`의 accent, 46rem 이상 2열·짝수 단계 반전, 머리 주석의 클래스 목록 갱신. 세 하위 페이지의 모양을 바꾸는 선택자를 쓰지 않는다
- [X] T008 [US3] `site/`를 임시 폴더의 정적 서버로 띄워 폭 320·375·1280, 밝은·어두운 설정을 스크린샷으로 확인하고 세 링크·외부 요청 0·하위 세 페이지의 모양을 본다. 결과를 `specs/150-landing-page/quickstart.md` 「기록」에 남긴다

## Phase 6: Polish

- [X] T009 [P] `design/DESIGN.md` — 「공용 부품」의 웹 클래스 표와 개수, 「화면 유형별 패턴」에 랜딩 페이지, 끝의 「소개 페이지의 랜딩화(후속 과제)」 삭제
- [X] T010 [P] `AGENTS.md`에 남길 사실이 있으면 「다국어·디자인·웹」 줄에 한 줄(랜딩 화면의 촬영 조건은 설계문서를 가리킨다)
- [X] T011 `npm test`·`npm run lint`를 돌려 결과를 `quickstart.md` 「기록」에 남긴다. 이 PC의 기존 실패 5개 스위트와 새 실패를 구분하고 CI(Linux)로 판정한다
- [X] T012 위반 주입 — `site/index.html`에 스토어 링크를 넣어 LD6이, 이미지 `width`를 바꿔 LD8이 실패하는지 확인하고 되돌린다
- [ ] T013 PR을 연 뒤 CI(Linux)의 lint·jest 결과를 확인해 `quickstart.md` 「기록」과 PR 본문에 남긴다(SC-005). `main` 머지는 소유자 확인 뒤에만 한다

## Dependencies

T001 → T002 → T004·T005 → T006·T007 → T008 → T009~T012 → T013. T003은 T007 앞. US1이 MVP이고 US2·US3은 같은 파일이라 차례로 한다. 병렬은 T009·T010뿐이다.

## Phase 7: Convergence

- [X] T014 `site/index.html` 1단계의 「카메라로 찍은」 단정을 「그날 찍은 사진」으로 낮추고 LD3에 검사를 더한다 per FR-003 (contradicts)
- [X] T015 `site/index.html` 3단계의 지도에 「한국 안」 조건을 달고 LD3에 검사를 더한다 per FR-003 (partial)
