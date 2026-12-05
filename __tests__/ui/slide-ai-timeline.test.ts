import { aiState, PHOTO_COUNT, swallowedAt } from "../../src/ui/slides/ai-timeline";

/** 4장 — 사진이 하나 들어갈 때마다 AI의 색이 한 단계 짙어진다(소유자 요청 2026-12-05). */
describe("aiState", () => {
  it("사진을 먹기 전에는 무채색이다", () => {
    expect(aiState(1.5).color).toBe(0);
  });

  it("한 장을 먹을 때마다 한 단계씩 오른다", () => {
    for (let i = 0; i < PHOTO_COUNT; i += 1) {
      // 삼킨 직후(다음 장을 먹기 전)
      expect(aiState(swallowedAt(i) + 0.17).color).toBeCloseTo((i + 1) / PHOTO_COUNT, 5);
    }
  });

  it("색은 줄어들지 않고 끝에는 전부 물든다", () => {
    let before = 0;
    for (let t = 0; t <= 5; t += 0.05) {
      const { color } = aiState(t);
      expect(color).toBeGreaterThanOrEqual(before);
      before = color;
    }
    expect(aiState(5).color).toBeCloseTo(1, 5);
  });

  it("AI는 1초 전에는 없고 끝에는 처음보다 크다", () => {
    expect(aiState(0.5).scale).toBe(0);
    expect(aiState(5).scale).toBeGreaterThan(1.2);
  });
});
