// Independent cases for the card toolkit specification (spec/features/card-toolkit).
// Cases are named "ct_<nnn> ..." after build/card-toolkit/tests.md. Everything is synthetic: invented names,
// roles and example.invalid URLs. Expected values are written here from the documented rules.
const test = require("node:test");
const assert = require("node:assert/strict");
const ARCC = require("../toolkit/arcc.js");

const TEMPLATE_IDS = ["slate", "arc", "classic", "corpo", "neon", "cascadia", "plate", "flight", "signal"];
const MOTIF_IDS = ["none", "orbit", "globe", "contours", "mountains", "horizon", "circuit", "waves", "constellation", "halftone", "rays"];
const URL_OK = "https://example.invalid/card.md";

const errorsOf = changes => ARCC.validateConfig(changes).errors;
const clean = changes => {
  const result = ARCC.validateConfig(changes);
  assert.deepEqual(result.errors, [], JSON.stringify(changes));
  assert.equal(result.valid, true);
  return result.config;
};
const plain = value => JSON.parse(JSON.stringify(value));
const count = (text, part) => text.split(part).length - 1;

test("ct_001 the default configuration is a deeply frozen slate preset and the empty configuration is valid", () => {
  const d = ARCC.DEFAULT_CONFIG;
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.identity) && Object.isFrozen(d.identity.details) && Object.isFrozen(d.arc.start));
  assert.equal(d.version, 1);
  assert.equal(d.template, "slate");
  assert.deepEqual(plain(d.canvas), { width: 2100, height: 1200, cornerRadius: 48 });
  assert.deepEqual(plain(d.identity), {
    name: "EXAMPLE PERSON", role: "RESEARCHER · BUILDER", organization: "Example Lab", tagline: "",
    details: ["example.com", "hello@example.com"], monogram: "", emblem: "monogram", label: "ARCC · AGENT-READABLE CALLING CARD"
  });
  assert.equal(d.recipeUrl, "https://example.com/card.md");
  assert.equal(d.microprint.size, 12);
  assert.equal(d.microprint.tracking, 0.14);
  assert.equal(d.microprint.copies, 1);
  assert.deepEqual(plain(ARCC.FONT_FAMILIES), { sans: "DejaVu Sans", serif: "DejaVu Serif", mono: "DejaVu Sans Mono" });
  assert.equal(ARCC.MAX_CONFIG_BYTES, 32 * 1024);
  assert.deepEqual(ARCC.preset("slate", 0), plain(d));
  assert.deepEqual(clean({}), plain(d));
  assert.deepEqual(clean(undefined), plain(d));
  assert.deepEqual(clean(d), plain(d));
  assert.deepEqual(Object.keys(ARCC).sort(), ["DEFAULT_CONFIG", "FONT_FAMILIES", "MAX_CONFIG_BYTES", "MOTIFS", "TEMPLATES",
    "bootstrapText", "clone", "contrastRatio", "deliveredSize", "isHttpsUrl", "mergeDeep", "microprintFit", "preset", "renderSvg", "validateConfig"]);
});

test("ct_002 supplied fields replace the template defaults, sections merge and arrays are replaced whole", () => {
  const input = { template: "classic", identity: { name: "Invented Name", details: ["one"] }, arc: { end: [1000, 500] } };
  const before = JSON.stringify(input);
  const config = clean(input);
  assert.equal(JSON.stringify(input), before);
  const base = ARCC.preset("classic", 0);
  assert.deepEqual(config.theme, base.theme);
  assert.deepEqual(config.art, base.art);
  assert.deepEqual(config.microprint, base.microprint);
  assert.equal(config.identity.name, "Invented Name");
  assert.equal(config.identity.role, base.identity.role);
  assert.deepEqual(config.identity.details, ["one"]);
  assert.deepEqual(config.arc.end, [1000, 500]);
  assert.deepEqual(config.arc.start, base.arc.start);
  assert.notDeepEqual(ARCC.preset("classic", 0).theme, ARCC.preset("slate", 0).theme);
  const copy = ARCC.preset("slate", 0);
  copy.identity.name = "Changed";
  assert.equal(ARCC.DEFAULT_CONFIG.identity.name, "EXAMPLE PERSON");
  assert.equal(ARCC.preset("slate", 0).identity.name, "EXAMPLE PERSON");
  assert.deepEqual(ARCC.mergeDeep({ a: { b: 1, c: [1, 2] }, d: 2 }, { a: { c: [9] } }), { a: { b: 1, c: [9] }, d: 2 });
  assert.deepEqual(ARCC.clone({ x: [1, { y: 2 }] }), { x: [1, { y: 2 }] });
});

test("ct_003 unsupported fields and non-object sections are reported with their path", () => {
  assert.deepEqual(errorsOf({ extra: 1 }), ["config contains an unsupported field"]);
  assert.deepEqual(errorsOf({ theme: { fontFamily: "Arial" } }), ["theme contains an unsupported field"]);
  assert.deepEqual(errorsOf({ microprint: { opacity: 0.1 } }), ["microprint contains an unsupported field"]);
  assert.deepEqual(errorsOf({ identity: "text" }), ["identity must be a JSON object"]);
  assert.deepEqual(errorsOf({ canvas: [1, 2] }), ["canvas must be a JSON object"]);
  assert.deepEqual(errorsOf({ art: null }), ["art must be a JSON object"]);
  for (const input of [[], "text", 5, null, true, Object.create(null), new (class Section {})()]) {
    assert.ok(errorsOf(input).includes("config must be a JSON object"));
  }
  assert.deepEqual(errorsOf({ identity: new Date(0) }), ["identity must be a JSON object"]);
  assert.deepEqual(errorsOf(JSON.parse('{"__proto__": 1}')), ["config contains an unsupported field"]);
});

test("ct_004 version, template and identity text are checked and the label must disclose", () => {
  for (const version of [0, 2, "1", null, true]) assert.deepEqual(errorsOf({ version }), ["version must be 1"], String(version));
  for (const template of ["Slate", "", 3, null, "toString", "__proto__"]) {
    assert.deepEqual(errorsOf({ template }), ["template must be one of " + TEMPLATE_IDS.join(", ")], String(template));
  }
  const bad = key => [`identity.${key} must be bounded, single-line text`];
  for (const key of ["name", "role"]) {
    for (const value of ["", "  ", 5, null, "x".repeat(257), "a\nb", "nul\u0000", "del\u007f"]) assert.deepEqual(errorsOf({ identity: { [key]: value } }), bad(key));
    clean({ identity: { [key]: "é日本語" } });
  }
  for (const key of ["organization", "tagline"]) {
    clean({ identity: { [key]: "" } });
    clean({ identity: { [key]: "x".repeat(256) } });
    assert.deepEqual(errorsOf({ identity: { [key]: "x".repeat(257) } }), bad(key));
  }
  clean({ identity: { monogram: "ABCD" } });
  clean({ identity: { emblem: "swallow" } });
  for (const emblem of ["bird", "", 3, null]) assert.deepEqual(errorsOf({ identity: { emblem } }), ["identity.emblem must be monogram or swallow"]);
  for (const template of ["classic", "corpo", "plate"]) {
    assert.ok(ARCC.renderSvg({ template, identity: { emblem: "swallow" } }).includes('data-arcc="emblem"'), template);
    assert.ok(!ARCC.renderSvg({ template }).includes('data-arcc="emblem"'), template);
  }
  assert.deepEqual(errorsOf({ identity: { monogram: "ABCDE" } }), bad("monogram"));
  const details = ["identity.details must be at most 3 lines of bounded, single-line text"];
  clean({ identity: { details: [] } });
  clean({ identity: { details: ["a", "b", "x".repeat(64)] } });
  for (const value of [["a", "b", "c", "d"], [""], ["x".repeat(65)], [5], "a", null, ["a\tb"]]) assert.deepEqual(errorsOf({ identity: { details: value } }), details);
  clean({ identity: { label: "An Agent Readable card" } });
  for (const value of ["", "   ", "x".repeat(49), 5]) assert.deepEqual(errorsOf({ identity: { label: value } }), bad("label"));
  assert.deepEqual(errorsOf({ identity: { label: "ARCC" } }), ["identity.label must say the card is agent-readable"]);
});

test("ct_005 the recipe URL is a canonical printable-ASCII HTTPS URL", () => {
  const message = "recipeUrl must be an absolute HTTPS URL in printable ASCII and canonical form";
  for (const url of [URL_OK, "https://example.invalid/", "https://example.invalid/a/b?x=1&y=2", "https://sub.example.invalid:8443/p", "https://[::1]/x", "https://xn--exmple-4nf.invalid/", "https://example.invalid/%C3%A9"]) {
    assert.equal(ARCC.isHttpsUrl(url), true, url);
    clean({ recipeUrl: url });
  }
  for (const url of ["http://example.invalid/", "javascript:alert(1)", "/card.md", "", "https://", "https://user@example.invalid/x", "https://example.invalid/x#frag",
    "https://example.invalid/a b", "https://example.invalid/a\\b", "https://example.invalid/\u0000", "https://example.invalid/é",
    "https://example.invalid/ca​rd.md", "https://example.invalid/‮dm.drac", "https://exаmple.invalid/card.md",
    "https://example.invalid/card­.md", "https://example.invalid", "https://EXAMPLE.invalid/", "https://example.invalid:443/", "https://example.invalid/a/../b",
    " https://example.invalid/", "https://example.invalid/" + "a".repeat(2030), 5, null, {}]) {
    assert.equal(ARCC.isHttpsUrl(url), false, JSON.stringify(url).slice(0, 60));
    assert.ok(errorsOf({ recipeUrl: url }).includes(message), JSON.stringify(url).slice(0, 60));
  }
});

test("ct_006 fonts are named roles and colors are opaque hexadecimal", () => {
  for (const display of ["sans", "condensed", "light", "serif"]) clean({ theme: { display } });
  assert.deepEqual(errorsOf({ theme: { display: "Arial" } }), ["theme.display must be one of sans, condensed, light, serif"]);
  assert.deepEqual(errorsOf({ theme: { text: "condensed" } }), ["theme.text must be one of sans, serif"]);
  for (const [section, key] of [["theme", "background"], ["theme", "foreground"], ["theme", "muted"], ["theme", "accent"], ["microprint", "ink"], ["microprint", "bar"]]) {
    for (const color of ["abc", "#abcd", "#a1b2c3d4", "#d6dbe300", "red", "", " #abc", 5, null, ["#abc"]]) {
      assert.deepEqual(errorsOf({ [section]: { [key]: color } }), [`${section}.${key} must be an opaque hexadecimal color`], `${key} ${color}`);
    }
  }
  clean({ theme: { accent: "#ABC" } });
});

test("ct_007 the canvas is an integer size up to 4096 with a bounded corner radius", () => {
  for (const [key, minimum] of [["width", 2100], ["height", 1200]]) {
    for (const value of [minimum, 4096]) clean({ canvas: { [key]: value }, microprint: { size: 20 } });
    for (const value of [minimum - 1, 4097, 2200.5, "2200", NaN, null]) {
      assert.ok(errorsOf({ canvas: { [key]: value } }).includes(`canvas.${key} must be an integer between ${minimum} and 4096`), `${key} ${value}`);
    }
  }
  for (const value of [0, 36.5, 96]) clean({ canvas: { cornerRadius: value } });
  for (const value of [-1, 97, NaN, "5", null]) assert.deepEqual(errorsOf({ canvas: { cornerRadius: value } }), ["canvas.cornerRadius is out of range"]);
});

test("ct_008 arc points and art settings are bounded", () => {
  for (const point of ["start", "c1", "c2", "end"]) {
    for (const value of [[2101, 5], [5, 1201], [-1, 5], [5], "5,5", [NaN, 5]]) {
      assert.deepEqual(errorsOf({ arc: { [point]: value } }), [`arc.${point} must contain two numeric coordinates inside the canvas`]);
    }
  }
  for (const motif of MOTIF_IDS) clean({ art: { motif } });
  assert.deepEqual(errorsOf({ art: { motif: "photo" } }), ["art.motif must be one of " + MOTIF_IDS.join(", ")]);
  for (const seed of [0, 999999]) clean({ art: { seed } });
  for (const seed of [-1, 1000000, 1.5, "3"]) assert.deepEqual(errorsOf({ art: { seed } }), ["art.seed must be an integer from 0 to 999999"]);
  for (const intensity of [0, 1]) clean({ art: { intensity } });
  for (const intensity of [-0.1, 1.1, "1", NaN]) assert.deepEqual(errorsOf({ art: { intensity } }), ["art.intensity is out of range"]);
});

test("ct_009 validation never throws and reports every problem in order", () => {
  const result = ARCC.validateConfig({ extra: 1, version: 3, template: "nope", identity: { name: "" }, recipeUrl: "http://x", theme: { display: "Arial" },
    microprint: { copies: 3 }, canvas: { width: 10 }, art: { intensity: 5 } });
  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "config contains an unsupported field", "version must be 1", "template must be one of " + TEMPLATE_IDS.join(", "),
    "identity.name must be bounded, single-line text", "recipeUrl must be an absolute HTTPS URL in printable ASCII and canonical form",
    "theme.display must be one of sans, condensed, light, serif", "microprint.copies must be 1 or 2",
    "canvas.width must be an integer between 2100 and 4096", "art.intensity is out of range"
  ]);
  assert.equal(result.config.version, 3);
  assert.deepEqual(Object.keys(result), ["valid", "errors", "config"]);
  for (const input of [null, undefined, [], "text", 5, { arc: 5 }, { arc: { start: undefined } }, { theme: { display: {} } }, { identity: { details: [{}] } }, { template: {} }]) {
    assert.doesNotThrow(() => ARCC.validateConfig(input), JSON.stringify(input));
  }
});

test("ct_010 the bootstrap text names the recipe URL and the read-only rule", () => {
  assert.equal(ARCC.bootstrapText({ recipeUrl: URL_OK }),
    "AGENT-READABLE CALLING CARD · READ https://example.invalid/card.md · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·");
});

test("ct_011 the rendered card is a deterministic escaped SVG carrying the identity text", () => {
  const identity = { name: "A&B <Co>", role: "\"Q\" 'S'", organization: "R & D", tagline: "T<1>", details: ["x<y", "a&b"], monogram: "&<", label: "Agent-readable <L>" };
  for (const template of TEMPLATE_IDS) {
    const input = { template, identity, recipeUrl: "https://example.invalid/c?a=1&b=2" };
    const svg = ARCC.renderSvg(input);
    assert.equal(svg, ARCC.renderSvg(input), template);
    assert.ok(svg.endsWith("</svg>\n"));
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="2100" height="1200" viewBox="0 0 2100 1200" role="img" aria-labelledby="title desc">\n'), template);
    assert.ok(svg.includes('<title id="title">A&amp;B &lt;Co&gt; — Agent-Readable Calling Card</title>'));
    assert.ok(svg.includes('<desc id="desc">A human-readable calling card with an inspectable microprinted ARCC bootstrap instruction.</desc>'));
    for (const text of ["A&amp;B &lt;Co&gt;", "&quot;Q&quot; &apos;S&apos;", "R &amp; D", "T&lt;1&gt;", "x&lt;y", "a&amp;b", "Agent-readable &lt;L&gt;"]) {
      assert.ok(svg.includes(">" + text) || svg.includes(text + "<"), `${template} ${text}`);
    }
    assert.ok(svg.includes("c?a=1&amp;b=2"));
    assert.ok(!/<script|<image|<foreignObject|<Co>|href="(?!#)|url\((?!#)/i.test(svg), template);
  }
});

test("ct_012 an invalid configuration is refused with every reason", () => {
  assert.throws(() => ARCC.renderSvg({ version: 0, recipeUrl: "http://x" }), error => error instanceof Error
    && error.message === "Invalid ARCC config:\n- version must be 1\n- recipeUrl must be an absolute HTTPS URL in printable ASCII and canonical form");
  assert.throws(() => ARCC.renderSvg(null), /Invalid ARCC config/);
  assert.doesNotThrow(() => ARCC.renderSvg());
});

test("ct_013 microprint and identity colors need a contrast of 4.5", () => {
  assert.equal(Number(ARCC.contrastRatio("#000", "#ffffff").toFixed(2)), 21);
  assert.equal(ARCC.contrastRatio("#123456", "#123456"), 1);
  assert.equal(Number(ARCC.contrastRatio("#767676", "#fff").toFixed(2)), 4.54);
  assert.deepEqual(errorsOf({ microprint: { ink: "#ffffff", bar: "#ffffff" } }), ["microprint ink and bar need a contrast of at least 4.5:1 (found 1.00:1)"]);
  assert.deepEqual(errorsOf({ microprint: { ink: "#777777", bar: "#ffffff" } }), ["microprint ink and bar need a contrast of at least 4.5:1 (found 4.47:1)"]);
  clean({ microprint: { ink: "#767676", bar: "#ffffff" } });
  for (const key of ["foreground", "muted"]) {
    assert.deepEqual(errorsOf({ theme: { background: "#000000", foreground: "#ffffff", muted: "#ffffff", [key]: "#333333" } }),
      [`theme.${key} and theme.background need a contrast of at least 4.5:1 (found 1.66:1)`]);
  }
});

test("ct_014 the microprint has a size floor relative to the canvas and bounded tracking and copies", () => {
  for (const size of [8, 12, 12.5]) clean({ microprint: { size } });
  for (const size of [7.9, 1, 0, 65, "12", NaN]) assert.deepEqual(errorsOf({ microprint: { size } }), ["microprint.size must be between 8 and 64"], String(size));
  assert.deepEqual(errorsOf({ canvas: { width: 4096 }, microprint: { size: 15 } }), ["microprint.size must be between 16 and 64"]);
  clean({ canvas: { width: 4096 }, microprint: { size: 16 } });
  for (const tracking of [0.02, 0.5]) clean({ microprint: { tracking, size: 8 } });
  for (const tracking of [0.01, 0.6, -1, "0.1"]) assert.deepEqual(errorsOf({ microprint: { tracking } }), ["microprint.tracking must be between 0.02 and 0.5"]);
  clean({ microprint: { copies: 2 } });
  for (const copies of [0, 3, "2", 1.5]) assert.deepEqual(errorsOf({ microprint: { copies } }), ["microprint.copies must be 1 or 2"]);
  assert.equal(ARCC.deliveredSize({ canvas: { width: 2100 }, microprint: { size: 14 } }, 1050), 7);
});

test("ct_015 a bootstrap that would not fit its carrier is refused", () => {
  const length = ARCC.bootstrapText({ recipeUrl: URL_OK }).length;
  for (const template of TEMPLATE_IDS) {
    const config = clean({ template, recipeUrl: URL_OK });
    const fit = ARCC.microprintFit(config);
    assert.equal(fit.fits, true);
    assert.equal(fit.needed, Math.ceil(length * 12 * (0.60205 + 0.14) + 12), template);
    const huge = { template, recipeUrl: URL_OK, microprint: { size: 34, tracking: 0.3 } };
    const report = ARCC.microprintFit(ARCC.validateConfig(huge).config);
    assert.equal(report.fits, false, template);
    assert.deepEqual(errorsOf(huge), [`microprint bootstrap does not fit its carrier (needs ${report.needed} px, has ${report.available} px)`]);
  }
  const long = "https://example.invalid/" + "a".repeat(400);
  assert.match(errorsOf({ recipeUrl: long })[0], /does not fit/);
  assert.match(errorsOf({ template: "arc", arc: { start: [0, 0], c1: [10, 10], c2: [20, 20], end: [30, 30] } })[0], /does not fit/);
});

test("ct_016 each copy sits whole on a solid bar drawn after all art", () => {
  for (const template of TEMPLATE_IDS) {
    for (const copies of [1, 2]) {
      const svg = ARCC.renderSvg({ template, recipeUrl: URL_OK, microprint: { copies, ink: "#010203", bar: "#fefdfc" } });
      const start = svg.indexOf('<g id="arcc-microprint">');
      assert.ok(start > 0, template);
      const layer = svg.slice(start);
      assert.equal(count(svg, ARCC.bootstrapText({ recipeUrl: URL_OK })), copies, template);
      assert.equal(count(layer, 'fill="#010203"'), copies, template);
      assert.equal(count(layer, 'data-arcc="bar"'), copies, template);
      assert.equal(count(layer, 'font-family="&apos;DejaVu Sans Mono&apos;, Menlo, Consolas, monospace"'), copies, template);
      assert.ok(!/opacity|filter|mask|clip-path/.test(layer), template);
      assert.equal(layer.indexOf("<g id=\"arcc-art\""), -1);
      assert.ok(svg.indexOf('<g id="arcc-art"') < start, template);
    }
  }
});

test("ct_017 every template, palette and motif renders a valid deterministic card", () => {
  assert.deepEqual(ARCC.TEMPLATES.map(t => t.id), TEMPLATE_IDS);
  assert.deepEqual(ARCC.MOTIFS, MOTIF_IDS);
  for (const template of ARCC.TEMPLATES) {
    assert.ok(template.name && template.description && template.palettes.length >= 3);
    template.palettes.forEach((palette, index) => clean(ARCC.preset(template.id, index)));
    for (const motif of MOTIF_IDS) {
      const input = { template: template.id, art: { motif, intensity: 1, seed: 424242 } };
      const svg = ARCC.renderSvg(input);
      assert.ok(Buffer.byteLength(svg) <= 200000, `${template.id} ${motif} ${Buffer.byteLength(svg)}`);
      assert.equal(svg, ARCC.renderSvg(input));
      assert.ok(!/NaN|undefined|Infinity/.test(svg), `${template.id} ${motif}`);
    }
  }
  for (const motif of MOTIF_IDS.slice(1)) {
    assert.notEqual(ARCC.renderSvg({ art: { motif, seed: 1 } }), ARCC.renderSvg({ art: { motif: "none" } }), motif);
  }
  assert.notEqual(ARCC.renderSvg({ art: { motif: "constellation", seed: 1 } }), ARCC.renderSvg({ art: { motif: "constellation", seed: 2 } }));
});

test("ct_018 long identity text is set smaller to fit and the label is not", () => {
  const sizeOf = (svg, text) => Number(new RegExp(`<text[^>]*font-size="([\\d.]+)"[^>]*>${text}<`).exec(svg)[1]);
  for (const template of TEMPLATE_IDS) {
    const short = ARCC.renderSvg({ template, identity: { name: "AB" } });
    const long = ARCC.renderSvg({ template, identity: { name: "W".repeat(60), label: "Agent-readable " + "x".repeat(30) } });
    assert.ok(sizeOf(long, "W".repeat(60)) < sizeOf(short, "AB") / 2, template);
    assert.equal(sizeOf(long, "Agent-readable " + "x".repeat(30)), sizeOf(short, "ARCC · AGENT-READABLE CALLING CARD"), template);
    if (template !== "classic") {
      const column = ARCC.renderSvg({ template, identity: { details: ["ab", "W".repeat(60)] } });
      assert.equal(sizeOf(column, "ab"), sizeOf(column, "W".repeat(60)), template);
    }
  }
});

test("ct_019 full-art templates cover the card and keep identity text on opaque panels", () => {
  const long = { name: "W".repeat(40), role: "W".repeat(60), organization: "W".repeat(60), tagline: "W".repeat(60), details: ["W".repeat(60), "b", "c"], label: "Agent-readable " + "x".repeat(30) };
  for (const template of ["flight", "signal"]) {
    for (const identity of [{}, long]) {
      const svg = ARCC.renderSvg({ template, identity });
      assert.ok(svg.includes('data-arcc="full-art" x="0" y="0" width="2100" height="1200"'), template);
      const panels = [...svg.matchAll(/<rect data-arcc="panel" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*fill="(#[\da-f]+)"\/>/gi)]
        .map(m => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], fill: m[5] }));
      assert.ok(panels.length >= 1, template);
      assert.ok(panels.every(p => p.fill === ARCC.validateConfig({ template }).config.theme.background));
      const layer = svg.slice(svg.indexOf('<g id="arcc-identity">'), svg.indexOf('<g id="arcc-microprint">'));
      const texts = [...layer.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)];
      assert.ok(texts.length >= 4);
      for (const [, x, y] of texts) assert.ok(panels.some(p => +x >= p.x && +x <= p.x + p.w && +y >= p.y && +y <= p.y + p.h), `${template} ${x},${y}`);
      assert.ok(svg.indexOf('data-arcc="panel"') > svg.indexOf('data-arcc="full-art"'));
    }
  }
});
