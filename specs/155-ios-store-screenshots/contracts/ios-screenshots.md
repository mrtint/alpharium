# 계약: App Store iPhone 스크린샷

102 `contracts/store-assets.md`의 S1~S8과 152 `contracts/store-screenshots.md`는 그대로 유효하다(S4의 iPhone 장 수는 155가 6장으로 고쳤다).

| 번호 | 내용 | 검사 |
|---|---|---|
| I1 | `store/ko/screenshots/ios-6.5/`의 PNG는 정확히 `01-written`·`02-map`·`03-home`·`04-writing`·`05-calendar`·`06-settings` | `__tests__/store/assets.test.ts` |
| I2 | 각 장은 1284x2778, 색 유형 2(알파 없음) | 같은 파일 |
