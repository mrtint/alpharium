/**
 * 장면의 움직임 계산 — 시각(초)을 0~1로 옮기는 작은 함수들. 전부 UI 스레드(worklet)에서 부른다.
 */

/** `t`가 `a`에서 `b`로 가는 동안 0→1 */
export function seg(t: number, a: number, b: number): number {
  "worklet";
  return Math.max(0, Math.min(1, (t - a) / (b - a)));
}

/** 끝에서 느려진다 */
export function easeOut(x: number): number {
  "worklet";
  return 1 - Math.pow(1 - x, 3);
}

/** 끝을 살짝 지나쳤다 돌아온다. 0은 0, 1은 1 */
export function overshoot(x: number): number {
  "worklet";
  return x <= 0 ? 0 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
}

export function mix(a: number, b: number, p: number): number {
  "worklet";
  return a + (b - a) * p;
}

/** 지도의 자리에 닿았는가 — 닿은 자리는 선택 색으로 남아 동선이 쌓인다 */
export function pinReached(t: number, arrive: number): boolean {
  "worklet";
  return t >= arrive;
}
