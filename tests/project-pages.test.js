"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { stageSite, checkSite } = require("../scripts/project-pages.js");
const manifest = require("../releases/project/release.json");
const now = Date.parse(manifest.issuedAt);

function destination(t) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "arcc-pages-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  return path.join(tmp, "site");
}

test("Pages stages only approved files and detects substitutions on readback", async t => {
  const site = destination(t);
  assert.equal(stageSite(site, now).layoutEvidence.result, "byte-match");
  assert.deepEqual(fs.readdirSync(site).sort(), [
    "arcc-project-v1.pub.pem", "card.json", "card.manifest.json", "card.md", "card.png",
    "card.svg", "index.html", "release.json", "release.sig", "sources", "toolkit"
  ]);
  assert.deepEqual(fs.readdirSync(path.join(site, "sources")), ["readme.md"]);
  assert.deepEqual(fs.readdirSync(path.join(site, "toolkit")).sort(), ["arcc.js", "studio", "tokens.css"]);
  assert.deepEqual(fs.readdirSync(path.join(site, "toolkit/studio")), ["index.html"]);
  assert.throws(() => stageSite(site, now), /EEXIST/);
  const base = "https://ph34r-ph.github.io/agent-readable-calling-card/";
  const request = async (url, options) => {
    assert.ok(url.startsWith(base));
    assert.equal(options.credentials, "omit");
    const file = url.slice(base.length);
    const type = file === "card.png" ? "image/png" : "text/markdown";
    return new Response(fs.readFileSync(path.join(site, file)), { headers: { "Content-Type": type } });
  };
  const check = () => checkSite({ request, clock: () => now });
  const result = await check();
  assert.equal(result.webEvidence.result, "byte-match");
  assert.equal(result.cardEvidence.cardUrl, base + "card.png");
  assert.equal(result.cardEvidence.sha256, require("../releases/project/card.manifest.json").outputs.png.sha256);
  fs.appendFileSync(path.join(site, "release.sig"), "x");
  await assert.rejects(check, /Unexpected bytes in release.sig/);
});

test("Pages refuses to prepare an expired project card", t => {
  assert.throws(() => stageSite(destination(t), Date.parse(manifest.expiresAt)), /validity window/);
});
