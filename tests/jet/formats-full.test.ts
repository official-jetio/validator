import { describe, it, expect } from "vitest";
import { JetValidator } from "../../src";

const jv = new JetValidator({
  validateFormats: true,
  formatMode: "full",
  strict: false,
});

const check = (format: string, value: string) =>
  jv.compile({ type: "string", format })(value);

const checkNum = (format: string, value: number) =>
  jv.compile({ type: "number", format })(value);

describe("format: int32 / int64", () => {
  it.each([[0], [2147483647], [-2147483648]])("int32 accepts %j", (v) =>
    expect(checkNum("int32", v)).toBe(true),
  );
  it.each([[2147483648], [-2147483649], [1.5]])("int32 rejects %j", (v) =>
    expect(checkNum("int32", v)).toBe(false),
  );
  it.each([[0], [Number.MAX_SAFE_INTEGER]])("int64 accepts %j", (v) =>
    expect(checkNum("int64", v)).toBe(true),
  );
  it("int64 rejects non-integers", () =>
    expect(checkNum("int64", 1.5)).toBe(false));
});

it("int32 works on strings when coerceTypes is on", () => {
  const coercing = new JetValidator({
    validateFormats: true,
    formatMode: "full",
    strict: false,
    coerceTypes: true,
  });
  const v = coercing.compile({ type: "integer", format: "int32" });
  expect(v("5")).toBe(true);
  expect(v("2147483648")).toBe(false);
});

describe("format: uri-reference", () => {
  it.each([
    ["#fragment"],
    ["?query=1"],
    [""],
    ["//example.com/x"],
    ["/abs/path"],
    ["rel/path"],
    ["../x?y#z"],
    ["http://a.com"],
  ])("accepts %j", (value) => {
    expect(check("uri-reference", value)).toBe(true);
  });

  it.each([['/a"b'], ["a b"]])("rejects %j", (value) => {
    expect(check("uri-reference", value)).toBe(false);
  });
});

describe("format: uri", () => {
  it.each([
    ["http://example.com/path"],
    ["http://example.com:8080/p?q=1#f"],
    ["http://[::1]:80/"],
    ["mailto:a@b.com"],
    ["urn:isbn:123"],
    ["file:///etc/hosts"],
    ["a:"],
  ])("accepts %j", (value) => {
    expect(check("uri", value)).toBe(true);
  });

  it.each([
    // invalid port must not backtrack into "single slash + empty host"
    ["http://example.com:abc/path"],
    ["no-scheme"],
  ])("rejects %j", (value) => {
    expect(check("uri", value)).toBe(false);
  });
});

describe("format: ipv6", () => {
  it.each([
    ["::1"],
    ["::"],
    ["2001:db8::8a2e:370:7334"],
    ["1:2:3:4:5:6:7:8"],
    ["::ffff:192.168.0.1"],
    ["1:2::192.168.0.1"],
    ["1:2:3:4:5:6:1.2.3.4"],
  ])("accepts %j", (value) => {
    expect(check("ipv6", value)).toBe(true);
  });

  it.each([
    ["::ffff:256.1.1.1"],
    ["1::2::3"],
    ["1:2:3:4:5:6:7"],
    ["12345::"],
    [":1:2:3:4:5:6:7"],
    ["1.2.3.4"],
  ])("rejects %j", (value) => {
    expect(check("ipv6", value)).toBe(false);
  });
});

describe("format: uri-template", () => {
  it.each([
    ["http://x/{id}"],
    ["{+path}/here{?a,b}"],
    ["{a.b}"],
    ["{a.b:3,c*}"],
  ])("accepts %j", (value) => {
    expect(check("uri-template", value)).toBe(true);
  });

  it.each([["{a..b}"], ["{.}"], ["{unclosed"]])("rejects %j", (value) => {
    expect(check("uri-template", value)).toBe(false);
  });
});

describe("format: iri", () => {
  it.each([["http://example.com/%41"], ["http://例え.jp/パス"]])(
    "accepts %j",
    (value) => {
      expect(check("iri", value)).toBe(true);
    },
  );

  it.each([["http://example.com/%"], ["http://example.com/%G1"]])(
    "rejects invalid percent-encoding %j",
    (value) => {
      expect(check("iri", value)).toBe(false);
    },
  );
});

describe("format: date-time", () => {
  it.each([
    ["1985-04-12T23:20:50.52Z"],
    ["1996-12-19T16:39:57-08:00"],
    // leap second: only valid at 23:59:60 UTC
    ["1990-12-31T23:59:60Z"],
    ["1990-12-31T15:59:60-08:00"],
  ])("accepts %j", (value) => {
    expect(check("date-time", value)).toBe(true);
  });

  it.each([
    // offset must be +HH:MM
    ["1985-04-12T23:20:50+01"],
    ["1985-04-12T23:20:50+0100"],
    // timezone is required
    ["1985-04-12T23:20:50"],
    // leap second at the wrong time
    ["1998-12-31T23:58:60Z"],
    ["1990-12-31T23:59:60+01:00"],
    // hour 24 is not allowed (RFC 3339 time-hour is 00-23)
    ["2026-01-01T24:00:00Z"],
    ["2026-01-01T24:00:01Z"],
    ["2026-01-01T24:59:00+01:00"],
    // invalid calendar date
    ["2026-02-30T00:00:00Z"],
  ])("rejects %j", (value) => {
    expect(check("date-time", value)).toBe(false);
  });
});

describe("format: time", () => {
  it.each([
    ["12:00:00Z"],
    ["12:00:00.123+01:00"],
    ["23:59:60Z"],
    ["00:59:60+01:00"], // 23:59:60 UTC
  ])("accepts %j", (value) => {
    expect(check("time", value)).toBe(true);
  });

  it.each([
    ["12:00:00"], // timezone required
    ["12:00:00+0100"],
    ["12:00:00+01"],
    ["25:00:00Z"],
    ["23:58:60Z"],
    ["24:00:00Z"],
    ["24:00:01Z"],
  ])("rejects %j", (value) => {
    expect(check("time", value)).toBe(false);
  });
});

describe("format: date", () => {
  it.each([["2024-02-29"], ["2000-02-29"], ["2026-12-31"]])("accepts %j", (v) =>
    expect(check("date", v)).toBe(true),
  );
  it.each([
    ["2023-02-29"],
    ["1900-02-29"],
    ["2026-02-30"],
    ["2026-13-01"],
    ["2026-1-1"],
  ])("rejects %j", (v) => expect(check("date", v)).toBe(false));
});

describe("format: ipv4", () => {
  it.each([["192.168.0.1"], ["0.0.0.0"], ["255.255.255.255"]])(
    "accepts %j",
    (v) => expect(check("ipv4", v)).toBe(true),
  );
  it.each([["256.1.1.1"], ["01.1.1.1"], ["1.2.3"], ["1.2.3.4.5"]])(
    "rejects %j",
    (v) => expect(check("ipv4", v)).toBe(false),
  );
});

describe("format: email", () => {
  it.each([["user@example.com"], ["a.b+c@sub.example.com"]])(
    "accepts %j",
    (v) => expect(check("email", v)).toBe(true),
  );
  it.each([
    ["user@"],
    ["@example.com"],
    ["user@example"],
    ["a..b@example.com"],
  ])("rejects %j", (v) => expect(check("email", v)).toBe(false));
});

describe("format: hostname", () => {
  it.each([["example.com"], ["a.b-c.com"], ["example.com."]])(
    "accepts %j",
    (v) => expect(check("hostname", v)).toBe(true),
  );
  it.each([["-bad.com"], ["exa_mple.com"], [`${"a".repeat(64)}.com`]])(
    "rejects %j",
    (v) => expect(check("hostname", v)).toBe(false),
  );
});

describe("format: uuid", () => {
  it.each([
    ["123e4567-e89b-12d3-a456-426614174000"],
    ["urn:uuid:123e4567-e89b-12d3-a456-426614174000"],
  ])("accepts %j", (v) => expect(check("uuid", v)).toBe(true));
  it.each([["123e4567e89b12d3a456426614174000"], ["not-a-uuid"]])(
    "rejects %j",
    (v) => expect(check("uuid", v)).toBe(false),
  );
});

describe("format: duration", () => {
  it.each([["P1Y2M3DT4H5M6S"], ["P1W"], ["P1D"], ["PT1H"]])("accepts %j", (v) =>
    expect(check("duration", v)).toBe(true),
  );
  it.each([["P"], ["PT"], ["P1W2D"], ["1D"]])("rejects %j", (v) =>
    expect(check("duration", v)).toBe(false),
  );
});

describe("format: json-pointer / relative-json-pointer", () => {
  it.each([[""], ["/a/b"], ["/a~0b"], ["/a~1b"]])(
    "json-pointer accepts %j",
    (v) => expect(check("json-pointer", v)).toBe(true),
  );
  it.each([["a/b"], ["/a~2b"], ["/a~"]])("json-pointer rejects %j", (v) =>
    expect(check("json-pointer", v)).toBe(false),
  );
  it.each([["0"], ["1/a"], ["0#"]])("relative-json-pointer accepts %j", (v) =>
    expect(check("relative-json-pointer", v)).toBe(true),
  );
  it.each([["01"], ["/a"]])("relative-json-pointer rejects %j", (v) =>
    expect(check("relative-json-pointer", v)).toBe(false),
  );
});

describe("format: byte", () => {
  it.each([["aGVsbG8="], [""]])("accepts %j", (v) =>
    expect(check("byte", v)).toBe(true),
  );
  it.each([["aGVsbG8"], ["aGVsbG8=="]])("rejects %j", (v) =>
    expect(check("byte", v)).toBe(false),
  );
});

describe("format: regex", () => {
  it.each([["^[a-z]+$"]])("accepts %j", (v) =>
    expect(check("regex", v)).toBe(true),
  );
  it.each([["(unclosed"], ["["], ["a\\Z"]])("rejects %j", (v) =>
    expect(check("regex", v)).toBe(false),
  );
});

describe("format: url", () => {
  it.each([
    ["http://example.com"],
    ["https://example.com/path?x=1#y"],
    ["ftp://example.com"],
    ["http://user:pass@example.com"],
    ["http://8.8.8.8"],
    ["http://localhost"],
    ["http://localhost:3000/app"],
    ["http://127.0.0.1:8080/x"],
    ["http://192.168.1.1"],
    ["http://10.0.0.1/"],
    ["http://1.2.3.0"],
    ["http://example.com?x=1"],
  ])("accepts %j", (v) => expect(check("url", v)).toBe(true));

  it.each([
    ["example.com"],
    ["mailto:a@b.com"],
    ["http://"],
    ["http://exa mple.com"],
    ["http://-bad.com"],
    ["http://exa_mple.com"],
    ["http://999.999.999.999"],
    ["http://1.2.3"],
    ["http://example.com:abc"],
    [`http://${"a".repeat(64)}.com`],
  ])("rejects %j", (v) => expect(check("url", v)).toBe(false));
});

describe("format: iso-time", () => {
  it.each([["12:00:00"], ["12:00:00Z"], ["12:00:00.5+01:00"], ["23:59:60"]])(
    "accepts %j",
    (v) => expect(check("iso-time", v)).toBe(true),
  );
  it.each([["24:00:00"], ["12:60:00"], ["12:00:61"], ["12:00"]])(
    "rejects %j",
    (v) => expect(check("iso-time", v)).toBe(false),
  );
});

describe("format: iso-time offsets", () => {
  it.each([
    ["12:00:00+01:00"],
    ["12:00:00+0100"],
    ["12:00:00+01"],
    ["12:00:00-23:59"],
    ["12:00:00.5+14:00"],
  ])("accepts %j", (v) => expect(check("iso-time", v)).toBe(true));

  it.each([["12:00:00+99:99"], ["12:00:00+24:00"], ["12:00:00+01:60"]])(
    "rejects %j",
    (v) => expect(check("iso-time", v)).toBe(false),
  );
});

describe("format: iso-date-time", () => {
  it.each([
    ["2026-01-01T12:00:00"],
    ["2026-01-01 12:00:00Z"],
    ["2026-01-01T12:00:00+01:00"],
  ])("accepts %j", (v) => expect(check("iso-date-time", v)).toBe(true));
  it.each([
    ["2026-01-01"],
    ["2026-02-30T12:00:00"],
    ["2026-01-01T25:00:00"],
    ["2026-01-01T12:00:00T"],
  ])("rejects %j", (v) => expect(check("iso-date-time", v)).toBe(false));
});

describe("format: json-pointer-uri-fragment", () => {
  it.each([["#"], ["#/"], ["#/a/b"], ["#/a~0b"], ["#/a~1b"], ["#/a%20b"]])(
    "accepts %j",
    (v) => expect(check("json-pointer-uri-fragment", v)).toBe(true),
  );
  it.each([["/a"], ["#a"], ["#/a~2"], ["#/a~"], ["#/a b"]])("rejects %j", (v) =>
    expect(check("json-pointer-uri-fragment", v)).toBe(false),
  );
});

describe("format: iri-reference", () => {
  it.each([["http://例え.jp/パス"], ["../x#%41"], [""], ["#frag"]])(
    "accepts %j",
    (v) => expect(check("iri-reference", v)).toBe(true),
  );
  it.each([["http://example.com/%"], ["../x#%G1"], ["a b"]])(
    "rejects %j",
    (v) => expect(check("iri-reference", v)).toBe(false),
  );
});

describe("format: idn-email", () => {
  it.each([
    ["user@example.com"],
    ["a.b+c@sub.example.com"],
    ["用户@例子.广告"],
    ["jörg@bücher.de"],
  ])("accepts %j", (v) => expect(check("idn-email", v)).toBe(true));

  it.each([
    ["user@"],
    ["@example.com"],
    ["a..b@example.com"],
    ["user@example"], // domain needs a dot
    ["us er@example.com"],
    ["user@-bad.com"],
  ])("rejects %j", (v) => expect(check("idn-email", v)).toBe(false));
});

describe("format: idn-hostname", () => {
  it.each([
    ["example.com"],
    ["例え.jp"],
    ["пример.рф"],
    ["bücher.example"],
    ["हिन्दी.भारत"],
    ["a.b-c.com"],
    ["example.com."],
  ])("accepts %j", (v) => expect(check("idn-hostname", v)).toBe(true));

  it.each([
    ["-bad.com"],
    ["bad-.com"],
    ["exa_mple.com"],
    ["exa mple.com"],
    ["a..b"],
    [""],
    [`${"a".repeat(64)}.com`],
  ])("rejects %j", (v) => expect(check("idn-hostname", v)).toBe(false));
});

describe.each(["full", "fast"] as const)("shared formats (%s mode)", (mode) => {
  const jvMode = new JetValidator({
    validateFormats: true,
    formatMode: mode,
    strict: false,
  });
  const c = (format: string, v: string) =>
    jvMode.compile({ type: "string", format })(v);

  it("ipv6", () => {
    expect(c("ipv6", "::ffff:192.168.0.1")).toBe(true);
    expect(c("ipv6", "1::2::3")).toBe(false);
  });
  it("uri-template", () => {
    expect(c("uri-template", "{a.b}")).toBe(true);
    expect(c("uri-template", "{a..b}")).toBe(false);
  });
  it("iri", () => {
    expect(c("iri", "http://example.com/%41")).toBe(true);
    expect(c("iri", "http://example.com/%")).toBe(false);
  });
  it("url", () => {
    expect(c("url", "http://localhost:3000")).toBe(true);
    expect(c("url", "http://999.999.999.999")).toBe(false);
  });
  it("idn-hostname", () => {
    expect(c("idn-hostname", "例え.jp")).toBe(true);
    expect(c("idn-hostname", "-bad.com")).toBe(false);
  });
});
