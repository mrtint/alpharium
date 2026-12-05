/**
 * 쓴 날의 지면 (051, 보드 `2c`·`2k`).
 *
 * 계약: specs/051-home-written-day/contracts/written-day.md HOME2·HOME8~HOME11, CAR1·CAR10
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **홈이 곧 상세다.** 스트립 아래 회색 지면에 캐러셀과 본문이 한 덩어리로 놓인다. 날짜 책등이 없다.
 * 판정은 `paperFor()`(`src/app/written-day.ts`)가 하고 여기서는 그리기만 한다.
 *
 * **지면은 캐러셀과 본문, 그리고 본문 끝의 「하루 동선」이다**(FR-016a, 125) — 017의 「이 일기가 본 것」·소요 시간·
 * 작성자 문장은 보이지 않는다. 저장된 값은 남는다. 「하루 동선」(`DayRouteSection`)은 본문 View 안 문단 뒤에 붙고, 있는지·
 * 도식인지 목록인지는 부르는 쪽이 `buildDayRoute()`로 정해 `route`로 넘긴다 — 이 지면은 그리기만 한다.
 *
 * **읽는 중에는 빈 지면이다**(FR-016) — 회전 표시를 두지 않는다. 쓴 날인가는 이미 목록 요약이
 * 정했으므로 하단 바는 이미 「다시 쓰기」다.
 *
 * **읽을 수 없으면 그 사실을 말한다**(FR-015, 006 FR-017a) — 빈 본문을 지어내지 않는다.
 *
 * **지면만 스크롤된다**(보드 `2c` — 헤더·스트립은 `flex:none`, 지면이 `overflow`). 그래서 이 컴포넌트가
 * 곧 스크롤 영역이고, 끝에 닿았는가(`reachedEnd`)를 부르는 쪽에 알린다 — 「다시 쓰기」 바가 그때
 * 올라온다(`2c` ④, 051 수정).
 *
 * **052 — 스트립 접힘을 위해 스크롤 표본을 알린다**(`onScrollSample`). 접힘·펼침은 지면의 보이는
 * 높이를 바꾸므로 그것이 끝 판정을 다시 돌리지 않게, 레이아웃은 **처음 잰 순간에만** 판정한다.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import type { DayRoute } from "../app/day-route";
import { reachedEnd, type PaperState } from "../app/written-day";
import { AppText } from "./components/Text";
import { MATERIAL_TEXT, WRITTEN_DAY_TEXT } from "./home-text";
import type { SwipeDirection } from "../app/state";
import { DayRouteSection } from "./DayRouteSection";
import { DaySwipe } from "./DaySwipe";
import { PhotoCarousel } from "./PhotoCarousel";
import { useReduceMotion } from "./reduce-motion";
import { RouteFace } from "./RouteFace";
import { COLORS, WRITTEN_DAY, TYPE } from "./theme/tokens";

export type WrittenDayPaperProps = {
  /** 쓴 날의 지면 상태 — 안 쓴 날(`unwritten`)에는 이 화면을 그리지 않는다 */
  paper: Exclude<PaperState, { kind: "unwritten" }>;
  /**
   * 본문 끝의 「하루 동선」 (125). 없으면 칸이 없다(옛 일기·자리 없음·읽기 전에 저장된 자리도 없는 날). **칸의 자리는
   * 미리 잡지 않는다** — 늦게 더해져 높이가 늘어도 끝 판정은 `onContentSizeChange`가 다시 잰다(FR-016).
   */
  route?: DayRoute;
  /** 지면 끝에 닿았는가가 바뀌었다 (처음 잰 순간에도 한 번 알린다) */
  onReachEndChange?: (atEnd: boolean) => void;
  /**
   * 스크롤 사건마다의 표본 (052 — 스트립 접힘 판정의 입력). **이 지면은 판정하지 않는다** — 값만
   * 알리고, 접을지는 부르는 쪽이 `foldAfterScroll()`로 정한다.
   */
  /**
   * 스크롤 내용의 맨 위에 놓는 자리 (052) — 스트립이 접히고 펴질 때 지면 **내용**만 위아래로 움직이게
   * 하는 스페이서. 지면(스크롤 뷰)의 프레임은 움직이지 않는다(아래 「프레임을 고정한다」).
   */
  topSpacer?: ReactNode;
  /**
   * 지면 맨 아래에 더하는 여백 (108) — 쓰기 바 위의 제약 띠가 마지막 문단을 가리지 않게 띠 높이를 더한다. 띠가 없으면 0이다.
   */
  bottomInset?: number;
  /**
   * 본문을 좌우로 밀었다 (114, 보드 밖 초안) — 전날·다음 날로 간다. 어느 날이 될지는 부르는 쪽이 정한다. 있으면 본문(캐러셀 아래, 글이
   * 짧아도 지면 아래까지)과 읽을 수 없는 지면·읽는 중의 빈 지면을 밀기 영역으로 둔다. **캐러셀은 영역 밖이다** — 자기 가로 밀기가 있다(051).
   * 읽는 중에도 영역을 두는 까닭: 연달아 넘길 때 새 날이 읽히는 동안에도 다음 밀기가 되어야 한다.
   */
  onSwipeDay?: (direction: SwipeDirection) => void;
  onScrollSample?: (sample: {
    y: number;
    previousY: number;
    viewport: number;
    content: number;
  }) => void;
};

const { body, carouselPadding } = WRITTEN_DAY;

export function WrittenDayPaper({
  paper,
  onReachEndChange,
  onScrollSample,
  topSpacer,
  bottomInset = 0,
  onSwipeDay,
  route,
}: WrittenDayPaperProps) {
  // 114 — 밀기 영역: 남은 높이를 채워 글이 짧아도 아래 빈 곳에서 밀 수 있다. `onSwipeDay`가 없으면 그대로 둔다.
  const swipeable = (node: ReactNode) =>
    onSwipeDay === undefined ? (
      node
    ) : (
      <DaySwipe onSwipeDay={onSwipeDay} style={SWIPE_FILL} testID="written-day-swipe">
        {node}
      </DaySwipe>
    );
  // 슬라이드 폭 = 지면 폭 − 좌우 여백. 지면을 잰 값을 쓰고, 재기 전 첫 프레임만 창 폭으로 둔다 —
  // 지면은 화면 끝까지 닿으므로(아래 PAPER) 둘은 같아야 한다. 캐러셀이 늦게 튀어나오지 않게.
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number | undefined>(undefined);
  const width = measured ?? window.width;

  // 끝 판정에 쓰는 세 값 — 렌더와 무관하므로 ref에 둔다. 바뀐 결과만 알린다.
  const metrics = useRef({ y: 0, viewport: 0, content: 0 });
  const previousY = useRef(0);
  // 마지막으로 내용 크기를 받았을 때의 `bottomInset` — 내용이 띠 높이만큼만 달라졌는지 알아보는 데 쓴다
  const contentInset = useRef(bottomInset);
  const reported = useRef<boolean | undefined>(undefined);
  const report = () => {
    // 153 — 읽는 중의 빈 지면에는 본문이 없다. 내용이 보이는 높이와 같아 「끝」으로 읽히는데, 그 값을 알리면 바가 올라왔다가
    // 새 본문의 맨 위에 남아 다음 판정까지 떠 있는다. 읽기가 끝나면 부르는 쪽이 지면을 새로 마운트해 처음부터 잰다.
    if (paper.kind === "loading") return;
    const { y, viewport, content } = metrics.current;
    if (viewport <= 0 || content <= 0) return;
    const atEnd = reachedEnd(y, viewport, content);
    if (reported.current === atEnd) return;
    reported.current = atEnd;
    onReachEndChange?.(atEnd);
  };
  const hasPhotos = paper.kind === "readable" && (paper.entry.photos?.length ?? 0) > 0;
  // 135 — 지도 면이 있는 날(WR1). 그 날은 아래 「하루 동선」 칸을 그리지 않는다(WR5)
  const hasMap =
    paper.kind === "readable" && route !== undefined && route.diagram && route.items.length > 0;
  // 135 — 고른 면. 날짜와 함께 두어 다른 날이 오면 첫 프레임부터 사진 면이다(WR6 — effect로 되돌리면 한 프레임 지도가 샌다)
  const date = paper.kind === "readable" ? paper.entry.date : undefined;
  const [faceState, setFaceState] = useState<{ date: string | undefined; face: Face }>({
    date,
    face: "photos",
  });
  // 같은 날 안에서 동선이 다시 계산돼 지도 면이 없어지면(늦게 온 결과 등) 사진 면으로 돌아간다 — 숨은 캐러셀만 남는 빈 칸을 막는다(코드 리뷰)
  // 다른 날에 들렀다 돌아와도 사진 면이다 — 날이 바뀐 렌더에서 곧바로 되돌린다(WR6)
  // 136 — 지도 창(카드)이 열려 있는가와 「창 밖을 눌러 닫기」 신호. 창이 열려 있으면 지면의 나머지를 덮는 판을 둔다
  const [cardOpen, setCardOpen] = useState(false);
  const [dismissKey, setDismissKey] = useState(0);
  if (faceState.date !== date) {
    setFaceState({ date, face: "photos" });
    setCardOpen(false);
  }
  const face: Face = hasMap && faceState.date === date ? faceState.face : "photos";
  const showFace = (next: Face) => {
    setFaceState({ date, face: next });
    setCardOpen(false);
  };
  const reduceMotion = useReduceMotion() === true;
  // 135 — 지도 면 첫 진입 애니메이션은 날마다 한 번(같은 날 다시 와도 보이지 않는다, 소유자 결정 2026-11-26)
  // 날이 바뀌면 그 자리에서 「안 보임」으로 되돌린다(렌더 중 파생 상태 갱신 — 다른 날에 들렀다 돌아오면 다시 한 번 보인다)
  const [introState, setIntroState] = useState<{ date: string | undefined; shown: boolean }>({
    date,
    shown: false,
  });
  if (introState.date !== date) setIntroState({ date, shown: false });
  const intro = !(introState.date === date && introState.shown);
  const markIntro = () => setIntroState({ date, shown: true });

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, paddingBottom: bottomInset }}
      onContentSizeChange={(_, height) => {
        // 052 — 같은 높이로 다시 온 사건은 무시한다. 스트립이 접히고 펴져 지면 높이가 바뀔 때 안드로이드가
        // 내용 크기 사건을 부동소수 오차(773.9999 ↔ 774.0001)로 되풀이하는데, 그것으로 끝 판정을 다시
        // 돌리면 바가 내려간다(실기기 관측). 1px 미만의 차이는 같은 높이로 본다.
        if (Math.abs(height - metrics.current.content) < 1) return;
        // 108 — 제약 띠가 생기거나 사라져 `bottomInset`만큼만 내용이 늘거나 줄었으면 끝 판정을 다시 돌리지 않는다. 다시 돌리면 끝에서
        // 읽던 사람의 바와 띠가 갑자기 내려간다(띠 높이만큼 더 내려야 돌아온다). 스크롤 사건에서는 새 높이로 평소처럼 판정한다.
        const insetDelta = bottomInset - contentInset.current;
        contentInset.current = bottomInset;
        const grewByInset =
          insetDelta !== 0 && Math.abs(height - metrics.current.content - insetDelta) < 1;
        metrics.current.content = height;
        if (grewByInset) return;
        report();
      }}
      onLayout={(e) => {
        setMeasured(e.nativeEvent.layout.width);
        metrics.current.viewport = e.nativeEvent.layout.height;
        // 052 — 처음 잰 순간에만 판정한다. 그 뒤의 높이 변화(스트립 접힘·펼침)로는 바를 움직이지
        // 않는다 — 보드 `5b`는 끝 판정을 스크롤 사건에서만 다시 재며 `5a` ④가 「바 상태는 그대로」다.
        if (reported.current === undefined) report();
      }}
      onScroll={(e) => {
        const y = e.nativeEvent.contentOffset.y;
        metrics.current.y = y;
        // 052 — 위치가 그대로인 사건은 스크롤 정보가 아니다. 스트립이 접히고 펴지면 지면의 높이가 바뀌며
        // 안드로이드가 같은 위치로 사건을 다시 내는데, 그것으로 접힘을 다시 판정하면 방금 펼친 스트립이
        // 되접히고(`y >= previousY`가 「아래」로 읽힌다) 끝 판정이 줄어든 높이로 다시 돌아 바가 내려간다.
        // 보드 `5b`는 브라우저가 움직임이 있을 때만 `scroll`을 내므로 같은 규칙이다(실기기 관측).
        if (y === previousY.current) return;
        onScrollSample?.({
          y,
          previousY: previousY.current,
          viewport: metrics.current.viewport,
          content: metrics.current.content,
        });
        previousY.current = y;
        report();
      }}
      scrollEventThrottle={16}
      style={PAPER}
      testID="written-paper"
    >
      {topSpacer}
      {paper.kind === "readable" && (
        <>
          {width > 0 && hasPhotos && (
            <View style={[CAROUSEL_FRAME, cardOpen && ABOVE_DISMISS]}>
              {/* 135 — 캐러셀은 지도 면 아래에서도 마운트를 유지해 돌아오면 보던 장이다(WR3) */}
              <FadeTo
                interactive={face === "photos"}
                reduceMotion={reduceMotion}
                to={face === "photos" ? 1 : 0}
              >
                {/* 날이 바뀌면 새로 마운트해 1장부터 시작한다(CAR10) */}
                <PhotoCarousel
                  key={paper.entry.date}
                  onShowMap={hasMap ? () => showFace("map") : undefined}
                  photos={paper.entry.photos}
                  width={width - carouselPadding.horizontal * 2}
                />
              </FadeTo>
              {hasMap && face === "map" && (
                <FadeTo from={0} interactive reduceMotion={reduceMotion} style={FACE_OVER} to={1}>
                  <RouteFace
                    dismissKey={dismissKey}
                    intro={intro}
                    onCardOpenChange={setCardOpen}
                    onIntroStart={markIntro}
                    onShowPhotos={() => showFace("photos")}
                    photos={paper.entry.photos}
                    reduceMotion={reduceMotion}
                    route={route}
                    width={width - carouselPadding.horizontal * 2}
                  />
                </FadeTo>
              )}
            </View>
          )}
          {/* 135 — 사진이 0장이고 지도는 그릴 수 있으면 지도 면만, 사진 아이콘 없이(WR4) */}
          {width > 0 && !hasPhotos && hasMap && (
            <View style={[CAROUSEL_FRAME, cardOpen && ABOVE_DISMISS]}>
              <RouteFace
                dismissKey={dismissKey}
                intro={intro}
                key={paper.entry.date}
                onCardOpenChange={setCardOpen}
                onIntroStart={markIntro}
                photos={paper.entry.photos}
                reduceMotion={reduceMotion}
                route={route}
                width={width - carouselPadding.horizontal * 2}
              />
            </View>
          )}
          {/* 사진이 없으면 본문이 지면 맨 위 20부터다(보드 `2k`), 있으면 인디케이터 아래 16 */}
          {swipeable(
            <View
              style={[
                BODY,
                { paddingTop: hasPhotos || hasMap ? body.paddingTop : body.paddingTopAlone },
              ]}
              testID="written-body"
            >
              {/*
              053 — 「지어낸 하루」 (보드에 없는 사람이 정한 한 줄). 쓰인 때 셀 수 있는 재료가 없었던 일기에만,
              본문 문단 앞(캐러셀 뒤)에 조용히 둔다. 지면과 함께 스크롤되어 헤더·접힘(052)에 영향이 없다.
            */}
              {paper.madeUp && (
                <AppText style={MADE_UP} testID="made-up-day">
                  {MATERIAL_TEXT.madeUpDay}
                </AppText>
              )}
              {paragraphsOf(paper.entry.text).map((text, i) => (
                <AppText key={i} style={PARAGRAPH}>
                  {text}
                </AppText>
              ))}
              {/* 125 — 문단 뒤 본문 끝. 하단 바가 비키는 아래 여백(104)은 이 칸 아래에 그대로 남는다 */}
              {/* 133 — 날짜 키: 다른 날이면 목록이 다시 접힌다. route는 렌더마다 새 객체일 수 있어 그 정체성에 기대지 않는다 */}
              {route !== undefined && !hasMap && (
                <DayRouteSection key={paper.entry.date} route={route} />
              )}
            </View>,
          )}
          {/*
            136 — 지도 창(카드)이 열려 있으면 지면의 나머지(글·여백)를 덮는 투명한 판. 누르면 창이 닫힌다(소유자, 2026-11-27).
            지도 칸은 판보다 위(zIndex)라 점·카드·지도 위 빈 곳(아래 판)은 그대로 받는다.
          */}
          {cardOpen && hasMap && (
            <Pressable
              accessible={false}
              onPress={() => {
                setCardOpen(false);
                setDismissKey((k) => k + 1);
              }}
              style={DISMISS_LAYER}
              testID="route-card-dismiss"
            />
          )}
        </>
      )}

      {paper.kind === "unreadable" &&
        swipeable(
          <View style={[BODY, { paddingTop: body.paddingTopAlone }]} testID="written-unreadable">
            {WRITTEN_DAY_TEXT.unreadableLines.map((line) => (
              <AppText key={line} style={PARAGRAPH}>
                {line}
              </AppText>
            ))}
          </View>,
        )}

      {/* 읽는 중 — 빈 지면이어도 밀기 영역은 있다 (114) */}
      {paper.kind === "loading" && onSwipeDay !== undefined && swipeable(null)}
    </ScrollView>
  );
}

/** 빈 줄로 문단을 가른다 — 전문을 자르지 않는다(FR-014) */
function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/* ═══════════════════════════════ 치수 (보드 `2c`) ═══════════════════════════════ */

/**
 * 화면 좌우 끝까지, 남은 높이 전부 (보드 `2c`).
 *
 * ★ **프레임을 고정한다**(052, 실기기 실측). 이 스크롤 뷰에는 `marginTop`이 없고 스트립 접힘이 프레임의
 * 위치·높이를 바꾸지 않는다 — 스트립과 그 아래 20의 간격은 부모가 이 위에 **덮는 판**이고, 접힘은 판의
 * 높이와 내용 맨 위 스페이서(`topSpacer`)가 함께 움직여 만든다. 프레임이 손가락 아래에서 움직이면 안드로이드가
 * 그것을 드래그로 읽어 지면이 밀리고 접힘·펼침이 되풀이됐다(한 번의 느린 끌기에 7번 뒤집힘).
 */
const PAPER: ViewStyle = {
  flex: 1,
  backgroundColor: WRITTEN_DAY.paper,
};

/** 114 — 밀기 영역은 캐러셀 아래 남은 높이를 채운다 */
const SWIPE_FILL: ViewStyle = { flexGrow: 1 };

/** 135 — 사진 면·지도 면 */
type Face = "photos" | "map";

/** 135 — 두 면을 바꾸는 크로스페이드 길이(ms). 사람이 정한 값 */
const FACE_FADE_MS = 200;

/** 135 — 지도 면은 캐러셀 사진 칸 바로 위에 겹친다(캐러셀 칸 안쪽 여백만큼 비킨다) */
const FACE_OVER: ViewStyle = {
  position: "absolute",
  top: carouselPadding.top,
  left: carouselPadding.horizontal,
};

/**
 * 135 — 투명도를 `to`로 옮기는 겹(마운트 때는 `from`부터). `FadeLayer`(049)와 달리 누름을 받는다 — 면 안의 단추·점을 눌러야 한다.
 * `interactive`가 거짓이면 누름을 받지 않고 낭독에서도 숨는다(보이지 않는 면). 동작 줄이기면 곧바로 바뀐다(127).
 */
function FadeTo({
  to,
  from = to,
  interactive,
  reduceMotion,
  style,
  children,
}: {
  to: number;
  from?: number;
  interactive: boolean;
  reduceMotion: boolean;
  style?: ViewStyle;
  children: ReactNode;
}) {
  const opacity = useSharedValue(from);
  useEffect(() => {
    opacity.value = reduceMotion ? to : withTiming(to, { duration: FACE_FADE_MS });
  }, [to, reduceMotion, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? "auto" : "no-hide-descendants"}
      pointerEvents={interactive ? "auto" : "none"}
      style={[style, fade]}
    >
      {children}
    </Animated.View>
  );
}

/** 136 — 창 밖을 덮는 판과 그 위에 놓이는 지도 칸 */
const DISMISS_LAYER: ViewStyle = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  zIndex: 1,
};
const ABOVE_DISMISS: ViewStyle = { zIndex: 2 };

const CAROUSEL_FRAME: ViewStyle = {
  paddingTop: carouselPadding.top,
  paddingHorizontal: carouselPadding.horizontal,
};

const BODY: ViewStyle = {
  paddingHorizontal: body.paddingH,
  paddingBottom: body.paddingBottom,
  gap: body.paragraphGap,
};

const PARAGRAPH = {
  fontSize: body.fontSize,
  lineHeight: body.fontSize * body.lineHeightRatio,
  color: COLORS.text,
} as const;

/** 「지어낸 하루」 — 본문보다 작고 조용한 보조색 한 줄 */
const MADE_UP: TextStyle = {
  fontSize: TYPE.caption.fontSize,
  fontWeight: "600",
  color: COLORS.textMuted,
};
