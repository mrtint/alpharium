/**
 * 다운로드 슬라이드 4장의 그림(휴대폰 목업·AI 원·빛 번짐)을 `assets/onboarding/ai-*.png`로 만든다.
 * 설계: docs/superpowers/specs/2026-12-05-download-slides-design.md
 *
 *   node --no-warnings=MODULE_TYPELESS_PACKAGE_JSON scripts/design/build-slide-art.mts
 *
 * **이 그림의 색은 여기에만 있다** — 앱 화면의 「색은 토큰으로만」의 예외이며(design/DESIGN.md), 앱 코드에는 16진수가 없다.
 * 앱은 만든 PNG를 움직이기만 한다(그라데이션·번짐을 그리는 네이티브 모듈을 들이지 않는다). PNG를 손으로 고치지 않는다.
 *
 * 장면 좌표(320×462)의 3배 크기로 그린다. 큰 변환 배율에서 resvg가 멈추는 일이 있어(102) 좌표에 직접 3을 곱한다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { Resvg } from "@resvg/resvg-js";

const K = 3;
const OUT = join(process.cwd(), "assets", "onboarding");

/** AI 원을 도는 색 — 파랑·보라·분홍·주홍·노랑·청록 */
const HUES = ["#4f7cff", "#8a5cff", "#e054c8", "#ff6a6a", "#ffb648", "#48d6c8"];

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: Rgb): string =>
  "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
/** 무채색 판 — 밝기만 남기고 살짝 어둡게 */
const gray = (c: Rgb): Rgb => {
  const y = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) * 0.93;
  return [y, y, y];
};

/** 원둘레를 따라 색이 이어지는 원뿔 모양 칠 — 잘게 나눈 부채꼴로 그린다 */
function wheel(cx: number, cy: number, r: number, tone: (c: Rgb) => Rgb): string {
  const steps = 180;
  let out = "";
  for (let i = 0; i < steps; i += 1) {
    const p = (i / steps) * HUES.length;
    const a = rgb(HUES[Math.floor(p) % HUES.length]!);
    const b = rgb(HUES[(Math.floor(p) + 1) % HUES.length]!);
    const f = p - Math.floor(p);
    const color = hex(tone([0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * f) as Rgb));
    const from = (i / steps) * 2 * Math.PI;
    const to = ((i + 1.6) / steps) * 2 * Math.PI;
    const point = (angle: number) => `${cx + r * Math.cos(angle)} ${cy + r * Math.sin(angle)}`;
    out += `<path d="M${cx} ${cy}L${point(from)}A${r} ${r} 0 0 1 ${point(to)}Z" fill="${color}"/>`;
  }
  return out;
}

function write(name: string, width: number, height: number, body: string, k: number = K): void {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * k}" height="${height * k}">${body}</svg>`;
  writeFileSync(join(OUT, name), new Resvg(svg).render().asPng());
}

const same = (c: Rgb): Rgb => c;

/** AI 원 — 88×88. 색 원은 부드럽게 번진 원뿔 칠을 원으로 오려 낸다 */
function orb(name: string, tone: (c: Rgb) => Rgb): void {
  const c = 44 * K;
  write(
    name,
    88,
    88,
    `<defs><clipPath id="o"><circle cx="${c}" cy="${c}" r="${c}"/></clipPath>
     <filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${7 * K}"/></filter></defs>
     <g clip-path="url(#o)"><g filter="url(#b)">${wheel(c, c, 62 * K, tone)}</g></g>`,
  );
}

/** 빛 번짐 — 264×264 가운데의 반지름 72 원을 크게 흐린다. 흐린 그림이라 1배로 그려 앱이 늘린다(파일 크기) */
function halo(name: string, tone: (c: Rgb) => Rgb): void {
  const c = 132;
  write(
    name,
    264,
    264,
    `<defs><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter></defs>
     <g filter="url(#b)" opacity="0.75">${wheel(c, c, 72, tone)}</g>`,
    1,
  );
}

function shine(): void {
  const c = 44 * K;
  write(
    "ai-orb-shine.png",
    88,
    88,
    `<defs><radialGradient id="s" cx="0.32" cy="0.28" r="0.56"><stop offset="0" stop-color="#ffffff" stop-opacity="0.78"/>
     <stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
     <circle cx="${c}" cy="${c}" r="${c}" fill="url(#s)"/>`,
  );
}

/** 정면 휴대폰 — 장면 전체(320×462) 좌표. 화면은 흰색이고 그 위의 움직임은 앱이 얹는다 */
function phone(): void {
  const rect = (x: number, y: number, w: number, h: number, r: number, fill: string) =>
    `<rect x="${x * K}" y="${y * K}" width="${w * K}" height="${h * K}" rx="${r * K}" fill="${fill}"/>`;
  const buttons = [
    [51, 88, 22],
    [51, 128, 42],
    [51, 180, 42],
    [266, 142, 66],
  ]
    .map(([x, y, h]) => rect(x!, y!, 3, h!, 1.5, "#5f4a5f"))
    .join("");
  write(
    "ai-phone.png",
    320,
    462,
    `<defs><radialGradient id="f"><stop offset="0" stop-color="#000000" stop-opacity="0.36"/>
     <stop offset="1" stop-color="#000000" stop-opacity="0"/></radialGradient></defs>
     <ellipse cx="${160 * K}" cy="${452 * K}" rx="${116 * K}" ry="${6 * K}" fill="url(#f)"/>
     ${buttons}
     ${rect(54, 8, 212, 434, 38, "#5f4a5f")}
     ${rect(56, 10, 208, 430, 36, "#a893a8")}
     ${rect(58, 12, 204, 426, 34, "#5f4a5f")}
     ${rect(60, 14, 200, 422, 33, "#1e1e1c")}
     ${rect(64, 18, 192, 414, 29, "#ffffff")}
     ${rect(132, 25, 56, 16, 8, "#1e1e1c")}
     <circle cx="${178 * K}" cy="${33 * K}" r="${4 * K}" fill="#14305a"/>`,
  );
}

mkdirSync(OUT, { recursive: true });
phone();
orb("ai-orb-color.png", same);
orb("ai-orb-gray.png", gray);
halo("ai-halo-color.png", same);
halo("ai-halo-gray.png", gray);
shine();
console.log("assets/onboarding/ai-*.png 를 만들었다");
