// tests/va-a9-words-back.mjs -- what usability batch va, track a9 (2026-11-26 review: p12-13, p12-09) added on purpose to two
// report computes, taken back out for the older invariance tests that digest whole compute outputs:
//   - reports/tax: `retirement.unknown` (Tax projection's "we can't say yet", only for a plan with nothing saved for retirement);
//   - reports/annual-review: each next step's `wait` (a Plan health part not scored yet, left out of "What N holds").
// Both are additions: every other byte, and every figure, is still checked against the stored digest. tests/va-a9-reports-true.test.mjs
// pins the new fields. No figure is put back: fields only.

/** `out` as the compute of `key` gave it before a9 (a copy; any other key is returned as it is). */
export function a9Back(key, out) {
  if (!out || typeof out !== "object") return out;
  if (key === "reports/tax" && out.retirement && typeof out.retirement === "object" && "unknown" in out.retirement) {
    const { unknown, ...retirement } = out.retirement; void unknown;
    return { ...out, retirement };
  }
  if (key === "reports/annual-review" && Array.isArray(out.ahead?.steps) && out.ahead.steps.some((s) => s && "wait" in s)) {
    return { ...out, ahead: { ...out.ahead, steps: a9StepsBack(out.ahead.steps) } };
  }
  return out;
}

/** The Annual review's next steps (`ahead.steps`) as they were before a9: each without `wait`. Anything else is returned as it is. */
export function a9StepsBack(steps) {
  if (!Array.isArray(steps) || !steps.some((s) => s && typeof s === "object" && "wait" in s)) return steps;
  return steps.map((s) => { if (!s || typeof s !== "object" || !("wait" in s)) return s; const { wait, ...rest } = s; void wait; return rest; });
}
