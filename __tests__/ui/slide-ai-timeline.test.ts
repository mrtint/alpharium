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

  // 코드 리뷰(2026-12-05): 각속도에 누적 시각을 곱해, 추론이 끝나는 4.0~4.4초에 원이 약 412도 거꾸로 돌았다.
  it("원은 한 방향으로만 돌고 갑자기 튀지 않는다", () => {
    let before = aiState(0).spin;
    for (let i = 1; i <= 500; i += 1) {
      const spin = aiState(i / 100).spin;
      expect(spin - before).toBeGreaterThanOrEqual(0);
      // 0.01초에 가장 빠른 각속도(초당 180도)만큼
      expect(spin - before).toBeLessThanOrEqual(1.81);
      before = spin;
    }
  });
});
