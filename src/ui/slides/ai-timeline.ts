/**
 * 4장의 AI — 사진이 하나 들어갈 때마다 색이 한 단계 짙어지고 두근거린다. 장면 시각(초)만 받는 순수 계산이며 UI 스레드(worklet)에서
 * 부른다. 값은 전부 사람이 정한 것이다(시안 2026-12-05).
 */

import { easeOut, overshoot, seg } from "./motion";

/** 화면에 놓이는 사진 수 */
export const PHOTO_COUNT = 6;

/** `i`번째 사진이 빨려 들어가기 시작하는 시각 */
export function leaveAt(i: number): number {
  "worklet";
  return 1.4 + i * 0.36;
}

/** `i`번째 사진이 삼켜지는 시각 */
export function swallowedAt(i: number): number {
  "worklet";
  return leaveAt(i) + 0.6;
}

export type AiState = {
  /** 0 무채색 → 1 완전히 물듦 */
  color: number;
  /** AI 원의 크기 배율. 0이면 아직 없다 */
  scale: number;
  /** 바깥 빛 번짐의 진하기와 크기 */
  haloOpacity: number;
  haloScale: number;
  /** AI 원의 회전(도) */
  spin: number;
  /** 추론 중인 정도 — 물결이 이만큼 보인다 */
  thinking: number;
};

/**
 * 추론 중인 정도(`thinking`)를 0초부터 `t`까지 더한 값 — 회전 각도에 쓴다. 각속도에 누적 시각을 곱하면 추론이 끝날 때 원이 거꾸로
 * 돈다(2026-12-05 리뷰). 오르는 0.3초·유지·내리는 0.4초의 넓이다.
 */
function thinkingArea(t: number): number {
  "worklet";
  const rise = seg(t, 1.4, 1.7);
  const fall = seg(t, 4, 4.4);
  const flat = Math.max(0, Math.min(t, 4) - 1.7);
  return (0.3 * rise * rise) / 2 + flat + 0.4 * (fall - (fall * fall) / 2);
}

export function aiState(t: number): AiState {
  "worklet";
  let fed = 0;
  let eaten = 0;
  let gulp = 0;
  for (let i = 0; i < PHOTO_COUNT; i += 1) {
    const at = swallowedAt(i);
    fed += easeOut(seg(t, at - 0.1, at + 0.16));
    if (t >= at) eaten += 1;
    gulp += Math.max(0, 1 - Math.abs(t - at) / 0.16);
  }
  const born = overshoot(seg(t, 0.95, 1.4));
  const thinking = seg(t, 1.4, 1.7) * (1 - seg(t, 4, 4.4));
  const beat =
    Math.pow(Math.max(0, Math.sin(t * 9)), 6) +
    0.6 * Math.pow(Math.max(0, Math.sin(t * 9 - 1.1)), 6);
  const grow = easeOut(seg(t, 4, 4.6));
  return {
    color: fed / PHOTO_COUNT,
    scale: born * (1 + eaten * 0.025 + thinking * beat * 0.09 + gulp * 0.1 + grow * 0.16),
    haloOpacity:
      seg(t, 1, 1.5) * Math.min(1, 0.45 + thinking * beat * 0.35 + gulp * 0.25 + grow * 0.2),
    haloScale: 1 + thinking * beat * 0.12 + grow * 0.25,
    // 초당 70도로 돌고, 추론하는 동안 110도를 더한다
    spin: 70 * t + 110 * thinkingArea(t),
    thinking,
  };
}
