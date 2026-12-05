import { typedLength } from "../../src/ui/slides/clock";

/** 1장의 글은 장면 시각에 맞춰 한 글자씩 드러난다. */
describe("typedLength", () => {
  it("쓰기 시작 전에는 0글자다", () => {
    expect(typedLength(0, 100)).toBe(0);
    expect(typedLength(2.2, 100)).toBe(0);
  });

  it("쓰기 구간의 가운데에서는 절반이 보인다", () => {
    expect(typedLength(3.4, 100)).toBe(50);
  });

  it("끝난 뒤에는 전부 보인다", () => {
    expect(typedLength(4.6, 100)).toBe(100);
    expect(typedLength(5, 100)).toBe(100);
  });
});
