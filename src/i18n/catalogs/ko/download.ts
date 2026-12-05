/**
 * 한국어 카탈로그 — 필수 모듈 내려받기 동의·진행 (062).
 *
 * 원래 자리: `src/ui/DownloadConsentDialog.tsx`(045 FR-003 — 095에서 받을 양을 더함), `src/ui/DownloadProgressScreen.tsx`(045·046 — 사람이 쓴 고정 헤드라인·본문).
 * **진행 문구에 바이트·퍼센트·시간을 넣지 않는다**(045, 원칙 IV는 측정 장치만 막지만 이 화면은 고정 문구로 정했다).
 * 동의 본문만은 받을 양을 싣는다(095 — App Store 4.2.3(ii)). 못 읽었으면 양 없는 원래 문장이다.
 * 슬라이드 1 제목은 스플래시 캡션(`welcome.logoCaption`)과 같은 문자열이다(108, D2-b — `download-slides.test.ts`가 잠근다).
 * 슬라이드 4는 개인정보처리방침보다 센 말을 하지 않는다 — 일기는 OS 백업에 들어갈 수 있다(086·099, 108 D6). 121부터 장소 이름은 기기 안에서 찾아 좌표가 나가지 않는다.
 * 슬라이드 2(지도)는 「사진이 찍힌 자리」까지만 말한다 — 갔다·머물렀다로 쓰지 않는다. 그림은 앱이 그려 움직인다(`ui/slides/SlideScene.tsx`).
 * 슬라이드 3은 자동 쓰기가 기본 꺼짐이라(`schedule/settings.ts`) 알림·먼저 써 둠을 「켜 두면」 조건으로만 말한다(098).
 */

export const download = {
  consent: {
    title: "AI를 위한 다운로드가 필요해요",
    /** `size`는 「2.0GB」꼴 문자열, 읽지 못했으면 `null`(양을 지어내지 않는다, 095) */
    body: (size: string | null): string =>
      size === null
        ? "일기를 쓰려면 사진을 읽는 AI 모듈과 글을 쓰는 AI 모듈을 다운로드해야 해요. 한 번만 다운로드하면 이후로는 필요 없어요."
        : `일기를 쓰려면 사진을 읽는 AI 모듈과 글을 쓰는 AI 모듈을 약 ${size} 다운로드해야 해요. 한 번만 다운로드하면 이후로는 필요 없어요.`,
    confirm: "다운로드",
  },
  /** 실패 시 진행 바 하단 — 오류 원문을 담지 않는다(원칙 III) */
  failedProgress: "다운로드 실패",
  /** 슬라이드 1~4 (045 FR-005) */
  slides: [
    {
      title: "휴대폰이 쓰는 나의 하루",
      body: "평소처럼 사진을 찍으면 휴대폰이 그날을 일기로 써요. 가끔은 엉뚱할 수도 있어요",
    },
    {
      title: "사진이 찍힌 자리를 지도로 봐요",
      body: "위치 정보가 있는 사진은 지도 위에 이어서 보여 줘요",
    },
    {
      title: "매일 일기를 써 드릴 수 있어요",
      body: "자동으로 쓰기를 켜 두면 쓸 차례에 알림이 오고, 먼저 써 두기도 해요.",
    },
    {
      title: "사진과 일기는 서버로 보내지 않아요",
      body: "일기를 쓰는 AI는 이 휴대폰 안에서 돌아요.",
    },
  ] as readonly { title: string; body: string }[],
  /** 슬라이드 그림 안의 글자(`ui/slides/SlideScene.tsx`) — 삽화의 날짜·자리·이름·예시 글이다. 예시 글은 `sampleTag`와 함께만 보인다 */
  scene: {
    date: "12월 4일 · 금요일",
    sampleTag: "예시",
    sampleTitle: "눈 내린 골목",
    sampleBody:
      "아침의 좁은 골목에는 두 건물 사이가 이어졌고, 바닥에는 눈이 소복이 쌓였어요. 조리된 음식의 프라이와 소시지, 방울토마토와 베이컨이 차려진 상은 든든해 보였어요. 오후에는 벽돌 벽 사이 좁은 골목을 고양이가 가볍게 걸어갔어요.",
    places: ["망원동", "서울숲", "양수리"] as readonly string[],
    cards: ["1 · 아침 · 망원동", "2 · 낮 · 서울숲", "3 · 저녁 · 양수리"] as readonly string[],
    setTime: "정한 시각",
    appName: "포켓로그",
    characterName: "금동이",
  },
  /** 정상 진행 중 (045 Clarifications, FR-006) */
  progress: "다운로드 중이에요",
  kicker: "준비하는 중",
  completeTitle: "준비됐어요",
  completeBody: "이제 시작할 수 있어요.",
  completeProceed: "시작할게요",
};
