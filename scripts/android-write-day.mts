/**
 * 안드로이드 실기기에서 홈의 「일기 쓰기」를 한 날에 대해 끝까지 누른다 (`npm run device:write-day -- 2026-11-30`).
 *
 * **좌표와 고정 대기로 누르지 않는다.** 2026-12-02 실측: 「일기 쓰기」를 누르고 1.5초 뒤에 뜬 화면 덤프에는
 * 쓰기 전 확인 창(`material-confirm`, 053 — 재료가 없거나 일부만 있는 날)이 아직 없었고, 다시 뜨자
 * `material-confirm-yes`가 있었다. 좌표 두 번 누르기는 창이 뜨는 날과 안 뜨는 날을 가르지 못해 창을 건너뛰거나
 * 엉뚱한 곳을 눌렀다. 그래서 testID(`resource-id`)로 찾고, 창이 뜰 때까지 기다렸다 누르고, 「쓰는 중」이 보여야
 * 시작으로 친다. 무엇이 안 되면 덤프를 남기고 실패한다 — 다음 단계로 넘어가지 않는다.
 *
 * 쓰기 단추 뒤에 뜨는 창은 둘이다 — 재료 확인(`material-confirm`, 「확인」)과 덮어쓰기(`overwrite-dialog`, 일기가
 * 있거나 읽을 수 없는 날). 덮어쓰기는 일기를 지우므로 `--overwrite`일 때만 누르고 아니면 멈춘다. 그 밖의 창(자동 쓰기
 * 설정 등)이 덮고 있으면 1단계에서 멈춘다.
 *
 * 옵션: `--wait` 일기 파일이 생길 때까지 기다린다(최대 15분). `--overwrite` 덮어쓰기 창에서 「다시 쓰기」를 누른다.
 * `--adb <경로>`.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const PKG = "com.a810labs.pocketlog";
const args = process.argv.slice(2);
const day = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const waitForFile = args.includes("--wait");
const overwrite = args.includes("--overwrite");
const adbIdx = args.indexOf("--adb");
const ADB =
  adbIdx >= 0 ? args[adbIdx + 1] : join(homedir(), "Library/Android/sdk/platform-tools/adb");

if (day === undefined) {
  console.error("사용법: npm run device:write-day -- YYYY-MM-DD [--wait]");
  process.exit(2);
}

const adb = (...a: string[]): string => execFileSync(ADB, a, { encoding: "utf8" });
const pause = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

type Node = { id: string; text: string; cx: number; cy: number };

function dump(): { xml: string; nodes: Node[] } {
  adb("shell", "uiautomator", "dump", "/sdcard/pocketlog-ui.xml");
  const xml = adb("shell", "cat", "/sdcard/pocketlog-ui.xml");
  const nodes: Node[] = [];
  for (const m of xml.matchAll(/<node [^>]*>/g)) {
    const tag = m[0];
    const id = /resource-id="([^"]*)"/.exec(tag)?.[1] ?? "";
    const text = /text="([^"]*)"/.exec(tag)?.[1] ?? "";
    const b = /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(tag);
    if (!b) continue;
    const [x1, y1, x2, y2] = b.slice(1).map(Number);
    nodes.push({ id, text, cx: Math.round((x1 + x2) / 2), cy: Math.round((y1 + y2) / 2) });
  }
  return { xml, nodes };
}

function fail(why: string, xml: string): never {
  const path = join(tmpdir(), `pocketlog-write-day-${Date.now()}.xml`);
  writeFileSync(path, xml);
  console.error(`실패: ${why}\n덤프: ${path}`);
  process.exit(1);
}

/** 조건이 맞는 화면이 올 때까지 다시 뜬다(최대 `ms`). */
function until(
  ms: number,
  ok: (n: Node[]) => boolean,
): { xml: string; nodes: Node[]; hit: boolean } {
  const end = Date.now() + ms;
  for (;;) {
    const d = dump();
    if (ok(d.nodes)) return { ...d, hit: true };
    if (Date.now() > end) return { ...d, hit: false };
    pause(500);
  }
}

const byId = (n: Node[], id: string) => n.find((x) => x.id === id);
const tap = (n: Node) => adb("shell", "input", "tap", String(n.cx), String(n.cy));
const writing = (n: Node[]) => byId(n, "home-day-state")?.text === "쓰는 중";
const diaryExists = () => {
  try {
    execFileSync(ADB, ["shell", "run-as", PKG, "ls", `files/diary/${day}.json`], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
};

// 1. 홈이고 덮인 창이 없어야 한다.
const DIALOGS = [
  "material-confirm",
  "overwrite-dialog",
  "auto-write-setup-confirm",
  "first-diary-confirm",
];
const covered = (n: Node[]) => DIALOGS.some((id) => n.some((x) => x.id.startsWith(id)));
let d = until(5000, (n) => byId(n, "diary-home-root") !== undefined && !covered(n));
if (!d.hit) fail("홈이 아니거나 확인 창이 이미 떠 있다", d.xml);
if (writing(d.nodes)) fail("이미 다른 날을 쓰는 중이다", d.xml);
if (diaryExists() && !overwrite) {
  console.log(`${day}: 이미 일기가 있다 — 누르지 않는다`);
  process.exit(0);
}

// 2. 날 칸을 누르고 그 날이 골라졌는지(쓰기 단추가 보이는지) 본다.
const cell = byId(d.nodes, `day-${day}`);
if (!cell) fail(`날 스트립에 day-${day}가 보이지 않는다`, d.xml);
tap(cell);
d = until(5000, (n) => byId(n, "write-button") !== undefined);
if (!d.hit) fail("날을 고른 뒤 쓰기 단추가 없다", d.xml);
tap(byId(d.nodes, "write-button")!);

// 3. 확인 창이 뜨면 「확인」, 아니면 곧바로 「쓰는 중」. 둘 다 아니면 실패.
const PROMPTS = ["material-confirm-yes", "overwrite-confirm"];
d = until(8000, (n) => PROMPTS.some((id) => byId(n, id)) || writing(n));
if (!d.hit) fail("쓰기를 누른 뒤 확인 창도 「쓰는 중」도 없다", d.xml);
const over = byId(d.nodes, "overwrite-confirm");
if (over) {
  if (!overwrite)
    fail("덮어쓰기 창이 떴다 — 일기를 지우는 창이라 `--overwrite` 없이는 누르지 않는다", d.xml);
  console.log(`${day}: 덮어쓰기 창 — 「다시 쓰기」를 누른다`);
  tap(over);
  d = until(8000, (n) => byId(n, "material-confirm-yes") !== undefined || writing(n));
  if (!d.hit) fail("「다시 쓰기」를 누른 뒤 확인 창도 「쓰는 중」도 없다", d.xml);
}
const yes = byId(d.nodes, "material-confirm-yes");
if (yes) {
  console.log(`${day}: 확인 창 — 「확인」을 누른다`);
  tap(yes);
  d = until(8000, writing);
  if (!d.hit) fail("「확인」을 누른 뒤 「쓰는 중」이 아니다", d.xml);
}
console.log(`${day}: 쓰기 시작`);

// 4. 끝까지 기다린다.
if (waitForFile) {
  const end = Date.now() + 15 * 60_000;
  // 덮어쓰기면 옛 파일이 이미 있으니 「쓰는 중」이 끝난 것도 본다.
  while (!diaryExists() || writing(dump().nodes)) {
    if (Date.now() > end) fail("15분 안에 일기 파일이 생기지 않았다", dump().xml);
    pause(4000);
  }
  console.log(`${day}: 저장됨`);
}
