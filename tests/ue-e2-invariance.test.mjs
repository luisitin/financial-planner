// tests/ue-e2-invariance.test.mjs -- usability track ue/e2 changed words and layout on Your month's other pages, never a
// figure: compute() of each of those pages gives what it gave at 521adb8 over every invented household (digests written by
// `node tests/ue-e2-invariance.mjs <a checkout of 521adb8>` into tests/ue-e2-invariance.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { digests } from "./ue-e2-invariance.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
test("every compute() of Your month's other pages is what it was before track ue/e2, over every invented household", async () => {
  const want = JSON.parse(fs.readFileSync(path.join(here, "ue-e2-invariance.json"), "utf8"));
  const got = await digests(path.join(here, ".."));
  assert.deepEqual(Object.keys(got).sort(), Object.keys(want).sort(), "the same households");
  for (const name of Object.keys(want)) assert.deepEqual(got[name], want[name], name);
});
