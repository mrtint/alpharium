/**
 * 다운로드 진행 캐러셀 + 프로그레스 바 + 완료 화면 (045, ★ 046이 캐러셀·
 * 진행 바·실패 처리를 재작성).
 *
 * 계약: specs/045-onboarding-download-consent/contracts/download-consent-gate.md
 *       C6·C7·C9 (완료 게이트 D5는 그대로 유지)
 *       specs/046-download-progress-carousel/contracts/download-progress-carousel.md
 *       D1~D9
 *       spec.md(046) FR-002~FR-014
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 리뷰 보드 dv-row "Onboarding — four feature slides while the modules
 * download" 섹션(화면 ID `1o`~`1s` 슬라이드, `1q` 완료)을 이관한다. **040
 * `WaitingForDownloadScreen`을 045가 이미 대체했고, 046은 045가 만든 정적
 * 슬라이드를 실제로 움직이는 캐러셀로 완성한다.**
 *
 * **★ 046 — 카드 전환은 이제 `react-native-reanimated-carousel`이 맡는다**
 * (research R1). `loop`+`autoplay`+`autoplayInterval`(설치된 v5.1.1
 * 타입 선언은 lowercase, research.md R2)로 무한 순환·손 스와이프·자동
 * 전환을 라이브러리에 위임한다 — 045의 `resolveSlideStage()`
 * (elapsedMs 기반 인덱스 계산)는 더 이상 이 화면에서 호출하지 않는다(그
 * 함수 자체와 045 계약 테스트는 역사적 기록으로 남는다).
 *
 * **★ 046 — 프로그레스 바는 이제 실제 진행률(`downloadFraction` prop)을
 * 반영한다**(contracts D4~D7). `progressSegments()`(046,
 * `src/firstrun/consent.ts`)로 4개 구간의 채움 비율을 계산하고, 캐러셀의
 * 카드 전환(`carouselIndex` state)과는 완전히 독립된 값이다 — 하나가
 * 바뀌어도 다른 하나는 영향받지 않는다.
 *
 * **그림 자리는 앱이 그려 움직이는 장면이다**(2026-12-05, 045·046의 빈 사각형을 대체) — `ui/slides/SlideScene.tsx`, 설계
 * `docs/superpowers/specs/2026-12-05-download-slides-design.md`. 보이는 장의 번호는 `ActiveSlide` 컨텍스트로만 내려간다.
 *
 * **★ 046 — 실패 처리 방식이 바뀌었다**(contracts D6·D7, spec FR-011).
 * 045의 전용 실패 뷰(`download-progress-failed`, [다시 시도] 버튼)를
 * 제거했다 — 실패해도 캐러셀·프로그레스 바 레이아웃은 그대로 있고, 진행
 * 바 하단 안내 문구만 실패 문구로 바뀐다. 재시도는 화면이 아니라 조립
 * 계층(`App.tsx`)이 자동으로(10초 간격) 담당한다(research R6, contracts
 * D8) — 이 화면은 더 이상 `onRetry` prop을 받지 않는다.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { memo, useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Carousel } from "react-native-reanimated-carousel";

import { useReduceMotion } from "./reduce-motion";

import { progressSegments } from "../firstrun/consent";
import { text } from "../i18n/current";
import { Button } from "./components/Button";
import { AppText } from "./components/Text";
import { ActiveSlide, SlideScene } from "./slides/SlideScene";
import { COLORS } from "./theme/tokens";

export type DownloadProgressScreenProps = {
  /** 029 `essentialAssetsReady()`의 결과 — 완료 여부 판정에만 쓴다(C6). */
  downloadReady: boolean;
  /**
   * 필수 자산의 합산 다운로드 진행률(0~1, 041/029
   * `essentialDownloadFraction()`이 계산한 값을 그대로 전달받는다, 046
   * FR-005). 이 화면은 계산하지 않고 받은 값을 `progressSegments()`로
   * 펼치기만 한다(원칙 IV 경계 — 자산 개수·식별자를 모른다).
   */
  downloadFraction: number;
  /** 완료 화면의 "시작할게요"를 눌렀다. */
  onProceed: () => void;
  /**
   * 다운로드가 실패한 상태다(046 FR-011) — `true`면 캐러셀·프로그레스
   * 바는 그대로 두고 하단 안내 문구만 바뀐다. 오류 원문은 받지 않는다
   * (원칙 III). 재시도는 이 화면의 책임이 아니다(contracts D8).
   */
  failed: boolean;
};

/**
 * 062 — 고정 헤드라인·본문·진행 문구(045 FR-005·FR-006, 실패 문구는 오류 원문을 담지 않는다 — 원칙 III)는 한국어 카탈로그
 * (`src/i18n/catalogs/ko/download.ts`)로 옮겼다.
 */
type Slide = { title: string; body: string; index: number };

/**
 * `Carousel`의 `data` prop에 넘길 배열 — **처음 한 번만** 만든다. 렌더마다 새 배열을 만들면 `Carousel`이 매번 "새 데이터"로
 * 인식한다(아래 `CarouselSlides` 분리와 함께 필요 — 실기기 실측, 2026-09-21 참조). 062 — 모듈을 불러올 때가 아니라 처음 그릴 때
 * 카탈로그에서 꺼낸다(contracts C4). 화면 언어는 프로세스 동안 바뀌지 않으므로 한 번 만든 배열을 계속 쓴다.
 */
let slideItems: Slide[] | undefined;
function slides(): Slide[] {
  slideItems ??= text().download.slides.map((slide, index) => ({ ...slide, index }));
  return slideItems;
}

/** 캐러셀 자동 전환 간격 — 장면(5초)이 다 돌고 마지막 모습이 잠깐 서는 길이. 사람이 정한 값(2026-12-05, 045의 4초를 대체) */
const SLIDE_INTERVAL_MS = 6000;

export function DownloadProgressScreen({
  downloadReady,
  downloadFraction,
  onProceed,
  failed,
}: DownloadProgressScreenProps) {
  const { width } = useWindowDimensions();
  // 캐러셀이 지금 보여주고 있는 카드 — `onSnapToItem`이 낸 값을 그대로
  // 신뢰한다(contracts D9, 앱이 인덱스 산술을 직접 하지 않는다).
  const [carouselIndex, setCarouselIndex] = useState(0);

  if (downloadReady) {
    return (
      <View style={CONTAINER} testID="download-progress-complete">
        <AppText variant="title">{text().download.completeTitle}</AppText>
        <AppText variant="body">{text().download.completeBody}</AppText>
        <Button onPress={onProceed} testID="download-progress-proceed">
          {text().download.completeProceed}
        </Button>
      </View>
    );
  }

  // 4개 구간의 채움 비율 — 캐러셀 인덱스(carouselIndex)와 완전히 독립된
  // 값(downloadFraction)에서만 파생된다(contracts D4).
  const segments = progressSegments(downloadFraction);

  return (
    <View style={CONTAINER} testID="download-progress-screen">
      <View style={HEADER_ROW}>
        <AppText style={KICKER_TEXT}>{String(carouselIndex + 1).padStart(2, "0")} / 04</AppText>
        <AppText style={KICKER_TEXT}>{text().download.kicker}</AppText>
      </View>

      {/* 컨텍스트로만 알린다 — 캐러셀의 prop이 바뀌면 자동 넘김 타이머가 리셋된다(046) */}
      <ActiveSlide.Provider value={carouselIndex}>
        <CarouselSlides width={width} onSnapToItem={setCarouselIndex} />
      </ActiveSlide.Provider>

      <View style={PROGRESS_BLOCK}>
        <View style={PROGRESS_BAR_ROW} testID="download-progress-bar">
          {segments.map((fillRatio, i) => (
            <ProgressSegmentBar key={i} fillRatio={fillRatio} />
          ))}
        </View>
        <AppText variant="caption">
          {failed ? text().download.failedProgress : text().download.progress}
        </AppText>
      </View>
    </View>
  );
}

/**
 * 카드 제목·본문의 글꼴 배율 상한 — 사람이 정한 값(108, 소유자 결정). 그림 자리와 글 영역의 높이가 고정이라, iPhone 14 「더 큰 접근성 크기」
 * 약 1.9배에서 슬라이드 2~4의 본문이 진행 막대에 가려 잘렸다(슬라이드 4는 읽을 수 없었다, 2026-11-10 실기기). 제약 띠(`BAND_FONT_CAP`)와 같은 방식이다.
 */
const SLIDE_FONT_CAP = 1.3;

/**
 * 캐러셀 카드 렌더러 — 모듈 스코프 함수라 매 렌더 새로 만들어지지 않는다
 * (`renderItem` prop이 안정적인 참조를 유지해야 `useAutoPlay`의 콜백 체인이
 * 리셋되지 않는다).
 */
function renderSlide({ item }: { item: Slide }) {
  return (
    <View style={CARD}>
      <View style={IMAGE_SLOT} testID="download-progress-image-slot">
        <SlideScene index={item.index} />
      </View>
      <View style={TEXT_BLOCK}>
        <AppText variant="title" maxFontSizeMultiplier={SLIDE_FONT_CAP}>
          {item.title}
        </AppText>
        <AppText variant="body" maxFontSizeMultiplier={SLIDE_FONT_CAP}>
          {item.body}
        </AppText>
      </View>
    </View>
  );
}

/**
 * 캐러셀 자체를 부모(`DownloadProgressScreen`)의 리렌더로부터 격리한다
 * (`memo`, `width`·`onSnapToItem` 외 다른 값이 바뀌어도 리렌더되지 않음).
 *
 * **★ 실기기 실측(2026-09-21) — 격리 없이는 자동 전환이 한 번도 일어나지
 * 않는 조용한 실패였다.** `essentialDownloadFraction()` 콜백이 다운로드
 * 도중 초당 여러 번 호출돼 `App.tsx` → `DownloadProgressScreen`이 자주
 * 리렌더된다. 캐러셀이 그 부모 트리 안에서 인라인으로 렌더되면
 * `style`(`CAROUSEL_STYLE(width)`가 매번 새 객체)·`renderItem`(인라인
 * 화살표 함수가 매번 새 참조)이 매 렌더 바뀌고, 라이브러리 내부
 * `useAutoPlay`의 `play` 콜백이 그 값들에 (간접적으로) 의존해 매번
 * `clearTimeout` 후 `setTimeout`을 다시 건다 — 타이머가 만료되기 전에
 * 계속 리셋되어 `next()`가 결코 호출되지 않는다(011의 `has_media=0`,
 * 013의 URI 계약 불일치와 같은 계열 — 조용한 실패, 기기 없는 테스트가
 * 구조적으로 못 잡는다: jest 목은 `renderItem`을 1회만 호출하고 autoplay
 * 타이머 자체를 흉내내지 않는다).
 *
 * 격리 후에는 `width`(화면 회전 등으로만 바뀜)·`onSnapToItem`(부모의
 * `useState` setter, 항상 안정적)만 이 컴포넌트를 리렌더시키므로 라이브러리
 * 내부 참조가 안정적으로 유지된다.
 */
const CarouselSlides = memo(function CarouselSlides({
  width,
  onSnapToItem,
}: {
  width: number;
  onSnapToItem: (index: number) => void;
}) {
  const style = useMemo(() => CAROUSEL_STYLE(width), [width]);
  // 100 — OS 「동작 줄이기」가 켜져 있으면 자동 넘김만 멈춘다(안드로이드 실측: 켜도 약 4.06초마다 넘어갔다). 값을 아직 모르면
  // 돌리지 않고 읽은 뒤에 켠다. 손으로 넘기기·순환·간격은 그대로다(046).
  const reduceMotion = useReduceMotion();

  return (
    <Carousel<Slide>
      testID="download-progress-carousel"
      style={style}
      data={slides()}
      loop
      autoplay={reduceMotion === false}
      autoplayInterval={SLIDE_INTERVAL_MS}
      onSnapToItem={onSnapToItem}
      renderItem={renderSlide}
    />
  );
});

/** 깜빡임 한 사이클의 길이 — 045 원본 마크업의 `barblink 1.4s`와 동일. */
const BLINK_CYCLE_MS = 1400;

/**
 * 프로그레스 바 한 구간 — `fillRatio`(0~1)만큼 채워지며, 채워지는 중인
 * 구간(0과 1 사이)은 폭 변화에 애니메이션이 붙는다(research R5, contracts
 * D1~D3의 `progressSegments()` 출력을 그대로 시각화).
 *
 * **★ 지금 채워지고 있는 구간에는 은은한 깜빡임(opacity)도 함께 준다**
 * (045 원본 마크업의 `barblink` 재현, 사용자 피드백 2026-09-21) — "지금도
 * 받고 있다"는 인상을 폭 변화만으로는 놓치기 쉽다. 완전히 채워졌거나
 * (`fillRatio === 1`) 아직 비어 있으면(`fillRatio === 0`) 깜빡이지 않는다 —
 * 그 구간의 다운로드가 끝났거나 아직 시작되지 않았기 때문이다.
 */
function ProgressSegmentBar({ fillRatio }: { fillRatio: number }) {
  const isActive = fillRatio > 0 && fillRatio < 1;

  const widthStyle = useAnimatedStyle(() => ({
    width: withTiming(`${fillRatio * 100}%`),
  }));

  const blinkStyle = useAnimatedStyle(() => ({
    opacity: isActive
      ? withRepeat(
          withSequence(
            withTiming(0.4, { duration: BLINK_CYCLE_MS / 2, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: BLINK_CYCLE_MS / 2, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
        )
      : 1,
  }));

  return (
    <View style={BAR_SEGMENT_TRACK}>
      <Animated.View style={[BAR_SEGMENT_FILL, widthStyle, blinkStyle]} />
    </View>
  );
}

/** `CONTAINER`의 좌우 패딩 — `CAROUSEL_STYLE`이 캐러셀 폭 계산에 재사용한다. */
const CONTAINER_HORIZONTAL_PADDING = 20;

const CONTAINER = {
  flex: 1,
  paddingHorizontal: CONTAINER_HORIZONTAL_PADDING,
  paddingTop: 70,
  paddingBottom: 44,
  gap: 16,
  backgroundColor: COLORS.bg,
} as const;

const HEADER_ROW = {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "baseline",
} as const;

const KICKER_TEXT = {
  fontSize: 11,
  letterSpacing: 0.1 * 11,
  textTransform: "uppercase",
  fontWeight: "600",
  color: COLORS.textMuted,
} as const;

/**
 * 캐러셀 루트 스타일 — `width`는 `useWindowDimensions()`(화면 전체 너비)에서
 * 계산한다. `CONTAINER`의 좌우 패딩(`CONTAINER_HORIZONTAL_PADDING`, 각
 * 20px)을 빼지 않으면 캐러셀이 부모의 패딩 영역을 무시하고 화면 끝까지
 * 뻗어나가 우측 여백이 좌측과 비대칭이 된다(실기기 실측, 2026-09-21).
 */
function CAROUSEL_STYLE(width: number) {
  return { width: width - CONTAINER_HORIZONTAL_PADDING * 2, flex: 1, marginTop: 16 } as const;
}

/** 캐러셀 각 카드(슬라이드) 내부 레이아웃 — 045의 카드 내부 구조 그대로. */
const CARD = {
  flex: 1,
  gap: 12,
} as const;

const IMAGE_SLOT = {
  flex: 1,
  minHeight: 280,
  backgroundColor: COLORS.surface,
} as const;

const TEXT_BLOCK = { gap: 10 } as const;

const PROGRESS_BLOCK = { gap: 10 } as const;

const PROGRESS_BAR_ROW = { flexDirection: "row", gap: 4 } as const;

/** 구간 트랙(빈 배경) — 채워지는 부분(`BAR_SEGMENT_FILL`)이 그 위에 겹친다. */
const BAR_SEGMENT_TRACK = {
  flex: 1,
  height: 4,
  backgroundColor: COLORS.surface,
  overflow: "hidden",
} as const;

const BAR_SEGMENT_FILL = {
  height: 4,
  backgroundColor: COLORS.accent,
} as const;
