import { describe, expect, it } from "vitest";
import {
  SHEET_CLOSE_RATIO,
  SHEET_FLICK_SPEED,
  SHEET_FLICK_WINDOW_MS,
  releaseSpeed,
  sheetOffset,
  shouldCloseSheet,
} from "./sheet";

describe("sheetOffset", () => {
  it("下へ引いた分だけ下げる", () => {
    expect(sheetOffset(100, 160)).toBe(60);
  });

  it("上へは動かさない", () => {
    expect(sheetOffset(100, 40)).toBe(0);
  });
});

describe("shouldCloseSheet", () => {
  const height = 400;
  const edge = height * SHEET_CLOSE_RATIO;

  it("高さの決まった割合より下まで引いたら閉じる", () => {
    expect(shouldCloseSheet({ offset: edge + 1, height, speed: 0 })).toBe(true);
    expect(shouldCloseSheet({ offset: edge, height, speed: 0 })).toBe(false);
  });

  it("速く払ったら、引いた距離が短くても閉じる", () => {
    expect(shouldCloseSheet({ offset: 10, height, speed: SHEET_FLICK_SPEED + 0.1 })).toBe(true);
    expect(shouldCloseSheet({ offset: 10, height, speed: SHEET_FLICK_SPEED })).toBe(false);
  });

  it("下げていなければ、速さがあっても閉じない", () => {
    expect(shouldCloseSheet({ offset: 0, height, speed: 2 })).toBe(false);
  });
});

describe("releaseSpeed", () => {
  it("動いてすぐ離したら、最後の速さのまま", () => {
    expect(
      releaseSpeed({
        lastSpeed: 1.2,
        lastMoveTime: 1000,
        releaseTime: 1000 + SHEET_FLICK_WINDOW_MS,
      }),
    ).toBe(1.2);
  });

  it("止めてから離したら、速さは 0", () => {
    expect(
      releaseSpeed({
        lastSpeed: 1.2,
        lastMoveTime: 1000,
        releaseTime: 1000 + SHEET_FLICK_WINDOW_MS + 1,
      }),
    ).toBe(0);
  });
});
