/**
 * 다운로드 슬라이드의 그림 — 앱 화면 조각을 직접 그려 움직인다. 설계: docs/superpowers/specs/2026-12-05-download-slides-design.md
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **그림의 일부다.** 320×462 좌표로 배치해 그림 자리에 맞춰 통째로 늘리고 줄인다. 그래서 글자는 글꼴 배율을 따르지 않고, 장면은
 * 낭독에서 숨는다 — 말은 아래 제목·본문이 한다.
 *
 * **저장해 둔 일기 글을 싣지 않는다**(헌법 원칙 I, 소유자 결정 2026-12-05). 1장의 「써지는 글」은 글줄 모양의 막대다.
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
import { SCENE_SECONDS, sceneClock } from "./clock";
import { easeOut, mix, overshoot, seg } from "./motion";

/** 지금 캐러셀이 보여 주는 장의 번호 */
export const ActiveSlide = createContext(0);

/** 장면의 좌표 상자. 사람이 정한 값(시안) */
const W = 320;
const H = 462;

/** CC0 표본 사진(출처는 `scripts/e2e-sample/photos.json`) — 골목·아침상·고양이 골목·벼랑 바다·연못 */
const STREET: ImageSourcePropType = require("../../../assets/onboarding/street.jpg");
const FOOD: ImageSourcePropType = require("../../../assets/onboarding/food.jpg");
const ALLEY: ImageSourcePropType = require("../../../assets/onboarding/alley.jpg");
const SEA: ImageSourcePropType = require("../../../assets/onboarding/sea.jpg");
const POND: ImageSourcePropType = require("../../../assets/onboarding/pond.jpg");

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
        <Scene t={t} />
      </View>
    </View>
  );
}

type SceneProps = { t: SharedValue<number> };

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
function Label({ style, children }: { style: TextStyle; children: ReactNode }) {
  return (
    <AppText allowFontScaling={false} style={style}>
      {children}
    </AppText>
  );
}

function Photo({ source, style }: { source: ImageSourcePropType; style?: object }) {
  return (
    <Image source={source} resizeMode="cover" style={[{ width: "100%", height: "100%" }, style]} />
  );
}

// ── 1장: 사진이 떨어지고, 하나가 커지고, 글줄이 써진다 ──────────────────────

/** 글줄 막대의 폭(좌표 상자 단위) — 사람이 정한 값 */
const TEXT_BARS = [284, 268, 290, 252, 276, 160] as const;

function WrittenScene({ t }: SceneProps) {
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
            const y = mix(-130, 150, drop);
            if (i === 0) {
              return {
                left: mix(x, 0, grow),
                top: mix(y, 0, grow),
                width: mix(92, W, grow),
                height: mix(120, 208, grow),
                opacity: 1,
              };
            }
            return { left: x + grow * i * 90, top: y, width: 92, height: 120, opacity: 1 - grow };
          }}
        >
          <Photo source={source} />
        </Piece>
      ))}
      <Piece
        t={t}
        style={{ left: 16, top: 228 }}
        at={(v) => {
          "worklet";
          const f = seg(v, 2, 2.4);
          return { opacity: f, transform: [{ translateY: (1 - easeOut(f)) * 8 }] };
        }}
      >
        <Label style={DATE}>{text().download.scene.date}</Label>
      </Piece>
      {TEXT_BARS.map((width, i) => (
        <Piece
          key={i}
          testID="scene-text-bar"
          t={t}
          style={{ left: 16, top: 262 + i * 28, height: 10, backgroundColor: COLORS.text }}
          at={(v) => {
            "worklet";
            return { width: width * seg(v, 2.3 + i * 0.38, 2.7 + i * 0.38) };
          }}
        />
      ))}
    </View>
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
            style={{ ...FILL, backgroundColor: COLORS.accent }}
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
                return { opacity: v >= 4.15 ? 1 : 0 };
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
      <Piece
        t={t}
        style={{
          left: 15,
          top: 76,
          width: 10,
          height: 10,
          backgroundColor: picked ? ink : COLORS.accent,
        }}
        at={(v) => {
          "worklet";
          return {
            transform: [{ scale: overshoot(seg(v, 2.9 + index * 0.2, 3.15 + index * 0.2)) }],
          };
        }}
      />
    </View>
  );
}

// ── 4장: 사진은 휴대폰 안의 AI로 가고, 밖으로는 가지 않는다 ────────────────

const PHONE_BARS = [164, 148, 164, 100] as const;

function PrivateScene({ t }: SceneProps) {
  const copy = text().download.scene;
  return (
    <View style={[FILL, { backgroundColor: COLORS.bg }]}>
      <Piece
        t={t}
        style={SERVER}
        at={(v) => {
          "worklet";
          return { opacity: mix(seg(v, 2.9, 3.3), 0.55, seg(v, 4.2, 4.6)) };
        }}
      >
        <Label style={SERVER_TEXT}>{copy.server}</Label>
      </Piece>
      <Piece
        t={t}
        style={PHONE}
        at={(v) => {
          "worklet";
          const p = easeOut(seg(v, 0, 0.8));
          return { opacity: p, transform: [{ scale: mix(0.92, 1, p) }] };
        }}
      >
        <View style={SPEAKER} />
      </Piece>
      <Piece
        t={t}
        style={AI_BOX}
        at={(v) => {
          "worklet";
          const pulse = v > 1.5 && v < 3.4 ? 1 + 0.07 * Math.sin(v * 14) : 1;
          const away = seg(v, 3.5, 3.6) * (1 - seg(v, 4.35, 4.55));
          return { opacity: 1 - away * 0.75, transform: [{ scale: seg(v, 0.5, 0.8) * pulse }] };
        }}
      >
        <Label style={AI_TEXT}>AI</Label>
      </Piece>
      {[STREET, FOOD, SEA].map((source, i) => (
        <Piece
          key={i}
          t={t}
          style={{ width: 54, height: 54, overflow: "hidden" }}
          at={(v) => {
            "worklet";
            const show = seg(v, 0.7 + i * 0.3, 1 + i * 0.3);
            const go = easeOut(seg(v, 1.3 + i * 0.3, 1.85 + i * 0.3));
            return {
              left: mix(74 + i * 59, 133, go),
              top: mix(140, 227, go),
              opacity: show * (1 - seg(go, 0.75, 1)),
              transform: [{ scale: overshoot(show) * (1 - 0.7 * go) }],
            };
          }}
        >
          <Photo source={source} />
        </Piece>
      ))}
      {PHONE_BARS.map((width, i) => (
        <Piece
          key={i}
          t={t}
          style={{ left: 78, top: 322 + i * 24, height: 10, backgroundColor: COLORS.text }}
          at={(v) => {
            "worklet";
            return { width: width * easeOut(seg(v, 2.2 + i * 0.28, 2.6 + i * 0.28)) };
          }}
        />
      ))}
      <Piece
        t={t}
        style={{
          left: 135,
          width: 50,
          height: 50,
          borderWidth: 2,
          borderColor: COLORS.text,
          overflow: "hidden",
        }}
        at={(v) => {
          "worklet";
          const go = easeOut(seg(v, 3.5, 3.9));
          const back = easeOut(seg(v, 4, 4.5));
          return {
            top: mix(mix(222, 108, go), 222, back),
            opacity: seg(v, 3.5, 3.6) * (1 - seg(v, 4.35, 4.55)),
          };
        }}
      >
        <Photo source={ALLEY} />
      </Piece>
      <Piece
        t={t}
        style={{ left: 56, top: 96, width: 208, height: 10, backgroundColor: COLORS.accent }}
        at={(v) => {
          "worklet";
          return {
            opacity: seg(v, 3.82, 3.95),
            transform: [{ scaleY: 1 + Math.sin(seg(v, 3.85, 4.25) * Math.PI) * 0.9 }],
          };
        }}
      />
    </View>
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
const PLACE: TextStyle = {
  fontWeight: "600",
  fontSize: 13,
  lineHeight: 18,
  textShadowColor: MAP_COLORS.mapLand,
  textShadowRadius: 3,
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
const SERVER = {
  left: 100,
  top: 12,
  width: 120,
  height: 44,
  borderWidth: 2,
  borderStyle: "dashed",
  borderColor: COLORS.border,
  alignItems: "center",
  justifyContent: "center",
} as const;
const SERVER_TEXT: TextStyle = {
  fontWeight: "600",
  fontSize: 15,
  lineHeight: 22,
  color: COLORS.textMuted,
};
const PHONE = {
  left: 54,
  top: 98,
  width: 212,
  height: 350,
  borderWidth: 4,
  borderColor: COLORS.text,
} as const;
const SPEAKER = {
  position: "absolute",
  left: 76,
  top: 12,
  width: 52,
  height: 6,
  backgroundColor: COLORS.text,
} as const;
const AI_BOX = {
  left: 124,
  top: 218,
  width: 72,
  height: 72,
  backgroundColor: COLORS.accent,
  alignItems: "center",
  justifyContent: "center",
} as const;
const AI_TEXT: TextStyle = {
  fontWeight: "800",
  fontSize: 26,
  lineHeight: 34,
  color: COLORS.accentForeground,
};
