// tests/uf-f1-look.test.mjs -- the shared look of batch uf, track f1 (the owner's usability review, 2026-11-26): what
// core/ui/base.css and the form kit draw for every page. Read from the stylesheet and the kit, no browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../core/ui/base.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
/** The declarations of the rule whose selector list is exactly `sel` (outside @media), as { prop: value }. */
const rule = (sel) => {
  const flat = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const re = new RegExp(`(?:^|\\})\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`, "m");
  const m = flat.match(re);
  assert.ok(m, `base.css has a rule for ${sel}`);
  return Object.fromEntries(m[1].split(";").map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(":"); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; }));
};
/** A token's value in the light :root block, the dark media block and the [data-theme="dark"] block. */
const token = (name) => {
  const val = (block) => block.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i"))?.[1];
  const light = val(css.match(/:root\s*\{([^}]*)\}/)[1]);
  const dark = val(css.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/)[1]);
  const media = val(css.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/)[1]);
  return { light, dark, media };
};
const lum = (hex) => { const [r, g, b] = hex.slice(1).match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// ---------------------------------------------------------------------------------------------------- item 1 (p1-08)
test("item 1: a chosen chip is a tint with an accent edge, never the solid accent of the one filled button", () => {
  const on = rule(".chip.on");
  assert.equal(on.background, "var(--accent-soft)");
  assert.equal(on["border-color"], "var(--accent)");
  assert.equal(on.color, "var(--accent-ink)");
  assert.ok(Number(on["font-weight"]) > 600, "heavier than a chip that is not chosen (600)");
  assert.match(on["box-shadow"], /inset 0 0 0 1px var\(--accent\)/, "the 2 px edge is drawn inside: the edge adds no width");
  assert.ok(!/var\(--on-accent\)/.test(on.color) && !/^var\(--accent\)$/.test(on.background), "not the filled button's paint");
  // the button keeps the solid accent: the one filled thing on a screen
  const btn = rule("button, .btn");
  assert.equal(btn.background, "var(--accent)");
});

test("item 1: the chosen chip's words read at 4.5:1 or more on its tint, light and dark", () => {
  const ink = token("--accent-ink"), soft = token("--accent-soft");
  for (const k of ["light", "dark", "media"]) {
    assert.ok(ink[k] && soft[k], `tokens found (${k})`);
    assert.ok(contrast(ink[k], soft[k]) >= 4.5, `${k}: ${contrast(ink[k], soft[k]).toFixed(2)}:1`);
  }
});
