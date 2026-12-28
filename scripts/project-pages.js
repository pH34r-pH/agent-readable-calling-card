"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { verifyRelease, checkDigest, readBundleFile, requireCondition } = require("./verify-release.js");
const { verifyWebRelease } = require("./verify-web-release.js");
const { verifyWebCard } = require("./verify-web-card.js");

// Review these pins separately from the signed files when renewing the project card.
const SITE = "https://ph34r-ph.github.io/agent-readable-calling-card/";
const REVISION = "4fc0c77b9405831d3073ce6ed1173817e8632723";
const MANIFEST = "5008c419a8393fb34320163063ed2b2a80433d9fc15bd3fe631ab7b34239adb3";
const KEY = "arcc-project-v1.pub.pem";
const KEY_SHA = "a4e8817012860405f5043b751fb1caa93dddb472a4e3e2dc41257b9c8f5c200e";
const ROOT = path.resolve(__dirname, "..");
const RELEASES = path.join(ROOT, "releases");
const BUNDLE = path.join(RELEASES, "project");
const FILES = ["card.json", "card.md", "card.svg", "card.png", "card.manifest.json",
  "sources/readme.md", "release.json", "release.sig"];

function trustedKey() {
  const pem = readBundleFile(RELEASES, KEY, 4096);
  checkDigest(pem, KEY_SHA, "Project public key");
  return { pem, key: crypto.createPublicKey(pem) };
}

function stageSite(site, now = Date.now()) {
  const { pem, key } = trustedKey();
  // Verify the exact bytes to be uploaded while the bundle inventory is still sealed.
  fs.mkdirSync(site);
  fs.mkdirSync(path.join(site, "sources"));
  for (const file of FILES) fs.copyFileSync(path.join(BUNDLE, file), path.join(site, file));
  const receipt = verifyRelease(site, key, REVISION, now, true);
  requireCondition(receipt.manifestSha256 === MANIFEST, "Unexpected project manifest");
  const manifest = JSON.parse(fs.readFileSync(path.join(site, "release.json")));
  requireCondition(manifest.recipe.url === SITE + "card.md" && manifest.recipe.redirectTarget === null,
    "Unexpected project recipe destination");
  for (const ext of ["json", "md"]) {
    const input = fs.readFileSync(path.join(ROOT, "toolkit", "card.project." + ext));
    requireCondition(input.equals(fs.readFileSync(path.join(site, "card." + ext))), "Project input changed");
  }
  fs.writeFileSync(path.join(site, KEY), pem, { flag: "wx" });
  fs.mkdirSync(path.join(site, "toolkit/studio"), { recursive: true });
  for (const file of ["index.html", "toolkit/arcc.js", "toolkit/tokens.css", "toolkit/studio/index.html"]) {
    fs.copyFileSync(path.join(ROOT, file), path.join(site, file));
  }
  return receipt;
}

async function checkSite({ request = fetch, clock = Date.now } = {}) {
  const { key, pem } = trustedKey();
  const args = [BUNDLE, key, REVISION, MANIFEST];
  const recipe = await verifyWebRelease(...args, new URL(SITE).origin, { request, clock });
  const card = await verifyWebCard(...args, SITE + "card.png", { request, clock });
  for (const file of [...FILES, KEY]) {
    if (file === "card.md" || file === "card.png") continue;
    const expected = file === KEY ? pem : fs.readFileSync(path.join(BUNDLE, file));
    const response = await request(SITE + file, {
      redirect: "error", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(15000)
    });
    requireCondition(response.status === 200 && response.body, "Missing file " + file);
    let offset = 0;
    for await (const chunk of response.body) {
      requireCondition(expected.subarray(offset, offset + chunk.length).equals(chunk), "Unexpected bytes in " + file);
      offset += chunk.length;
    }
    requireCondition(offset === expected.length, "Incomplete file " + file);
  }
  return { ...recipe, cardEvidence: card.cardEvidence };
}

if (require.main === module) {
  (async () => {
    const mode = process.argv[2];
    requireCondition(process.argv.length === 3 && ["stage", "check"].includes(mode),
      "Usage: node scripts/project-pages.js stage|check");
    console.log(JSON.stringify(mode === "stage" ? stageSite(path.join(ROOT, "_site")) : await checkSite()));
  })().catch(error => {
    console.error("Project Pages verification failed:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { stageSite, checkSite };
