import { render, screen } from "@testing-library/react-native";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { StyleSheet } from "react-native";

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

  it("1장은 글 대신 글줄 막대다 — 저장해 둔 일기 문장을 싣지 않는다(헌법 원칙 I)", async () => {
    await render(<SlideScene index={0} />);
    expect(screen.getByText("12월 4일 · 금요일", hidden)).toBeTruthy();
    expect(screen.getAllByTestId("scene-text-bar", hidden).length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText(/어요|였어|았어/, hidden)).toBeNull();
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

  it("4장은 휴대폰 안의 AI와 밖의 서버를 보인다", async () => {
    await render(<SlideScene index={3} />);
    expect(screen.getByText("AI", hidden)).toBeTruthy();
    expect(screen.getByText("서버", hidden)).toBeTruthy();
  });

  it("장면의 글자는 글꼴 배율을 따르지 않는다 — 그림의 일부라 자리가 고정이다", () => {
    expect(SCENES.match(/<AppText/g)).toHaveLength(1);
    expect(SCENES).toMatch(/<AppText allowFontScaling=\{false\}/);
  });

  it("지도는 기존 지도 층을 쓴다 — react-native-svg를 새 자리에서 들이지 않는다", () => {
    expect(SCENES).toMatch(/RouteMapLayer/);
    expect(SCENES).not.toMatch(/react-native-svg/);
  });

  it("싣는 사진은 CC0 표본 다섯 장뿐이고 화면 캡처 파일은 없다", () => {
    const files = [
      ...SCENES.matchAll(/require\("\.\.\/\.\.\/\.\.\/(assets\/onboarding\/[^"]+)"\)/g),
    ].map((m) => m[1]!);
    expect(files).toHaveLength(5);
    for (const file of files) expect(existsSync(join(ROOT, file))).toBe(true);
    expect(readdirSync(join(ROOT, "assets/onboarding")).sort()).toEqual(
      files.map((f) => f.split("/").pop()!).sort(),
    );
  });
});
