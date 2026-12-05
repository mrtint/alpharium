/**
 * 150 — 랜딩 페이지(`site/index.html`)의 계약 (specs/150-landing-page/contracts/landing-page.md LD1~LD11).
 *
 * 외부 자원·스크립트·인라인 스타일(site-pages·site-hardcode), 토큰 사용(site-hardcode), 글꼴 상한(fonts-budget)은
 * 기존 테스트가 본다. 폭에서 깨지지 않는지는 사람이 본다(quickstart).
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { readText, ROOT, stripHtmlComments } from "./helpers";

const SITE = join(ROOT, "site");
const IMG = join(SITE, "assets", "img");
const SCREENS = ["written", "home", "writing", "map"] as const;
const IMAGE_BUDGET_BYTES = 1_000_000;

const html = stripHtmlComments(readText(join(SITE, "index.html")));
/** 태그를 걷은 화면 글 — 속성 값(alt 등)은 들어가지 않는다 */
const visible = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => {
  const attr = (name: string): string | null =>
    new RegExp(`\\b${name}="([^"]*)"`).exec(m[0])?.[1] ?? null;
  return {
    src: attr("src") ?? "",
    alt: attr("alt"),
    width: Number(attr("width")),
    height: Number(attr("height")),
    loading: attr("loading"),
  };
});

const screenImg = (name: string) => imgs.find((i) => i.src === `assets/img/${name}.png`);

/** PNG IHDR의 가로·세로 */
function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

const steps = [...html.matchAll(/<section class="step">([\s\S]*?)<\/section>/g)].map((m) => m[1]);

describe("150 — 랜딩 페이지", () => {
  it("LD1 — 제목, 번호 셋 단계, 요약, 알아 두세요, 링크, 촬영 조건이 순서대로 있다", () => {
    // 번호는 제목 안에 있다 — 제목 목록으로 읽어도 순서가 남는다
    expect(steps.map((s) => /<h2><span class="num">(\d)<\/span>/.exec(s)?.[1])).toEqual([
      "1",
      "2",
      "3",
    ]);
    const marks = [
      "<h1>휴대폰이 쓰는 나의 하루</h1>",
      '<section class="step">',
      "<h2>휴대폰 안에서 써요</h2>",
      "<h2>알아 두세요</h2>",
      '<ul class="links">',
      "표본 사진",
    ];
    const at = marks.map((m) => html.indexOf(m));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("LD2 — 화자가 휴대폰이고, 틀릴 수 있고, 아직 출시 전이라고 말한다", () => {
    for (const s of ["사람이 쓰는 일기가 아닙니다", "틀리거나 엉뚱한", "아직 정식 출시 전"])
      expect(visible).toContain(s);
  });

  it("LD3 — 자동 쓰기·지도는 조건을 달고, 갔다·머물렀다와 시간 수치를 쓰지 않는다", () => {
    expect(visible).toContain("자동으로 쓰기를 켜 두면");
    expect(steps[2]).toContain("위치 정보가 있으면");
    // 지도 배경은 앱에 든 한국 지도 안에서만 그려진다(126)
    expect(steps[2]).toContain("지도 배경은 한국 안에서만");
    // iPhone은 저장한 사진을 가르지 못한다(129) — 「카메라로 찍은」이라고 단정하지 않는다
    expect(visible).toContain("그날 찍은 사진");
    expect(visible).not.toContain("카메라로 찍은");
    // 장수·장소 수는 안 쓴 날의 재료 지면에만 나온다(053)
    expect(steps[0]).toContain("아직 일기를 안 쓴 날에는");
    // 한국 안이어도 아주 넓게 오간 날은 지도 배경이 없다(src/app/day-map.ts)
    expect(steps[2]).toContain("아주 멀리 오간 날은 점과 선만");
    // 대체 글도 방문자에게 읽히는 문장이다
    const read = `${visible} ${imgs.map((i) => i.alt ?? "").join(" ")}`;
    expect(read).not.toMatch(/갔|머물|머문/);
    expect(read).not.toMatch(/\d+\s*(초|분|시간)/);
  });

  it("LD11 — 검색·공유에 쓰는 설명 한 줄이 있다", () => {
    expect(html).toMatch(/<meta name="description" content="[^"]*휴대폰이 화자가 되어[^"]*">/);
  });

  it("LD4 — 요약 상자는 방침으로 잇고 백업을 말하며, 받는 용량이 지원 페이지와 같다", () => {
    const summary = /<section class="summary">([\s\S]*?)<\/section>/.exec(html)?.[1] ?? "";
    expect(summary).toContain('href="privacy/"');
    expect(summary).toContain("백업");
    expect(summary).toContain("위치");
    const size = /약 [\d.]+GB/.exec(visible)?.[0];
    expect(size).toBe("약 1.7GB");
    expect(readText(join(SITE, "support", "index.html"))).toContain("약 1.7GB");
  });

  it("LD5 — 링크 목록은 방침·도움말·라이선스 셋이다", () => {
    const links = /<ul class="links">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? "";
    expect([...links.matchAll(/href="([^"]*)"/g)].map((m) => m[1])).toEqual([
      "privacy/",
      "support/",
      "licenses/",
    ]);
  });

  it("LD6 — 스토어·시험 배포 가입 링크가 없다", () => {
    expect(html).not.toMatch(/play\.google\.com|apps\.apple\.com|testflight\.apple\.com/);
  });

  it("LD7 — 화면 넷이 상대 경로로 있고 파일이 있다", () => {
    for (const name of SCREENS) {
      expect({ name, found: screenImg(name) !== undefined }).toEqual({ name, found: true });
      expect(existsSync(join(IMG, `${name}.png`))).toBe(true);
    }
  });

  it("LD8 — 모든 이미지에 alt·크기가 있고 비율이 파일과 같으며, 첫 화면 아래는 늦게 불러온다", () => {
    expect(imgs).toHaveLength(SCREENS.length + 1);
    for (const i of imgs) {
      const { w, h } = pngSize(join(SITE, i.src));
      expect(i.alt).not.toBeNull();
      expect(i.width).toBeGreaterThan(0);
      expect({ src: i.src, ratioOk: Math.abs(i.height - (i.width * h) / w) < 1 }).toEqual({
        src: i.src,
        ratioOk: true,
      });
    }
    for (const name of SCREENS) expect(screenImg(name)?.alt).not.toBe("");
    expect(screenImg("written")?.loading).toBeNull();
    for (const name of ["home", "writing", "map"]) expect(screenImg(name)?.loading).toBe("lazy");
  });

  it(`LD9 — 화면 넷의 합이 ${IMAGE_BUDGET_BYTES}바이트 이하이고 아이콘은 스토어 아이콘 그대로다`, () => {
    const total = SCREENS.reduce((n, s) => n + statSync(join(IMG, `${s}.png`)).size, 0);
    expect(total).toBeLessThanOrEqual(IMAGE_BUDGET_BYTES);
    const icon = readFileSync(join(IMG, "icon.png"));
    expect(icon.equals(readFileSync(join(ROOT, "store", "ko", "store-icon-512.png")))).toBe(true);
  });

  it("LD10 — 촬영 조건과 지도 데이터 출처를 밝힌다", () => {
    for (const s of ["표본 사진", "실제로", "© OpenStreetMap contributors"])
      expect(visible).toContain(s);
  });
});
