/**
 * 전체화면 스플래시 로고 (040, ★ 043 — Modernist 마크업 1k 레이아웃 재작성).
 *
 * 계약: specs/040-onboarding-parallel-setup/spec.md FR-001
 *       contracts/first-run-gate.md G3
 *       specs/043-modernist-splash-permissions/spec.md FR-001~FR-006
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * 첫 실행의 첫 화면이다 — 사용자 조작 없이 고정 지연 후 `onDone`을 불러 다음
 * 단계(권한 온보딩)로 자동 전환한다(FR-006, "다음" 같은 화면 버튼을 두지 않는다).
 *
 * **지연값은 여기(화면 계층) 상수다** — `src/firstrun/`(순수 판정)이 아니라
 * `src/ui/`가 "얼마나 보여줄지"를 정한다(040 research.md #1과 같은 판단).
 *
 * **043 — 리뷰 보드 프레임 1k 레이아웃 그대로** — 상단(flex:1, 세로 중앙 정렬,
 * 좌측 정렬): 72×72 accent 정사각 로고 마크(모서리 반경 0) + "Pocketlog"
 * 브랜드 타이틀. 하단(구분선 위): 좌측 안내 문구(`welcome.logoCaption` — 2026-12-05부터 「휴대폰이 쓰는 나의 하루」,
 * 진행 슬라이드 1 제목과 같은 문자열), 우측 로딩
 * 점 3개(정적 표시 — FR-005, 원칙 IV. 진행률·모델명을 계산해 보이지 않는다).
 *
 * **065 — 그림은 `SplashView`로 떼어 권한 단계(사진·위치·알림)의 배경으로도 쓴다** — OS 권한 창 뒤에
 * 설명 글이 비치면 흐려서 읽히지 않으므로 스플래시 그대로 두고 그 위에 창이 뜬다.
 * 브랜드 글자의 줄높이는 글자 크기보다 커야 한다 — 같으면 안드로이드가 「Pocketlog」의 g 아랫부분을 자른다.
 *
 * 로딩 점 3번째 색(마크업 neutral-300 `#d7d3d3`)은 `COLORS`의 9개 역할에 없는
 * 순수 장식색이라 파일 로컬 상수로 둔다(DT1 "정확히 9개" 제약 보호,
 * 043 tasks.md T009).
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { text } from "../i18n/current";
import { AppText } from "./components/Text";
import { COLORS, RADIUS } from "./theme/tokens";

/** 로고를 보여주는 고정 시간 (화면 계층 상수, 040 research.md #1과 같은 판단). */
export const LOGO_DISPLAY_MS = 1500;

/**
 * 브랜드 제목의 글꼴 배율 상한 — 사람이 정한 값(108). iPhone 14 약 1.9배에서 「Pocketlog」가 낱말 가운데서 「Pocketl / og」로 끊겼다(2026-11-10 실기기).
 */
const TITLE_FONT_CAP = 1.3;

/** 마크업 neutral-300 — COLORS 9개 역할에 없는 순수 장식색(DT1 보호). */
const LOADING_DOT_INACTIVE = "#d7d3d3";

export type LogoScreenProps = {
  /** 지연 후(또는 테스트에서 즉시) 다음 단계로 전환한다. */
  onDone: () => void;
};

export function LogoScreen({ onDone }: LogoScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onDone, LOGO_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return <SplashView testID="first-run-logo" />;
}

/** 스플래시 그림 — 로고 화면과 권한 단계의 배경이 같이 쓴다(065). 시간·전환은 부르는 쪽이 정한다. */
export function SplashView({ testID }: { testID?: string }) {
  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.top}>
        <View style={styles.logoMark} testID="splash-logo-mark" />
        <AppText style={styles.title} maxFontSizeMultiplier={TITLE_FONT_CAP} testID="splash-title">
          Pocketlog
        </AppText>
      </View>

      <View style={styles.bottom}>
        <AppText style={styles.caption}>{text().welcome.logoCaption}</AppText>
        <View style={styles.dots}>
          <View
            style={[styles.dot, { backgroundColor: COLORS.accent }]}
            testID="splash-loading-dot-0"
          />
          <View
            style={[styles.dot, { backgroundColor: COLORS.accent, opacity: 0.5 }]}
            testID="splash-loading-dot-1"
          />
          <View
            style={[styles.dot, { backgroundColor: LOADING_DOT_INACTIVE }]}
            testID="splash-loading-dot-2"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "column",
    backgroundColor: COLORS.bg,
    paddingTop: 70,
    paddingHorizontal: 20,
    paddingBottom: 44,
  },
  top: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
    gap: 20,
  },
  logoMark: {
    width: 72,
    height: 72,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.card,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.03 * 30,
    // 065 — 30이면 g의 아랫부분이 잘렸다(실기기). 글자 크기의 1.25배.
    lineHeight: 38,
    color: COLORS.text,
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  caption: {
    fontSize: 11,
    letterSpacing: 0.1 * 11,
    textTransform: "uppercase",
    color: COLORS.textMuted,
    fontWeight: "600",
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: RADIUS.card,
  },
});
