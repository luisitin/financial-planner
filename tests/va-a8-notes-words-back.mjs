// tests/va-a8-notes-words-back.mjs -- what usability batch va, track a8 (2026-11-26 review: p11-notes-copy) changed on purpose in
// the Voice notes page's drawn words, put back for modules/ai/notes/module.test.mjs "y2 (f) invariance", whose stored digests
// (y2-invariance.json) are never written again:
//   - the first card's h1 "Voice notes" and its lede of four examples became one answer line and "Nothing is saved until you tap Add.";
//   - the note card lost its h2 "Your note", and the box's help line now holds three of the examples.
// Only these words are put back; every other word on the page is still checked against the stored digest. The box's new
// placeholder is an attribute, never drawn text, so it needs nothing put back. tests/va-a8-answer-first.test.mjs pins the new words.

const NEW_FIRST = "Say or type what happened, and I will write it down for you to check Nothing is saved until you tap Add.";
const OLD_FIRST = "Voice notes Say or type what happened, the way you would tell a friend: \"spent 42 dollars at Corner Market yesterday\", \"my savings is at 12,400\", \"rent is due on the 1st\", \"I owe 4,000 on my Visa at 24 percent\". You check each entry, and nothing is saved until you tap Add.";
const NEW_NOTE = "What happened Also: “my savings is at 12,400”, “rent is due on the 1st”, “I owe 4,000 on my Visa at 24 percent”. One thing per sentence works best.";
const OLD_NOTE = "Your note What happened On a phone, tap the microphone on your keyboard and speak. One thing per sentence works best.";

/** The Voice notes page's words (textOf, spaces squeezed) as drawn before va/a8. Words with neither new part come back as they are. */
export function notesWordsBack(words) {
  if (typeof words !== "string") return words;
  return words.split(NEW_FIRST).join(OLD_FIRST).split(NEW_NOTE).join(OLD_NOTE);
}
