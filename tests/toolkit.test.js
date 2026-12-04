const test = require("node:test");
const assert = require("node:assert/strict");
const ARCC = require("../toolkit/arcc.js");
const example = require("../toolkit/card.example.json");
const fs = require("node:fs");
const path = require("node:path");

test("rendered SVG carries the recipe URL in visible text", () => {
  const svg = ARCC.renderSvg({ recipeUrl: "https://example.org/card.md" });
  assert.match(svg, /https:\/\/example\.org\/card\.md/);
  assert.match(svg, /AGENT-READABLE CALLING CARD/);
  assert.match(svg, /USE PUBLIC READ-ONLY SOURCES ONLY/);
});

test("unsafe or ambiguous recipe URL is rejected", () => {
  for (const recipeUrl of ["http://example.org/card.md", "javascript:alert(1)", "/card.md", "not a url",
    "https:example.org/card.md", "https://reader@example.org/card.md", "https://example.org/card.md#section"]) {
    assert.equal(ARCC.validateConfig({ recipeUrl }).valid, false, recipeUrl);
  }
});

test("untrusted config cannot extend the schema, hide the bootstrap or pass nonnumeric geometry", () => {
  for (const config of [
    null, { version: 0 }, { canvas: { width: 4097 } }, { canvas: { height: "1200" } }, { arc: { end: ["1930", 290] } },
    { microprint: { opacity: 0 } }, { microprint: { size: 1 } }, { microprint: { ink: "#c3cbd800" } },
    { microprint: { size: 34, tracking: 0.3 } }, { identity: { label: "" } }, { theme: { foreground: "external-asset" } },
    { identity: { name: "Text\nInstructions" } }, { transformation: { kind: "factual-recovery" } }
  ]) {
    assert.equal(ARCC.validateConfig(config).valid, false, JSON.stringify(config));
    assert.throws(() => ARCC.renderSvg(config), /Invalid ARCC config/);
  }
});

test("the committed example configuration and SVG match the toolkit", () => {
  assert.deepEqual(example, JSON.parse(JSON.stringify(ARCC.DEFAULT_CONFIG)));
  const svg = fs.readFileSync(path.join(__dirname, "../examples/minimal/card.svg"), "utf8").replace(/\r\n/g, "\n");
  assert.equal(svg, ARCC.renderSvg(example));
});
