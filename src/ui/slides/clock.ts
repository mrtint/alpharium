/**
 * 다운로드 슬라이드 장면의 시계 — 순수 값과 판정만. 설계: docs/superpowers/specs/2026-12-05-download-slides-design.md
 */

/** 장면 하나의 길이(초). 사람이 정한 값 — 자동 넘김(6초)보다 짧아 마지막 모습이 잠깐 선다 */
export const SCENE_SECONDS = 5;

/** `run` 처음부터 돌린다 · `start` 첫 모습에 선다 · `end` 마지막 모습에 선다 */
export type SceneClock = "run" | "start" | "end";

/**
 * 장면의 시계를 고른다. 동작 줄이기를 아직 모르면(`undefined`) 돌리지 않는다(원칙 V — 모르는 것을 기본값으로 채우지 않는다).
 */
export function sceneClock(active: boolean, reduceMotion: boolean | undefined): SceneClock {
  if (reduceMotion === true) return "end";
  return active && reduceMotion === false ? "run" : "start";
}
