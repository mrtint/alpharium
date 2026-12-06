/**
 * 153 — 날을 바꿀 때 「다시 쓰기」 바가 본문 위로 올라오지 않는다.
 *
 * 바는 **본문** 끝에 닿았을 때만 보인다(051, 보드 `2c` ④). 읽는 중의 빈 지면은 내용이 보이는 높이와 같아 끝 판정이
 * 참이 되는데, 그 값을 믿으면 새 날의 긴 본문이 그려진 뒤에도 다음 끝 판정이 올 때까지 바가 떠 있다
 * (2026-12-06 SM-G986N 개발 빌드: 12-03 → 12-04, 약 1초).
 *
 * ⚠️ RNTL 14의 `render`·`fireEvent`·`rerender`는 Promise다 — await한다.
 */

import { fireEvent, render, screen } from "@testing-library/react-native";

import {
  stripCellsFor,
  writePromptFor,
  type DiaryListItem,
  type WritePrompt,
} from "../../src/app/state";
import type { PaperState } from "../../src/app/written-day";
import type { DiaryEntry } from "../../src/diary/types";
import { DiaryListScreen, type DiaryListScreenProps } from "../../src/ui/DiaryListScreen";
import { reachPaperEnd, scrollPaper } from "./paper-end";

jest.setTimeout(30000);

const NOW = new Date("2026-09-28T16:15:00");
const DAY = "2026-09-27";
const OTHER = "2026-09-26";
const EMPTY = "2026-09-25";

const item = (day: string) => ({ day, readable: true, photos: { kind: "none" } }) as DiaryListItem;

const readable = (day: string): PaperState => ({
  kind: "readable",
  entry: {
    date: day,
    title: "비 온 뒤 산책",
    text: "첫 문단이다.\n\n둘째 문단이다.",
    character: "quiet",
    signalsUsed: {},
    createdAt: new Date(`${day}T14:00:00`),
  } as unknown as DiaryEntry,
  madeUp: false,
});

function props(day: string, paper: PaperState): DiaryListScreenProps {
  const items = [item(DAY), item(OTHER)];
  const write: WritePrompt = writePromptFor(items, NOW, day);
  return {
    items,
    write,
    cells: stripCellsFor(items, write.day, NOW),
    onWrite: jest.fn(),
    onSelectDay: jest.fn(),
    onPressDate: jest.fn(),
    paper,
  };
}

/** 내려가 있는 바는 접근성에서 빠져 기본 조회에 잡히지 않는다 */
const barShown = () => screen.queryByTestId("rewrite-bar") !== null;

/** 지면을 보이는 800으로 재고 내용 높이를 알린다 */
async function measure(content: number) {
  const paper = screen.getByTestId("written-paper", { includeHiddenElements: true });
  await fireEvent(paper, "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } },
  });
  await fireEvent(paper, "contentSizeChange", 400, content);
}

describe("153 — 읽는 중의 빈 지면은 끝 판정을 하지 않는다", () => {
  it("다른 쓴 날로 바꿔 읽는 동안(내용 = 보이는 높이) 바는 내려가 있다", async () => {
    const { rerender } = await render(<DiaryListScreen {...props(OTHER, readable(OTHER))} />);
    await reachPaperEnd();
    expect(barShown()).toBe(true);

    await rerender(<DiaryListScreen {...props(DAY, { kind: "loading" })} />);
    await measure(800);

    expect(barShown()).toBe(false);
  });

  it("읽기가 끝난 긴 본문의 맨 위에서는 새 지면이 재기 전에도 바가 없다", async () => {
    const { rerender } = await render(<DiaryListScreen {...props(DAY, { kind: "loading" })} />);
    await measure(800);

    await rerender(<DiaryListScreen {...props(DAY, readable(DAY))} />);
    expect(barShown()).toBe(false);

    await measure(2000);
    expect(barShown()).toBe(false);
  });

  it("읽기가 끝난 짧은 본문은 내용 높이가 빈 지면과 같아도 바가 올라온다", async () => {
    const { rerender } = await render(<DiaryListScreen {...props(DAY, { kind: "loading" })} />);
    await measure(800);
    const loading = screen.getByTestId("written-paper");

    await rerender(<DiaryListScreen {...props(DAY, readable(DAY))} />);
    // 네이티브는 높이가 그대로면 내용 크기를 다시 알리지 않는다 — 읽은 지면은 새로 마운트돼 처음부터 재야 한다
    expect(screen.getByTestId("written-paper")).not.toBe(loading);

    await measure(800);
    expect(barShown()).toBe(true);
  });
});

describe("153 — 떠난 날의 끝 판정을 남기지 않는다", () => {
  it("끝까지 읽은 날에서 안 쓴 날에 들렀다 돌아오면 새 지면이 잴 때까지 바가 없다", async () => {
    const { rerender } = await render(<DiaryListScreen {...props(DAY, readable(DAY))} />);
    await scrollPaper(1200);
    expect(barShown()).toBe(true);

    await rerender(<DiaryListScreen {...props(EMPTY, { kind: "unwritten" })} />);
    await rerender(<DiaryListScreen {...props(DAY, readable(DAY))} />);

    expect(barShown()).toBe(false);
  });

  it("끝까지 읽은 날에서 다른 쓴 날의 읽기가 끝나기 전에 돌아와도 바가 없다", async () => {
    const { rerender } = await render(<DiaryListScreen {...props(DAY, readable(DAY))} />);
    await scrollPaper(1200);

    await rerender(<DiaryListScreen {...props(OTHER, { kind: "loading" })} />);
    await rerender(<DiaryListScreen {...props(DAY, readable(DAY))} />);

    expect(barShown()).toBe(false);
  });
});
