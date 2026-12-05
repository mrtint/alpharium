# Research

## R1. 2:1 규격을 맞추는 법

- **Decision**: 촬영 동안 `wm size 1080x2160`(원래 override 1080x2400)으로 바꾼다.
- **Rationale**: 102처럼 아래를 자르면 이 기기에서는 240px이 잘려 하단 「일기 쓰기」 단추가 잘린다.
- **Alternatives**: 위아래 자르기(단추·상태 표시줄 손상), 여백 덧대기(화면이 아닌 것이 섞인다).
- **[미확인]**: 켜진 앱이 크기 변경에 바로 맞춰지는지 — 앱을 다시 연다.

## R2. 상태 표시줄

- **Decision**: 안드로이드 시스템 UI 데모 모드.
- **결과(2026-12-05)**: SM-G986N(Android 13)에서는 데모 모드 명령에 시스템 UI가 `NullPointerException`을 내고 들어가지 않았다. 소유자 승인 뒤 `settings put secure icon_blacklist …`, `dumpsys battery set level 100`·`unplug`, `settings put global edge_enable 0`, `cmd statusbar send-disable-flag notification-icons`로 만들었다. 알림은 지우지 않았다.

## R3. 표본 심기

- **Decision**: `.cache`의 CC0 JPEG에 `writeExif`로 시각·좌표를 새로 써 `Pictures/PocketlogSeed/Camera/s330-*.jpg`로 올리고 파일마다 `scan_file`.
- **Rationale**: 2026-12-05 스펙 150에서 같은 길이 Windows에서 됐다(이슈 330 댓글). 개발 환경은 이 폴더를 카메라 사진으로 본다(129).
- **Alternatives**: `sample:seed` — 오늘 기준 30일을 새로 심어 기존 `s30-`을 지운다. 쓰지 않는다.

## R4. 지울 범위

- **Decision**: 이름이 `s330-`인 파일만 지운다. 폴더는 지우지 않는다. 일기는 `files/diary/2026-12-0{2,3,4}*`와 그 사진 사본만 지운다(촬영 전 둘 다 비어 있었다).
