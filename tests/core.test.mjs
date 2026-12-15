// The Garnish core (src/core) is a copy of the site's (TheGarnish/src/core), made there by
// `npm run core`. It is changed only in the site: an edit here would be lost at the next copy
// and the two products would drift apart again. CORE.json holds the site's commit and a sha256
// of every file; this test refuses a copy that no longer matches it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CORE = fileURLToPath(new URL("../src/core/", import.meta.url));
const SRC = fileURLToPath(new URL("../src/", import.meta.url));

function files(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push(relative(dir, p).split(sep).join("/"));
    }
  };
  walk(dir);
  return out.filter((f) => f !== "CORE.json").sort();
}

const HOW = "The core is changed in TheGarnish (src/core), then copied here with `npm run core` there.";

test("src/core is the site's copy, unedited", () => {
  const stamp = JSON.parse(readFileSync(join(CORE, "CORE.json"), "utf8"));
  assert.equal(stamp.from, "TheGarnish");
  assert.deepEqual(files(CORE), Object.keys(stamp.files).sort(), `files added or removed in src/core. ${HOW}`);
  for (const f of files(CORE)) {
    const sha = createHash("sha256").update(readFileSync(join(CORE, f))).digest("hex");
    assert.equal(sha, stamp.files[f], `src/core/${f} was edited here. ${HOW}`);
  }
});

test("the old copies of the core are gone, and nothing imports them", () => {
  const OLD = ["lib/types.ts", "lib/balance.ts", "lib/themeKit.ts", "lib/zero.ts", "data/cocktails.ts", "data/ingredients.ts", "data/ingredientsMore.ts", "data/worlds.ts", "components/glassSvg.tsx", "components/Logo.tsx"];
  for (const f of OLD) assert.ok(!existsSync(join(SRC, f)), `src/${f} is back: use src/core`);
  const re = new RegExp(`["']@/(${OLD.map((f) => f.replace(/\.tsx?$/, "").replace("/", "\\/")).join("|")})(\\.tsx?)?["']`);
  for (const f of files(SRC).filter((x) => /\.tsx?$/.test(x) && !x.startsWith("core/"))) {
    assert.ok(!re.test(readFileSync(join(SRC, f), "utf8")), `src/${f} imports an old copy of the core`);
  }
});
