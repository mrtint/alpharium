# Implementation Plan: 소개 페이지 랜딩화

**Branch**: `150-landing-page` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

`site/index.html`을 랜딩 페이지로 다시 쓴다. 실기기에서 찍어 잘라 둔 화면 네 장과 아이콘 사본을 `site/assets/img/`에 두고, 배치에 필요한 클래스를 `site/assets/site.css`에 더한다. 앱 코드는 바꾸지 않는다.

## Technical Context

**Language/Version**: HTML5, CSS(커스텀 속성). 스크립트 없음.

**Primary Dependencies**: 새 의존성 없음. 기존 `site/assets/{tokens,fonts,site}.css`.

**Storage**: N/A (정적 파일)

**Testing**: jest `logic` 프로젝트의 소스 계약(`__tests__/design/`), 브라우저 폭 확인은 사람이 보는 항목.

**Target Platform**: GitHub Pages(`.github/workflows/pages.yml`, `site/**`가 main에 머지되면 게시).

**Performance Goals**: 첫 로딩 글꼴 ≤ 1,000,000 B(기존 상한), 화면 이미지 합 ≤ 1,000,000 B(SC-004). 목업 본문으로 잰 값은 글꼴 451,324 B, 이미지(아이콘 포함) 673,176 B.

**Constraints**: 외부 자원 0, 색·간격·글자는 토큰만, 폭 320 이상 가로 넘침 0.

**Scale/Scope**: 페이지 1, 이미지 5, CSS 클래스 7.

## Constitution Check

| 원칙 | 판정 |
| --- | --- |
| I 온디바이스 | 통과 — 화면의 일기는 기기가 실제로 쓴 것(FR-007). |
| II 화자는 휴대폰 | 통과 — 소개 글이 그대로 말한다(FR-002), 장소는 사진이 찍힌 자리까지(FR-003). |
| III 모델 식별자 비노출 | 통과 — 모델 이름·크기 사양을 쓰지 않는다(받는 파일 용량만). |
| IV 측정 장치 없음 | 통과 — 분석·스크립트 없음. |
| V 관측과 추측 구분 | 통과 — 촬영 조건을 페이지에 밝히고, 이미지 상한은 사람이 정한 값이라 적는다. |
| 개발 방식 | 계약 테스트를 먼저 쓴다. 브랜치·PR. |

설계 뒤 재점검: 같음.

## Project Structure

```text
site/
├── index.html                 # 다시 쓴다
└── assets/
    ├── site.css               # 랜딩 클래스 추가
    └── img/                   # 새로: icon.png · home.png · writing.png · written.png · map.png
design/DESIGN.md               # 공용 클래스 표·화면 유형 패턴·후속 과제 줄
__tests__/design/
├── landing.test.ts            # 새로: contracts/landing-page.md
└── site-hardcode.test.ts      # 허용 클래스 확장
```

**Structure Decision**: 정적 사이트의 기존 배치를 따른다. 세 하위 페이지는 건드리지 않는다.
