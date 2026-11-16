import { describe, it, expect } from "vitest";
import { JetValidator } from "../../src";

describe("fast mode", () => {
  const fast = new JetValidator({ validateFormats: true, formatMode: "fast", strict: false });
  const f = (format: string, v: string) => fast.compile({ type: "string", format })(v);

  it.each([
    ["time", "12:00:00+13:00"], ["time", "12:00:00-14:00"],
    ["time", "23:59:60Z"], ["time", "12:00:00.1234567890Z"],
    ["date-time", "2026-01-01T12:00:00+14:00"],
    ["iso-time", "12:00:00Z"], ["iso-time", "23:59:60"],
    ["iso-date-time", "2026-01-01T12:00:00+01:00"],
    ["uri-reference", ""], ["uri-reference", "#fragment"], ["uri-reference", "?query=1"],
  ])("accepts valid %s %j", (format, v) => expect(f(format, v)).toBe(true));

  it.each([
    ["time", "25:00:00Z"], ["time", "12:60:00Z"], ["time", "12:00:00+24:00"],
    ["date-time", "2026-13-01T12:00:00Z"], ["iso-time", "24:00:00"],
    ["uri-reference", "a b"],
  ])("rejects clearly invalid %s %j", (format, v) => expect(f(format, v)).toBe(false));

  //f ast mode may be looser than full, but must never reject what full accepts.
  const full = new JetValidator({ validateFormats: true, formatMode: "full", strict: false });
  const valid: [string, string][] = [
    ["time", "12:00:00Z"], ["time", "12:00:00+13:00"], ["time", "00:59:60+01:00"],
    ["date-time", "1985-04-12T23:20:50.52Z"], ["date-time", "1996-12-19T16:39:57-08:00"],
    ["iso-time", "12:00:00+01:00"], ["iso-date-time", "2026-01-01T12:00:00Z"],
    ["uri", "http://example.com:8080/p?q=1#f"], ["uri-reference", "../x?y#z"],
    ["date", "2024-02-29"],
  ];
  it.each(valid)("fast accepts everything full accepts: %s %j", (format, v) => {
    expect(full.compile({ type: "string", format })(v)).toBe(true);
    expect(f(format, v)).toBe(true);
  });
});