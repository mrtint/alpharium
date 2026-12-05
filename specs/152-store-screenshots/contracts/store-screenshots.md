# 계약: Play 휴대폰 스크린샷과 설명문

102 `contracts/store-assets.md`의 S1~S8은 그대로 유효하다. 아래를 더한다.

| 번호 | 내용 | 검사 |
|---|---|---|
| P1 | `store/ko/screenshots/play-phone/`의 PNG는 정확히 `01-written`·`02-map`·`03-home`·`04-writing`·`05-calendar`·`06-settings` | `__tests__/store/assets.test.ts` |
| P2 | 각 장은 1080x2160, 색 유형 2(알파 없음) | 같은 파일 |
| P3 | `full.txt`에 지도 문장 「위치 정보가 있는 사진은 찍힌 자리를 지도에서 볼 수 있어요. 지도 배경은 한국 안에서만 나와요.」 | `__tests__/store/listing.test.ts` |
