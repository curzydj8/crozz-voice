"use strict";

const DEFAULTS = {
  baseUrl: "",
  model: ""
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["baseUrl", "model"], (settings) => {
    const missing = {};
    if (typeof settings.baseUrl !== "string") missing.baseUrl = DEFAULTS.baseUrl;
    if (typeof settings.model !== "string") missing.model = DEFAULTS.model;
    if (Object.keys(missing).length) chrome.storage.local.set(missing);
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "TRANSLATE") return false;
  const text = typeof message.text === "string" ? message.text.trim() : "";
  if (!text) {
    sendResponse({ ok: false, error: "没有可翻译的文本。" });
    return false;
  }
  translate(text).then(sendResponse).catch((error) => {
    sendResponse({ ok: false, error: error.message || "翻译请求失败，请检查网络与 API 设置。" });
  });
  return true;
});

async function translate(text) {
  const settings = await chrome.storage.local.get(["apiKey", "baseUrl", "model"]);
  const apiKey = typeof settings.apiKey === "string" ? settings.apiKey.trim() : "";
  const baseUrl = typeof settings.baseUrl === "string" ? settings.baseUrl.trim() : "";
  const model = typeof settings.model === "string" ? settings.model.trim() : "";
  if (!apiKey) {
    return {
      ok: false,
      error: "尚未设置 API Key。请打开 Crozz Voice 弹窗填写 API 设置；每日票据可前往 https://crozz.me 领取。"
    };
  }
  if (!baseUrl || !model) {
    return { ok: false, error: "请在 Crozz Voice 弹窗中填写 Base URL 和模型名。" };
  }

  let endpoint;
  try {
    const normalized = baseUrl.replace(/\/+$/, "");
    endpoint = /\/chat\/completions$/i.test(normalized)
      ? normalized
      : `${normalized}/chat/completions`;
    const parsed = new URL(endpoint);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error();
  } catch {
    return { ok: false, error: "Base URL 格式无效，请输入服务地址，例如 https://api.example.com/v1。" };
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content: "You are a concise bilingual translator. Translate the user's text between Chinese and English. Preserve meaning and tone. Return only the translation, without explanations."
          },
          { role: "user", content: text }
        ]
      })
    });
  } catch {
    return { ok: false, error: "无法连接翻译服务，请检查 Base URL、网络和扩展网站访问权限。" };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return { ok: false, error: `翻译服务返回了无法解析的响应（HTTP ${response.status}）。` };
  }
  if (!response.ok) {
    const detail = data && data.error && (data.error.message || data.error);
    return { ok: false, error: `翻译服务请求失败（HTTP ${response.status}）：${String(detail || "请检查 API 设置。")}` };
  }
  const translation = data && data.choices && data.choices[0] &&
    data.choices[0].message && data.choices[0].message.content;
  if (typeof translation !== "string" || !translation.trim()) {
    return { ok: false, error: "翻译服务没有返回译文，请检查模型设置。" };
  }
  return { ok: true, translation: translation.trim() };
}
