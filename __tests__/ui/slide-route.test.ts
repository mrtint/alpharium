import { pinReached } from "../../src/ui/slides/motion";

/** 2장의 번호 — 동선을 보여 준다. 닿은 자리는 선택 색(빨강)으로 바뀌어 남고 1 → 2 → 3으로 쌓인다(소유자 2026-12-05). */
describe("pinReached", () => {
  const arrivals = [0.6, 2, 3.1] as const;
  const red = (t: number) => arrivals.map((arrive) => pinReached(t, arrive));

  it("닿기 전에는 어느 자리도 빨갛지 않다", () => {
    expect(red(0.3)).toEqual([false, false, false]);
  });

  it("닿은 자리는 다음으로 옮겨 가도 빨갛게 남는다", () => {
    expect(red(1)).toEqual([true, false, false]);
    expect(red(2.5)).toEqual([true, true, false]);
  });

  it("끝에는 지나온 세 자리가 모두 빨갛다", () => {
    expect(red(5)).toEqual([true, true, true]);
  });
});
