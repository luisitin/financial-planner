// tests/up-p4-ai-down-words.test.mjs -- modules/ai/health.js when the AI helper is down (p11-assistant-down): helperHere,
// downWords and techLines in every branch, and the three old exports (aiHealth, healthWord, healthWords) returning exactly
// what they returned before, for every state and provider (Settings, the Dashboard and Categorize read them).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { aiHealth, healthWord, healthWords, helperHere, downWords, techLines } from "../modules/ai/health.js";

const ELSE = " Everything else in the app works without it.";
const NONE = "No AI helper is set up on this device.";
const A = { st: "unreachable", provider: "ollama", source: "defaults", detail: NONE };   // state (a): a phone with no computer

test("helperHere copies the rule in core/ai.js models(): no computer, not the build view, nothing chosen on this device", () => {
  // the rule it mirrors, as core/ai.js says it today: if it changes there, helperHere must change with it
  const src = fs.readFileSync(new URL("../core/ai.js", import.meta.url), "utf8");
  assert.ok(src.includes(`if (!view.build && !conn.load().ai?.provider) throw new Error("${NONE}");`), "core/ai.js models() rule moved: update helperHere");
  assert.ok(src.includes(`source: cfg.provider ? "properties" : (local.provider ? "device" : "defaults")`));
  assert.equal(helperHere(A), false);
  assert.equal(helperHere(A, { pc: true }), true, "a computer answers: the helper is there, only not answering");
  assert.equal(helperHere(A, { build: true }), true, "the build view asks the helper itself");
  assert.equal(helperHere({ ...A, source: "device" }), true);
  assert.equal(helperHere({ ...A, source: "properties" }), true);
  assert.equal(helperHere({ st: "unreachable", provider: "ollama" }), true, "no source: true");
  for (const st of ["on", "off", "no models", "model missing"]) assert.equal(helperHere({ ...A, st }), true, st);
});

test("downWords (a): this device has no helper; nothing to try again, nothing Settings can switch", () => {
  assert.deepEqual(downWords(A), {
    line: "This device has no AI helper set up.",
    how: `The AI helper runs on your own computer, next to the app. Start the app there with its AI helper, then connect this device to it in Settings, under Advanced at the bottom.${ELSE}`,
    again: false, settings: false });
});

test("downWords (b): a computer is saved here but cannot be reached; try again helps", () => {
  assert.deepEqual(downWords(A, { away: true }), {
    line: "Your computer cannot be reached right now, and the AI helper works through it.",
    how: `Check that your computer is on with the app running, and that this device is on the same Wi-Fi, then try again.${ELSE}`,
    again: true, settings: false });
  // away only matters when the helper is not here
  assert.equal(downWords({ ...A, source: "device" }, { away: true }).line, "The AI helper on your computer is not answering right now.");
});

test("downWords (c): a helper is set up but does not answer: healthWords' line and to-do", () => {
  const c = { ...A, source: "device" };
  assert.deepEqual(downWords(c), { line: "The AI helper on your computer is not answering right now.", how: `On your computer, open Ollama and leave it running, then try again.${ELSE}`, again: true, settings: false });
  assert.deepEqual(downWords(A, { pc: true }), downWords(c));
  assert.deepEqual(downWords(A, { build: true }), downWords(c));
  const other = { st: "unreachable", provider: "openai", source: "device", baseUrl: "https://ai.example.test/v1" };
  assert.deepEqual(downWords(other), { line: "The AI service at ai.example.test is not answering right now.", how: `Check its address and key in Settings, then try again.${ELSE}`, again: true, settings: true });
  const nm = { st: "no models", provider: "ollama", source: "device" };
  assert.equal(downWords(nm).line, healthWords(nm).why);
  assert.equal(downWords(nm).how, `${healthWords(nm).todo}${ELSE}`);
  assert.equal(downWords(nm).again, true);
  const mm = { st: "model missing", provider: "openai", source: "device", model: "helper-b" };
  assert.deepEqual(downWords(mm), { line: 'The AI service has no model called "helper-b".', how: `Pick one it has in Settings, then try again.${ELSE}`, again: true, settings: true });
});

test("downWords (d): turned off: here the path through Advanced, on the computer whoever looks after it; never try again", () => {
  for (const source of ["device", "defaults"]) {
    assert.deepEqual(downWords({ st: "off", provider: "none", source }), { line: "The AI helper is turned off in Settings.", how: `Switch it on in Settings: Advanced, at the bottom, then AI assistant.${ELSE}`, again: false, settings: true }, source);
  }
  // the build view shows Settings' AI part without Advanced: healthWords' own to-do
  assert.deepEqual(downWords({ st: "off", provider: "none", source: "device" }, { build: true }), { line: "The AI helper is turned off in Settings.", how: `Switch it on under Settings > AI assistant.${ELSE}`, again: false, settings: true });
  assert.deepEqual(downWords({ st: "off", provider: "none", source: "properties" }), {
    line: "The AI helper is turned off on the computer that runs the app (its settings file).",
    how: `Whoever looks after your computer can switch it on there.${ELSE}`, again: false, settings: false });
});

test("downWords and techLines never say PC and name no model of their own", () => {
  const all = [];
  for (const st of ["off", "unreachable", "no models", "model missing"]) for (const provider of ["ollama", "openai", "none"]) for (const source of ["properties", "device", "defaults", undefined])
    for (const o of [{}, { pc: true }, { build: true }, { away: true }]) {
      const h = { st, provider, source, model: "" };
      const w = downWords(h, o);
      all.push(w.line, w.how, ...techLines(h, "x", { here: helperHere(h, o) }));
    }
  for (const t of all) assert.ok(!/\bPCs?\b/.test(t), t);
});

test("techLines: the four rows 'Show details' drew, word for word; 'none set up on this device' when there is none", () => {
  assert.deepEqual(techLines(A, NONE), [`What it said: ${NONE}`, "Which helper: Ollama, on your computer", "Model: none chosen yet", "Set in: nothing yet: the usual settings"]);
  assert.deepEqual(techLines(A, NONE, { here: false }), [`What it said: ${NONE}`, "Which helper: none set up on this device", "Model: none chosen yet", "Set in: nothing yet: the usual settings"]);
  assert.deepEqual(techLines({ provider: "openai", source: "device", model: "helper-b" }, "Failed to fetch"), ["What it said: Failed to fetch", "Which helper: another AI service", "Model: helper-b", "Set in: Settings, on this device"]);
  assert.deepEqual(techLines({ provider: "none", source: "properties" }, "off"), ["What it said: off", "Which helper: none: it is turned off", "Model: none chosen yet", "Set in: the settings file on the computer that runs the app"]);
  assert.deepEqual(techLines({ provider: "none", source: "device" }, undefined), ["Which helper: none: it is turned off", "Model: none chosen yet", "Set in: Settings, on this device"], "nothing it said: that row is left out");
});

test("the old exports are unchanged: healthWord and healthWords for every state and provider", () => {
  const word = { on: "Working", off: "Off", "no models": "No model yet", "model missing": "Model missing", unreachable: "Not answering" };
  for (const [st, w] of Object.entries(word)) assert.equal(healthWord({ st }), w);
  assert.equal(healthWord({ st: "anything else" }), "Not answering");
  const at = "https://ai.example.test/v1";
  const cases = [
    [{ st: "off", provider: "none", source: "properties" }, { why: "The AI helper is turned off on the computer that runs the app (its settings file).", todo: "Whoever looks after your computer can switch it on there.", settingsHelp: false }],
    [{ st: "off", provider: "none", source: "device" }, { why: "The AI helper is turned off in Settings.", todo: "Switch it on under Settings > AI assistant.", settingsHelp: true }],
    [{ st: "off", provider: "none", source: "defaults" }, { why: "The AI helper is turned off in Settings.", todo: "Switch it on under Settings > AI assistant.", settingsHelp: true }],
    [{ st: "no models", provider: "openai", baseUrl: at }, { why: "The AI service at ai.example.test lists no models.", todo: "Check its address and key in Settings, then try again.", settingsHelp: true }],
    [{ st: "no models", provider: "openai" }, { why: "The AI service lists no models.", todo: "Check its address and key in Settings, then try again.", settingsHelp: true }],
    [{ st: "no models", provider: "ollama" }, { why: "The AI helper on your computer has no model to answer with yet.", todo: healthWords({ st: "no models", provider: "none" }).todo, settingsHelp: false }],
    [{ st: "model missing", provider: "openai", model: "helper-b" }, { why: 'The AI service has no model called "helper-b".', todo: "Pick one it has in Settings, then try again.", settingsHelp: true }],
    [{ st: "model missing", provider: "ollama", model: "helper-b" }, { why: 'The AI helper on your computer cannot find the model "helper-b".', todo: "On your computer, install it (ollama pull helper-b) or choose an installed one, then try again.", settingsHelp: false }],
    [{ st: "unreachable", provider: "openai", baseUrl: at }, { why: "The AI service at ai.example.test is not answering right now.", todo: "Check its address and key in Settings, then try again.", settingsHelp: true }],
    [{ st: "unreachable", provider: "ollama" }, { why: "The AI helper on your computer is not answering right now.", todo: "On your computer, open Ollama and leave it running, then try again.", settingsHelp: false }],
    [{ st: "unreachable", provider: "none" }, { why: "The AI helper on your computer is not answering right now.", todo: "On your computer, open Ollama and leave it running, then try again.", settingsHelp: false }],
    [{ st: "on", provider: "ollama" }, { why: "The AI helper on your computer is not answering right now.", todo: "On your computer, open Ollama and leave it running, then try again.", settingsHelp: false }],
    [{ st: "on", provider: "openai" }, { why: "The AI service is not answering right now.", todo: "Check its address and key in Settings, then try again.", settingsHelp: true }],
  ];
  for (const [h, w] of cases) assert.deepEqual(healthWords(h), w, JSON.stringify(h));
  // the ollama "no models" to-do names the install step as before (its example model is the file's own, not repeated here)
  assert.match(healthWords({ st: "no models", provider: "ollama" }).todo, /^On your computer, install one in Ollama \(for example: ollama pull .+\), then try again\.$/);
});

test("the old exports are unchanged: aiHealth for every answer the helper can give", async () => {
  const s = (o) => async () => ({ provider: "ollama", model: "", source: "device", baseUrl: "", ...o });
  assert.deepEqual(await aiHealth({ settings: async () => { throw new Error("gone"); } }), { st: "unreachable", provider: "ollama", detail: "gone" });
  assert.deepEqual(await aiHealth({ settings: s({ provider: "none" }), models: async () => ["x"] }), { provider: "none", model: "", source: "device", baseUrl: "", st: "off" });
  assert.deepEqual(await aiHealth({ settings: s({ source: "defaults" }), models: async () => { throw new Error(NONE); } }), { provider: "ollama", model: "", source: "defaults", baseUrl: "", st: "unreachable", detail: NONE });
  assert.deepEqual(await aiHealth({ settings: s({}), models: async () => [] }), { provider: "ollama", model: "", source: "device", baseUrl: "", st: "no models" });
  const many = ["a:1", "b:1", "c:1", "d:1", "e:1", "f:1", "g:1"];
  assert.deepEqual(await aiHealth({ settings: s({ model: "z" }), models: async () => many }), { provider: "ollama", model: "z", source: "device", baseUrl: "", st: "model missing", detail: "Installed: a:1, b:1, c:1, d:1, e:1, f:1...." });   // four dots, as it always was
  assert.deepEqual(await aiHealth({ settings: s({ model: "b" }), models: async () => many }), { provider: "ollama", model: "b", source: "device", baseUrl: "", st: "on" });
  assert.deepEqual(await aiHealth({ settings: s({}), models: async () => many }), { provider: "ollama", model: "a:1", source: "device", baseUrl: "", st: "on" });
});
