# Quickstart: 150 확인

## 자동

```powershell
npx jest __tests__/design __tests__/privacy __tests__/config/guidance-lock.test.ts --selectProjects logic
```

```powershell
npm run lint
```

이 Windows PC에서는 `main`에서도 `tokens-sync`·`ios-sample-device`·`backup-exclusion`·`policy-facts`·`policy-links`가 실패한다 — 판정은 CI(Linux)로 한다.

## 사람이 보는 것

`site/`를 로컬 정적 서버로 띄운다(임시 폴더의 스크립트, 저장소에 두지 않는다).

| 확인 | 기대 |
| --- | --- |
| 폭 375·320 | 가로 스크롤 0, 글 → 화면 순서 |
| 폭 1280 | 좌우 배치, 2번 단계는 화면이 왼쪽 |
| 어두운 설정 | 바탕·글자가 어두운 쪽 |
| 링크 셋 | 열린다 |
| 네트워크 | 외부 요청 0 |

## 기록

(구현 뒤에 채운다.)
