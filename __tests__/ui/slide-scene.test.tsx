import { render, screen } from "@testing-library/react-native";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { StyleSheet } from "react-native";

import { ko } from "../../src/i18n/catalogs/ko";

import { SlideScene } from "../../src/ui/slides/SlideScene";

const ROOT = join(__dirname, "../..");
const code = (file: string) =>
  readFileSync(join(ROOT, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
const SCENES = code("src/ui/slides/SlideScene.tsx");
const hidden = { includeHiddenElements: true } as const;

/** 2026-12-05 — 다운로드 슬라이드의 그림은 앱이 직접 그려 움직인다(docs/superpowers/specs/2026-12-05-download-slides-design.md). */
describe("SlideScene", () => {
  it.each([0, 1, 2, 3])("%i번 장면이 그려지고 낭독에서 숨는다", async (index) => {
    await render(<SlideScene index={index} />);
    const scene = screen.getByTestId(`slide-scene-${index}`, hidden);
    expect(scene.props.accessibilityElementsHidden).toBe(true);
    expect(scene.props.importantForAccessibility).toBe("no-hide-descendants");
  });

  // 소유자 결정(2026-12-05): 글줄 막대 대신 예시 문장을 싣는다. 사용자의 일기로 읽히지 않게 「예시」를 붙인다.
  it("1장은 「예시」라고 밝힌 일기 문장을 보인다", async () => {
    await render(<SlideScene index={0} />);
    expect(screen.getByText("12월 4일 · 금요일", hidden)).toBeTruthy();
    expect(screen.getByText("예시", hidden)).toBeTruthy();
    expect(screen.getByText("눈 내린 골목", hidden)).toBeTruthy();
    expect(screen.getByTestId("scene-typed", hidden)).toBeTruthy();
    expect(screen.queryByTestId("scene-text-bar", hidden)).toBeNull();
  });

  // 실기기(SM-G986N, 2026-12-05): 겹친 글의 `transparent`가 안드로이드에서 먹지 않아 글이 처음부터 전부 보였다.
  it("아직 안 드러난 글은 장면 바탕색이다 — transparent에 기대지 않는다", () => {
    expect(SCENES).toMatch(/BODY_TEXT_HIDDEN: TextStyle = \{[^}]*color: COLORS\.surface/);
    expect(SCENES).not.toMatch(/"transparent"/);
  });

  // 코드 리뷰(2026-12-05): 글이 말하는 「물가」가 1장의 사진 셋에는 없었다. 글은 보이는 사진(눈 골목·아침상·고양이 골목)의 것이다.
  it("1장의 예시 글은 1장에 보이는 사진만 말한다", () => {
    const body = ko.download.scene.sampleBody;
    for (const word of ["눈", "소시지", "고양이"]) expect(body).toContain(word);
    expect(body).not.toMatch(/물가|보트|바위/);
  });

  it("2장은 세 자리의 이름을 지도에 둔다", async () => {
    await render(<SlideScene index={1} />);
    for (const place of ["망원동", "서울숲", "양수리"]) {
      expect(screen.getByText(place, hidden)).toBeTruthy();
    }
  });

  it("3장은 자동 쓰기 토글과 쓸 차례 알림 문구를 실제 카탈로그에서 보인다", async () => {
    await render(<SlideScene index={2} />);
    expect(screen.getByText("자동으로 쓰기", hidden)).toBeTruthy();
    expect(screen.getByText("금동이가 12월 4일 일기를 쓸 차례예요", hidden)).toBeTruthy();
  });

  // 실기기(SM-G986N, 2026-12-05): 토글의 빨간 채움이 장면 전체 크기라 토글 밖으로 오른쪽에 빨간 기둥이 섰다.
  it("3장의 토글 채움은 토글 크기를 넘지 않는다", async () => {
    await render(<SlideScene index={2} />);
    const style = StyleSheet.flatten(screen.getByTestId("scene-switch-fill", hidden).props.style);
    expect({ width: style.width, height: style.height }).toEqual({ width: "100%", height: "100%" });
  });

  // 코드 리뷰(2026-12-05): 삽화의 오늘은 12월 4일(금)인데 5일(토)에도 일기 표시가 찍혀 내일 일기까지 써지는 것처럼 보였다.
  it("3장의 일기 표시는 오늘까지만 찍힌다 — 지난날은 가만히 있고 오늘 것만 새로 찍힌다", async () => {
    await render(<SlideScene index={2} />);
    for (const past of [0, 1, 2, 3, 4]) {
      expect(screen.getAllByTestId(`week-mark-past-${past}`, hidden)).toHaveLength(1);
    }
    expect(screen.getAllByTestId("week-mark-today", hidden).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryAllByTestId(/week-mark-(past-)?6/, hidden)).toHaveLength(0);
  });

  it("2장의 핀 채움은 핀 크기를 넘지 않는다", async () => {
    await render(<SlideScene index={1} />);
    const fills = screen.getAllByTestId("scene-pin-fill", hidden);
    expect(fills).toHaveLength(3);
    for (const fill of fills) {
      const style = StyleSheet.flatten(fill.props.style);
      expect({ width: style.width, height: style.height }).toEqual({
        width: "100%",
        height: "100%",
      });
    }
  });

  it("그림자를 쓰지 않는다(design/DESIGN.md 「하지 않는 것」)", () => {
    expect(SCENES).not.toMatch(/textShadow|shadowColor|elevation/);
  });

  it("4장은 휴대폰 화면 안에서 사진 여섯 장이 AI로 간다 — 글줄과 서버 상자는 없다", async () => {
    await render(<SlideScene index={3} />);
    expect(screen.getByTestId("scene-phone", hidden)).toBeTruthy();
    expect(screen.getByText("AI", hidden)).toBeTruthy();
    expect(screen.getAllByTestId("scene-photo", hidden)).toHaveLength(6);
    expect(screen.getByTestId("scene-ai-color", hidden)).toBeTruthy();
    expect(screen.queryByText("서버", hidden)).toBeNull();
    expect(screen.queryByTestId("scene-text-bar", hidden)).toBeNull();
  });

  it("장면의 글자는 글꼴 배율을 따르지 않는다 — 그림의 일부라 자리가 고정이다", () => {
    expect(SCENES.match(/<AppText/g)).toHaveLength(1);
    expect(SCENES).toMatch(/<AppText allowFontScaling=\{false\}/);
  });

  it("지도는 기존 지도 층을 쓴다 — react-native-svg를 새 자리에서 들이지 않는다", () => {
    expect(SCENES).toMatch(/RouteMapLayer/);
    expect(SCENES).not.toMatch(/react-native-svg/);
  });

  it("싣는 그림은 CC0 표본 여섯 장과 직접 그린 4장의 그림뿐이고 화면 캡처 파일은 없다", () => {
    const files = [
      ...SCENES.matchAll(/require\("\.\.\/\.\.\/\.\.\/(assets\/onboarding\/[^"]+)"\)/g),
    ].map((m) => m[1]!);
    expect(files.filter((f) => f.endsWith(".jpg"))).toHaveLength(6);
    expect(files.filter((f) => f.endsWith(".png")).sort()).toEqual(
      ["halo-color", "halo-gray", "orb-color", "orb-gray", "orb-shine", "phone"].map(
        (n) => `assets/onboarding/ai-${n}.png`,
      ),
    );
    for (const file of files) expect(existsSync(join(ROOT, file))).toBe(true);
    expect(readdirSync(join(ROOT, "assets/onboarding")).sort()).toEqual(
      files.map((f) => f.split("/").pop()!).sort(),
    );
  });
});
