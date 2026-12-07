// modules/ai/health.js -- shared by Ask the plan, Settings and the Dashboard's Ask tile: is the AI helper answering, and if
// not, why, in words that fit where it runs (Ollama on the PC, another service, or turned off on the PC itself). Before,
// each page said its own thing: Settings "Working" while Ask said "not answering", "open Ollama" for another service, and
// "turned off in Settings" when only the PC's planner.properties could turn it back on.

/**
 * aiHealth(ai) -> { st: "on"|"off"|"unreachable"|"no models"|"model missing", provider, model, source, baseUrl, detail? }
 * The configured model must be one the helper lists ("qwen3.5:9b", or a bare name that matches "name:latest" or "name:tag").
 */
export async function aiHealth(ai) {
  let s;
  try { s = await ai.settings(); } catch (e) { return { st: "unreachable", provider: "ollama", detail: e?.message ?? String(e) }; }
  const base = { provider: s.provider, model: s.model, source: s.source, baseUrl: s.baseUrl };
  if (s.provider === "none") return { ...base, st: "off" };
  let models;
  try { models = await ai.models(); } catch (e) { return { ...base, st: "unreachable", detail: e?.message ?? String(e) }; }
  if (!models.length) return { ...base, st: "no models" };
  const want = String(s.model || "");
  if (want && !models.some((m) => m === want || m.split(":")[0] === want)) return { ...base, st: "model missing", detail: `Installed: ${models.slice(0, 6).join(", ")}${models.length > 6 ? "..." : ""}.` };
  return { ...base, st: "on", model: want || models[0] };
}

/** One word for Settings' fold. */
export const healthWord = (h) => ({ on: "Working", off: "Off", "no models": "No model yet", "model missing": "Model missing" })[h.st] ?? "Not answering";

/** Why it is not answering and what to do, in plain words; `settingsHelp` is false when Settings cannot fix it (the PC turned it off). */
export function healthWords(h) {
  const other = h.provider === "openai";
  const where = other ? `The AI service${h.baseUrl ? ` at ${String(h.baseUrl).replace(/^https?:\/\//, "").replace(/\/.*$/, "")}` : ""}` : "The AI helper on your computer";
  if (h.st === "off") return h.source === "properties"
    ? { why: "The AI helper is turned off on the computer that runs the app (its settings file).", todo: "Whoever looks after your computer can switch it on there.", settingsHelp: false }
    : { why: "The AI helper is turned off in Settings.", todo: "Switch it on under Settings > AI assistant.", settingsHelp: true };
  if (h.st === "no models") return other
    ? { why: `${where} lists no models.`, todo: "Check its address and key in Settings, then try again.", settingsHelp: true }
    : { why: `${where} has no model to answer with yet.`, todo: "On your computer, install one in Ollama (for example: ollama pull qwen3.5:9b), then try again.", settingsHelp: false };
  if (h.st === "model missing") return other
    ? { why: `${where} has no model called "${h.model}".`, todo: "Pick one it has in Settings, then try again.", settingsHelp: true }
    : { why: `${where} cannot find the model "${h.model}".`, todo: `On your computer, install it (ollama pull ${h.model}) or choose an installed one, then try again.`, settingsHelp: false };
  return other
    ? { why: `${where} is not answering right now.`, todo: "Check its address and key in Settings, then try again.", settingsHelp: true }
    : { why: `${where} is not answering right now.`, todo: "On your computer, open Ollama and leave it running, then try again.", settingsHelp: false };
}

// ---- When the helper is down: one true line for the state this device is in (p11-assistant-down, 2026-11-26).
// Ask the plan, Plan critic and Explain a page say it the same way. aiHealth, healthWord and healthWords above are unchanged.

/**
 * helperHere(h, { pc, build }) -> false when this device has no AI helper set up at all.
 * The rule copies core/ai.js models(): with no computer answering (the store is not on the server), outside the build view
 * and with no provider saved in this device's Settings, models() throws "No AI helper is set up on this device." without
 * asking anything. aiHealth then reads { st: "unreachable", source: "defaults" }. If that rule in core/ai.js changes, this
 * must change with it (tests/ai-down-words.test.mjs names it).
 */
export function helperHere(h, { pc = false, build = false } = {}) {
  return !(h?.st === "unreachable" && !pc && !build && h?.source === "defaults");
}

const ELSE = " Everything else in the app works without it.";

/**
 * downWords(h, { pc, build, away }) -> { line, how, again, settings }
 * line: the one sentence the page shows. how: what to do, for the folded "How to switch it on". again: whether "Try again"
 * can help (filled then). settings: whether Settings on this device can fix it. `away`: a computer is saved on this device
 * (or served the page) but does not answer.
 */
export function downWords(h, { pc = false, build = false, away = false } = {}) {
  if (!helperHere(h, { pc, build })) return away
    ? { line: "Your computer cannot be reached right now, and the AI helper works through it.", how: `Check that your computer is on with the app running, and that this device is on the same Wi-Fi, then try again.${ELSE}`, again: true, settings: false }
    : { line: "This device has no AI helper set up.", how: `The AI helper runs on your own computer, next to the app. Start the app there with its AI helper, then connect this device to it in Settings, under Advanced at the bottom.${ELSE}`, again: false, settings: false };
  const w = healthWords(h);
  const how = h.st === "off" && h.source !== "properties" && !build
    ? `Switch it on in Settings: Advanced, at the bottom, then AI assistant.${ELSE}`
    : `${w.todo}${ELSE}`;
  return { line: w.why, how, again: h.st !== "off", settings: w.settingsHelp };
}

/**
 * techLines(h, why, { here }) -> the technical rows under the how-to: what it said, which helper, which model, set where.
 * "What it said" is left out when there is nothing it said (turned off, no model).
 */
export function techLines(h, why, { here = true } = {}) {
  const helper = !here ? "none set up on this device" : h.provider === "openai" ? "another AI service" : h.provider === "none" ? "none: it is turned off" : "Ollama, on your computer";
  const where = h.source === "properties" ? "the settings file on the computer that runs the app" : h.source === "device" ? "Settings, on this device" : "nothing yet: the usual settings";
  return [why ? `What it said: ${why}` : null, `Which helper: ${helper}`, `Model: ${h.model || "none chosen yet"}`, `Set in: ${where}`].filter(Boolean);
}
