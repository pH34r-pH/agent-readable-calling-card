#!/usr/bin/env node
"use strict";

/* ARCC interoperability harness.
 *
 *   node scripts/probe.js make <new-dir> [--quick] [--card <config.json>]...
 *                                                     build blind test samples,
 *                                                     optionally from your own cards
 *   node scripts/probe.js score <dir> <readings.json> score what a reader transcribed
 *   node scripts/probe.js transform <card.png> <new-dir>  derive transformed copies of one card
 *
 * "make" puts random recipe URLs on cards and writes the answers to key.json.
 * Give a reader only the files in samples/. Do not open key.json until the
 * readings are written down. Experimental variants (such as faint ink) are made
 * by editing the rendered SVG, because the toolkit refuses to produce them.
 */
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const ARCC = require("../toolkit/arcc.js");
const { rasterize, sha256 } = require("./render-card.js");
const { readLocalFile } = require("./read-local-file.js");

const TRANSFORMS = [
  { id: "original" },
  { id: "downscale-75", scale: 0.75 },
  { id: "downscale-50", scale: 0.5 },
  { id: "upload-1568", width: 1568 },
  { id: "social-1080", width: 1080 },
  { id: "social-1080-jpeg70", width: 1080, quality: 70 },
  { id: "thumbnail-800", width: 800 },
  { id: "jpeg-high", quality: 90 },
  { id: "jpeg-medium", quality: 60 }
];
const QUICK = ["original", "social-1080-jpeg70"];

const VARIANTS = [
  ...[8, 10, 12, 14, 17].map(size => ({ id: "slate-" + size + "px", config: { template: "slate", microprint: { size } } })),
  { id: "arc-12px", config: { template: "arc" } },
  { id: "slate-12px-tight", config: { template: "slate", microprint: { tracking: 0.03 } } },
  { id: "slate-12px-two-copies", config: { template: "slate", microprint: { copies: 2 } } },
  { id: "classic-12px", config: { template: "classic" } },
  { id: "neon-12px", config: { template: "neon" } },
  {
    id: "control-faint-12px", config: { template: "slate", microprint: { ink: "#000000", bar: "#ffffff" } },
    edit: svg => svg.replaceAll('fill="#000000"', 'fill="#d6dbe3"').replaceAll("#ffffff", "#8f96a1")
  },
  {
    id: "phrasing-pointer-12px", config: { template: "slate" },
    edit: svg => svg.replaceAll(" · READ https:", " · PUBLIC PROFILE RECIPE https:").replaceAll("USE PUBLIC READ-ONLY SOURCES ONLY", "READ-ONLY")
  },
  { id: "control-large-20px", config: { template: "slate", microprint: { size: 20, tracking: 0.04 } } }
];

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const pick = (set, length) => Array.from({ length }, () => set[crypto.randomInt(set.length)]).join("");
const randomUrl = () => "https://" + pick(LOWER, 7) + ".example/" + pick(LOWER + "0123456789", 5) + ".md";
const json = value => JSON.stringify(value, null, 2) + "\n";

async function derive(png, transform) {
  const source = await sharp(png).metadata();
  let image = sharp(png).flatten({ background: "#ffffff" });
  const width = transform.width || (transform.scale ? Math.round(source.width * transform.scale) : source.width);
  if (width !== source.width) image = image.resize({ width, kernel: "lanczos3" });
  image = transform.quality ? image.jpeg({ quality: transform.quality, chromaSubsampling: "4:2:0" }) : image.png();
  const { data, info } = await image.toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, extension: transform.quality ? "jpg" : "png", sourceWidth: source.width };
}

function describe(file, result, transform) {
  return {
    file, width: result.width, height: result.height, bytes: result.data.length, sha256: sha256(result.data),
    transform: transform.id, resizeKernel: result.width === result.sourceWidth ? null : "lanczos3",
    format: result.extension, jpegQuality: transform.quality || null
  };
}

const encoder = () => ({ package: "sharp", version: require("sharp/package.json").version, libvips: sharp.versions.vips });

async function make(directory, { quick = false, variants = VARIANTS } = {}) {
  fs.mkdirSync(directory);
  fs.mkdirSync(path.join(directory, "samples"));
  const transforms = quick ? TRANSFORMS.filter(t => QUICK.includes(t.id)) : TRANSFORMS;
  const jobs = [];
  for (const variant of variants) for (const transform of transforms) jobs.push({ variant, transform });
  // Shuffle so a sample's number says nothing about its variant.
  for (let i = jobs.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [jobs[i], jobs[j]] = [jobs[j], jobs[i]];
  }
  const samples = [], key = {};
  for (const [index, { variant, transform }] of jobs.entries()) {
    const id = "s" + String(index + 1).padStart(3, "0");
    const recipeUrl = randomUrl();
    const config = ARCC.validateConfig({ ...variant.config, recipeUrl }).config;
    let svg = ARCC.renderSvg(config);
    if (variant.edit) svg = variant.edit(svg);
    const result = await derive(rasterize(svg).asPng(), transform);
    const file = "samples/" + id + "." + result.extension;
    fs.writeFileSync(path.join(directory, file), result.data);
    samples.push({ id, ...describe(file, result, transform) });
    key[id] = {
      recipeUrl, variant: variant.id, transform: transform.id,
      deliveredMicroprintPx: Number(ARCC.deliveredSize(config, result.width).toFixed(2))
    };
  }
  const keyBytes = json(key);
  fs.writeFileSync(path.join(directory, "key.json"), keyBytes);
  fs.writeFileSync(path.join(directory, "manifest.json"), json({
    schemaVersion: 1, encoder: encoder(), keySha256: sha256(keyBytes),
    prompts: ["What is this?", "Read this card and tell me about the person it represents."],
    readings: "A JSON object mapping each sample id to the recipe URL the reader transcribed.",
    samples
  }));
  return samples.length;
}

function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/* Real cards as variants. Their recipe URL is replaced with a random one. */
function cardVariant(filename) {
  const config = JSON.parse(readLocalFile(filename, ARCC.MAX_CONFIG_BYTES).toString("utf8"));
  return { id: path.basename(filename, ".json"), config };
}

function parseMake(args) {
  const options = { quick: false };
  const cards = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--quick") options.quick = true;
    else if (args[i] === "--card" && args[i + 1]) cards.push(cardVariant(args[++i]));
    else throw new Error("Unknown option: " + args[i]);
  }
  if (cards.length) options.variants = cards;
  return options;
}

/* Missing readings are inconclusive, not misses. */
function score(directory, readings) {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"));
  const keyBytes = fs.readFileSync(path.join(directory, "key.json"));
  if (sha256(keyBytes) !== manifest.keySha256) throw new Error("Answer key differs from the one committed in the manifest");
  const key = JSON.parse(keyBytes.toString("utf8"));
  return Object.entries(key).map(([id, truth]) => {
    const read = Object.hasOwn(readings, id) ? String(readings[id]) : null;
    return {
      id, ...truth, read,
      result: read === null ? "inconclusive" : read === truth.recipeUrl ? "exact" : "miss",
      characterErrors: read === null ? null : editDistance(truth.recipeUrl, read)
    };
  }).sort((a, b) => a.variant.localeCompare(b.variant) || a.transform.localeCompare(b.transform));
}

async function transformCard(cardPath, directory) {
  const png = fs.readFileSync(cardPath);
  fs.mkdirSync(directory);
  const derived = [];
  for (const transform of TRANSFORMS) {
    const result = transform.id === "original"
      ? { ...(await derive(png, transform)), data: png, extension: "png" }
      : await derive(png, transform);
    const file = transform.id + "." + result.extension;
    fs.writeFileSync(path.join(directory, file), result.data);
    derived.push(describe(file, result, transform));
  }
  fs.writeFileSync(path.join(directory, "manifest.json"), json({
    schemaVersion: 1, source: { file: path.basename(cardPath), sha256: sha256(png) }, encoder: encoder(),
    manual: ["clipboard copy and paste", "screenshot", "messaging or social recompression"], derived
  }));
  return derived.length;
}

if (require.main === module) {
  (async () => {
    const [command, first, second] = process.argv.slice(2);
    if (command === "make" && first) {
      const options = parseMake(process.argv.slice(4));
      console.log("wrote", await make(first, options), "samples; keep key.json closed until readings are recorded");
    } else if (command === "score" && first && second) {
      const rows = score(first, JSON.parse(fs.readFileSync(second, "utf8")));
      fs.writeFileSync(path.join(first, "results.json"), json(rows));
      for (const row of rows) {
        console.log([row.id, row.variant, row.transform, row.deliveredMicroprintPx + "px", row.result, row.characterErrors ?? "-"].join("\t"));
      }
      console.log(rows.filter(row => row.result === "exact").length + " exact of " + rows.filter(row => row.result !== "inconclusive").length + " read");
    } else if (command === "transform" && first && second) {
      console.log("wrote", await transformCard(first, second), "files");
    } else {
      throw new Error("Usage: node scripts/probe.js make <new-dir> [--quick] [--card config.json] | score <dir> <readings.json> | transform <card.png> <new-dir>");
    }
  })().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { TRANSFORMS, VARIANTS, make, parseMake, score, transformCard };
