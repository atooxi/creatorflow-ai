// Optional AI provider (OpenAI-compatible chat completions API).
//
// The API key lives only in server environment variables and is never sent
// to the browser. If no key is configured — or the provider errors — callers
// fall back to the built-in demo generators, so the app always works.

const LANGUAGE_NAMES = {
  en: "English",
  fr: "French",
  ar: "Modern Standard Arabic",
  darija: "Moroccan Darija (Arabic script, natural spoken phrasing)",
};

export function aiConfigured(env = process.env) {
  return Boolean(env.AI_API_KEY && env.AI_API_KEY.trim());
}

export function aiStatus(env = process.env) {
  return {
    mode: aiConfigured(env) ? "ai" : "demo",
    model: aiConfigured(env) ? env.AI_MODEL || "gpt-4o-mini" : null,
  };
}

async function chat(prompt, { env = process.env, fetchImpl = fetch, timeoutMs = 30_000 } = {}) {
  const base = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${base}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.AI_MODEL || "gpt-4o-mini",
        temperature: 0.8,
        messages: [
          {
            role: "system",
            content:
              "You help YouTube creators phrase videos honestly and engagingly. " +
              "Never invent facts, statistics, quotes or events about real people. " +
              "Avoid misleading clickbait. Reply with ONLY the requested list, one item per line, no numbering, no commentary.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`AI provider responded ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    const lines = text.split("\n").map((l) => l.replace(/^[-*\d.)\s]+/, "").trim()).filter(Boolean);
    if (!lines.length) throw new Error("AI provider returned no usable text");
    return lines;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Try the AI provider for a list-style generation. Returns null when AI is
 * not configured or fails, so the caller can use demo generators instead.
 * The failure reason is returned (never the key) for a friendly UI notice.
 */
export async function aiList(kind, params, opts = {}) {
  if (!aiConfigured(opts.env)) return null;
  const lang = LANGUAGE_NAMES[params.language] || "English";
  const prompts = {
    titles: `Write ${params.count} YouTube titles in ${lang}, style "${params.style}", about: ${params.topic}. Each under 70 characters. Lead with the most recognisable name or keyword.`,
    ideas: `Write ${params.count} YouTube ${params.format} video ideas in ${lang} for the niche: ${params.niche}. Format each line as: Title — Hook: opening sentence.`,
    thumbnail: `Write ${params.count} YouTube thumbnail text options in ${lang} for a video about: ${params.topic}. Maximum 4 words each, punchy and readable at small size.`,
  };
  try {
    const lines = await chat(prompts[kind], opts);
    return { items: lines.slice(0, params.count), source: "ai" };
  } catch (err) {
    return { items: null, source: "demo", warning: `AI provider unavailable (${err.message}); showing demo results.` };
  }
}
