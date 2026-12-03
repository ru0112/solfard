import { describe, expect, it } from "vitest";
import {
  formatPlaybackTime,
  parseStartTime,
  validateSectionPosition,
} from "./sections";

describe("parseStartTime", () => {
  it("parses seconds and mm:ss values", () => {
    expect(parseStartTime("90")).toBe(90);
    expect(parseStartTime(" 1:30 ")).toBe(90);
    expect(parseStartTime("2:03.5")).toBe(123.5);
  });

  it("rejects negative, malformed, and non-finite values", () => {
    expect(parseStartTime("-1")).toBeNull();
    expect(parseStartTime("1:60")).toBeNull();
    expect(parseStartTime("Infinity")).toBeNull();
    expect(parseStartTime("abc")).toBeNull();
  });
});

describe("validateSectionPosition", () => {
  it("accepts positions on the duration and page boundaries", () => {
    expect(validateSectionPosition(120, 4, 120, 4)).toBeNull();
  });

  it("rejects invalid time and page values without throwing", () => {
    expect(validateSectionPosition(-1, 1, 120, 4)).toBe("invalid-time");
    expect(validateSectionPosition(Number.NaN, 1, 120, 4)).toBe("invalid-time");
    expect(validateSectionPosition(0, 0, 120, 4)).toBe("invalid-page");
    expect(validateSectionPosition(0, 1.5, 120, 4)).toBe("invalid-page");
  });

  it("rejects unavailable metadata and positions beyond media bounds", () => {
    expect(validateSectionPosition(0, 1, null, 4)).toBe("metadata-unavailable");
    expect(validateSectionPosition(121, 1, 120, 4)).toBe("time-out-of-range");
    expect(validateSectionPosition(0, 5, 120, 4)).toBe("page-out-of-range");
  });
});

describe("formatPlaybackTime", () => {
  it("formats playback time safely", () => {
    expect(formatPlaybackTime(65.9)).toBe("1:05");
    expect(formatPlaybackTime(Number.NaN)).toBe("0:00");
  });
});
