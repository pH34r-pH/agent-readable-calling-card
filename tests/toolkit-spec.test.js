// Independent cases for the card toolkit specification (spec/features/card-toolkit).
// Cases are named "ct_<nnn> ..." after the cases in build/card-toolkit/tests.md. Everything is synthetic: invented names,
// roles and example.invalid URLs. Expected values are written here from the documented rules, never by calling the module.
const test = require("node:test");
const assert = require("node:assert/strict");
const ARCC = require("../toolkit/arcc.js");

const valid = changes => ARCC.validateConfig(changes);
const errorsOf = changes => valid(changes).errors;
const clean = changes => {
  const result = valid(changes);
  assert.deepEqual(result.errors, [], JSON.stringify(changes));
  assert.equal(result.valid, true);
  return result.config;
};

test("ct_001 the default configuration is a frozen record and the empty configuration is valid", () => {
  assert.ok(Object.isFrozen(ARCC.DEFAULT_CONFIG));
  assert.deepEqual(JSON.parse(JSON.stringify(ARCC.DEFAULT_CONFIG)), {
    version: 0,
    canvas: { width: 2100, height: 1200, cornerRadius: 72 },
    identity: { name: "EXAMPLE PERSON", role: "RESEARCHER · BUILDER", label: "ARCC · AGENT-READABLE CALLING CARD" },
    recipeUrl: "https://example.com/card.md",
    theme: { background: "#101319", foreground: "#f4f5f7", muted: "#bfc7d5", microprint: "#d6dbe3", fontFamily: "DejaVu Sans", monoFamily: "DejaVu Sans Mono" },
    arc: { start: [170, 905], c1: [560, 640], c2: [1450, 640], end: [1930, 290], strokeWidth: 2, microprintSize: 17, letterSpacing: 2.4, lineOpacity: 0.35, microprintOpacity: 0.82 },
  });
  assert.deepEqual(ARCC.FONT_FAMILIES, { sans: "DejaVu Sans", mono: "DejaVu Sans Mono" });
  assert.equal(ARCC.MAX_CONFIG_BYTES, 32 * 1024);
  assert.deepEqual(clean({}), JSON.parse(JSON.stringify(ARCC.DEFAULT_CONFIG)));
  assert.deepEqual(clean(undefined), JSON.parse(JSON.stringify(ARCC.DEFAULT_CONFIG)));
  assert.deepEqual(Object.keys(ARCC).sort(), ["DEFAULT_CONFIG", "FONT_FAMILIES", "MAX_CONFIG_BYTES", "bootstrapText", "clone", "isHttpsUrl", "mergeDeep", "renderSvg", "validateConfig"]);
});

test("ct_002 supplied fields replace defaults, nested objects merge and arrays are replaced whole", () => {
  const config = clean({ identity: { name: "Invented Name" }, theme: { background: "#abc" }, arc: { end: [1000, 500], strokeWidth: 3 }, canvas: { width: 2400 } });
  assert.equal(config.identity.name, "Invented Name");
  assert.equal(config.identity.role, ARCC.DEFAULT_CONFIG.identity.role);
  assert.equal(config.theme.background, "#abc");
  assert.equal(config.theme.foreground, ARCC.DEFAULT_CONFIG.theme.foreground);
  assert.deepEqual(config.arc.end, [1000, 500]);
  assert.deepEqual(config.arc.start, [170, 905]);
  assert.equal(config.arc.strokeWidth, 3);
  assert.equal(config.canvas.width, 2400);
  assert.equal(config.canvas.height, 1200);
  const input = { identity: { name: "Another Name" } };
  const before = JSON.stringify(input);
  valid(input);
  assert.equal(JSON.stringify(input), before);
  assert.equal(ARCC.DEFAULT_CONFIG.identity.name, "EXAMPLE PERSON");
  const merged = ARCC.mergeDeep({ a: { b: 1, c: [1, 2] }, d: 2 }, { a: { c: [9] } });
  assert.deepEqual(merged, { a: { b: 1, c: [9] }, d: 2 });
  assert.deepEqual(ARCC.clone({ x: [1, { y: 2 }] }), { x: [1, { y: 2 }] });
});

test("ct_003 unsupported fields and non-object sections are reported with their path", () => {
  assert.deepEqual(errorsOf({ extra: 1 }), ["config contains an unsupported field"]);
  assert.deepEqual(errorsOf({ theme: { extra: 1 } }), ["theme contains an unsupported field"]);
  assert.deepEqual(errorsOf({ arc: { nested: { deeper: 1 } } }), ["arc contains an unsupported field"]);
  assert.deepEqual(errorsOf({ identity: "text" }), ["identity must be a JSON object"]);
  assert.deepEqual(errorsOf({ canvas: [1, 2] }), ["canvas must be a JSON object"]);
  assert.deepEqual(errorsOf({ theme: null }), ["theme must be a JSON object"]);
  for (const input of [[], "text", 5, null, true]) {
    assert.ok(errorsOf(input).includes("config must be a JSON object"), JSON.stringify(input));
  }
  assert.deepEqual(errorsOf(Object.create({ inherited: 1 })), ["config must be a JSON object"]);
  assert.deepEqual(errorsOf(Object.create(null)), ["config must be a JSON object"]);
  assert.deepEqual(errorsOf(new (class Section {})()), ["config must be a JSON object"]);
  assert.deepEqual(errorsOf({ identity: new Date(0) }), ["identity must be a JSON object"]);
  assert.deepEqual(errorsOf(JSON.parse('{"__proto__": 1}')), ["config contains an unsupported field"]);
});

test("ct_004 the version is 0 and the identity text is bounded single-line text", () => {
  for (const version of [1, "0", null, 0.5, false, undefined]) {
    assert.deepEqual(errorsOf({ version }), ["version must be 0"], String(version));
  }
  assert.deepEqual(errorsOf({ version: -0 }), []);
  assert.deepEqual(errorsOf({ version: 0 }), []);
  for (const key of ["name", "role", "label"]) {
    for (const value of ["x", "a b", "é日本語", "x".repeat(256)]) {
      clean({ identity: { [key]: value } });
    }
    const bad = [5, null, "x".repeat(257), "line\nbreak", "tab\there", "nul\u0000", "del\u007f", "esc\u001b"];
    if (key !== "label") bad.push("", "   ");
    for (const value of bad) {
      assert.deepEqual(errorsOf({ identity: { [key]: value } }), [`identity.${key} must be bounded, single-line text`], `${key} ${JSON.stringify(value)}`);
    }
  }
  clean({ identity: { label: "" } });
  clean({ identity: { label: "   " } });
});

test("ct_005 the recipe URL is an absolute HTTPS URL without credentials or a fragment", () => {
  const message = ["recipeUrl must be an absolute HTTPS URL"];
  for (const url of ["https://example.invalid/card.md", "https://example.invalid", "https://example.invalid/a/b?x=1&y=2", "https://sub.example.invalid:8443/p", "https://example.invalid/" + "a".repeat(2000), "https://[::1]/x", "https://example.invalid/é"]) {
    assert.equal(ARCC.isHttpsUrl(url), true, url.slice(0, 40));
    clean({ recipeUrl: url });
  }
  for (const url of ["http://example.invalid/card.md", "javascript:alert(1)", "/card.md", "not a url", "", "https://", "https:///x", "https://user@example.invalid/x",
    "https://user:pass@example.invalid/x", "https://example.invalid/x#frag", "https://example.invalid/a b", "https://example.invalid/a\\b", "https://exa\\mple.invalid/",
    "https://example.invalid/\u0000", "https://example.invalid/\u007f", "https://example.invalid/\n", "https://example.invalid/" + "a".repeat(2030), " https://example.invalid/", "HTTP://example.invalid/", 5, null, undefined, {}]) {
    assert.equal(ARCC.isHttpsUrl(url), false, String(url).slice(0, 40));
    if (url !== undefined) assert.deepEqual(errorsOf({ recipeUrl: url }), message, String(url).slice(0, 40));
  }
  const exact = "https://example.invalid/" + "a".repeat(2048 - "https://example.invalid/".length);
  assert.equal(exact.length, 2048);
  assert.equal(ARCC.isHttpsUrl(exact), true);
  assert.equal(ARCC.isHttpsUrl(exact + "a"), false);
  assert.equal(ARCC.isHttpsUrl("https://:secret@example.invalid/x"), false);
  assert.equal(ARCC.isHttpsUrl("https://user:@example.invalid/x"), false);
  assert.equal(ARCC.isHttpsUrl("HTTPS://EXAMPLE.INVALID/card.md"), false);
});

test("ct_006 the fonts are the two pinned families and the colors are hexadecimal", () => {
  assert.deepEqual(errorsOf({ theme: { fontFamily: "Arial" } }), ['theme.fontFamily must be "DejaVu Sans" for canonical rendering']);
  assert.deepEqual(errorsOf({ theme: { monoFamily: "DejaVu Sans" } }), ['theme.monoFamily must be "DejaVu Sans Mono" for canonical rendering']);
  assert.deepEqual(errorsOf({ theme: { fontFamily: "dejavu sans" } }), ['theme.fontFamily must be "DejaVu Sans" for canonical rendering']);
  for (const key of ["background", "foreground", "muted", "microprint"]) {
    for (const color of ["#abc", "#ABCD", "#a1b2c3", "#A1B2C3D4", "#1234", "#00000000"]) clean({ theme: { [key]: color } });
    assert.deepEqual(errorsOf({ theme: { [key]: ["#abc"] } }), [`theme.${key} must be a hexadecimal color`]);
    for (const color of ["abc", "#ab", "#abcde", "#abcdefg", "#a1b2c3d", "#12345", "red", "", "#", " #abc", "#abc ", 5, null, "#ggg"]) {
      assert.deepEqual(errorsOf({ theme: { [key]: color } }), [`theme.${key} must be a hexadecimal color`], `${key} ${color}`);
    }
  }
});

test("ct_007 the canvas is an integer size from the default up to 4096 with a bounded corner radius", () => {
  for (const [key, minimum] of [["width", 2100], ["height", 1200]]) {
    const message = [`canvas.${key} must be an integer between ${minimum} and 4096`];
    for (const value of [minimum, minimum + 1, 4096]) clean({ canvas: { [key]: value } });
    for (const value of [minimum - 1, 4097, 0, -5, 2200.5, "2200", NaN, Infinity, null, true]) {
      assert.ok(errorsOf({ canvas: { [key]: value } }).includes(message[0]), `${key} ${value}`);
    }
  }
  clean({ canvas: { cornerRadius: 0 } });
  clean({ canvas: { cornerRadius: 600 } });
  clean({ canvas: { cornerRadius: 36.5 } });
  for (const value of [-1, 601, 1e9, NaN, Infinity, "5", null]) {
    assert.deepEqual(errorsOf({ canvas: { cornerRadius: value } }), ["canvas.cornerRadius is out of range"], String(value));
  }
  clean({ canvas: { width: 4096, height: 4096, cornerRadius: 2048 } });
  assert.deepEqual(errorsOf({ canvas: { width: 4096, height: 4096, cornerRadius: 2049 } }), ["canvas.cornerRadius is out of range"]);
  assert.deepEqual(errorsOf({ canvas: { width: 5000, cornerRadius: 700 } }), ["canvas.width must be an integer between 2100 and 4096", "canvas.cornerRadius is out of range"]);
});

test("ct_008 the arc has four points inside the canvas and bounded numeric styling", () => {
  for (const point of ["start", "c1", "c2", "end"]) {
    const message = `arc.${point} must contain two numeric coordinates inside the canvas`;
    for (const value of [[0, 0], [2100, 1200], [10.5, 20.25]]) clean({ arc: { [point]: value } });
    for (const value of [[2101, 5], [5, 1201], [-1, 5], [5, -1], [5], [5, 5, 5], "5,5", null, [NaN, 5], [Infinity, 5], ["5", 5], [5, null], {}]) {
      assert.deepEqual(errorsOf({ arc: { [point]: value } }), [message], `${point} ${JSON.stringify(value)}`);
    }
  }
  clean({ canvas: { width: 3000, height: 2000 }, arc: { end: [2999, 1999] } });
  assert.deepEqual(errorsOf({ canvas: { width: 3000, height: 2000 }, arc: { end: [3001, 100] } }), ["arc.end must contain two numeric coordinates inside the canvas"]);
  assert.deepEqual(errorsOf({ canvas: { width: 5000 }, arc: { end: [2101, 100] } }),
    ["canvas.width must be an integer between 2100 and 4096", "arc.end must contain two numeric coordinates inside the canvas"]);
  for (const [key, [low, high]] of Object.entries({ microprintSize: [1, 256], strokeWidth: [0, 256], letterSpacing: [-64, 256], lineOpacity: [0, 1], microprintOpacity: [0, 1] })) {
    clean({ arc: { [key]: low } });
    clean({ arc: { [key]: high } });
    for (const value of [low - 0.001, high + 0.001, NaN, Infinity, "1", null, true]) {
      assert.deepEqual(errorsOf({ arc: { [key]: value } }), [`arc.${key} is out of range`], `${key} ${value}`);
    }
  }
});

test("ct_009 validation never throws, reports every problem in order and returns the merged configuration", () => {
  const result = valid({ version: 3, identity: { name: "" }, recipeUrl: "http://x", theme: { fontFamily: "Arial", background: "red" }, canvas: { width: 10 }, arc: { lineOpacity: 5 } });
  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "version must be 0", "identity.name must be bounded, single-line text", "recipeUrl must be an absolute HTTPS URL",
    'theme.fontFamily must be "DejaVu Sans" for canonical rendering', "theme.background must be a hexadecimal color",
    "canvas.width must be an integer between 2100 and 4096", "arc.lineOpacity is out of range",
  ]);
  assert.equal(result.config.version, 3);
  assert.equal(result.config.arc.strokeWidth, 2);
  assert.deepEqual(Object.keys(result), ["valid", "errors", "config"]);
  for (const input of [null, undefined, [], "text", 5, { arc: 5 }, { arc: { start: undefined } }, { theme: { fontFamily: {} } }]) {
    assert.doesNotThrow(() => valid(input), JSON.stringify(input));
  }
  assert.deepEqual(valid({ extra: 1, identity: "x" }).errors, ["identity must be a JSON object", "config contains an unsupported field"]);
});

test("ct_010 the bootstrap text names the recipe URL and the read-only rule", () => {
  assert.equal(ARCC.bootstrapText({ recipeUrl: "https://example.invalid/card.md" }),
    "AGENT-READABLE CALLING CARD · READ https://example.invalid/card.md · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·");
  assert.equal(ARCC.bootstrapText(ARCC.DEFAULT_CONFIG),
    "AGENT-READABLE CALLING CARD · READ https://example.com/card.md · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·");
});

test("ct_011 the rendered card is a deterministic escaped SVG with fixed structure", () => {
  const input = { identity: { name: "A&B <Co> \"Q\" 'S'", role: "R & D", label: "L<1>" }, recipeUrl: "https://example.invalid/c?a=1&b=2" };
  const svg = ARCC.renderSvg(input);
  assert.equal(svg, ARCC.renderSvg(input));
  assert.ok(svg.endsWith("</svg>\n"));
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="2100" height="1200" viewBox="0 0 2100 1200" role="img" aria-labelledby="title desc">\n'));
  assert.ok(svg.includes('<title id="title">A&amp;B &lt;Co&gt; &quot;Q&quot; &apos;S&apos; — Agent-Readable Calling Card</title>'));
  assert.ok(svg.includes('<desc id="desc">A human-readable calling card with an inspectable microprinted ARCC bootstrap instruction.</desc>'));
  assert.ok(svg.includes('<rect width="2100" height="1200" rx="72" fill="#101319"/>'));
  assert.ok(svg.includes('<path id="agent-arc" d="M 170 905 C 560 640, 1450 640, 1930 290"/>'));
  assert.ok(svg.includes('<path d="M 170 905 C 560 640, 1450 640, 1930 290" fill="none" stroke="#bfc7d5" stroke-width="2" opacity="0.35"/>'));
  assert.ok(svg.includes('<text x="170" y="410" fill="#f4f5f7" font-family="DejaVu Sans" font-size="104" font-weight="600" letter-spacing="1">A&amp;B &lt;Co&gt; &quot;Q&quot; &apos;S&apos;</text>'));
  assert.ok(svg.includes('<text x="176" y="505" fill="#bfc7d5" font-family="DejaVu Sans" font-size="38" letter-spacing="4">R &amp; D</text>'));
  assert.ok(svg.includes('<text x="176" y="1040" fill="#bfc7d5" font-family="DejaVu Sans" font-size="24" letter-spacing="2">L&lt;1&gt;</text>'));
  assert.ok(svg.includes('<text fill="#d6dbe3" font-family="DejaVu Sans Mono" font-size="17" letter-spacing="2.4" opacity="0.82">'));
  assert.ok(svg.includes('<textPath href="#agent-arc" startOffset="0%">AGENT-READABLE CALLING CARD · READ https://example.invalid/c?a=1&amp;b=2 · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·</textPath>'));
  assert.ok(svg.includes('<circle cx="1930" cy="290" r="7" fill="#d6dbe3" opacity="0.72"/>'));
  assert.ok(!svg.includes("<script") && !svg.includes("<image"));
  const big = ARCC.renderSvg({ canvas: { width: 3000, height: 2000, cornerRadius: 10 }, arc: { end: [2500, 100] } });
  assert.ok(big.includes('width="3000" height="2000" viewBox="0 0 3000 2000"'));
  assert.ok(big.includes('rx="10"'));
  assert.ok(big.includes('<circle cx="2500" cy="100"'));
});

test("ct_012 an invalid configuration is refused with every reason", () => {
  assert.throws(() => ARCC.renderSvg({ version: 1, recipeUrl: "http://x" }), error => error instanceof Error
    && error.message === "Invalid ARCC config:\n- version must be 0\n- recipeUrl must be an absolute HTTPS URL");
  assert.throws(() => ARCC.renderSvg({ extra: 1 }), /^Error: Invalid ARCC config:\n- config contains an unsupported field$/);
  assert.throws(() => ARCC.renderSvg(null), /Invalid ARCC config/);
  assert.doesNotThrow(() => ARCC.renderSvg());
  assert.doesNotThrow(() => ARCC.renderSvg({}));
});
