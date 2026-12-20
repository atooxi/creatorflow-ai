import test from "node:test";
import assert from "node:assert/strict";
import {
  generateTitles, generateDescription, generateIdeas, generateThumbnailText, LANGUAGES,
} from "../src/generators.js";

test("titles: returns requested count, includes topic, unique", () => {
  const titles = generateTitles({ topic: "Eminem", language: "en", style: "curiosity", count: 6 });
  assert.equal(titles.length, 6);
  assert.equal(new Set(titles).size, 6);
  assert.ok(titles.every((t) => t.includes("Eminem")));
});

test("titles: every language and mixed style work", () => {
  for (const language of LANGUAGES) {
    const titles = generateTitles({ topic: "Test Topic", language, style: "mixed", count: 10 });
    assert.equal(titles.length, 10, language);
    assert.ok(titles.every((t) => t.length > 5), language);
  }
});

test("titles: Arabic and Darija contain Arabic script", () => {
  for (const language of ["ar", "darija"]) {
    const [title] = generateTitles({ topic: "Eminem", language, count: 1 });
    assert.match(title, /[\u0600-\u06FF]/, language);
  }
});

test("titles: invalid language/style fall back instead of crashing", () => {
  const titles = generateTitles({ topic: "Eminem", language: "xx", style: "nope", count: 3 });
  assert.equal(titles.length, 3);
});

test("description: hashtags, keywords, shorts tag, no chapters for shorts", () => {
  const out = generateDescription({
    topic: "Tom Cruise", language: "en", category: "entertainment",
    format: "shorts", keywords: "Oprah, couch",
  });
  assert.ok(out.description.includes("Tom Cruise"));
  assert.ok(out.hashtags.includes("#tomcruise"));
  assert.ok(out.hashtags.includes("#shorts"));
  assert.ok(!out.description.includes("00:00"));
  assert.ok(out.keywords.includes("Oprah"));
});

test("description: long-form includes chapters; Darija renders Arabic script", () => {
  const out = generateDescription({ topic: "Shah Rukh Khan", language: "darija", format: "long" });
  assert.ok(out.description.includes("00:00"));
  assert.match(out.description, /[\u0600-\u06FF]/);
});

test("ideas: title + hook for each format", () => {
  for (const format of ["shorts", "long", "podcast", "interview"]) {
    const ideas = generateIdeas({ niche: "Moroccan football", language: "fr", format, count: 4 });
    assert.equal(ideas.length, 4, format);
    assert.ok(ideas.every((i) => i.title && i.hook && i.format === format), format);
  }
});

test("thumbnail text: short options, RTL languages included", () => {
  const options = generateThumbnailText({ topic: "Beyoncé secret box", language: "ar", count: 8 });
  assert.equal(options.length, 8);
  assert.ok(options.some((o) => /[\u0600-\u06FF]/.test(o)));
});
