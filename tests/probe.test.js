const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { TRANSFORMS, VARIANTS, make, parseMake, score, transformCard } = require("../scripts/probe.js");
const { renderCard, sha256 } = require("../scripts/render-card.js");

function temporary(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "arcc-probe-test-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));

test("every variant builds a blind sample whose answer is committed but not published", async t => {
  const out = path.join(temporary(t), "run");
  assert.equal(await make(out, { quick: true }), VARIANTS.length * 2);
  const manifest = read(path.join(out, "manifest.json"));
  const key = read(path.join(out, "key.json"));
  assert.equal(manifest.keySha256, sha256(fs.readFileSync(path.join(out, "key.json"))));
  assert.doesNotMatch(JSON.stringify(manifest), /\.example\//);
  assert.equal(new Set(Object.values(key).map(entry => entry.recipeUrl)).size, manifest.samples.length);
  for (const sample of manifest.samples) {
    assert.equal(sha256(fs.readFileSync(path.join(out, sample.file))), sample.sha256);
    assert.match(sample.file, /^samples\/s\d{3}\.(png|jpg)$/);
    assert.equal(sample.width, sample.transform === "original" ? 2100 : 1080);
  }
  const ids = Object.keys(key);
  const readings = { [ids[0]]: key[ids[0]].recipeUrl, [ids[1]]: key[ids[1]].recipeUrl.replace(".md", ".mb") };
  const rows = score(out, readings);
  assert.deepEqual(rows.find(row => row.id === ids[0]).result, "exact");
  assert.deepEqual([rows.find(row => row.id === ids[1]).result, rows.find(row => row.id === ids[1]).characterErrors], ["miss", 1]);
  assert.equal(rows.filter(row => row.result === "inconclusive").length, ids.length - 2);
  fs.appendFileSync(path.join(out, "key.json"), " ");
  assert.throws(() => score(out, readings), /Answer key differs/);
});

test("one card yields the transformation matrix with recorded sizes", async t => {
  const directory = temporary(t);
  const card = path.join(directory, "card.png");
  fs.writeFileSync(card, renderCard(Buffer.from("{}"), "card.json").png);
  const out = path.join(directory, "derived");
  assert.equal(await transformCard(card, out), TRANSFORMS.length);
  const manifest = read(path.join(out, "manifest.json"));
  const byId = Object.fromEntries(manifest.derived.map(entry => [entry.transform, entry]));
  assert.equal(byId.original.sha256, manifest.source.sha256);
  assert.deepEqual([byId["downscale-50"].width, byId["downscale-50"].height], [1050, 600]);
  assert.equal(byId["social-1080-jpeg70"].jpegQuality, 70);
});

test("a real card can be sampled with its recipe URL replaced", async t => {
  const directory = temporary(t);
  const card = path.join(directory, "mine.json");
  fs.writeFileSync(card, JSON.stringify({ template: "flight", recipeUrl: "https://invented.invalid/card.md" }));
  const options = parseMake(["--quick", "--card", card]);
  assert.deepEqual(options.variants.map(v => v.id), ["mine"]);
  const out = path.join(directory, "run");
  assert.equal(await make(out, options), 2);
  const key = read(path.join(out, "key.json"));
  assert.ok(Object.values(key).every(entry => entry.variant === "mine" && entry.recipeUrl.includes(".example/")));
  assert.throws(() => parseMake(["--nope"]), /Unknown option/);
});
