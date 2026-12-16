import { lookupWord } from "./dict.js";

export function detectLang(text) {
  const value = String(text ?? "");
  if (/[\u3400-\u9fff]/u.test(value)) return "zh";
  if (/[A-Za-z]/u.test(value)) return "en";
  return "und";
}

function isSingleWord(text) {
  return /^[\p{L}\p{M}'’-]+$/u.test(text.trim());
}

export function createTranslator({ apiKey = "", baseUrl = "https://api.openai.com/v1", model = "gpt-4o-mini", fetchImpl = globalThis.fetch } = {}) {
  async function translate(text, { from = "auto", to = "zh" } = {}) {
    const value = String(text ?? "").trim();
    if (!value) return { ok: true, text: "" };

    const source = from === "auto" ? detectLang(value) : from;
    if (isSingleWord(value)) {
      const local = lookupWord(value);
      if (local) return { ok: true, text: local, source: "dictionary" };
    }

    if (!apiKey) return { ok: false, needKey: true };
    if (typeof fetchImpl !== "function") {
      return { ok: false, error: "当前环境不支持 fetch" };
    }

    const endpoint = `${baseUrl.replace(/\/+$/u, "")}/chat/completions`;
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          messages: [
            {
              role: "system",
              content: `将以下内容从${source}翻译为${to}。只输出译文，不添加解释。`,
            },
            { role: "user", content: value },
          ],
        }),
      });
      if (!response.ok) {
        return { ok: false, error: `翻译服务返回 HTTP ${response.status}` };
      }
      const data = await response.json();
      const result = data?.choices?.[0]?.message?.content;
      if (typeof result !== "string") return { ok: false, error: "翻译服务返回格式无效" };
      return { ok: true, text: result.trim(), source: "api" };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  return { translate };
}

export async function translateSegments(segments, opts = {}) {
  const translator = opts.translator ?? createTranslator(opts);
  const translate = typeof translator === "function" ? translator : translator.translate.bind(translator);
  return Promise.all((segments ?? []).map(async (segment) => {
    const text = typeof segment === "string" ? segment : segment.text ?? "";
    const result = await translate(text, opts);
    return typeof segment === "string" ? { text, ...result } : { ...segment, ...result };
  }));
}
