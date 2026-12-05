import { act, render, screen } from "@testing-library/react-native";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AccessibilityInfo } from "react-native";

import { ko } from "../../src/i18n/catalogs/ko";
import { ActiveSlide, SlideScene } from "../../src/ui/slides/SlideScene";

const BODY = ko.download.scene.sampleBody;
const hidden = { includeHiddenElements: true } as const;
/** 아직 드러나지 않은 글 — 장면 바탕색으로 자리만 차지한다 */
const rest = () => {
  const children = screen.getByTestId("typed-rest", hidden).props.children as string;
  return children;
};

async function scene(active: number, reduce: boolean | "unknown") {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockImplementation(() =>
      reduce === "unknown" ? new Promise<boolean>(() => {}) : Promise.resolve(reduce),
    );
  await render(
    <ActiveSlide.Provider value={active}>
      <SlideScene index={0} />
    </ActiveSlide.Provider>,
  );
}

const wait = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

describe("1장의 예시 글 — 한 글자씩 드러난다", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("보이는 장이면 처음에는 숨어 있다가 가운데에서 일부, 끝에서 전부 보인다", async () => {
    await scene(0, false);
    expect(rest()).toBe(BODY);
    await wait(3400);
    expect(rest().length).toBeGreaterThan(0);
    expect(rest().length).toBeLessThan(BODY.length);
    await wait(2000);
    expect(rest()).toBe("");
  });

  it("보이지 않는 장은 써지지 않는다", async () => {
    await scene(2, false);
    await wait(6000);
    expect(rest()).toBe(BODY);
  });

  it("동작 줄이기면 처음부터 전부 보인다", async () => {
    await scene(0, true);
    expect(rest()).toBe("");
  });

  it("동작 줄이기를 아직 모르면 쓰지 않는다", async () => {
    await scene(0, "unknown");
    await wait(6000);
    expect(rest()).toBe(BODY);
  });
});

/** jest의 reanimated 대역은 `at`을 부르지 않아, worklet 지시문이 빠지면 기기에서만 깨진다. 소스로 잠근다. */
describe("장면의 움직임 함수는 모두 worklet이다", () => {
  const code = (file: string) =>
    readFileSync(join(__dirname, "../../src/ui/slides", file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");

  it.each(["motion.ts", "ai-timeline.ts"])("%s의 함수 수와 지시문 수가 같다", (file) => {
    const source = code(file);
    expect(source.match(/"worklet";/g)?.length).toBe(source.match(/\bfunction \w+/g)?.length);
  });

  it("SlideScene의 at 함수마다 지시문이 있다", () => {
    const source = code("SlideScene.tsx");
    expect(source.match(/"worklet";/g)?.length).toBe(source.match(/\bat=\{\(v\) => \{/g)?.length);
  });
});
