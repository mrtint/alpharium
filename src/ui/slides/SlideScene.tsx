/**
 * 다운로드 슬라이드의 그림 — 앱 화면 조각을 직접 그려 움직인다. 설계: docs/superpowers/specs/2026-12-05-download-slides-design.md
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **그림의 일부다.** 320×462 좌표로 배치해 그림 자리에 맞춰 통째로 늘리고 줄인다. 그래서 글자는 글꼴 배율을 따르지 않고, 장면은
 * 낭독에서 숨는다 — 말은 아래 제목·본문이 한다.
 *
 * **1장의 글은 「예시」라고 밝힌 삽화다**(소유자 결정 2026-12-05) — 사용자의 일기 자리에 쓰이지 않고 저장·생성 경로에 닿지 않는다.
 * 헌법 원칙 I(미리 만든 응답을 보여주는 경로 금지)은 사용자가 읽는 일기에 대한 것이라는 해석이며 설계 문서에 남겼다.
 *
 * **보이는 장만 움직인다.** 어느 장이 보이는지는 `ActiveSlide` 컨텍스트로 받는다 — 캐러셀에 값을 내려보내면 캐러셀이 다시 그려져
 * 자동 넘김 타이머가 리셋된다(046). 「동작 줄이기」면 마지막 모습에 선다.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  Image,
  View,
  type ImageSourcePropType,
  type LayoutChangeEvent,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import type { RouteMap } from "../../app/day-route";
import { text } from "../../i18n/current";
import { AppText } from "../components/Text";
import { useReduceMotion } from "../reduce-motion";
import { RouteMapLayer } from "../RouteMapLayer";
import { COLORS, MAP_COLORS } from "../theme/tokens";
import { aiState, leaveAt, swallowedAt } from "./ai-timeline";
import { SCENE_SECONDS, sceneClock, typedLength, TYPING, type SceneClock } from "./clock";
import { easeOut, mix, overshoot, seg } from "./motion";

/** 지금 캐러셀이 보여 주는 장의 번호 */
export const ActiveSlide = createContext(0);

/** 장면의 좌표 상자. 사람이 정한 값(시안) */
const W = 320;
const H = 462;

/** CC0 표본 사진(출처는 `scripts/e2e-sample/photos.json`) — 눈 골목·아침상·고양이 골목·벼랑 바다·연못·방 */
const STREET: ImageSourcePropType = require("../../../assets/onboarding/street.jpg");
const FOOD: ImageSourcePropType = require("../../../assets/onboarding/food.jpg");
const ALLEY: ImageSourcePropType = require("../../../assets/onboarding/alley.jpg");
const SEA: ImageSourcePropType = require("../../../assets/onboarding/sea.jpg");
const POND: ImageSourcePropType = require("../../../assets/onboarding/pond.jpg");
const ROOM: ImageSourcePropType = require("../../../assets/onboarding/room.jpg");

/** 4장의 그림 — `scripts/design/build-slide-art.mts`가 만든다(휴대폰 목업·AI 원·빛 번짐) */
const PHONE_ART: ImageSourcePropType = require("../../../assets/onboarding/ai-phone.png");
const ORB_GRAY: ImageSourcePropType = require("../../../assets/onboarding/ai-orb-gray.png");
const ORB_COLOR: ImageSourcePropType = require("../../../assets/onboarding/ai-orb-color.png");
const ORB_SHINE: ImageSourcePropType = require("../../../assets/onboarding/ai-orb-shine.png");
const HALO_GRAY: ImageSourcePropType = require("../../../assets/onboarding/ai-halo-gray.png");
const HALO_COLOR: ImageSourcePropType = require("../../../assets/onboarding/ai-halo-color.png");

export function SlideScene({ index }: { index: number }) {
  const active = useContext(ActiveSlide) === index;
  const clock = sceneClock(active, useReduceMotion());
  const t = useSharedValue(0);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    // 값을 직접 쓰면 돌던 움직임은 끊긴다
    t.value = clock === "end" ? SCENE_SECONDS : 0;
    if (clock === "run") {
      t.value = withTiming(SCENE_SECONDS, {
        duration: SCENE_SECONDS * 1000,
        easing: Easing.linear,
      });
    }
  }, [clock, t]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setScale(Math.min(width / W, height / H));
  };

  const Scene = SCENES[index] ?? SCENES[0]!;
  return (
    <View
      testID={`slide-scene-${index}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      onLayout={onLayout}
      style={FILL_CENTER}
    >
      <View style={[{ width: W, height: H, overflow: "hidden" }, { transform: [{ scale }] }]}>
        <Scene t={t} clock={clock} />
      </View>
    </View>
  );
}

type SceneProps = { t: SharedValue<number> };
type ClockedProps = SceneProps & { clock: SceneClock };

/** 시각에 따라 모양이 바뀌는 조각 */
function Piece({
  t,
  at,
  style,
  children,
  testID,
}: {
  t: SharedValue<number>;
  /** 시각(초) → 모양. worklet이어야 한다 */
  at: (v: number) => ViewStyle;
  style?: ViewStyle;
  children?: ReactNode;
  testID?: string;
}) {
  const animated = useAnimatedStyle(() => at(t.value));
  return (
    <Animated.View testID={testID} style={[ABSOLUTE, style, animated]}>
      {children}
    </Animated.View>
  );
}

/** 장면 안의 글자 — 그림의 일부라 글꼴 배율을 따르지 않는다 */
function Label({
  style,
  children,
  testID,
}: {
  style: TextStyle;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <AppText allowFontScaling={false} style={style} testID={testID}>
      {children}
    </AppText>
  );
}

function Photo({ source }: { source: ImageSourcePropType }) {
  return <Image source={source} resizeMode="cover" style={{ width: "100%", height: "100%" }} />;
}

// ── 1장: 사진이 떨어지고, 하나가 커지고, 예시 글이 써진다 ───────────────────

function WrittenScene({ t, clock }: ClockedProps) {
  const copy = text().download.scene;
  return (
    <View style={[FILL, { backgroundColor: COLORS.surface }]}>
      {[STREET, FOOD, ALLEY].map((source, i) => (
        <Piece
          key={i}
          t={t}
          style={{ zIndex: i === 0 ? 2 : 1, overflow: "hidden" }}
          at={(v) => {
            "worklet";
            const drop = overshoot(seg(v, 0.1 + i * 0.25, 0.7 + i * 0.25));
            const grow = easeOut(seg(v, 1.3, 2));
            const x = 12 + i * 102;
            const y = mix(110, 150, drop);
            // 보이지 않는 첫 모습(t=0)에도 사진이 보인다 — 넘어오는 동안 빈 회색 면이 밀려 들어오지 않게
            const seen = mix(0.55, 1, seg(v, 0.1 + i * 0.25, 0.5 + i * 0.25));
            if (i === 0) {
              return {
                left: mix(x, 0, grow),
                top: mix(y, 0, grow),
                width: mix(92, W, grow),
                height: mix(120, 186, grow),
                opacity: seen,
              };
            }
            return {
              left: x + grow * i * 90,
              top: y,
              width: 92,
              height: 120,
              opacity: seen * (1 - grow),
            };
          }}
        >
          <Photo source={source} />
        </Piece>
      ))}
      <Piece
        t={t}
        style={{ left: 16, top: 202 }}
        at={(v) => {
          "worklet";
          const f = seg(v, 2, 2.4);
          return { opacity: f, transform: [{ translateY: (1 - easeOut(f)) * 8 }] };
        }}
      >
        <View style={DATE_ROW}>
          <Label style={DATE}>{copy.date}</Label>
          <View style={TAG}>
            <Label style={TAG_TEXT}>{copy.sampleTag}</Label>
          </View>
        </View>
        <Label style={SAMPLE_TITLE}>{copy.sampleTitle}</Label>
      </Piece>
      <View testID="scene-typed" style={[ABSOLUTE, { left: 16, top: 266, width: 290 }]}>
        <Typed clock={clock} body={copy.sampleBody} />
      </View>
    </View>
  );
}

/**
 * 예시 글이 한 글자씩 드러난다. 아직 안 드러난 글도 장면 바탕색으로 자리를 차지해 줄바꿈이 움직이지 않는다. 동작 줄이기면 전부 보인다.
 */
function Typed({ clock, body }: { clock: SceneClock; body: string }) {
  // 글자 수를 상태로 둔다 — 같은 수면 다시 그리지 않는다
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (clock !== "run") return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const seconds = (Date.now() - startedAt) / 1000;
      setTyped(typedLength(seconds, body.length));
      if (seconds >= TYPING.to) clearInterval(timer);
    }, 60);
    return () => {
      clearInterval(timer);
      setTyped(0);
    };
  }, [clock, body]);

  const shown = clock === "end" ? body.length : typed;
  return (
    <Label style={BODY_TEXT}>
      {body.slice(0, shown)}
      <Label testID="typed-rest" style={BODY_TEXT_HIDDEN}>
        {body.slice(shown)}
      </Label>
    </Label>
  );
}

// ── 2장: 지도에 자리가 꽂히고 선이 이어진다 ────────────────────────────────

/** 손으로 그린 강 — 앱의 지도 자료가 아니라 삽화다 */
const RIVER_MAP: RouteMap = {
  box: { w: W, h: H },
  roadWidth: 9,
  water: "",
  park: "",
  rail: "",
  roadMajor: "",
  roadMid: "",
  roadMinor: "",
  river:
    "M-20 330C30 335 55 372 100 360S140 292 185 285S235 215 262 205S300 150 345 140 M100 360C88 400 110 420 98 480 M185 285C215 320 200 360 235 390S270 440 265 480 M70 -10C60 60 105 90 92 150S130 230 118 300 M262 205C240 150 260 120 230 80S235 20 215 -10 M262 205C290 240 330 235 345 262",
};

/** 자리 셋의 중심(좌표 상자)·꽂히는 시각·카드가 걷히는 시각 */
const SPOTS = [
  { x: 62, y: 340, in: 0.6, out: 1.85, tilt: "-3deg", photo: STREET },
  { x: 168, y: 262, in: 2, out: 2.95, tilt: "2deg", photo: ALLEY },
  { x: 262, y: 150, in: 3.1, out: 3.9, tilt: "-2deg", photo: POND },
] as const;

function MapScene({ t }: SceneProps) {
  const copy = text().download.scene;
  return (
    <View style={[FILL, { backgroundColor: MAP_COLORS.mapLand }]}>
      <Piece
        t={t}
        style={FILL}
        at={(v) => {
          "worklet";
          return {
            opacity: mix(0.4, 1, seg(v, 0, 0.4)),
            transform: [{ scale: mix(1.12, 1, easeOut(seg(v, 0, 0.9))) }],
          };
        }}
      >
        <RouteMapLayer map={RIVER_MAP} />
      </Piece>
      <RouteLine t={t} from={SPOTS[0]} to={SPOTS[1]} start={1.5} end={2.1} />
      <RouteLine t={t} from={SPOTS[1]} to={SPOTS[2]} start={2.6} end={3.2} />
      {SPOTS.map((spot, i) => (
        <MapSpot key={i} t={t} index={i} name={copy.places[i]!} caption={copy.cards[i]!} />
      ))}
    </View>
  );
}

function RouteLine({
  t,
  from,
  to,
  start,
  end,
}: SceneProps & {
  from: { x: number; y: number };
  to: { x: number; y: number };
  start: number;
  end: number;
}) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const angle = `${Math.atan2(to.y - from.y, to.x - from.x)}rad`;
  return (
    <View
      style={[
        ABSOLUTE,
        {
          left: (from.x + to.x) / 2 - length / 2,
          top: (from.y + to.y) / 2 - 2,
          width: length,
          height: 4,
          transform: [{ rotate: angle }],
        },
      ]}
    >
      <Piece
        t={t}
        style={{ left: 0, top: 0, height: 4, backgroundColor: COLORS.accent }}
        at={(v) => {
          "worklet";
          return { width: length * easeOut(seg(v, start, end)) };
        }}
      />
    </View>
  );
}

function MapSpot({
  t,
  index,
  name,
  caption,
}: SceneProps & { index: number; name: string; caption: string }) {
  const { x, y, in: arrive, out: leave, tilt, photo } = SPOTS[index]!;
  const next = index < 2 ? SPOTS[index + 1]!.in : 3.9;
  const first = index === 0;
  const last = index === 2;
  return (
    <>
      <Piece
        t={t}
        style={{ left: x - 15, top: y - 15, width: 30, height: 30 }}
        at={(v) => {
          "worklet";
          return { transform: [{ scale: overshoot(seg(v, arrive, arrive + 0.35)) }] };
        }}
      >
        <View style={PIN}>
          <Piece
            t={t}
            testID="scene-pin-fill"
            style={{ ...COVER, backgroundColor: COLORS.accent }}
            at={(v) => {
              "worklet";
              // 지금 가 있는 자리가 빨갛다. 끝나면 첫 자리로 돌아온다(앱 지도 면의 모습)
              const here = v >= arrive && (last || v < next) && v < 3.9;
              return { opacity: here || (first && v >= 3.9) ? 1 : 0 };
            }}
          />
          <Label style={PIN_NUMBER}>{index + 1}</Label>
        </View>
      </Piece>
      <Piece
        t={t}
        style={{ left: last ? x - 52 : x - 18, top: y + 19 }}
        at={(v) => {
          "worklet";
          return { opacity: seg(v, arrive, arrive + 0.35) };
        }}
      >
        <Label style={PLACE}>{name}</Label>
      </Piece>
      <Piece
        t={t}
        style={{ ...CARD, left: Math.min(Math.max(x - 59, 8), 194), top: y - 132 }}
        at={(v) => {
          "worklet";
          const shown =
            easeOut(seg(v, arrive + 0.1, arrive + 0.45)) * (1 - seg(v, leave, leave + 0.25));
          return {
            opacity: shown,
            transform: [{ translateY: (1 - shown) * 14 }, { rotate: tilt }],
          };
        }}
      >
        <View style={CARD_PHOTO}>
          <Photo source={photo} />
        </View>
        <Label style={CARD_CAPTION}>{caption}</Label>
      </Piece>
    </>
  );
}

// ── 3장: 토글이 켜지고, 정한 시각이 되고, 알림이 내려온다 ─────────────────

/** 보드의 한 주 — 11월 29일(일)부터. 삽화의 날짜다 */
const WEEK = [29, 30, 1, 2, 3, 4, 5] as const;
const PICKED = 5;

function AutoScene({ t }: SceneProps) {
  const copy = text().download.scene;
  return (
    <View style={[FILL, { backgroundColor: COLORS.bg }]}>
      <View
        style={[
          ABSOLUTE,
          { left: 20, top: 112, width: 280, height: 3, backgroundColor: COLORS.text },
        ]}
      />
      <View style={[ABSOLUTE, { left: 20, top: 128 }]}>
        <Label style={STRONG}>{text().settings.autoWrite}</Label>
      </View>
      <View style={[ABSOLUTE, SWITCH]}>
        <Piece
          t={t}
          testID="scene-switch-fill"
          style={{ ...COVER, backgroundColor: COLORS.accent }}
          at={(v) => {
            "worklet";
            return { opacity: easeOut(seg(v, 0.35, 0.75)) };
          }}
        />
      </View>
      <Piece
        t={t}
        style={{ top: 130, width: 20, height: 20 }}
        at={(v) => {
          "worklet";
          const on = easeOut(seg(v, 0.35, 0.75));
          return { left: mix(252, 276, on), backgroundColor: on > 0.5 ? COLORS.bg : COLORS.text };
        }}
      />
      <View
        style={[
          ABSOLUTE,
          { left: 20, top: 168, width: 280, height: 1, backgroundColor: COLORS.border },
        ]}
      />
      {(["21:00", "22:00"] as const).map((time, i) => (
        <Piece
          key={time}
          t={t}
          style={{ left: 16, top: 188 }}
          at={(v) => {
            "worklet";
            const roll = easeOut(seg(v, 1, 1.7));
            return {
              opacity: i === 0 ? 1 - roll : roll,
              transform: [{ translateY: i === 0 ? -24 * roll : 24 * (1 - roll) }],
            };
          }}
        >
          <Label style={CLOCK}>{time}</Label>
        </Piece>
      ))}
      <View style={[ABSOLUTE, { left: 20, top: 296 }]}>
        <Label style={MUTED}>{copy.setTime}</Label>
      </View>
      {WEEK.map((date, i) => (
        <View
          key={date}
          style={[ABSOLUTE, { left: 20 + i * 40, top: 336, width: 40, height: 104 }]}
        >
          <WeekCell t={t} index={i} date={date} weekday={text().calendar.weekdayShort[i]!} />
          {i === PICKED && (
            <Piece
              t={t}
              style={{ ...CELL, backgroundColor: COLORS.accent }}
              at={(v) => {
                "worklet";
                return { opacity: v >= 3.5 ? 1 : 0 };
              }}
            >
              <WeekCell
                t={t}
                index={i}
                date={date}
                weekday={text().calendar.weekdayShort[i]!}
                picked
              />
            </Piece>
          )}
        </View>
      ))}
      <Piece
        t={t}
        style={NOTE}
        at={(v) => {
          "worklet";
          const drop = overshoot(seg(v, 1.9, 2.45));
          return { top: mix(-90, 14, drop), opacity: seg(v, 1.9, 2) };
        }}
      >
        <View style={NOTE_HEAD}>
          <View style={NOTE_MARK} />
          <Label style={NOTE_APP}>{copy.appName}</Label>
        </View>
        <Label style={NOTE_TITLE}>{text().reminder.title(copy.characterName, 12, 4)}</Label>
      </Piece>
    </View>
  );
}

/** 날짜 한 칸 — 요일, 숫자, 일기 표시. 고른 칸(`picked`)은 빨간 면 위의 밝은 글자다 */
function WeekCell({
  t,
  index,
  date,
  weekday,
  picked = false,
}: SceneProps & { index: number; date: number; weekday: string; picked?: boolean }) {
  const ink = picked ? COLORS.accentForeground : COLORS.text;
  return (
    <View style={{ width: 40, height: 104, alignItems: "center", paddingTop: 12 }}>
      <Label style={{ ...WEEKDAY, color: ink }}>{weekday}</Label>
      <Label style={{ ...DAY_NUMBER, color: ink }}>{date}</Label>
      {/* 삽화의 오늘은 고른 칸이다 — 지난날의 표시는 가만히 있고 오늘 것만 새로 찍힌다. 오지 않은 날에는 없다 */}
      {index < PICKED && (
        <View
          testID={`week-mark-past-${index}`}
          style={[ABSOLUTE, MARK, { backgroundColor: COLORS.accent }]}
        />
      )}
      {index === PICKED && (
        <Piece
          testID="week-mark-today"
          t={t}
          style={{ ...MARK, backgroundColor: ink === COLORS.text ? COLORS.accent : ink }}
          at={(v) => {
            "worklet";
            return { transform: [{ scale: overshoot(seg(v, 3, 3.35)) }] };
          }}
        />
      )}
    </View>
  );
}

// ── 4장: 휴대폰 화면 안의 사진이 AI로 가고, AI가 점점 물든다 ───────────────

/** 사진이 놓이는 자리(장면 좌표, 왼쪽 위). 화면 안이다 */
const SCATTER = [
  { x: 82, y: 80, photo: STREET },
  { x: 188, y: 70, photo: FOOD },
  { x: 74, y: 194, photo: ALLEY },
  { x: 196, y: 214, photo: POND },
  { x: 90, y: 338, photo: SEA },
  { x: 178, y: 350, photo: ROOM },
] as const;

/** AI의 중심(장면 좌표)과 지름 */
const AI = { x: 160, y: 232, size: 88 } as const;
const HALO_SIZE = 264;

function PrivateScene({ t }: SceneProps) {
  return (
    <View style={[FILL, { backgroundColor: COLORS.bg }]}>
      <Piece
        t={t}
        testID="scene-phone"
        style={FILL}
        at={(v) => {
          "worklet";
          const up = easeOut(seg(v, 0, 0.6));
          // 보이지 않는 첫 모습에서도 휴대폰은 보인다 — 넘어오는 동안 빈 바탕이 밀려 들어오지 않게
          return { opacity: mix(0.6, 1, up), transform: [{ translateY: (1 - up) * 26 }] };
        }}
      >
        <Image source={PHONE_ART} style={FILL_IMAGE} />
        <View style={SCREEN}>
          <View style={SCREEN_ORIGIN}>
            <Halo t={t} />
            {[0, 1, 2].map((i) => (
              <Ripple key={i} t={t} index={i} />
            ))}
            <Orb t={t} />
            {SCATTER.map((spot, i) => (
              <Swallowed key={i} t={t} index={i} />
            ))}
          </View>
        </View>
      </Piece>
    </View>
  );
}

/** 바깥 빛 번짐 — 무채색 위에 컬러를 겹쳐 진하게 한다 */
function Halo({ t }: SceneProps) {
  return (
    <Piece
      t={t}
      style={{
        left: AI.x - HALO_SIZE / 2,
        top: AI.y - HALO_SIZE / 2,
        width: HALO_SIZE,
        height: HALO_SIZE,
      }}
      at={(v) => {
        "worklet";
        const ai = aiState(v);
        return {
          opacity: ai.haloOpacity,
          transform: [{ scale: ai.haloScale }, { rotate: `${-v * 60}deg` }],
        };
      }}
    >
      <Image source={HALO_GRAY} style={FILL_IMAGE_COVER} />
      <ColorLayer t={t} source={HALO_COLOR} />
    </Piece>
  );
}

/** 컬러 겹 — 먹은 사진만큼 진해진다 */
function ColorLayer({
  t,
  source,
  testID,
}: SceneProps & { source: ImageSourcePropType; testID?: string }) {
  return (
    <Piece
      t={t}
      testID={testID}
      style={COVER}
      at={(v) => {
        "worklet";
        return { opacity: aiState(v).color };
      }}
    >
      <Image source={source} style={FILL_IMAGE_COVER} />
    </Piece>
  );
}

/** 추론하는 동안 퍼지는 물결 */
function Ripple({ t, index }: SceneProps & { index: number }) {
  return (
    <Piece
      t={t}
      style={{
        left: AI.x - AI.size / 2,
        top: AI.y - AI.size / 2,
        width: AI.size,
        height: AI.size,
        borderRadius: AI.size / 2,
        borderWidth: 2,
        borderColor: COLORS.border,
      }}
      at={(v) => {
        "worklet";
        const p = (v * 1.15 + index / 3) % 1;
        return {
          opacity: aiState(v).thinking * (1 - p) * 0.7,
          transform: [{ scale: 1 + p * 1.05 }],
        };
      }}
    />
  );
}

function Orb({ t }: SceneProps) {
  return (
    <Piece
      t={t}
      style={{ left: AI.x - AI.size / 2, top: AI.y - AI.size / 2, width: AI.size, height: AI.size }}
      at={(v) => {
        "worklet";
        return { transform: [{ scale: aiState(v).scale }] };
      }}
    >
      <Piece
        t={t}
        style={COVER}
        at={(v) => {
          "worklet";
          return { transform: [{ rotate: `${aiState(v).spin}deg` }] };
        }}
      >
        <Image source={ORB_GRAY} style={FILL_IMAGE_COVER} />
        <ColorLayer t={t} source={ORB_COLOR} testID="scene-ai-color" />
      </Piece>
      <Image source={ORB_SHINE} style={FILL_IMAGE_COVER} />
      <View style={CENTERED}>
        <Label style={AI_TEXT}>AI</Label>
      </View>
    </Piece>
  );
}

/** 화면에 놓였다가 휘어지며 AI로 빨려 들어가는 사진 */
function Swallowed({ t, index }: SceneProps & { index: number }) {
  const { x, y, photo } = SCATTER[index]!;
  const side = index % 2 === 0 ? 1 : -1;
  return (
    <Piece
      t={t}
      testID="scene-photo"
      style={SHOT}
      at={(v) => {
        "worklet";
        const show = seg(v, 0.35 + index * 0.08, 0.65 + index * 0.08);
        const go = seg(v, leaveAt(index), swallowedAt(index));
        const g = go * go * (3 - 2 * go);
        return {
          left: mix(x, AI.x - 25, g) + Math.sin(g * Math.PI) * 22 * side,
          top: mix(y, AI.y - 25, g),
          opacity: show * (1 - seg(go, 0.78, 1)),
          transform: [
            { scale: overshoot(show) * (1 - 0.82 * g) },
            { rotate: `${-side * g * 70}deg` },
          ],
        };
      }}
    >
      <Photo source={photo} />
    </Piece>
  );
}

const SCENES = [WrittenScene, MapScene, AutoScene, PrivateScene];

// ── 모양 ────────────────────────────────────────────────────────────────────

const ABSOLUTE = { position: "absolute" } as const;
const FILL = { position: "absolute", left: 0, top: 0, width: W, height: H } as const;
/** 부모 크기만큼 — `FILL`은 장면 전체라 작은 상자 안에서 쓰면 밖으로 넘친다 */
const COVER = { left: 0, top: 0, width: "100%", height: "100%" } as const;
const FILL_CENTER = {
  position: "absolute",
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
} as const;
const DATE_ROW = { flexDirection: "row", alignItems: "center", gap: 8, width: 288 } as const;
const TAG = { borderWidth: 1, borderColor: COLORS.textMuted, paddingHorizontal: 5 } as const;
const TAG_TEXT: TextStyle = {
  fontWeight: "600",
  fontSize: 11,
  lineHeight: 15,
  color: COLORS.textMuted,
};
const SAMPLE_TITLE: TextStyle = { fontWeight: "800", fontSize: 20, lineHeight: 28, marginTop: 4 };
const BODY_TEXT: TextStyle = { fontSize: 15, lineHeight: 26 };
const BODY_TEXT_HIDDEN: TextStyle = { fontSize: 15, lineHeight: 26, color: COLORS.surface };
const MARK = { left: 15, top: 76, width: 10, height: 10 } as const;
const CELL = { left: 0, top: 0, width: 40, height: 104 } as const;
const STRONG: TextStyle = { fontWeight: "600", fontSize: 15, lineHeight: 24 };
const MUTED: TextStyle = { fontSize: 13, lineHeight: 18, color: COLORS.textMuted };
const DATE: TextStyle = { fontWeight: "600", fontSize: 13, lineHeight: 18, color: COLORS.danger };
const CLOCK: TextStyle = {
  fontWeight: "800",
  fontSize: 96,
  lineHeight: 104,
  fontVariant: ["tabular-nums"],
};
const PIN = {
  width: 30,
  height: 30,
  backgroundColor: COLORS.text,
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
} as const;
const PIN_NUMBER: TextStyle = {
  fontWeight: "800",
  fontSize: 13,
  lineHeight: 18,
  color: COLORS.accentForeground,
};
/** 강 위에서도 읽히게 지도 바탕색의 평평한 면을 깐다(그림자는 쓰지 않는다) */
const PLACE: TextStyle = {
  fontWeight: "600",
  fontSize: 13,
  lineHeight: 18,
  paddingHorizontal: 3,
  backgroundColor: MAP_COLORS.mapLand,
};
const CARD = {
  width: 118,
  padding: 5,
  backgroundColor: COLORS.bg,
  borderWidth: 1,
  borderColor: COLORS.text,
} as const;
const CARD_PHOTO = { width: 106, height: 76, overflow: "hidden", marginBottom: 3 } as const;
const CARD_CAPTION: TextStyle = { fontWeight: "600", fontSize: 11, lineHeight: 15 };
const SWITCH = {
  left: 248,
  top: 126,
  width: 52,
  height: 28,
  borderWidth: 1,
  borderColor: COLORS.text,
} as const;
const NOTE = {
  left: 12,
  width: 296,
  backgroundColor: COLORS.text,
  paddingHorizontal: 14,
  paddingVertical: 12,
  gap: 4,
} as const;
const NOTE_HEAD = { flexDirection: "row", alignItems: "center", gap: 7 } as const;
const NOTE_MARK = { width: 9, height: 9, backgroundColor: COLORS.accent } as const;
const NOTE_APP: TextStyle = { fontSize: 13, lineHeight: 18, color: COLORS.bg };
const NOTE_TITLE: TextStyle = { fontWeight: "600", fontSize: 14, lineHeight: 20, color: COLORS.bg };
const WEEKDAY: TextStyle = { fontSize: 11, lineHeight: 15 };
const DAY_NUMBER: TextStyle = { fontWeight: "600", fontSize: 18, lineHeight: 24, marginTop: 8 };
/** 휴대폰 그림의 흰 화면 자리 — `build-slide-art.mts`의 좌표와 같다. 둥근 화면 모서리는 이 그림의 예외다(design/DESIGN.md) */
const SCREEN = {
  position: "absolute",
  left: 64,
  top: 18,
  width: 192,
  height: 414,
  borderRadius: 29,
  overflow: "hidden",
} as const;
/** 화면 안의 조각을 장면 좌표로 놓기 위한 원점 */
const SCREEN_ORIGIN = { position: "absolute", left: -64, top: -18, width: W, height: H } as const;
const SHOT = { width: 50, height: 50, borderRadius: 8, overflow: "hidden" } as const;
const FILL_IMAGE = { position: "absolute", left: 0, top: 0, width: W, height: H } as const;
const FILL_IMAGE_COVER = {
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  height: "100%",
} as const;
const CENTERED = { ...FILL_IMAGE_COVER, alignItems: "center", justifyContent: "center" } as const;
const AI_TEXT: TextStyle = {
  fontWeight: "800",
  fontSize: 26,
  lineHeight: 34,
  color: COLORS.accentForeground,
};
