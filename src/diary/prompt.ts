/**
 * 프롬프트 구성.
 *
 * 계약: specs/005-diary-generation/contracts/prompt.md
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **이 파일이 헌법 원칙 II의 유일한 통과 지점이다.**
 *
 * 001의 `policy.ts`가 원칙 I을, 003의 `roster.ts`가 원칙 III을, 004의 `collect.ts`가
 * 원칙 V를 한 곳에 모은 것과 같은 구조다. 화자가 휴대폰이라는 규칙이 저장소 전체에서
 * **여기 하나뿐**이어야 한다(FR-013b).
 *
 * **동시에 원칙 V가 두 번째로 갈리는 자리다.** 004가 「관측한 것」과 「관측하지 못한 것」을
 * 값에서 갈랐고, 이 자리가 그 구분을 **언어로 옮긴다.** 여기서 뭉개면 004가 지킨 것이
 * 무의미해진다 — `unknown`을 「0걸음」으로 적는 순간 일기가 거짓을 쓴다.
 *
 * **여기서 지키는 것**:
 *  1. 화자 규칙이 항상 들어간다(FR-013). 어떤 캐릭터, 어떤 신호에서도
 *  2. 캐릭터에서 오는 것은 **언어와 이름뿐이다**(FR-014a, 014 FR-015). 성격 지시를
 *     넣지 않는다 — 성격은 모델의 성질이지 우리가 만드는 것이 아니다(원칙 III).
 *     **014가 이름을 더했다** — `persona.ts`의 `tagline`(소개)은 프롬프트에 들어가지
 *     않는다(persona.md 계약 P4), `name`(이름)만 호칭으로 들어간다
 *  3. `known`/`none`/`unknown`이 **서로 다른 말**이 된다(FR-012a·b)
 *  4. 관측의 한계가 함께 간다(FR-012c·d). 004가 값에 붙여 둔 것을 떨어뜨리지 않는다
 *  5. 모델 정보를 담지 않는다(FR-015)
 *  6. **결정적이다**(P6). 시각·난수를 읽지 않는다
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * **평문 문자열 하나로 넘긴다**(research.md §4). `messages` 배열과 채팅 템플릿을 쓰지
 * 않는 이유는 셋이다: 모델마다 템플릿이 달라 최종 문자열이 모델마다 달라지면
 * FR-005·FR-014를 확인할 수 없고, 되뱉기 판정이 「우리가 보낸 문자열」을 알아야 하며,
 * 데스크톱 경로와 맞추기 쉽다.
 */

import { dayPeriodOfHour, type DayPeriod, type PromptPlaces } from "./place-lines";
import { USER_VISIBLE_SIGNAL_AXES, type DaySignals, type SignalValue } from "../signals/types";
import type { PhotoVision } from "../vision/types";
import { displayNameOf } from "./character-name";
import { quoteParticleFor } from "./particle";
import type { Character, CustomNames, DiaryRequest } from "./types";

/* ────────────────────────── 고정 지시문 ────────────────────────── */

/**
 * 화자 규칙 (FR-013·013a, 006 FR-036·037).
 *
 * **"지어내지 마라"가 아니라 "기록에 없는 것을 단언하지 마라"로 쓴다.** 앞은 짐작까지
 * 막고, 짐작은 헌법 원칙 II가 **권장한** 것이다("아마 ~했을 것이다"). 금지 대상은
 * 없는 대상을 등장시키는 것이지 추측 자체가 아니다.
 *
 * 헌법의 예를 그대로 옮기면: "주인이 나비에게서 눈을 떼지 않았다"는 위반이고,
 * "물구나무를 서라는 건지 산을 오르라는 건지 나는 알 수 없었다"는 위반이 아니다.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **★ 2026-08-20 실기기(SM-G986N)에서 이 규칙이 부족하다는 것이 드러났다.**
 *
 * 신호가 `photos: none` + 나머지 전부 `unknown`인 하루였는데, 생성된 일기에
 * 날씨·비·세탁기·청소기·인터넷·요리·TV·가족·저녁 식사·음악이 **전부 단언으로** 나왔다.
 * 005의 SC-002a 실패가 되풀이된 것이다.
 *
 * **왜 부족했는가**: 규칙이 「단언하지 마라」라고만 말하고 **무엇을 쓸지는 말하지
 * 않았다.** 모델은 쓸 것이 없으면 채운다 — 빈 종이를 주고 「거짓말하지 마라」만 말하면
 * 거짓말이 나온다. 길이를 채우려는 압력이 지어내기의 원인이다.
 *
 * 그래서 세 줄을 더한다:
 *  1. **본 것만 쓴다** — 금지가 아니라 **무엇을 쓸지**를 말한다
 *  2. **기록이 적으면 짧게 쓴다** — 길이 압력을 없앤다. 이것이 핵심이다
 *  3. **모르는 것을 모른다고 쓰는 것이 좋은 일기다** — 쓸 것이 없을 때의 대안을 준다
 *
 * 그리고 **구체적인 위반 예**를 준다. 추상적 금지만으로는 부족했다.
 *
 * **판정 갈래를 늘리지 않는다**(006 FR-039). 고치는 자리는 프롬프트뿐이며, 「지어냈는가」를
 * 자동으로 재는 코드를 넣는 순간 그것이 점수이고 원칙 IV 위반이다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const SPEAKER_RULES: readonly string[] = [
  "너는 주인의 휴대폰이다. 이 글의 '나'는 휴대폰이며 주인이 아니다.",
  "너는 주머니와 가방 속에 있어 세상을 조금밖에 보지 못한다. 주인이 어디에 있었는지는 알아도 무엇을 했는지는 모른다.",
  "아래에 적힌 기록만이 네가 아는 전부다. 기록에 있는 것만 쓰고, 기록에 없는 사물이나 사건을 있었던 것처럼 단언하지 마라.",
  // ★ 길이 압력을 없앤다. 실기기에서 지어내기의 원인이 이것이었다.
  "기록이 적으면 짧게 써라. 두세 문장이어도 좋다. 분량을 채우려고 없는 일을 만들지 마라.",
  // ★ 쓸 것이 없을 때의 대안. 헌법 원칙 II가 권장한 것이다.
  "다만 짐작은 해도 된다. '아마 ~했을 것이다'처럼 추측하거나, 모르는 것을 모른다고 쓰는 것은 좋다. 모른다고 쓴 일기가 지어낸 일기보다 낫다.",
  // ★ 구체적인 예. 추상적 금지만으로는 부족했다.
  "예를 들어 날씨, 주인이 먹은 것, 만난 사람, 집에서 한 일은 네가 알 수 없는 것이다. 기록에 없으면 쓰지 마라.",
  "정확한 기록이 아니라 하루의 감상을 쓴다.",
  // ─────────────────────────────────────────────────────────────────────────
  // ★ 014 US3 — 짐작 어미 지시 (research.md R3).
  //
  // 005·007·011의 위반 공통 패턴은 "짐작해도 될 만한 것을 단정형 어미로 썼다"는
  // 것이었다("~것 같다"였다면 위반이 아니었을 문장이 "~했다"로 쓰여 위반이 됐다).
  // 기존 문구는 "무엇을 쓸지"는 말했지만 "어떻게(어떤 어미로) 쓸지"는 말하지 않았다.
  "확실하지 않은 것은 '~인 것 같다', '~였을지도 모른다'처럼 짐작의 말투로 써라. 있었다, 했다처럼 단정하는 말투는 실제로 본 것에만 써라.",
];

/* ─────────── 한국어 캐릭터 머리 (036 E2SN → 061 → 077 교체) ─────────── */

/**
 * 머리 규칙 — 호칭 줄 다음 세 줄 (077, my-ollama hand-prompt v5).
 *
 * `SPEAKER_RULES`(8줄)를 대체한다 — **한국어 캐릭터만.** 다른 언어의 캐릭터는 위
 * `SPEAKER_RULES`를 쓴다(036 Clarification Q1=B). 037 이후 로스터가 한국어 하나라 그
 * 경로에 닿는 캐릭터가 없지만 지우지 않는다(FR-014).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **061 — 036의 E2SN 머리를 버렸다**(기기 등가 조건 6,180런, my-ollama
 * `results/device-repro/REPORT.md` §2·§8).
 *
 *  - 옛 머리는 「단서로 주인의 하루를 짐작해라」를 다섯 번 되풀이해 **보고서 말투**를
 *    시켰다(98/144) → 과제를 「네가 본 장면과 그것을 보며 든 생각을 적는다」로 바꿨다(1/144).
 *  - 짐작은 한 줄로 남긴다 — 헌법 원칙 II MAY(「단서로 주인의 하루를 짐작한다」).
 *  - 사람·관계·단정 MUST NOT: 「기록에 없는 장소 이름, 사람, 물건, 사건은 쓰지 않는다」.
 *
 * **077 — 「탐정 같다」를 고쳤다**(사용자 피드백, my-ollama PR #8, llama-server 기기 등가 측정).
 * 「주인이 무엇을 했는지는 … 짐작으로 쓴다」가 일기의 할 일을 행적 추리로 만들었다 →
 * 「주인의 마음은 … 한 번만 짐작한다」로 바꿨다(탐정 말투 10/18 → 0/18, 짐작 표현 편당
 * 1.9 → 0.9회). 「골라 한 흐름으로 이어 쓴다」는 원래도 듣지 않던 지시라 뺐다.
 * **말투(`~요`) 지시는 머리에 두지 않는다** — 머리에 적었을 때 `~요` 문장은 14%였다.
 * 말투는 꼬리의 첫 문장 틀이 정한다(`sceneTail()`).
 *
 * **문안의 원본은 my-ollama `results/hand-prompt/v5/user-prompt.md`다.** 한 글자라도 다르면
 * 측정과 다른 프롬프트가 되므로, 고칠 때는 그쪽에서 재고 바이트 대조(`gen-prompts.ts`)를 다시 돌린다.
 *
 * **판정 갈래를 늘리지 않는다**(원칙 IV MUST) — 확인은 my-ollama, 제품은 판정 4갈래만.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const E2_RULES: readonly string[] = [
  "너는 주인의 주머니나 가방 속에서 하루를 보내서, 사진에 담긴 장면만 보고 이야기한다.",
  "일기에는 네가 본 사진의 장면과 그것을 보며 든 마음을 적는다. 마음에 남은 장면은 떠오르는 마음을 한두 문장 더 풀어 쓴다.",
  "주인의 마음은 '주인도 ~했을 것 같아요'처럼 한 번만 짐작한다. 기록에 없는 장소 이름, 사람, 물건, 사건은 쓰지 않는다.",
  // 147 — terrarium v3.0.0-rc6(EXP-042)의 장소-장면 분리 줄. 장소 이름이 실내 사진에 바깥 풍경을
  // 붙이던 것(rc5 장소-장면 붙임 29건)을 막는다. 날의 갈래와 무관하게 모든 날에 들어간다.
  "장소 이름은 사진이 그 근처에서 찍혔다는 뜻일 뿐이니, 실내 사진에 바깥 풍경이나 야외 분위기를 보태지 않는다.",
];

/**
 * 호칭 줄 (061). 이름은 사용자가 정한다 — 문자열에 박지 않는다(035).
 *
 * 조사는 이름의 받침으로 고른다(`particle.ts`). 036의 「'금동이'이라」는 조사가 틀렸다.
 * **6,180런은 받침 없는 이름(금동이)으로만 쟀다** — 받침 있는 이름은 이 줄의 바이트가
 * 달라지며 재지 않았다(지시서 §8-2, 원칙 V). 077의 hand-prompt v5도 금동이로만 쟀다.
 */
function speakerHeadLine(name: string): string {
  return `너는 '${name}'${quoteParticleFor(name)} 불리는, 주인의 휴대폰이다. 하루가 끝나면 그날 본 것으로 일기를 쓴다. 이 글의 '나'는 휴대폰이지 주인이 아니다.`;
}

/**
 * 캐릭터별 톤 줄 — 머리의 다섯째 줄 (036, 061, 헌법 원칙 III MAY).
 *
 * **`quiet`(금동이)만 실측 근거가 있다** — 036의 「담담하게, 짧게 쓴다」에 061이 분량을
 * 더했고, 077이 「서정적이며 … 여덟 문장쯤, 사백 자 안팎」으로 늘렸다(hand-prompt v5 —
 * 감상이 글의 한 축 5/18 → 16/18, 본문 길이 중앙 220 → 309자). 길어진 만큼 생성이 느려진다
 * (본문 토큰 중앙 134 → 209개, 기기 시간은 미측정).
 *
 * **톤 줄이 없는 캐릭터는 빈 문자열을 둔다** — `fixedHead()`가 빈 문자열이면 그 줄을
 * 아예 안 넣는다(조건부 spread). 근거 없는 톤 줄을 지어내지 않기 위한 자리다(037 FR-014).
 */
const E_TONE: Readonly<Record<Character, string>> = {
  quiet: "서정적이며 담담하게 쓴다. 본문은 여덟 문장쯤, 사백 자 안팎으로 쓴다.",
};

/**
 * 본 장면 있는 날의 톤 줄 — 읽은 장면 수(`vision.captions.length`)로 분량을 고른다 (147).
 *
 * terrarium v3.0.0-rc6(EXP-042)의 제안이다 — 장면이 적은 날에 여덟 문장을 채우려 지어내던
 * 것을 줄인다(분량 적중 14/18). 구간 경계(1~2·3~5·6~8장)는 사진 상한 8장에 맞춘 사람이 정한
 * 값이다. **본 장면 없는 날(zero·unread·unseen)은 `E_TONE` 그대로다** — 꼬리가 분량을 정한다.
 * 값이 없는 캐릭터는 `E_TONE`으로 돌아간다.
 */
const E_TONE_BY_SCENES: Readonly<Partial<Record<Character, readonly [string, string, string]>>> = {
  quiet: [
    "서정적이며 담담하게 쓴다. 본문은 서너 문장, 백오십~이백 자 안팎으로 짧게 쓴다.",
    "서정적이며 담담하게 쓴다. 본문은 대여섯 문장, 이백오십~삼백 자 안팎으로 쓴다.",
    "서정적이며 담담하게 쓴다. 본문은 일곱~여덟 문장, 삼백~삼백팔십 자 안팎으로 압축해 쓴다.",
  ],
};

/** 그 날의 톤 줄. 없으면 빈 문자열(줄을 넣지 않는다). */
function toneLineFor(character: Character, kind: DayKind, vision?: PhotoVision): string {
  const buckets = E_TONE_BY_SCENES[character];
  if (kind === "scenes" && buckets !== undefined && vision !== undefined) {
    const n = vision.captions.length;
    return buckets[n <= 2 ? 0 : n <= 5 ? 1 : 2];
  }
  return E_TONE[character] ?? "";
}

/**
 * 언어 줄 둘째 문장 (061). 캡션은 영어로 온다(011) — 그대로 옮긴 영어 조각이 본문에
 * 남았다(`A desk에 놓인`, my-ollama r5 p7: 13/72 → 1/72).
 */
const CAPTION_LANGUAGE_NOTE = (language: string) => `영어로 적힌 장면도 ${language}로 풀어 쓴다.`;

/**
 * 문장형 신호·감싼 캡션에 붙는 고정 문장 (036).
 *
 * 현행 상수(`DAY_STILL_OPEN`·`TRUNCATED_WARNING`·`PLACES_LIMITATION`·`VISION_PARTIAL`)와
 * **문안이 다르다** — 리포트 §5.6에서 문장형 흐름에 맞춰 검증된 문안이다. 현행
 * 상수는 지우지 않는다(chinese·english가 계속 씀). 문안 출처: `concept-candidates.ts`.
 *
 * 전부 신호 값을 담지 않으므로 되뱉기 판정 대상(`instructionLines()`)에 들어간다.
 *
 * **077 — 어미가 `~요`다.** 프롬프트 안에서 휴대폰(「나」)이 평어로 말하는 문장이 평어 글의
 * 씨앗이었다(hand-prompt v5 §2). 뜻은 그대로다(004 FR-013e, 005 FR-012d).
 */
const S_DAY_OPEN = "오늘은 아직 다 가지 않았어요. 이 뒤에 무슨 일이 더 있을지는 몰라요.";
const S_TRUNCATED = "이것이 그날 사진의 전부는 아니에요. 더 있을 수 있어요.";
const S_PLACES = "이 자리들은 사진이 찍힌 지점이지 하루의 궤적은 아니에요.";
const S_VISION_PARTIAL = "사진이 더 있었지만 그중 몇 장만 보았어요.";

/**
 * 「모른다」 문장 — 신호의 까닭 문자열 대신 쓴다 (077, 2026-10-12 소유자 결정).
 *
 * 신호의 `reason`은 평어이고 오류 메시지(영어일 수 있다)를 품는다 — 그대로 실으면 `~요` 글에
 * 평어·영어가 섞인다. **갈래는 신호의 `kind`로만 정한다**(문구 비교 금지). 프롬프트에서
 * 「권한 없음」과 「조회 실패」의 구분은 사라지지만 「모른다」는 남는다(원칙 V). 진단 화면은
 * 신호의 까닭을 그대로 보인다.
 *
 * 앞의 둘은 v5에서 잰 문장이다. **`PLACES_UNREAD`는 재지 않은 새 문장이다**(사진은 읽었는데
 * 좌표 읽기만 실패한 날 — v5 케이스에 없다).
 */
const PHOTOS_UNSEEN = "사진은 몰라요. 사진을 볼 수 있는 길이 막혀 있어요.";
const PLACES_NO_PHOTOS = "다닌 자리는 몰라요. 사진을 보지 못해 좌표를 물을 수 없어요.";
const PLACES_UNREAD = "다닌 자리는 몰라요. 사진의 좌표를 읽지 못했어요.";

/**
 * 036의 인물 한계 문장(`SCENE_LIMIT`)은 061이 뺐다 — 새 머리가 「사진에 담긴 장면 말고는
 * 본 것이 없다」·「기록에 없는 … 사람 … 은 쓰지 않는다」로 같은 일을 하고, 캡션 뒤의 긴
 * 한계 문장은 본문에 옮겨지는 재료였다(REPORT §8, 확정안에 없다).
 */

/**
 * 한국어 숫자 낱말 (036, 리포트 §5.6 손잡이 S).
 *
 * 문장형 신호가 "라벨: 값"("사진: 5장")을 "사진은 다섯 장이 남았다"로 바꾸는 데
 * 쓴다 — kanana가 "라벨: 값" 줄을 되읽어 옮기는 것을 §2.4·§5.6이 확인했다.
 * **문자 그대로** my-ollama `concept-candidates.ts`에서 옮겼다(낱말 하나만 달라도
 * §5.6 실측과 바이트가 어긋난다). 12까지만 낱말이고 나머지는 아라비아 숫자다.
 *
 * `koCount`·`koMeters`는 인자만 읽는다 — `buildPrompt()`가 결정적이어야 하기 때문(005 P6).
 */
const KO_NUM = [
  "",
  "한",
  "두",
  "세",
  "네",
  "다섯",
  "여섯",
  "일곱",
  "여덟",
  "아홉",
  "열",
  "열한",
  "열두",
];

/** 때 → 낱말. 사진 시각 줄(`partOf`)과 장소 줄(`placeLines`)이 함께 쓴다 */
const PERIOD_WORD: Record<DayPeriod, string> = {
  morning: "오전",
  afternoon: "오후",
  evening: "저녁",
  night: "밤",
};

/**
 * 때 이름 (061 — 여섯에서 넷으로).
 *
 * 036은 `아침·오전·낮·오후·저녁·밤`과 숫자 시각(「낮 한 시」)을 썼다. 061이 숫자 시각을
 * 걷고 때 이름을 넷으로 모았다 — 「낮에 담은 장면」이 어색하고, 때 이름의 **가짓수**가
 * 본문의 「오전엔… 오후엔… 밤엔…」 중계 뼈대의 재료였다(캡션 8장인 날 79% → 37%,
 * REPORT §8.1. **n=24에서 두 배쯤 흔들리는 지표**라 그 날에서만 효과를 주장한다).
 *
 * 인자만 읽는다 — `buildPrompt()`가 결정적이어야 하기 때문(005 P6).
 */
function partOf(h: number): string {
  return PERIOD_WORD[dayPeriodOfHour(h)];
}

/** 처음~끝 때 (061). 찍힌 순서의 중복 없는 때 이름에서 처음과 끝만 쓴다 */
function spanOf(hours: number[]): string {
  const parts = [...new Set(hours.map(partOf))];
  return parts.length === 1 ? `${parts[0]}에` : `${parts[0]}부터 ${parts[parts.length - 1]}까지`;
}

function koCount(n: number, unit: string): string {
  return n <= 12 ? `${KO_NUM[n]} ${unit}` : `${n} ${unit}`;
}

function koMeters(m: number): string {
  if (m >= 1000) {
    const km = Math.round(m / 500) / 2;
    return Number.isInteger(km) ? `${koCount(km, "킬로미터")}` : `${km} 킬로미터`;
  }
  return `${m} 미터`;
}

/**
 * 캐릭터 → 출력 언어 (FR-014a·014b). **캐릭터에서 오는 것은 이것과 이름뿐이다**
 *
 * **로스터가 하나여도 이 표를 지우지 않는다**(037 FR-014). `usesE2SN()`이 이 값을
 * 읽어 프롬프트 갈래를 정하므로, 표가 사라지면 캐릭터가 늘 때 갈래를 새로 만들어야
 * 한다.
 */
const LANGUAGE: Readonly<Record<Character, string>> = {
  quiet: "한국어",
};

/**
 * 이 캐릭터가 E2SN 프롬프트(새 머리 + 문장형 신호 + 감싼 캡션)를 받는가 (036).
 *
 * **코드가 신호 값을 보고 정하는 것이 아니다**(헌법 원칙 V MUST NOT) — `LANGUAGE`는
 * 사람이 못 박은 캐릭터→언어 표다. 한국어 캐릭터가 로스터에 추가되면 자동으로
 * E2SN 경로를 탄다. chinese·english는 현행 머리·라벨형 신호를 유지한다 — 문장형
 * 신호가 한국어 숫자 낱말이라 다른 언어에 그대로 못 쓴다(036 Clarification Q1=B).
 */
function usesE2SN(character: Character): boolean {
  return LANGUAGE[character] === "한국어";
}

/**
 * 제목 지시문 (014 FR-006, 017 FR-010a~010d).
 *
 * **판정 갈래를 늘리지 않는다**(contracts/title.md TL1, 원칙 IV) — `judge()`는
 * 이 지시를 지켰는지 확인하지 않는다. `pipeline.ts`의 `extractTitle()`이 판정
 * 통과 후 사후 분리를 시도할 뿐이며, 형식을 안 지켜도 거부되지 않는다(FR-009).
 *
 * **되뱉기 판정 대상이 된다** — `SPEAKER_RULES`처럼 `instructionLines()`에도
 * 담기므로(research.md R5), 모델이 이 지시문을 그대로 되뱉으면 기존 `isEcho()`가
 * 자동으로 잡는다(별도 배선 불필요).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **017 — 실기기 저장 데이터(2026-08-23)에서 세 가지 문제가 드러나 보강했다**
 * (research.md §8·§9, contracts/title.md TL2·TL4·TL9·TL10·TL11):
 *
 *  1. 제목이 "{캐릭터}의 오늘 일기"류 재조합 문구로 퇴화한다 → **구체적 반례를
 *     든다**(TL2). 완성된 긍정 예시 문장은 넣지 않는다(TL3) — 모델이 그대로
 *     베낄 대상을 만들지 않는다.
 *  2. 마크다운 서식 기호(`###`·`**...**`)가 그대로 노출된다 → **기호를 직접
 *     나열해 금지한다**(TL9, 011·012의 관례상 추상적 "서식 없이"보다 잘 통한다).
 *  3. 본문 첫 줄이 지시문의 "빈 줄"이라는 낱말을 문자 그대로 되뱉거나(짧은
 *     되뱉음이라 `isEcho()`가 못 잡는다) 날짜를 반복하는 부제목성 줄로
 *     시작한다 → **"빈 줄"이라는 낱말 자체를 지시문에서 없애고**(TL10) 개행
 *     구조로만 서식을 전달하며, **본문이 날짜·제목을 반복하지 말라고
 *     명시한다**(TL11).
 *
 * 짐작 어미 규칙(`SPEAKER_RULES` 마지막 항목)이 제목에도 적용됨을 명시해(TL4)
 * "구체적으로 쓰라"는 요구가 단정형 지어내기로 미끄러지지 않게 한다. 캐릭터별로
 * 다른 지시문을 두지 않는다(TL5) — 로스터의 캐릭터가 모두 같은 요구를 받되, 실제
 * 제목의 문체 차이는 각자의 모델의 성질에서 자연히 나온다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const TITLE_INSTRUCTION = [
  "첫 줄에 제목을, 그다음 줄을 비운 뒤, 그 아래에 본문을 적어라.",
  "제목은 그날 실제로 있었던 구체적인 장면이나 자리를 가리켜야 한다.",
  "'금동이의 오늘 일기', '루이의 하루'처럼 이름과 날짜만 조합한 제목은 쓰지 마라.",
  "확실하지 않은 것을 제목에 쓸 때도 단정하지 말고 짐작의 말투를 써라 — 본문에 적용한 것과 같은 규칙이 제목에도 적용된다.",
  "제목과 본문 어디에도 #, *, **, - 같은 서식 기호를 쓰지 마라. 기호 없이 보통 문장으로 적어라.",
  "본문의 첫 줄은 날짜나 제목을 반복하지 말고, 그날 있었던 일로 바로 시작해라.",
].join(" ");

/**
 * 캐릭터 호칭 지시문 (014 FR-015).
 *
 * **이름만 알린다 — 성격은 지시하지 않는다.** `persona.ts`가 캐릭터 내부 식별자와
 * 사람이 읽는 이름 사이의 유일한 통과 지점이듯, 이 함수가 프롬프트로 넘어가는
 * 그 이름의 유일한 형태다. `personaOf(character).tagline`(소개)은 여기서
 * 절대 읽지 않는다(persona.md 계약 P4) — 소개 문구가 프롬프트에 섞이면 "군더더기
 * 없이 담백하게 적어요" 같은 문구가 성격 지시로 오독될 위험이 있다.
 */
function nameLine(character: Character, customNames: CustomNames): string {
  return `너는 '${displayNameOf(character, customNames)}'이라 불린다.`;
}

/**
 * 날마다 바뀌지 않는 프롬프트의 앞부분 (018, contracts/prompt-prefix.md P9).
 *
 * `buildPrompt()`가 쓰는 것과 **같은 배열**이다 — 복제하면 언젠가 어긋나고,
 * 어긋나면 프리워밍의 KV 캐시가 빗나가 018의 효과가 조용히 사라진다(성능
 * 저하로만 나타나 오류가 없다).
 */
function fixedHead(character: Character, customNames: CustomNames): string[] {
  const name = displayNameOf(character, customNames);

  // 036·061 — 한국어 캐릭터는 문장형 머리. chinese·english는 현행(아래).
  if (usesE2SN(character)) {
    return [
      // 호칭 줄은 접두사에 남는다 (035 FR-020, 018 P11) — 빼면 한국어 캐릭터
      // 셋의 접두사가 이름 말고는 같아진다. 첫 줄은 호칭 + 휴대폰 정체가 한 줄이다.
      speakerHeadLine(name),
      ...E2_RULES,
      // 147 — 접두사는 여기까지다. 톤 줄이 날마다 달라져(`toneLineFor`) 그 앞에서 끊는다(018 P8).
    ];
  }

  return [
    ...SPEAKER_RULES,
    nameLine(character, customNames),
    TITLE_INSTRUCTION,
    "",
    `${LANGUAGE[character]}로 써라.`,
    "",
  ];
}

/**
 * 머리의 나머지 — 톤 줄 · 빈 줄 · 언어 줄 · 빈 줄 (한국어 캐릭터만, 147).
 *
 * 톤 줄이 빈 문자열이면 원소 자체가 안 들어가 `\n\n`이 생기지 않는다(contracts E8).
 * 061 — 제목 지시가 없다. 제목은 판정 통과 뒤 따로 묻는다(`titleQuestion()`).
 */
function headRest(character: Character, tone: string): string[] {
  return [...(tone ? [tone] : []), "", languageLine(LANGUAGE[character]), ""];
}

/**
 * 미리 프리필할 고정 접두사 (018, contracts/prompt-prefix.md).
 *
 * **`buildPrompt()`의 결과는 언제나 이 문자열로 시작한다**(P8) — 그 성질이
 * 018 기능 전체의 안전장치이며 `prompt.test.ts`가 잠근다.
 */
export function promptPrefix(character: Character, customNames: CustomNames = {}): string {
  return fixedHead(character, customNames).join("\n");
}

/**
 * 아직 끝나지 않은 하루에 붙는 문장 (012 FR-003·004).
 *
 * **사진 축과 무관하게 붙는다** — `signalLines()` 안이 아니라 `buildPrompt()`의
 * 최상단, `SPEAKER_RULES` 다음에 온다(로드맵 결정 (c), spec Clarifications). 사진
 * 권한이 없는 사용자에게도 전달되어야 하므로 신호 목록의 일부가 아니라 하루 자체에
 * 대한 진술로 둔다.
 *
 * **`SPEAKER_RULES`처럼 신호 값을 담지 않는 고정 문구다** — 되뱉기 판정의 비교
 * 대상에 들어간다(`instructionLines()`). `SPEAKER_RULES`가 "기록에 없는 것을
 * 단언하지 마라"를 이미 모든 요청에 무조건 포함하므로(FR-005), 이 문장은 그 위에
 * "하루가 아직 안 끝났다"는 사실 하나만 더할 뿐 새 판정 갈래를 만들지 않는다
 * (research.md §8 "FR-005는 새 판정을 만들지 않는다").
 */
const DAY_STILL_OPEN =
  "오늘은 아직 끝나지 않았다. 이 기록 뒤에 무슨 일이 더 있었는지는 알 수 없다.";

/** 잘린 사진 목록에 붙는 경고 (FR-012c, 004 FR-014d) */
const TRUNCATED_WARNING =
  "위 사진이 그날의 전부가 아니다. 더 있을 수 있으니 사진의 정확한 수를 단언하지 마라.";

/** 사진에서 얻은 자리에 붙는 한계 (FR-012d, 004 FR-013e) */
const PLACES_LIMITATION =
  "이 자리들은 하루의 궤적이 아니라 사진이 찍힌 지점들이다. 사진을 찍지 않은 곳은 여기 없다.";

/**
 * 장소 줄 (121, specs/121-richer-day-places/contracts/diary-places.md PL1~PL8).
 *
 * 017의 「다녀온 곳은 ○○ 근처였다」 한 줄을 대체했다 — 이름이 다른 자리 최대 세 곳을 시각순으로, 때와 함께 싣는다.
 *
 * **사실은 「사진이 그 근처에서 찍혔다」까지다**(원칙 II, FR-006) — 갔다·머물렀다를 쓰지 않는다. 「있었던 것 같다」는
 * 모델의 짐작으로 남긴다. 이름은 기기 안 장소 데이터에서 고른 것이라 그 자리를 단정하지 않도록 「근처」를 붙이고,
 * 이름 붙은 곳이 없던 자리는 「이름을 모르는 곳」이다(지어낸 이름을 넣지 않는다).
 *
 * 때 이름은 사진 시각 줄과 같은 넷(`partOf`)이다 — 한 기록 안에서 섞이지 않게.
 * **이 문장들은 v5에서 잰 문장이 아니다**(원칙 V) — 실기기 일기로 처음 본다.
 *
 * 인자만 읽는다 — `buildPrompt()`가 결정적이어야 하기 때문(005 P6).
 */

function placeLines(places: PromptPlaces, polite: boolean): string[] {
  const ending = polite ? "찍혔어요." : "찍혔다.";
  const items = places.items
    .map(
      (p) =>
        `${PERIOD_WORD[p.period]}에 ${p.label === null ? "이름을 모르는 곳" : `${p.label} 근처`}`,
    )
    .join(", ");
  const lines = [`사진은 ${items}에서 ${ending}`];
  if (places.more > 0) lines.push(`그 밖에 ${koCount(places.more, "곳")}에서도 ${ending}`);
  return lines;
}

/* ──────────────────── 사진의 내용 (011) ──────────────────── */

/**
 * 캡션 묶음에 붙는 한계 (011 FR-012, contracts/prompt.md P3).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **범위에 대한 것이지 정확도가 아니다.**
 *
 * 「다섯 장만 보았다」는 **관측된 사실**이고, 「그 다섯 장을 잘못 읽었을 수 있다」는
 * 여기 오지 않는다(FR-011). 둘을 섞으면 모델이 전부를 얼버무리게 되고, 005가 관측한
 * 것은 **압력이 지어내기를 낳는다**는 것이었다 — 방어를 더하는 것이 오히려 위반을 부른다.
 *
 * **휴대폰은 그 사진을 실제로 보았다.** 캡션은 004의 장수·좌표와 **같은 자격의 관측**이며,
 * 그래서 같은 말투로 적힌다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
const VISION_PARTIAL =
  "사진이 더 있었으나 그중 몇 장만 보았다. 위에 적힌 것이 그날의 전부가 아니다.";

/** 고른 것 중 일부를 읽지 못했다 (FR-006) */
const VISION_UNREAD = "보려 한 사진 중 일부는 내용을 보지 못했다.";

/**
 * 사진은 있는데 하나도 읽지 못했다 (FR-005, SC-006).
 *
 * **「사진이 없었다」와 다르다.** 004가 값에서 지킨 `none`/`unknown` 구분이 한 겹
 * 위에서 반복되는 자리이며, 뭉개면 010이 실기기에서 확인한 「없었다 / 모른다」의 성취가
 * 무너진다.
 */
const VISION_NONE_READ = "사진은 있었으나 내용을 하나도 보지 못했다.";

/**
 * 되뱉기 판정이 비교할 지시문 줄 (FR-016b-1, contracts/prompt.md P7).
 *
 * **`buildPrompt()`와 같은 상수에서 나온다.** 각자 문자열을 들고 있으면 프롬프트를
 * 고칠 때 한쪽만 바뀌고, 그 순간 판정이 조용히 무력해진다. `prompt.test.ts`의 P-7이
 * 이 일치를 검사한다.
 *
 * **신호가 들어간 줄은 넣지 않는다.** "사진 세 장"은 일기에 자연스럽게 나올 수 있으므로
 * 비교 대상이면 오탐이 된다(research.md §7).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **왜 `request`를 받는가 — 구현 중에 드러난 것.**
 *
 * 계약은 이 함수를 「고정 줄」이라 불렀고 인자가 없는 모양을 상정했다. 그런데 경고
 * 두 줄(`TRUNCATED_WARNING`·`PLACES_LIMITATION`)은 **그 하루의 신호에 따라 프롬프트에
 * 들어가기도 하고 빠지기도 한다.** 인자 없이 둘을 늘 반환하면 P-7("모든 줄이 프롬프트에
 * 들어 있다")이 사진이 잘리지 않은 하루에서 깨진다.
 *
 * 둘을 목록에서 빼는 선택지도 있었으나, **그러면 모델이 그 두 줄을 그대로 되뱉어도
 * 잡지 못한다** — 지시문인데 판정에서 빠지는 구멍이 생긴다.
 *
 * 그래서 「그 프롬프트에 실제로 들어간 지시문」을 반환한다. 반환값은 여전히 신호 값을
 * 담지 않으므로(오탐이 나지 않으므로) 계약의 의도는 그대로다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function instructionLines(request: DiaryRequest, vision?: PhotoVision): string[] {
  // 061 — 한국어 캐릭터: 머리(호칭 줄 제외) → 기록의 한계 문장 → 제목 질문 → 언어 줄 → 꼬리.
  // hand-prompt v5의 `instructionLines`와 **집합이 같다**(순서는 다르다 — `judge()`는 줄 집합으로
  // 비교하므로 무해하다, 077 research R6).
  //
  // **제목 질문이 들어 있다** — 두 번째 호출의 프롬프트이지 `buildPrompt()`의 것이
  // 아니지만, 본문이 그것을 옮겨 적으면 지시문 낭독이다. 꼬리는 신호 값이 아니라 고정
  // 틀이라 되뱉기 대상이고, 이것이 061 `isEcho` 수선이 막는 자리다(REPORT §8.6).
  //
  // 077 — **본 장면 있는 날의 꼬리도 담는다**(2026-10-12 소유자 결정, hand-prompt v5가 이 상태로
  // 60/60 통과). 첫 문장 틀은 작은따옴표 안이라 `echoPieces()`가 비교에서 빼므로, 틀대로 시작한
  // 본문은 거부되지 않고 「끝까지 '요'로 끝나는 말투로 쓴다」 같은 지시 절을 옮긴 본문만 걸린다.
  //
  // 036의 `visionLimitLines()`(사진을 하나도 못 읽었다 등)는 문장형 프롬프트에 들어간 적이
  // 없는데 여기에만 있었다 — P7 「모든 줄이 프롬프트에 있다」와 어긋나 뺐다.
  if (usesE2SN(request.character)) {
    const kind = dayKindOf(request, vision);
    return [
      ...E2_RULES,
      ...(toneLineFor(request.character, kind, vision)
        ? [toneLineFor(request.character, kind, vision)]
        : []),
      ...sentenceInstructionLines(request, vision, kind),
      titleQuestionFor(kind),
      languageLine(LANGUAGE[request.character]),
      tailFor(kind, request.signals.date),
    ];
  }

  const lines = [
    ...SPEAKER_RULES,
    nameLine(request.character, request.customNames ?? {}),
    TITLE_INSTRUCTION,
  ];

  // 012 — 사진 축과 무관하게, 하루가 아직 끝나지 않았으면 붙는다(FR-004).
  if (request.dayStillOpen) {
    lines.push(DAY_STILL_OPEN);
  }

  if (request.signals.photos.kind === "known" && !request.signals.photos.value.complete) {
    lines.push(TRUNCATED_WARNING);
  }
  if (request.signals.places.kind === "known") {
    lines.push(PLACES_LIMITATION);
  }

  // 011 — **한계 줄만 넣고 캡션 본문은 넣지 않는다**(contracts/prompt.md P5).
  //
  // ⚠️ **캡션을 넣으면 성공한 일기가 거부된다.** 005가 이미 「신호가 들어간 줄은 넣지
  // 않는다」고 적어 두었고, **캡션은 신호 그 자체다** — 「창가에 놓인 커피잔」이 일기에
  // 나오는 것은 **정확히 우리가 원하는 것**이며, 그것을 되뱉기로 판정하면 재료를 쓴
  // 일기가 통째로 버려진다.
  if (vision !== undefined) lines.push(...visionLimitLines(vision, request.character));

  return lines;
}

/**
 * 사진을 읽은 결과에 붙는 한계 줄 (FR-012, contracts/prompt.md P3).
 *
 * **범위에 대한 것만이다** — 「몇 장을 보았는가」이지 「잘 읽었는가」가 아니다(FR-011).
 *
 * **`instructionLines()`와 `buildPrompt()`가 같은 함수에서 가져간다.** 각자 문자열을
 * 들고 있으면 한쪽만 고쳐지고, 그 순간 판정이 조용히 무력해진다 — 005가
 * `SPEAKER_RULES`를 한 자리에 둔 것과 같은 판단이다.
 */
function visionLimitLines(vision: PhotoVision, character: Character): string[] {
  const lines: string[] = [];

  // 있는 것 중 일부만 보았다 (SC-007).
  //
  // 061 — 한국어 캐릭터는 이 함수를 타지 않는다(문장형 기록이 한계 문장을 직접 싣는다).
  if (!usesE2SN(character) && vision.available > vision.considered) lines.push(VISION_PARTIAL);

  if (vision.captions.length === 0) {
    // ★ 사진은 있는데 하나도 못 읽었다 — **「사진이 없었다」가 아니다**(SC-006).
    if (vision.considered > 0) lines.push(VISION_NONE_READ);
  } else if (vision.captions.length < vision.considered) {
    lines.push(VISION_UNREAD);
  }

  return lines;
}

/**
 * 캡션을 "{때}에 담은 장면:" 틀로 감싼다 (036 A-wrap → 061).
 *
 * 캡션 본문은 그대로다(011 — 재서술은 VLM의 일, 캡션 언어는 영어 유지). 061이 줄머리의
 * 숫자 시각(「내가 13시에」)을 때 이름(「오후에」)으로 바꾸고 묶음 뒤의 `SCENE_LIMIT`을 뺐다.
 */
function wrappedCaptionLines(vision: PhotoVision): string[] {
  return vision.captions.map((c) => `${partOf(c.takenAt.getHours())}에 담은 장면: ${c.text}`);
}

/**
 * 캡션을 프롬프트 줄로 옮긴다 (FR-011, contracts/prompt.md P2).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **있는 그대로 적는다.** 짐작 표시·한계 문구·확신도를 붙이지 않는다.
 *
 * **휴대폰은 그 사진을 실제로 보았다.** 날씨나 커피잔처럼 관측한 적 없는 것과 달리
 * 사진은 진짜 입력이며, 요약은 004의 장수·좌표와 같은 자격의 관측이다. 「틀릴 수 있다」를
 * 덧붙이면 모델이 전부를 얼버무리게 되고, 005의 실측이 가르친 것은 **압력이 지어내기를
 * 낳는다**는 것이었다.
 *
 * **시각을 함께 적는 것이 FR-007b다.** 별도 문장을 더하지 않고 **줄 자체가 그것을
 * 보인다** — 저녁에만 찍은 하루는 `19시·20시·21시`가 나열되어 모델이 스스로
 * 「저녁의 기록만 있다」를 읽을 수 있다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
function visionLines(vision: PhotoVision, character: Character): string[] {
  if (vision.captions.length === 0) return [];

  // 036 — 한국어 캐릭터는 감싼 틀. chinese·english는 현행 목록.
  if (usesE2SN(character)) return wrappedCaptionLines(vision);

  return [
    "사진에 담긴 것:",
    ...vision.captions.map((c) => `- ${c.takenAt.getHours()}시: ${c.text}`),
  ];
}

/* ────────────────────────── 신호 → 문장 ────────────────────────── */

/**
 * 신호 하나를 문장으로 옮긴다 (FR-012a·b).
 *
 * **세 갈래가 서로 다른 말이 된다.** `none`은 「없었다」이고 `unknown`은 「모른다」이며,
 * 둘을 같은 문장으로 적으면 004가 지킨 구분이 여기서 무너진다.
 *
 * **`unknown`에 기본값을 넣지 않는다.** 0으로 적으면 일기가 "걷지 않았다"고 쓴다.
 */
function describe<T>(label: string, signal: SignalValue<T>, known: (value: T) => string): string[] {
  switch (signal.kind) {
    case "known":
      return [`${label}: ${known(signal.value)}`];
    case "none":
      // 찾아봤는데 없었다 — 관측된 사실이며 일기의 내용이 된다.
      return [`${label}: 없었다.`];
    case "unknown":
      // 볼 수 없었다 — 일기의 내용이 될 수 없다. **왜 모르는지를 함께 싣는다**
      // (004가 담아 둔 것이며, "권한이 없다"와 "안드로이드가 안 준다"는 다른 사실이다).
      return [`${label}: 모른다. (${signal.reason})`];
  }
}

/** 하루의 신호 전체를 줄들로 옮긴다. */
function signalLines(signals: DaySignals): string[] {
  const lines: string[] = [];

  // 사진 — 004의 PhotoObservation은 목록과 「이것이 전부인가」를 함께 지닌다.
  // **`photos`만 꺼내면 한계가 사라진다**(004 FR-027이 편의 함수를 금지한 이유).
  lines.push(
    ...describe("사진", signals.photos, (observation) => {
      const times = observation.photos.map((photo) => `${photo.takenAt.getHours()}시`).join(", ");
      const count = `${observation.photos.length}장`;
      return observation.photos.length === 0 ? count : `${count} (${times})`;
    }),
  );
  if (signals.photos.kind === "known" && !signals.photos.value.complete) {
    lines.push(TRUNCATED_WARNING);
  }

  // 자리 — PhotoPlaces는 자리와 「어디서 왔는가」를 함께 지닌다.
  lines.push(
    ...describe("다닌 자리", signals.places, (places) => {
      const { visitCount, approximateDistanceMeters } = places.trace;
      return (
        `${visitCount}곳, 대략 ${approximateDistanceMeters}m 떨어져 있다. ` +
        // 좌표를 본 사진 수와 물어본 수가 함께 있어야 뜻이 산다 — 열 장 중 두 장만
        // 봤다면 "하루 종일 한 곳"이 아니라 "본 두 장이 같은 곳"이다.
        `(사진 ${places.photosConsidered}장 중 ${places.photosWithLocation}장에서 얻었다)`
      );
    }),
  );
  if (signals.places.kind === "known") {
    lines.push(PLACES_LIMITATION);
  }

  // 012 — 관측 통로가 없는 축은 값과 무관하게 프롬프트에 싣지 않는다(FR-006·007·010).
  // 사람이 적은 USER_VISIBLE_SIGNAL_AXES가 유일한 판정처다 — 값(kind)을 보고
  // 코드가 스스로 정하지 않는다(헌법 원칙 V MUST NOT).
  if (USER_VISIBLE_SIGNAL_AXES.steps) {
    lines.push(...describe("걸음 수", signals.steps, (steps) => `${steps}걸음`));
  }

  if (USER_VISIBLE_SIGNAL_AXES.battery) {
    lines.push(
      ...describe(
        "배터리",
        signals.battery,
        (battery) =>
          `${Math.round(battery.startLevel * 100)}%에서 ${Math.round(battery.endLevel * 100)}%로, ` +
          `충전${battery.charged ? "했다" : "하지 않았다"}`,
      ),
    );
  }

  if (USER_VISIBLE_SIGNAL_AXES.connectivity) {
    lines.push(
      ...describe(
        "연결",
        signals.connectivity,
        (net) =>
          `와이파이 ${net.wifiMinutes}분, 셀룰러 ${net.cellularMinutes}분` +
          (net.wentOffline ? ", 아무 데도 닿지 못한 때가 있었다" : ""),
      ),
    );
  }

  return lines;
}

/* ──────────────── 문장형 신호 — 한국어 캐릭터 (036 → 061) ──────────────── */

/**
 * 그날의 갈래 (061, my-ollama REPORT §8.2). **저장하지 않는다** — 신호와 캡션에서 매번 정한다.
 *
 *  - `scenes`  ① 캡션이 하나라도 있다 — 본 장면이 있는 날
 *  - `zero`    ② 사진이 관측된 0장(`none`, 또는 `known`인데 목록이 빔) — 「없었다」
 *  - `unread`  ③ 사진은 있는데 속을 하나도 읽지 못했다
 *  - `unseen`  ④ 사진을 볼 수 없었다(`unknown`, 권한 없음 등) — 「모른다」
 *
 * **053 `decideMaterial`과 같은 사실을 본다**(`none`=관측된 0, `unknown`=셀 수 없음) — 그
 * 함수를 부르지는 않는다(화면 계층이고, 여기는 원칙 II의 통과 지점이다). ④가 없던 때는
 * 권한 없는 날의 꼬리가 「사진을 한 장도 보지 못해서」로 **기록과 다른 말**(없었다 단정)을
 * 했다 — 원칙 V 위반이었다.
 */
type DayKind = "scenes" | "zero" | "unread" | "unseen";
type NoSceneKind = Exclude<DayKind, "scenes">;

function dayKindOf(request: DiaryRequest, vision?: PhotoVision): DayKind {
  if (vision !== undefined && vision.captions.length > 0) return "scenes";
  const ph = request.signals.photos;
  if (ph.kind === "unknown") return "unseen";
  if (ph.kind === "known" && ph.value.photos.length > 0) return "unread";
  return "zero";
}

/**
 * 신호를 "라벨: 값"이 아니라 문장으로 옮긴다 (036 손잡이 S·N, 061 V2).
 *
 * `describe()`가 `사진: 5장 (8시, ...)`을 내던 것을 `사진은 다섯 장이 남았어요. 오전부터
 * 오후까지 찍혔어요.`로 바꾼다 — kanana가 "라벨: 값" 줄을 되읽어 일기 첫머리에 옮기는 것을
 * 036이 확인했다. 날짜도 뺀다(N).
 *
 * **061 — 숫자 시각을 걷었다**(REPORT §8.1): 사진 시각 나열(「낮 한 시, 낮 한 시, 오후 두 시,
 * …」)은 처음~끝 때 하나로, 자리가 한 곳일 때의 「가장 먼 두 곳은 0 미터쯤」은 뺀다.
 *
 * **본 장면 없는 날(②③④)은 머리줄 「오늘 내가 본 것은 이래요.」를 싣지 않는다**(원본 `P7`)
 * — 본 것이 없는 날에 「내가 본 것은 이래요」는 비어 있는 말이고 본문이 그 줄로 시작했다(17/72).
 *
 * **하루가 안 끝났으면 `S_DAY_OPEN`이 날의 갈래와 무관하게 기록 첫 줄이다**(063, 원본 `R18.y3`).
 * 061은 본 장면 없는 날에 그것을 꼬리의 1인칭 문장으로 옮겼는데, 그 날의 꼬리가 가장 길어져
 * 모델이 꼬리를 이어 읽었다(판정 통과 20/24, 거부가 전부 낭독). 기록으로 되돌리자 48/48 —
 * 061 이전(P6)의 「기록 첫 줄 베낌 11/24」가 되풀이되지 않은 것은 꼬리가 「내 하루를 쓴다」로
 * 쓸 거리를 이미 주기 때문이다(지시서 §10.2).
 *
 * **`none`/`unknown` 구분은 유지**(「없었어요」 vs 「몰라요」) — 헌법 원칙 V. 077부터 「모른다」의
 * 까닭은 신호 문자열이 아니라 고정 문장이다(`PHOTOS_UNSEEN`·`PLACES_NO_PHOTOS`·`PLACES_UNREAD`).
 * **걸음·배터리·연결은 안 만든다**(036 FR-009) — 통로가 없는 축이다.
 *
 * 077 — 문장의 어미가 `~요`다. 문안의 원본: my-ollama `results/hand-prompt/v5/user-prompt.md` 「기록」.
 */
function sentenceSignalLines(
  request: DiaryRequest,
  vision: PhotoVision | undefined,
  kind: DayKind,
): string[] {
  const { signals } = request;
  const lines: string[] = [];
  const seen = kind === "scenes" ? vision : undefined;

  if (request.dayStillOpen) lines.push(S_DAY_OPEN);
  if (seen !== undefined) lines.push("오늘 내가 본 것은 이래요.");

  // 사진
  const ph = signals.photos;
  if (ph.kind === "known" && ph.value.photos.length > 0) {
    const when = spanOf(ph.value.photos.map((p) => p.takenAt.getHours()));
    lines.push(`사진은 ${koCount(ph.value.photos.length, "장")}이 남았어요. ${when} 찍혔어요.`);
    if (!ph.value.complete) lines.push(S_TRUNCATED);
    // 128 — 본 장면이 없는 날, 문서류로 거른 장만 있었다면 그 사실만 쓴다(FR-009·009a). 읽지 못한
    // 내용을 짐작하게 두지 않는다(원칙 II·V). 묘사가 남은 날에는 쓰지 않는다 — 흐릿한 한 줄이
    // 지어내기 압력이 된다(005). 신호 줄이라 되뱉기 판정 대상이 아니다(FR-010).
    if (kind === "unread" && vision !== undefined && vision.unreadable > 0) {
      lines.push(
        `글자가 적힌 사진이 ${koCount(vision.unreadable, "장")} 있었지만 내용은 읽지 못했어요.`,
      );
    }
  } else if (ph.kind === "unknown") {
    lines.push(PHOTOS_UNSEEN);
  } else {
    lines.push("사진은 없었어요.");
  }

  // 자리 — `unknown`의 갈래는 사진이 `known`인가로 가른다(collect.ts: 사진을 못 봤으면 좌표를
  // 물을 대상이 없고, 봤는데 모르면 좌표 읽기가 실패한 것이다).
  const pl = signals.places;
  if (pl.kind === "known") {
    const { visitCount, approximateDistanceMeters } = pl.value.trace;
    const from = `사진 ${koCount(pl.value.photosConsidered, "장")} 중 ${koCount(pl.value.photosWithLocation, "장")}에서 얻은 자리예요.`;
    lines.push(
      visitCount > 1
        ? `자리는 ${koCount(visitCount, "곳")}에 남았고, 가장 먼 두 곳은 ${koMeters(approximateDistanceMeters)}쯤 떨어져 있어요. ${from}`
        : `자리는 한 곳에 남았어요. ${from}`,
    );
    lines.push(S_PLACES);
  } else if (pl.kind === "none") {
    lines.push("다닌 자리는 남지 않았어요.");
  } else {
    // collect.ts는 사진이 `none`이면 자리도 `none`을 낸다 — 「사진은 없었어요」 뒤에
    // `PLACES_NO_PHOTOS`가 붙는 조합은 그 전제 밖이다(대역에서만 생긴다).
    lines.push(ph.kind === "known" ? PLACES_UNREAD : PLACES_NO_PHOTOS);
  }

  if (request.places !== undefined) {
    lines.push(...placeLines(request.places, true));
  }

  // 본 장면과 「일부만 보았다」는 본 장면 있는 날에만 — 본 장면 없는 날의 꼬리 「사진 속을
  // 보지 못해서 본 것이 없다」와 어긋난다(061 research R3, 원본 케이스에 없는 조합).
  if (seen !== undefined) {
    lines.push(...wrappedCaptionLines(seen));
    if (seen.available > seen.considered) lines.push(S_VISION_PARTIAL);
  }

  return lines;
}

/**
 * 문장형 기록에 딸리는 고정 문장 줄 (036, 되뱉기 판정 대상).
 *
 * `sentenceSignalLines()`가 낸 것 중 **신호 값을 안 담는 고정 문장만** 골라
 * `instructionLines()`에 넘긴다. 문장형 신호 본문("사진은 다섯 장이 남았어요")은 넣지 않는다
 * (005 P7, 011 P5 — 재료를 쓴 일기가 echo로 거부되면 안 된다).
 */
function sentenceInstructionLines(
  request: DiaryRequest,
  vision: PhotoVision | undefined,
  kind: DayKind,
): string[] {
  const { signals } = request;
  const lines: string[] = [];
  const seen = kind === "scenes" ? vision : undefined;

  if (request.dayStillOpen) lines.push(S_DAY_OPEN);
  if (
    signals.photos.kind === "known" &&
    signals.photos.value.photos.length > 0 &&
    !signals.photos.value.complete
  ) {
    lines.push(S_TRUNCATED);
  }
  if (signals.places.kind === "known") lines.push(S_PLACES);
  if (seen !== undefined && seen.available > seen.considered) lines.push(S_VISION_PARTIAL);

  return lines;
}

/* ──────────────── 꼬리와 제목 질문 — 한국어 캐릭터 (061) ──────────────── */

/**
 * 첫 문장 틀 (077, my-ollama `results/hand-prompt/v5/user-prompt.md` 「첫 문장 틀」).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 이 모델은 프롬프트의 문장을 따라 쓴다 — 틀을 주면 첫 문장을 그 꼴로 쓰고, 첫 문장이 `~요`면
 * 나머지도 `~요`로 간다. **틀이 하나면 모든 일기가 같은 문장으로 시작하고**(36/36), 한 프롬프트에
 * 여럿 주면 첫째만 고른다(12/12). 그래서 **고르는 일은 조립이 한다**(`frameFor()`).
 *
 * **순서가 고르는 규칙의 일부다** — 줄을 바꾸거나 끼우면 날마다의 틀이 달라진다.
 * 틀을 더하거나 고칠 때의 기준(어기면 평어나 화자 없는 글이 나온다, 지시서 §3):
 *  - `~` 자리는 하나, 문장은 `요`로 끝난다
 *  - 「나」·「내」를 **꾸미는 말 안에** 넣는다(`내가 처음 본 것은`, `내 눈에는`) — 틀에 「나」가
 *    없으면 본문에도 없고(1/18), `나는`처럼 떼어 낼 수 있는 자리에 두면 모델이 뺀다
 *    (원본 11개 중 「오늘도 주인 곁에서 …」에는 없다 — 원본 그대로 둔다)
 *  - my-ollama에서 스무 편쯤 돌려 평어로 넘어가지 않는지 본 뒤 넣는다
 * ─────────────────────────────────────────────────────────────────────────────
 */
const FIRST_SENTENCE_FRAMES: readonly string[] = [
  "나는 오늘 ~을 보았어요",
  "오늘 내 눈에는 ~이 담겼어요",
  "오늘은 ~이 내 마음에 오래 남았어요",
  "오늘 주인이 나에게 보여 준 것은 ~이었어요",
  "오늘 주인은 나에게 ~을 보여 주었어요",
  "오늘 내가 본 것을 돌아보니 ~이 가장 먼저 떠올라요",
  "오늘도 주인 곁에서 ~을 지켜보았어요",
  "오늘 내가 담은 장면 가운데 ~이 제일 좋았어요",
  "주인의 손에 들린 채 내가 처음 본 것은 ~이었어요",
  "하루를 마치며 내가 본 것을 떠올려 보니 ~이 가장 기억에 남아요",
  "오늘 내 마음에 가장 오래 머문 것은 ~이었어요",
];

const DAY_MS = 86_400_000;

/**
 * 그 날의 첫 문장 틀 (077). 1970-01-01부터의 일수 mod 11.
 *
 * **그 날짜 문자열만 읽는다**(005 P6) — `Date.UTC`는 기기 시간대를 보지 않으므로 같은 날은
 * 어디서 언제 만들어도 같은 틀이다. 같은 날을 다시 쓰면 같은 틀로 시작한다(지시서 §3).
 * 연속한 11일은 틀을 하나씩 쓴다. 날짜는 `day-boundary`의 `dayOf`가 만든 `YYYY-MM-DD`라고
 * 전제한다(형식이 틀리면 `NaN`). 1970년 이전 날짜도 음수 나머지가 나지 않게 양수로 접는다.
 */
function frameFor(day: DaySignals["date"]): string {
  const [y, m, d] = day.split("-").map(Number);
  const days = Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
  const n = FIRST_SENTENCE_FRAMES.length;
  return FIRST_SENTENCE_FRAMES[((days % n) + n) % n];
}

/**
 * ① 본 장면이 있는 날의 꼬리 (077, 원본 「본 장면이 있는 날」).
 *
 * 036·061의 「이 기록으로 그 하루의 일기를 써라.」 뒤에 그 날의 첫 문장 틀과 말투를 붙인다.
 * 말투를 머리가 아니라 여기서 정하는 이유는 `E2_RULES` 주석.
 */
function sceneTail(day: DaySignals["date"]): string {
  return `이 기록으로 그 하루의 일기를 써라. 첫 문장은 '${frameFor(day)}'처럼 시작하고, 끝까지 '요'로 끝나는 말투로 쓴다.`;
}

/**
 * 본 장면 없는 날의 꼬리 — 「못 본 까닭」 A (061, 원본 `X_WHY` → 077).
 *
 * 061은 이 문장을 「베껴도 일기 문장으로 읽히는 휴대폰의 1인칭 사실」(「나는 … 없다」)로 두었다 —
 * 첫 문장이 뒤의 「~라는 말로 시작하고」가 가리키는 문장을 품어야 모델이 지시문을 끝까지 읽어
 * 내려가지 않는다(72런 중 34편, 지시서 §3 규칙 1). **077이 이것을 2인칭 지시(「너는 … 없다」)로
 * 바꿨다** — 평어 「나는 … 없다」가 평어 글의 씨앗이 됐다(본 장면 없는 날 섞임·평어 19 → 2/80,
 * 기록 `~요`와 함께 바꾼 결과). 바꾼 뒤 판정 통과는 48/48(hand-prompt v4·v5).
 * **품되 같지는 않다** — 시작 문장과 글자까지 같게 두면 꼬리 전체를 이어 읽었다(10/48, 063).
 */
const NO_SCENE_WHY: Readonly<Record<NoSceneKind, string>> = {
  zero: "너는 오늘 사진을 한 장도 보지 못해서 본 것이 없다.",
  unread: "너는 오늘 사진 속을 보지 못해서 본 것이 없다.",
  // ④는 「없었다」가 아니라 **「모른다」**로 시작한다 — 기록이 「사진은 몰라요」라고 적는다.
  unseen: "너는 오늘 사진을 볼 수 없어서 본 것이 없다. 사진이 있었는지도 너는 모른다.",
};

/** 본 장면 없는 날의 꼬리 — 「네 하루」 C (061, 원본 `X_MINE` → 077 「내가」→「네가」) */
const NO_SCENE_MINE: Readonly<Record<NoSceneKind, string>> = {
  zero: "주머니와 가방 속에서 하루를 보낸 네가 어땠는지",
  unread: "사진은 쌓였는데 그 속을 끝까지 들여다보지 못한 네가 어땠는지",
  unseen: "사진을 볼 길이 막혀 아무것도 보지 못한 네가 어땠는지",
};

/**
 * 본 장면 없는 날(②③④)의 꼬리 (061, 원본 `X_TAIL`·`R17.x1` → 077 hand-prompt v5).
 *
 * 077 — 「내 하루」→「네 하루」, 보기 문장이 `~요`, 끝이 「네댓 문장 … '요'로 끝나는 말투」다.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **「상상으로 쓴다 … 주인이 어떤 하루를 보냈을지 상상해」를 버렸다.** 그 문안이 지어내기의
 * 직접 원인이었다 — 「사무실로 향했을 것 같다. 카페에 가서 책을 읽었을지도 모른다」.
 * 「주인의 하루가 아니라 내 하루를 쓴다」로 바꿔 기록에 없는 일과 낱말이 중앙값 5개 → 0개,
 * 주인 행동 문장 61/96 → 4/96이 됐다(REPORT §8.2, 96런).
 *
 * 지켜야 할 규칙 셋 (어기면 지시문이 일기로 나온다, 지시서 §3):
 *  1. A의 첫 문장이 「~는 말로 시작하고」가 가리키는 문장을 **품되 그것과 달라야** 한다 —
 *     글자까지 같게 두면 「여기부터 베끼면 된다」로 읽혀 판정 통과가 10/48로 떨어졌다(지시서 §10.4)
 *  2. **금지문을 쓰지 않는다** — 「주인을 탓하지는 않는다」는 본문에 64% 나왔다.
 *     「짐작하지 않는다」는 3%로 안전한 쪽이다
 *  3. 「상상」을 쓰지 않는다
 *
 * 가벼운 말 셋·맺는 말을 날짜로 돌리는 것은 **넣지 않았다** — 묶음마다 검수가 필요하다
 * (네 묶음 중 하나는 낭독 14/96, 지시서 §3).
 * ─────────────────────────────────────────────────────────────────────────────
 */
function noSceneTail(kind: NoSceneKind): string {
  return (
    `${NO_SCENE_WHY[kind]} 그래서 오늘 일기는 주인의 하루가 아니라 네 하루를 쓴다. ` +
    `'나는 오늘 아무것도 보지 못했어요'라는 말로 시작하고, ${NO_SCENE_MINE[kind]} 적는다. ` +
    `'심심했어요', '하품만 했어요', '기다리다 지쳤어요'처럼 가벼운 말로 쓴다. ` +
    `주인이 무엇을 했는지는 짐작하지 않는다. ` +
    `끝은 '내일은 무엇이든 보여 줬으면 좋겠어요'처럼 다음을 바라는 한 문장으로 맺는다. ` +
    `본문은 네댓 문장이면 되고, 끝까지 '요'로 끝나는 말투로 쓴다.`
  );
}

function tailFor(kind: DayKind, day: DaySignals["date"]): string {
  return kind === "scenes" ? sceneTail(day) : noSceneTail(kind);
}

/** 언어 줄 (061 — 한국어 캐릭터) */
function languageLine(language: string): string {
  return `${language}로 써라. ${CAPTION_LANGUAGE_NOTE(language)}`;
}

/**
 * 제목 질문 (061, REPORT §4.4, 원본 `TITLE_ASK_SCENE`·`TITLE_ASK`).
 *
 * 본문을 받아 판정을 통과한 **뒤에** 같은 대화에 이어 묻는다(`on-device.ts`). 제목을 본문과
 * 함께 쓰게 하면 제목이 떨어지지 않았다(19/144) — 따로 물으면 144/144.
 * 본 장면 없는 날에 「본 것이 없던 날이 드러나게」를 주면 제목이 매번 「본 것이 없던 하루」가
 * 됐다(원본 P3). 조건 없이 물으면 권한이 없어 못 본 날에도 「사진 없는 하루」로 **없었다고
 * 단정**했다(24/96) — 063은 제목이 사진이 아니라 **휴대폰의 마음**을 가리키게 해 0/96이 됐다
 * (지시서 §10.3). 「없었다고 쓰지 마라」 같은 금지문은 본문에 그대로 베껴지므로 쓰지 않는다.
 */
const TITLE_ASK_SCENE =
  "방금 쓴 일기에서 가장 마음에 남는 장면 하나를 골라, 그것을 가리키는 짧은 제목을 한 줄로 적어라. 제목만 적는다.";
const TITLE_ASK =
  "방금 쓴 일기에서 네 마음이 어땠는지를 가리키는 짧은 제목을 한 줄로 적어라. 제목만 적는다.";

function titleQuestionFor(kind: DayKind): string {
  return kind === "scenes" ? TITLE_ASK_SCENE : TITLE_ASK;
}

/**
 * 판정을 통과한 본문 뒤에 이어 물을 제목 질문 (061).
 *
 * `buildPrompt()`에 넘긴 것과 **같은 `request`·`vision`**을 넘긴다 — 날의 갈래가 같아야 한다.
 * 한국어가 아닌 캐릭터(현행 경로)는 제목을 본문과 함께 쓰므로 `undefined`다.
 */
export function titleQuestion(request: DiaryRequest, vision?: PhotoVision): string | undefined {
  if (!usesE2SN(request.character)) return undefined;
  return titleQuestionFor(dayKindOf(request, vision));
}

/* ────────────────────────── 프롬프트 ────────────────────────── */

/**
 * 프롬프트를 만든다.
 *
 * **입력이 `DiaryRequest` 하나인 이유**: 002가 이미 신호·캐릭터·시각 설정을 묶어 두었다.
 * 따로 받으면 부르는 쪽이 조합을 만들 수 있고, 그러면 파이프라인이 넘긴 것과 다른 것이
 * 모델에 갈 수 있다.
 *
 * **결정적이다**(P6). `new Date()`도 난수도 읽지 않는다 — 되뱉기 판정이 「우리가 보낸
 * 문자열」을 알아야 성립하기 때문이다.
 *
 * **모델 정보를 담지 않는다**(FR-015). 캐릭터 식별자조차 넣지 않는다 — 새면 그것으로
 * 모델을 역추적할 수 있다.
 */
export function buildPrompt(request: DiaryRequest, vision?: PhotoVision): string {
  const head = fixedHead(request.character, request.customNames ?? {});

  // 036·061 — 한국어 캐릭터는 문장형 기록 + 날의 갈래 넷에 따른 꼬리. 날짜 머리줄·별도
  // dayStillOpen/places/vision 조각이 전부 sentenceSignalLines()·tailFor() 안으로
  // 들어간다. `signals.date` 필드 자체는 안 지운다 — 날짜 문자열은 싣지 않고(036 FR-007),
  // 077부터 첫 문장 틀을 고르는 데만 쓴다(`frameFor`).
  if (usesE2SN(request.character)) {
    const kind = dayKindOf(request, vision);
    return [
      // 018 — promptPrefix()와 같은 배열에서 나온다(contracts/prompt-prefix.md P9).
      ...head,
      ...headRest(request.character, toneLineFor(request.character, kind, vision)),
      ...sentenceSignalLines(request, vision, kind),
      "",
      tailFor(kind, request.signals.date),
    ].join("\n");
  }

  // 011 — 사진을 읽었으면 그 내용과 한계가 신호 뒤에 붙는다.
  //
  // **`vision`이 없으면 005와 바이트 단위로 같은 문자열이 나온다**(P-1, SC-002) —
  // 「보지 않음」인 하루가 이 기능 이전과 똑같이 동작한다는 것의 구현이다.
  const visionPart =
    vision === undefined
      ? []
      : [...visionLines(vision, request.character), ...visionLimitLines(vision, request.character)];

  // 012 — 사진 축과 무관하게, 신호 목록과 독립된 자리에 온다(FR-004).
  const dayStillOpenPart = request.dayStillOpen ? [DAY_STILL_OPEN, ""] : [];

  // 121 — 장소 이름 설정이 켜져 있고 자리 이름을 찾은 경우에만 붙는다(contracts/diary-places.md PL8).
  const placeNamePart = request.places !== undefined ? placeLines(request.places, false) : [];

  return [
    // 018 — promptPrefix()와 같은 배열에서 나온다(contracts/prompt-prefix.md P9).
    ...head,
    ...dayStillOpenPart,
    `${request.signals.date}에 네가 본 것:`,
    ...signalLines(request.signals),
    ...placeNamePart,
    ...visionPart,
    "",
    "이 기록으로 그 하루의 일기를 써라.",
  ].join("\n");
}
