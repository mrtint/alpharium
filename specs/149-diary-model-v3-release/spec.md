# Feature Specification: 일기 모델 v3.0.0 출시

**Feature Branch**: `149-diary-model-v3-release`
**Created**: 2026-12-04
**Status**: Draft
**Input**: `docs/superpowers/specs/2026-12-04-diary-model-v3-release-design.md`

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 업데이트한 사용자가 새 모델로 일기를 받는다 (Priority: P1)

테스트 트랙 사용자가 새 빌드로 올리면 일기 모델을 한 번 새로 받고, 이후의 일기는 새 모델이 쓴다.

**Why this priority**: 이 출시의 목적이다.

**Independent Test**: 옛 모델을 받아 둔 기기를 올려 받기·검증·일기 저장을 본다.

**Acceptance Scenarios**:

1. **Given** 옛 모델을 받아 둔 기기, **When** 새 빌드를 연다, **Then** 새 모델을 받아 검증한 뒤 일기가 저장된다.
2. **Given** 스토어 테스트 트랙, **When** 업데이트 안내를 읽는다, **Then** 모델을 한 번 새로 받는다는 것과 이번에 바뀐 것이 적혀 있다.

### Edge Cases

- 받기가 끝나기 전에는 앱이 받기 화면에 머물러 지난 일기와 설정도 볼 수 없고, 동의했던 기기는 모바일 데이터에서도 묻지 않고 받는다(코드에서 읽음). 그 사이의 자동 쓰기도 거를 수 있다(실기기 미확인).
- 새 모델의 일기에 장면을 틀린 장소에 붙인 문장이 나올 수 있다(알고 출시한다).

## Clarifications

### Session 2026-12-04

묻지 않고 정했다(질문 0개).

- 버전 이름은 `1.0.0`을 두고 빌드 번호만 올린다 (에이전트 판단 · 근거: `version:bump`의 기본 동작, 스토어 심사 제출 전)
- 릴리스 노트에는 마지막 업로드(`77eba7d`) 뒤의 변화만 적는다 (에이전트 판단 · 근거: 지도·영수증·자동 쓰기 창은 그 빌드에 이미 들어갔다)

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 릴리스 노트는 마지막 테스트 트랙 업로드 이후 사용자가 알아챌 변화만 적고, 500자를 넘지 않는다.
- **FR-002**: 두 플랫폼의 빌드 번호는 각 스토어의 마지막 번호보다 커야 한다.
- **FR-003**: 프로젝트 안내 문서의 일기 모델 서술은 실제 배포 모델과 같아야 한다.
- **FR-004**: 알려진 결함을 안고 출시한다는 소유자의 결정을 모델 의견서에 남긴다.
- **FR-005**: 모델·프롬프트·사진 묘사 문안은 바꾸지 않는다.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 같은 버전의 빌드가 안드로이드 내부 테스트와 TestFlight 두 곳에 올라간다.
- **SC-002**: 업로드한 빌드의 업데이트 안내에 이번 릴리스 노트가 보인다.

## Assumptions

- 업로드는 테스트 트랙까지다.
- iPhone 개발 빌드, 새 설치, 실사진 확인은 올리기 전에 하지 않는다. 로드맵 과제는 그 확인이 남아 열려 있다.
