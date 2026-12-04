/**
 * 캐릭터 → 모델 자산 매핑.
 *
 * 계약: specs/003-character-model-files/contracts/roster.md
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **이 파일이 헌법 원칙 III의 유일한 통과 지점이다.**
 *
 * 001의 `policy.ts`가 원칙 I의 방어선을 한 곳에 모은 것과 같은 구조다. 캐릭터와 모델
 * 파일이 이어지는 곳이 저장소 전체에서 **여기 하나뿐**이어야 한다. 다른 곳에서 매핑을
 * 다시 만들면 방어선이 둘로 갈라지고, 갈라진 순간 한쪽이 화면으로 샌다.
 *
 * **여기서 지키는 것**:
 *  1. 매핑은 코드 안쪽에만 있다(FR-002). `process.env`·원격 설정·사용자 설정에서 읽지
 *     않는다. 001이 `process.env`를 `environment.ts`에만 두게 한 것보다 강해서,
 *     여기서는 **어디서도 읽지 않는다**
 *  2. 한 방향으로만 흐른다(FR-003). 캐릭터 → 자산은 있고 자산 → 캐릭터는 없다
 *  3. `allAssets()`를 두지 않는다(FR-010). 있으면 "로스터를 통째로 받자"가 한 줄로
 *     가능해지고, 그것이 헌법 로스터가 금지한 구조다. **로스터가 하나여도 두지
 *     않는다**(037 FR-014) — 둘째가 들어올 때 이 방어선을 새로 만들어야 한다
 *  4. 표시 이름과 설명 문안이 없다(FR-004a, FR-005c). 헌법이 "캐릭터 이름은 사람이
 *     짓는다"고 했고, 설명은 실측 관측에 근거해야 하는데 그 관측은 이 저장소의 몫이
 *     아니다(원칙 IV)
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { CHARACTERS, type Character } from "../diary/types";
import type { ModelAsset } from "./types";

export { CHARACTERS };
export type { Character };

/**
 * 캐릭터별 자산.
 *
 * **`key`가 캐릭터 식별자와 다른 것이 의도적이다**(FR-004). 파일명이 `quiet.gguf`이면
 * 파일 관리자에서 캐릭터가 드러나고, 거꾸로 캐릭터로 파일을 찾을 수 있다 — 매핑이
 * 기기에 드러난 것이다. 그래서 뜻을 알 수 없는 값을 쓴다.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **값의 출처 — 실측이며 짐작이 아니다**(헌법 원칙 V).
 *
 * `url`은 옆 저장소(`../my-ollama/mobile/config/mobile-roster.ts`)가 실기기 벤치에 쓴
 * 것을 그대로 옮겼다. **2026-08-14에 HTTP 200을 확인했다**(그때는 다섯이었다).
 *
 * `expectedBytes`는 그 응답의 `Content-Length`이며, **기기에 남아 있던 옛 GGUF 파일의
 * 바이트 수와 정확히 일치했다.** 두 경로가 같은 값을 주었으므로 이 숫자는 관측된
 * 사실이다.
 *
 * **`md5`는 아직 비어 있고, 그것이 의도된 상태다.** HuggingFace의 ETag는 sha256이라
 * 그대로 쓸 수 없고, 미리 적는 지문은 어디서 왔든 짐작이다. **첫 내려받기에서 받은
 * 파일의 지문을 채록하고**(contracts/readiness.md 「기준값이 아직 없을 때」), 그 값을
 * 여기 옮겨 적으면 그때부터 진짜 검증이 된다.
 *
 * 로스터에 남은 캐릭터는 지문이 채워져 있다 — **채록이 아니라 검증**을 한다.
 *
 * **122가 `a1`을 일기 특화 DPO 모델(IQ4_NL imatrix)로 바꿨다.** 옆 저장소(terrarium)가
 * 학습·양자화하고 실측으로 고른 파일이다. 옛 Q4_K_M(1_522_796_768 B)을 받아 둔 기기는 받기를
 * 시작할 때 기준보다 큰 파일로 지워지고 새로 받는다(`verification.ts` `settleExistingFile`).
 * ─────────────────────────────────────────────────────────────────────────────
 */
const ASSETS: Readonly<Record<Character, ModelAsset>> = {
  quiet: {
    key: "a1",
    // 130 — terrarium model-v1.0.0 정본(v4.3e, EXP-018) `pocketlog-diary-v1.0.0`. 옛 kanana-v3-dpo와
    // 바이트 수가 같아 크기로는 갈리지 않는다 — 판정이 검증 기록의 지문을 이 md5와 견준다.
    // 예비 경로는 움직이는 main 대신 태그 고정 주소다.
    // (122 — 일기 특화 kanana-v3-dpo(IQ4_NL imatrix)에서 시작.) 주 경로 Cloudflare R2(r2.dev 개발 주소 —
    // 트래픽 제한이 있어 상용 전 커스텀 도메인은 소유자가 정한다), 예비 경로 Hugging Face.
    // 실측(2026-11-21, curl): R2 200 · Content-Length 1241435520 · Range 206.
    // 크기·지문은 옆 저장소 terrarium EXP-013~015에서 확정한 값이다.
    url: "https://pub-9ba5686e50794962939808ea062b7deb.r2.dev/models/pocketlog-diary/v3.0.0/pocketlog-diary-v3.0.0.gguf",
    fallbackUrl:
      "https://huggingface.co/mrtint0729/kanana-1.5-2.1b-diary-dpo-gguf/resolve/model-v3.0.0/pocketlog-diary-v3.0.0.gguf",
    // 147 — terrarium v3.0.0-rc6(kanana v6.7 DPO, IQ4_NL) 정본, 태그 model-v3.0.0. terrarium 실측
    // (2026-12-04): R2·HF 모두 200 · Content-Length 1252273184 · Range 206 · 전체 MD5 일치.
    // 옛 v1.0.0을 받아 둔 기기는 검증 기록의 지문이 이 md5와 달라 다시 받는다(130).
    expectedBytes: 1_252_273_184,
    md5: "040c071f1432630f9960d69d2ab44229",
  },
  // 037(헌법 1.6.0): a2(exaone)·a3(hyperclovax)·a4(qwen3)·a5(gemma3)가
  // 로스터를 나갔다. 자동 생성에 부적합이 실측으로 확정됐다 —
  // narrative(헤드리스 완주 불가, 024 T034), imaginative(되뇜·주인화·
  // 지어내기 3/3, 037 실기기), chinese(추론 블록이 예산 소진, 028),
  // english(지시 이행 불안정, 028). 헌법 개정 기록에 출처가 있다.
  //
  // **이미 내려받은 파일을 앱이 지우지 않는다**(037 FR-011). 자산 목록에서
  // 사라지므로 다운로드 관리 화면에도 나타나지 않는다 — 사용자가 앱으로는
  // 지울 수 없는 알려진 빈자리다(008의 "받다 만 모델" 선례).
};

/**
 * 캐릭터가 쓰는 자산.
 *
 * **돌려받은 값을 화면 쪽으로 넘기지 않는다**(FR-003). 다른 모듈은 필요한 조각만 인자로
 * 받는다 — 검증 모듈은 "이 경로의 파일이 이 지문과 맞는가"를 묻지 자산을 받지 않는다.
 */
export function assetFor(character: Character): ModelAsset {
  return ASSETS[character];
}

/**
 * 모델 표시 이름 (014, 진단 전용).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **`src/ui/`가 이 파일을 import할 수 없다**(007 헌법 검사, `UI_TOUCHES_MODEL`).
 * 이 함수는 `src/diagnostics/report.ts`만 부른다 — 그 경로가 배포 빌드에서 닿지
 * 않는 것(001 SC-013)이 유일한 방어선이다.
 *
 * **값은 헌법 「로스터」 본문에서 그대로 옮긴 것이다** — 새로 짓지 않는다. 캐릭터별
 * `md5` 채록 주석 위에 이미 적혀 있던 모델명 문자열과 같다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const DISPLAY_NAMES: Readonly<Record<Character, string>> = {
  quiet: "kanana-1.5-2.1b",
};

/** 캐릭터의 모델 표시 이름을 찾는다(진단 전용). */
export function displayName(character: Character): string {
  return DISPLAY_NAMES[character];
}
