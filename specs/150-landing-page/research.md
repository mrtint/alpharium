# Research: 150

## R1 배치 방식
- **Decision**: 한 열이 기본, `min-width: 46rem`에서 글|화면 2열(grid), 짝수 단계는 좌우 반전.
- **Rationale**: 스크립트 없이 되고 좁은 화면의 읽는 순서(글 → 화면)가 마크업 순서와 같다.
- **Alternatives**: 화면 갤러리(가로 스크롤) — 어느 화면이 어느 설명인지 흐려진다.
- **주의**: 짝수 반전은 `order`로 시각 순서만 바꾼다. 읽기 순서는 글이 먼저다.

## R2 이미지
- **Decision**: 폭 540 PNG(원본 1080 기준 1052×2244를 잘라 축소), 표시 폭 최대 270px(2배 밀도). `width`·`height` 속성, 첫 화면 아래는 `loading="lazy"`.
- **Rationale**: 자리가 미리 잡히고, 저장소에 새 도구가 필요 없다.
- **Alternatives**: WebP/JPEG — 인코더를 새로 들여야 한다.

## R3 기존 계약과의 관계
- `site-hardcode`의 허용 클래스는 여섯으로 고정돼 있어 넓힌다. 여백은 `var(--space-*)`와 정수배만, `font-weight`·`font-size`는 변수만. accent 면은 글자색 짝이 필요하므로 표식은 `border-top`으로 그린다.
- `guidance-lock` GL1: 「항상·반드시·보장·제때·정각·꼭」을 쓰지 않는다.
- `fonts-budget`: 목업 본문 추정 451,324 B.

## R4 촬영
설계문서 「스크린샷」 절이 기록이다. 기기에 심은 사진과 일기는 촬영 뒤 지웠다.
