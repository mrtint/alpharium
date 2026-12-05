# Contract: 랜딩 페이지 (`site/index.html`)

`__tests__/design/landing.test.ts`가 주석을 걷은 소스를 읽어 잠근다.

| ID | 규칙 | FR |
| --- | --- | --- |
| LD1 | 순서: h1 「휴대폰이 쓰는 나의 하루」 → 단계 셋(번호 1·2·3) → 「휴대폰 안에서 써요」(`.summary`) → 「알아 두세요」 → `.links` → 촬영 조건 | FR-001 |
| LD2 | 「사람이 쓰는 일기가 아닙니다」, 「틀리거나 엉뚱한」, 「아직 정식 출시 전」이 있다 | FR-002 |
| LD3 | 「자동으로 쓰기를 켜 두면」과 지도 단계의 「위치 정보가 있으면」·「지도 배경은 한국 안에서만」·「그날 찍은 사진」이 있고, 「카메라로 찍은」이 없고, 「아직 일기를 안 쓴 날에는」·「아주 멀리 오간 날은 점과 선만」이 있고(대체 글도 금지어 검사), 「갔」·「머물」이 없고, 「N초·N분」 꼴이 없다 | FR-003 |
| LD4 | 요약 상자에 방침 링크가 있고 「백업」과 「위치」를 말한다. 「약 1.7GB」는 `site/support/index.html`과 같은 값 | FR-004 |
| LD5 | `.links`의 href가 `privacy/`·`support/`·`licenses/` 셋 | FR-005 |
| LD6 | `play.google.com`·`apps.apple.com`·`testflight.apple.com`이 없다 | FR-006 |
| LD7 | 화면 이미지 넷이 상대 경로로 있고 파일이 존재한다 | FR-007 |
| LD8 | 모든 `img`에 `alt`(화면 넷은 비어 있지 않음)·`width`·`height`가 있고 비율이 PNG 헤더와 같다. 첫 화면 아래 셋은 `loading="lazy"` | FR-008 |
| LD9 | 화면 넷의 바이트 합 ≤ 1,000,000. `icon.png`는 `store/ko/store-icon-512.png`와 바이트가 같다 | SC-004 |
| LD10 | 꼬리에 「표본 사진」·「실제로」·「© OpenStreetMap contributors」 | US2-4 |
| LD11 | `meta name="description"`이 있고 화자가 휴대폰임을 말한다 | US1 |

외부 자원·스크립트·인라인 스타일 0(FR-009)과 토큰 사용·글꼴 상한(FR-010)은 기존 `site-hardcode`·`site-pages`·`fonts-budget`이 본다. 폭(FR-011)은 quickstart의 사람 확인이다. FR-012는 `design-doc` 테스트와 T 문서 갱신이 본다.
