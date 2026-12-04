const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { lintRecipe } = require("../scripts/lint-recipe.js");

const template = fs.readFileSync(path.join(__dirname, "../templates/card.md"), "utf8").replace(/\r\n/g, "\n");
const card = { recipeUrl: "https://invented.invalid/card.md", name: "INVENTED NAME" };
const finished = template
  .replaceAll("https://example.com/", "https://invented.invalid/")
  .replaceAll("Example Person", "Invented Name")
  .replace("https://github.com/example", "https://github.com/invented-name")
  .replace(/^- \*\*Pronouns:\*\*.*\n/mu, "");

test("a filled-in template passes the recipe lint", () => {
  assert.deepEqual(lintRecipe(finished, card), []);
});

test("an untouched template is refused", () => {
  const errors = lintRecipe(template, card);
  for (const part of ["own URL", "matches the name", "Example Person", "github.com/example", "(optional", "example.com"]) {
    assert.ok(errors.some(error => error.includes(part)), part);
  }
});

test("the template carries no authoring notes", () => {
  assert.doesNotMatch(template, /vCard|Schema\.org|List the smallest/u);
});

test("missing sections, unsafe sources, bad dates and other names are reported", () => {
  for (const [change, expected] of [
    [text => text.replace("## Rules", "## Notes"), /missing the section: Rules/],
    [text => text.replace("| https://github.com/invented-name |", "| http://github.com/invented-name |"), /canonical HTTPS/],
    [text => text.replace("Updated: 2026-12-01", "Updated: 2026-13-45"), /Updated/],
    [text => text.replaceAll("Invented Name", "Someone Else"), /matches the name/],
    [text => text + "\n<!-- note to self -->\n", /HTML comment/],
    [text => text + "\nContact: <your email>\n", /placeholder/]
  ]) {
    assert.ok(lintRecipe(change(finished), card).some(error => expected.test(error)), String(expected));
  }
});
