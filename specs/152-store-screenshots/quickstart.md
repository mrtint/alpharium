# 152 확인 안내와 기록

원칙 V: 본 것·못 본 것·짐작을 구분해 적는다.

## 자동 검사

```powershell
npx jest __tests__/store __tests__/design/icons.test.ts
```

## 촬영 절차

1. 모델 지문(`files/models/state.json`)을 로스터와 대조한다. 다르면 앱을 열지 않고 소유자에게 알린다.
2. 되돌릴 값을 적는다: `wm size`, `sysui_demo_allowed`, 엣지 패널, `files/diary`·`vision-cache` 목록, 날짜별 사진 수.
3. 표본을 심는다([research.md](research.md) R3).
4. 화면 크기 변경, Metro, `adb reverse`, 앱 열기, 데모 모드.
5. 홈·쓰는 중을 캡처하며 12-04를 쓰고 본문을 대조한다. 쓴 날·지도를 캡처하고, 12-02·12-03을 쓴 뒤 달력·설정을 캡처한다.
6. `prepare-screenshot.mts`로 알파를 없애고 6장을 눈으로 본다. 계약은 [contracts/store-screenshots.md](contracts/store-screenshots.md).
7. 되돌리고 홈 화면을 확인한다.

## 기대 결과

- 자동 검사 통과, 6장을 눈으로 봐 요구사항 FR-001~FR-005를 만족.
- 되돌림 뒤 값이 2의 기록과 같다.

## 기록

(구현에서 채운다: 촬영 조건, 심은 사진 표, 본문 대조, 버린 회차, 되돌림, 설명문 대조, 콘솔 체크리스트, iPhone)
