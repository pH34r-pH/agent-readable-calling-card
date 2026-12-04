# Writing a recipe

Copy [`card.md`](card.md), replace every example value, and delete lines you do
not need. Everything left in the file is read by assistants, so keep authoring
notes here and out of the recipe.

## Fields

| Recipe line | Guidance |
| --- | --- |
| `Recipe` | The exact URL printed in the card's microprint. |
| `Card image` | The canonical image URL, if the card is published. |
| `Updated` | The date you last reviewed the recipe, as `YYYY-MM-DD`. |
| `Name` | Your public name as written. Aligns with vCard `FN` and Schema.org `Person.name`. This or `Display name` must match the name on the card. |
| `Display name` | An optional alternate name (`alternateName`). |
| `Pronouns` | Optional. Without it, assistants are asked nothing and should use your name. |
| `Primary role` | A current job or position (vCard `TITLE`, Schema.org `jobTitle`). vCard `ROLE` means a function in a particular situation. |
| `Canonical site` | Your public identity site (`url`). It is distinct from the recipe URL. |

## Choosing sources

List the smallest useful set and prefer first-party pages. In `Use for`, say
what each source can support. A project, employer or evidence link does not by
itself show that the page is about you. Host the recipe on your canonical site's
origin, or link to it from that site, so assistants can tell you published it.

## Check before publishing

```sh
node scripts/lint-recipe.js path/to/card.md path/to/card.json
```

The lint requires the sections and header lines above, canonical HTTPS source
URLs, a name that matches the card and no leftover template values. Release
staging runs the same check.
