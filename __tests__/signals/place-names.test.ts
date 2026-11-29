/**
 * 121 — 이름 고르기 순서 (contracts/place-index.md 「이름 고르기」 PN1·PN2·PN4, R10).
 */
import { packPlaces, type PackPlace } from "../../scripts/places/pack";
import { parsePlaceIndex } from "../../src/signals/place-index";
import { choosePlaceName, placeNamer } from "../../src/signals/place-names";

/** 기준점 근처에 장소를 놓는다. dLat·dLon은 미터 */
const BASE = { latitude: 37.5, longitude: 127.0 };
const M_LAT = 1 / 111_000;
const M_LON = 1 / 88_000;
function at(dLatM: number, dLonM: number): { lat: number; lon: number } {
  return { lat: BASE.latitude + dLatM * M_LAT, lon: BASE.longitude + dLonM * M_LON };
}
function box(halfM: number, cLatM = 0, cLonM = 0): [number, number][] {
  const a = at(cLatM - halfM, cLonM - halfM);
  const b = at(cLatM + halfM, cLonM + halfM);
  return [
    [a.lat, a.lon],
    [a.lat, b.lon],
    [b.lat, b.lon],
    [b.lat, a.lon],
    [a.lat, a.lon],
  ];
}
function indexOf(places: PackPlace[]) {
  return parsePlaceIndex(packPlaces(places));
}
const name = (places: PackPlace[]) => choosePlaceName(indexOf(places), BASE);

describe("choosePlaceName", () => {
  it("품는 명소·공원 가운데 가장 큰 것을 고른다(경복궁 > 강녕전)", () => {
    expect(
      name([
        { ...at(0, 0), category: "landmark", name: "강녕전", ring: box(30) },
        { ...at(0, 0), category: "landmark", name: "경복궁", ring: box(400) },
        { ...at(20, 0), category: "station", name: "경복궁" },
      ]),
    ).toEqual({ kind: "known", label: "경복궁", category: "landmark" });
  });

  it("PN2 — 품는 건물이 가까운 역보다 먼저다(코엑스)", () => {
    expect(
      name([
        { ...at(0, 0), category: "building", name: "코엑스", ring: box(150) },
        { ...at(200, 0), category: "station", name: "한국도심공항터미널" },
      ]),
    ).toMatchObject({ kind: "known", label: "코엑스" });
  });

  it("품는 것이 없으면 250m 안의 가장 가까운 역 — 「역」을 붙인다", () => {
    expect(
      name([
        { ...at(240, 0), category: "station", name: "먼데" },
        { ...at(40, 0), category: "station", name: "강남" },
      ]),
    ).toEqual({ kind: "known", label: "강남역", category: "station" });
    expect(name([{ ...at(40, 0), category: "station", name: "서울역" }])).toMatchObject({
      label: "서울역",
    });
  });

  it("250m 밖의 역은 고르지 않고 지명으로 간다", () => {
    expect(
      name([
        { ...at(260, 0), category: "station", name: "멀리" },
        { ...at(1000, 0), category: "locality", name: "정자동" },
      ]),
    ).toMatchObject({ label: "정자동" });
  });

  // 140 — 좌표 하나로는 가까운 곳 가운데 어디였는지 알 수 없다. 품지 않으면 아무리 가까워도 고르지 않는다.
  it.each(["landmark", "park", "mall", "building", "institution", "residential"] as const)(
    "품지 않는 %s는 바로 앞이어도 고르지 않고 지명을 말한다",
    (category) => {
      expect(
        name([
          { ...at(10, 0), category, name: "코앞" },
          { ...at(1000, 0), category: "locality", name: "정자동" },
        ]),
      ).toEqual({ kind: "known", label: "정자동", category: "locality" });
    },
  );

  it("경계가 있어도 좌표를 품지 않으면 고르지 않는다", () => {
    expect(
      name([
        { ...at(100, 0), category: "park", name: "근린공원", ring: box(50, 100) },
        { ...at(60, 0), category: "building", name: "옆건물", ring: box(20, 60) },
        { ...at(1000, 0), category: "locality", name: "정자동" },
      ]),
    ).toMatchObject({ label: "정자동" });
  });

  it("가까운 곳만 있고 1.5km 안에 지명이 없으면 none", () => {
    expect(
      name([
        { ...at(10, 0), category: "institution", name: "교회" },
        { ...at(1600, 0), category: "locality", name: "먼동" },
      ]),
    ).toEqual({ kind: "none" });
  });

  it("1.5km 안의 지명", () => {
    expect(name([{ ...at(1400, 0), category: "locality", name: "양수리" }])).toMatchObject({
      label: "양수리",
      category: "locality",
    });
  });

  it("근처에 아무것도 없으면 none", () => {
    expect(name([{ ...at(5000, 0), category: "park", name: "먼공원" }])).toEqual({ kind: "none" });
  });

  // 140 — 지명 칸에는 가옥·기념비·주차장·교차로 같은 점도 섞여 있다. 동네 이름만 고른다.
  it.each([
    "김대중대통령 당선가옥",
    "기억의 기둥",
    "유림아파트 지하주차장",
    "유림아파트 경비실",
    "언양교차로",
    "화산입구삼거리",
    "대한빌라",
    "도동항",
  ])("동네 이름이 아닌 지명 「%s」은 건너뛴다", (label) => {
    expect(
      name([
        { ...at(10, 0), category: "locality", name: label },
        { ...at(1000, 0), category: "locality", name: "정자동" },
      ]),
    ).toMatchObject({ label: "정자동" });
    expect(name([{ ...at(10, 0), category: "locality", name: label }])).toEqual({ kind: "none" });
  });

  it.each(["정자동", "양수리", "풍남동3가", "대저1동", "양평읍", "서종면", "죽전마을"])(
    "동네 이름 「%s」은 고른다",
    (label) => {
      expect(name([{ ...at(500, 0), category: "locality", name: label }])).toMatchObject({ label });
    },
  );

  it.each(["institution", "residential"] as const)("품는 %s도 가까운 역보다 먼저다", (category) => {
    expect(
      name([
        { ...at(0, 0), category, name: "품는곳", ring: box(150) },
        { ...at(40, 0), category: "station", name: "가까운" },
      ]),
    ).toMatchObject({ label: "품는곳" });
  });

  it("품는 명소·공원·몰이 품는 건물보다 먼저다", () => {
    expect(
      name([
        { ...at(0, 0), category: "building", name: "큰건물", ring: box(400) },
        { ...at(0, 0), category: "park", name: "작은공원", ring: box(30) },
      ]),
    ).toMatchObject({ label: "작은공원" });
  });

  it("PN4 — 같은 입력은 같은 출력", () => {
    const index = indexOf([
      { ...at(40, 0), category: "station", name: "가" },
      { ...at(40, 0), category: "station", name: "나" },
    ]);
    expect(choosePlaceName(index, BASE)).toEqual(choosePlaceName(index, BASE));
  });
});

describe("placeNamer", () => {
  const bytes = packPlaces([{ ...at(40, 0), category: "station", name: "강남" }]);

  it("처음 한 번만 읽는다", () => {
    const load = jest.fn(() => bytes);
    const namer = placeNamer({ load });
    expect(namer.nameAll([BASE, BASE])).toEqual([
      { kind: "known", label: "강남역", category: "station" },
      { kind: "known", label: "강남역", category: "station" },
    ]);
    namer.nameAll([BASE]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("R10 — 읽기가 던지면 모두 unknown이고, 다음 호출에서 다시 읽는다", () => {
    let fail = true;
    const load = jest.fn(() => {
      if (fail) throw new Error("없음");
      return bytes;
    });
    const namer = placeNamer({ load });
    expect(namer.nameAll([BASE, BASE])).toEqual([{ kind: "unknown" }, { kind: "unknown" }]);
    fail = false;
    expect(namer.nameAll([BASE])[0]).toMatchObject({ kind: "known" });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("깨진 바이트도 unknown으로 접는다", () => {
    const namer = placeNamer({ load: () => new Uint8Array(4) });
    expect(namer.nameAll([BASE])).toEqual([{ kind: "unknown" }]);
  });

  it("빈 목록이면 읽지 않는다", () => {
    const load = jest.fn(() => bytes);
    expect(placeNamer({ load }).nameAll([])).toEqual([]);
    expect(load).not.toHaveBeenCalled();
  });
});
