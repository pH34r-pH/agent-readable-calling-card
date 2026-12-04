#!/usr/bin/env node
"use strict";

const { isHttpsUrl, MAX_CONFIG_BYTES, validateConfig } = require("../toolkit/arcc.js");
const { readLocalFile } = require("./read-local-file.js");

const SECTIONS = ["For assistants", "Identity", "Sources", "Rules", "Output"];
const fold = value => value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLocaleLowerCase("en-US");

function section(lines, title) {
  const start = lines.indexOf("## " + title);
  if (start < 0) return null;
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return lines.slice(start + 1, end < 0 ? lines.length : end);
}

/* Structural checks for a recipe about to be published. Returns a list of problems. */
function lintRecipe(text, { recipeUrl, name }) {
  const errors = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const header = key => lines.filter(line => line.startsWith(key + ": ")).map(line => line.slice(key.length + 2).trim());

  if (!lines[0].startsWith("# ")) errors.push("recipe must begin with a title");
  if (!lines.includes("ARCC-Version: 0")) errors.push("recipe must declare ARCC-Version: 0");
  const declared = header("Recipe");
  if (declared.length !== 1 || declared[0] !== recipeUrl) errors.push("recipe must state its own URL as the card prints it");
  const updated = header("Updated");
  if (updated.length !== 1 || !/^\d{4}-\d{2}-\d{2}$/u.test(updated[0]) ||
      Number.isNaN(Date.parse(updated[0])) || new Date(updated[0]).toISOString().slice(0, 10) !== updated[0]) {
    errors.push("recipe must have an Updated: YYYY-MM-DD line");
  }
  for (const title of SECTIONS) {
    if (!section(lines, title)) errors.push("recipe is missing the section: " + title);
  }

  const identity = section(lines, "Identity") || [];
  const names = identity.map(line => /^- \*\*(?:Name|Display name):\*\* (.+)$/u.exec(line)).filter(Boolean).map(match => fold(match[1]));
  if (!identity.some(line => line.startsWith("- **Name:** "))) errors.push("recipe identity needs a Name line");
  else if (!names.includes(fold(name))) errors.push("neither Name nor Display name matches the name on the card");

  const rows = (section(lines, "Sources") || []).filter(line => line.startsWith("|")).slice(2);
  if (!rows.length) errors.push("recipe needs a table of at least one source");
  for (const row of rows) {
    const url = (row.split("|")[2] || "").trim().replace(/^<(.*)>$/u, "$1");
    if (!isHttpsUrl(url)) errors.push("source URLs must be canonical HTTPS: " + (url || "(empty)"));
  }

  const leftovers = [
    [/Example Person/u, "Example Person"],
    [/github\.com\/example(?![\w-])/u, "github.com/example"],
    [/\(optional/u, "(optional ...)"],
    [/<!--/u, "an HTML comment"],
    [/\bTODO\b|YYYY-MM-DD|<(?!https:\/\/)[a-z][^>\n]*>/iu, "a placeholder"]
  ];
  if (!/^https:\/\/example\.com\//u.test(recipeUrl)) leftovers.push([/\bexample\.com\b/u, "example.com"]);
  for (const [pattern, label] of leftovers) {
    if (pattern.test(text)) errors.push("recipe still contains template text: " + label);
  }
  return errors;
}

if (require.main === module) {
  try {
    const [recipePath, configPath] = process.argv.slice(2);
    if (!recipePath || !configPath) throw new Error("Usage: node scripts/lint-recipe.js card.md card.json");
    const config = validateConfig(JSON.parse(readLocalFile(configPath, MAX_CONFIG_BYTES).toString("utf8")));
    if (!config.valid) throw new Error("Invalid ARCC config: " + config.errors.join("; "));
    const text = new TextDecoder("utf-8", { fatal: true }).decode(readLocalFile(recipePath, 256 * 1024));
    const errors = lintRecipe(text, { recipeUrl: config.config.recipeUrl, name: config.config.identity.name });
    if (errors.length) throw new Error("Recipe problems:\n- " + errors.join("\n- "));
    console.log("recipe ok");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { lintRecipe };
