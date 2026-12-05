# Implementation Plan: 스토어 등록 에셋 마무리

**Branch**: `152-store-screenshots` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

Play 휴대폰 스크린샷을 SM-G986N에서 6장 새로 찍고, 긴 설명에 지도 문장을 더하고, 콘솔 확인 체크리스트와 촬영 기록을 남긴다. 앱 코드는 바꾸지 않는다.

## Technical Context

**Language/Version**: TypeScript(저장소의 기존 도구), Node

**Primary Dependencies**: 기존 것만 — `scripts/store/prepare-screenshot.mts`, `scripts/e2e-sample/exif-write.ts`·`photos.json`·`.cache`, `scripts/seed/device.ts`의 스캔 명령, `npm run device:write-day -- --adb <경로>`, adb

**Storage**: `store/ko/`

**Testing**: jest `logic` — `__tests__/store/assets.test.ts`·`listing.test.ts`. 판정은 CI(Linux)

**Target Platform**: Google Play 휴대폰 스크린샷. 촬영 기기 SM-G986N(Android 13)

**Project Type**: 모바일 앱 저장소의 스토어 에셋

**Constraints**: Play는 알파 없음·각 변 320~3840px·긴 변이 짧은 변의 2배 이하. 저장소는 공개다. 실제 사진은 열지 않는다. 콘솔 값은 바꾸지 않는다

**Scale/Scope**: PNG 6장, 설명문 1줄, 테스트 2파일, 기록 문서

## Constitution Check

| 원칙 | 판정 |
|---|---|
| I 온디바이스 | 통과 — 스크린샷의 일기는 그 기기가 생성한다. 슬라이드의 예시 글은 싣지 않는다 |
| II 화자는 휴대폰 | 통과 — 본문을 대조해 없는 것을 단언한 회차를 버린다. 설명 문장은 「사진이 찍힌 자리」까지만 말한다 |
| III 캐릭터 | 통과 — 파일명·설명에 모델 식별자가 없다(기존 검사) |
| IV 측정 장치 금지 | 통과 — 자동 채점 없음, 본문 대조는 사람이 읽는 확인 |
| V 관측과 추측 | 통과 — 하루가 합성임을 기록하고 못 본 것은 [미확인]·[미촬영] |

Phase 1 설계 뒤 다시 보아도 같다.

## Project Structure

```text
store/ko/screenshots/play-phone/  01-written … 06-settings.png (옛 5장 삭제)
store/ko/full.txt                 지도 문장
__tests__/store/assets.test.ts    장면·치수 검사
__tests__/store/listing.test.ts   지도 문장 검사
specs/152-store-screenshots/      quickstart.md(촬영 조건·기록·콘솔 체크리스트)
AGENTS.md                         102 항목에 스크린샷 구성과 기록 위치
```

임시 도구(표본 심기·캡처)는 저장소 밖 임시 폴더에 두고 커밋하지 않는다.

## Complexity Tracking

없음.
