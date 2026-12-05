import { SCENE_SECONDS, sceneClock } from "../../src/ui/slides/clock";

/** 슬라이드 장면의 시계 — 보이는 장만 처음부터 돌고, 동작 줄이기면 마지막 모습에 선다. */
describe("sceneClock", () => {
  it("보이는 장이고 동작 줄이기가 꺼져 있으면 돌린다", () => {
    expect(sceneClock(true, false)).toBe("run");
  });

  it("동작 줄이기가 켜져 있으면 보이는지와 상관없이 마지막 모습이다", () => {
    expect(sceneClock(true, true)).toBe("end");
    expect(sceneClock(false, true)).toBe("end");
  });

  it("보이지 않는 장은 처음에 선다", () => {
    expect(sceneClock(false, false)).toBe("start");
  });

  it("동작 줄이기를 아직 모르면 돌리지 않는다(원칙 V)", () => {
    expect(sceneClock(true, undefined)).toBe("start");
  });

  it("장면 길이는 5초다(사람이 정한 값)", () => {
    expect(SCENE_SECONDS).toBe(5);
  });
});
