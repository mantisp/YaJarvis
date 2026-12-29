import test from "node:test";
import assert from "node:assert/strict";
import { mergeLoadedPhrases } from "./ha-phrases.js";

const valueOf = (p) => ({
  id: p.id.trim().toLowerCase(),
  name: (p.name || "").trim(),
  text: p.text.trim(),
  profile_id: p.profile_id || "",
});

test("in-flight edits to the phrase being saved are preserved after server response", () => {
  const sent = { id: "door", name: "", text: "Входная дверь открыта", profile_id: "" };
  const sentJson = JSON.stringify(valueOf(sent));

  // User edited text while POST/TTS was in flight
  const current = [
    { ...sent, text: "Входная дверь открыта больше минуты", isNew: false },
    { id: "other", name: "", text: "Черновик другой фразы", profile_id: "", isNew: true },
  ];
  const fresh = [
    { ...sent, ready: true, duration_ms: 1400, profile_name: "Активный" },
  ];

  const { phrases, savedPhrases } = mergeLoadedPhrases({
    fresh,
    current,
    savedJsonList: [sentJson],
    valueOf,
    replacedId: "door",
    sentJson,
  });

  assert.equal(phrases.length, 2);
  assert.equal(phrases[0].text, "Входная дверь открыта больше минуты");
  assert.equal(phrases[0].ready, true);
  assert.equal(phrases[0].isNew, false);
  // Save button remains enabled because live values differ from server-saved JSON
  assert.notEqual(JSON.stringify(valueOf(phrases[0])), savedPhrases[0]);
  // Other draft is also preserved
  assert.equal(phrases[1].id, "other");
  assert.equal(phrases[1].isNew, true);
});

test("unchanged saved phrase adopts server record cleanly", () => {
  const sent = { id: "door", name: "", text: "Кто тут?", profile_id: "" };
  const sentJson = JSON.stringify(valueOf(sent));
  const current = [{ ...sent, isNew: true }];
  const fresh = [{ ...sent, ready: true, duration_ms: 900, profile_name: "Оскар" }];

  const { phrases, savedPhrases } = mergeLoadedPhrases({
    fresh,
    current,
    savedJsonList: [],
    valueOf,
    replacedId: "door",
    sentJson,
  });

  assert.equal(phrases.length, 1);
  assert.equal(phrases[0].text, "Кто тут?");
  assert.equal(phrases[0].ready, true);
  assert.equal(JSON.stringify(valueOf(phrases[0])), savedPhrases[0]);
});
