/**
 * 121 — 자리의 좌표에서 그 자리를 대표하는 장소 이름을 고른다.
 *
 * 계약: specs/121-richer-day-places/contracts/place-index.md 「이름 고르기」·「포트」
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * **기기 안에서만 찾는다** — 앱에 함께 들어간 OpenStreetMap 한국 데이터를 읽는다. 좌표를 어디에도 보내지 않는다
 * (spec FR-009, 017의 OS 역지오코딩을 대체했다).
 *
 * 이름의 수준은 역·광장·궁·공원·큰 건물·단지·동네다. 가게·음식점은 데이터에 아예 없다(소유자 결정 2026-11-21).
 *
 * **가까이 있다는 이유만으로 장소를 고르지 않는다**(140, 소유자 결정 2026-11-29). 좌표 하나로는 같은 자리의
 * 공원·식당·종교 시설 가운데 어디였는지 알 수 없어, 좌표를 품는 경계가 아니면 역이나 지명까지만 말한다.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { Coordinate } from "./places";
import { E5, parsePlaceIndex, type PlaceCategory, type PlaceIndex } from "./place-index";

export type PlaceName =
  | { kind: "known"; label: string; category: PlaceCategory }
  /** 근처에 이름 붙은 곳이 없다(한국 밖 포함) */
  | { kind: "none" }
  /** 장소 데이터를 읽지 못했다 */
  | { kind: "unknown" };

/*
 * ─────────────────────────────────────────────────────────────────────────────
 * **아래 거리들은 사람이 정한 값이며 실측이 아니다**(헌법 원칙 V, PN1).
 *
 * 근거는 스파이크(2026-11-21)의 시험 20곳에서 사람이 수긍한 이름이 나온 거리다. 역은 출구가 흩어져 있어 넓게,
 * 지명은 시골에서 마지막으로 기댈 곳이라 더 넓게 잡았다. 거리 판단은 이 파일에만 있다.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const STATION_RADIUS_METERS = 250;
export const LOCALITY_RADIUS_METERS = 1500;

const CONTAINER_TOP = new Set<PlaceCategory>(["landmark", "park", "mall"]);
const CONTAINER_NEXT = new Set<PlaceCategory>(["building", "institution", "residential"]);

/*
 * 데이터의 지명 칸(OSM `place=locality` 등)에는 가옥·기념비·주차장·교차로·빌라 같은 점도 섞여 있다. 동·리·가·읍·면·
 * 마을로 끝나는 이름만 동네로 본다(140). `삼거리`·`사거리`는 「리」로 끝나지만 동네가 아니다. 사람이 정한 규칙이다.
 */
const NEIGHBORHOOD_NAME = /(동|리|[0-9]가|읍|면|마을)$/;
const ROAD_NAME = /거리$/;

function isNeighborhoodName(name: string): boolean {
  return NEIGHBORHOOD_NAME.test(name) && !ROAD_NAME.test(name);
}

const EARTH_RADIUS_METERS = 6_371_000;

function distanceMeters(latA: number, lonA: number, latB: number, lonB: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(r(latB - latA) / 2) ** 2 +
    Math.cos(r(latA)) * Math.cos(r(latB)) * Math.sin(r(lonB - lonA) / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

function known(index: PlaceIndex, i: number): PlaceName {
  const category = index.categoryOf(i);
  let label = index.nameOf(i);
  if (category === "station" && !label.endsWith("역")) label = `${label}역`;
  return { kind: "known", label, category };
}

/**
 * 좌표 하나의 이름을 고른다. 먼저 맞는 순위가 이긴다(contracts 표).
 *
 * 1 품는 명소·공원·몰(가장 큰 것) → 2 품는 건물·기관·주거(가장 큰 것) → 3 250m 안 역 → 4 1.5km 안 동네 이름
 * → none. 같은 순위에서 크기·거리가 같으면 데이터 순서가 앞선 것(결정적, PN4).
 */
export function choosePlaceName(index: PlaceIndex, coordinate: Coordinate): PlaceName {
  const la = Math.round(coordinate.latitude * E5);
  const lo = Math.round(coordinate.longitude * E5);
  // 0.01도 칸 — 둘레 1칸이면 약 0.9km 이상을 늘 덮는다. 지명(1.5km)만 2칸.
  const near = index.candidates(la, lo, 1);
  const wide = index.candidates(la, lo, 2);

  const biggestContaining = (cats: Set<PlaceCategory>): number => {
    let best = -1;
    let bestArea = -1;
    for (const i of near) {
      if (!cats.has(index.categoryOf(i)) || !index.contains(i, la, lo)) continue;
      const area = index.boxArea(i);
      if (area > bestArea || (area === bestArea && i < best)) {
        best = i;
        bestArea = area;
      }
    }
    return best;
  };

  const nearest = (
    pool: number[],
    category: PlaceCategory,
    radius: number,
    accepts: (name: string) => boolean = () => true,
  ): number => {
    let best = -1;
    let bestD = Infinity;
    for (const i of pool) {
      if (index.categoryOf(i) !== category || !accepts(index.nameOf(i))) continue;
      const d = distanceMeters(
        coordinate.latitude,
        coordinate.longitude,
        index.latE5[i] / E5,
        index.lonE5[i] / E5,
      );
      if (d <= radius && (d < bestD || (d === bestD && i < best))) {
        best = i;
        bestD = d;
      }
    }
    return best;
  };

  const steps: (() => number)[] = [
    () => biggestContaining(CONTAINER_TOP),
    () => biggestContaining(CONTAINER_NEXT),
    () => nearest(near, "station", STATION_RADIUS_METERS),
    () => nearest(wide, "locality", LOCALITY_RADIUS_METERS, isNeighborhoodName),
  ];
  for (const step of steps) {
    const i = step();
    if (i >= 0) return known(index, i);
  }
  return { kind: "none" };
}

/** 장소 데이터 바이트를 주는 통로. 실패는 던진다 */
export interface PlaceIndexPort {
  load(): Uint8Array;
}

export type PlaceNamer = {
  /** 좌표마다 이름. 데이터를 읽지 못하면 모두 `unknown` */
  nameAll(coordinates: readonly Coordinate[]): PlaceName[];
};

/**
 * 처음 이름을 찾을 때 데이터를 한 번 읽어 색인을 만들고 기억한다.
 *
 * **읽기·해석이 던지면 기억하지 않는다**(R10) — 이번 호출의 이름은 모두 `unknown`이고 다음 일기에서 다시 읽는다.
 * 일기 쓰기는 이름 없이 계속된다(FR-015).
 */
export function placeNamer(port: PlaceIndexPort): PlaceNamer {
  let index: PlaceIndex | null = null;
  return {
    nameAll(coordinates) {
      if (coordinates.length === 0) return [];
      if (index === null) {
        try {
          index = parsePlaceIndex(port.load());
        } catch {
          return coordinates.map(() => ({ kind: "unknown" }) as const);
        }
      }
      const ready = index;
      return coordinates.map((c) => {
        try {
          return choosePlaceName(ready, c);
        } catch {
          return { kind: "unknown" } as const;
        }
      });
    },
  };
}
