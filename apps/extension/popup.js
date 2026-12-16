"use strict";

const DICTIONARY = {
  hello: "你好；喂", world: "世界", love: "爱；喜欢", good: "好；优秀的",
  morning: "早晨", night: "夜晚", water: "水", food: "食物", book: "书",
  friend: "朋友", family: "家庭；家人", time: "时间", day: "日子；白天",
  work: "工作", home: "家；家庭", school: "学校", computer: "电脑",
  language: "语言", voice: "声音；语音", meeting: "会议", note: "笔记",
  thanks: "谢谢", please: "请", sorry: "抱歉", yes: "是；对", no: "不；没有",
  help: "帮助", learn: "学习", speak: "说话", listen: "听", read: "阅读",
  write: "写；写作", apple: "苹果", beautiful: "美丽的", happy: "快乐的",
  small: "小的", large: "大的", quick: "快速的", important: "重要的",
  translate: "翻译", today: "今天", tomorrow: "明天", meeting: "会议",
  "你好": "hello", "谢谢": "thank you", "再见": "goodbye", "苹果": "apple",
  "朋友": "friend", "家庭": "family", "水": "water", "时间": "time",
  "工作": "work", "学习": "learn", "帮助": "help", "美丽": "beautiful",
  "快乐": "happy", "早上": "morning", "晚上": "evening", "世界": "world"
};

const MODES = {
  transcribe: "在网页中选择音视频内容后，可使用语音识别服务转成文字。",
  minutes: "将转写内容整理为会议摘要、讨论要点与待办事项。",
  dictation: "在可输入文字的页面使用语音输入；首次使用时请允许麦克风权限。",
  subtitles: "打开含视频的页面，字幕悬浮层会显示在视频上方；可拖动或关闭。"
};

const getStorage = (keys) => new Promise((resolve) => chrome.storage.local.get(keys, resolve));
const setStorage = (values) => new Promise((resolve) => chrome.storage.local.set(values, resolve));
const removeStorage = (keys) => new Promise((resolve) => chrome.storage.local.remove(keys, resolve));

document.addEventListener("DOMContentLoaded", async () => {
  const modePanel = document.getElementById("mode-panel");
  document.querySelectorAll(".mode-card").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".mode-card").forEach((card) => {
        const selected = card === button;
        card.classList.toggle("active", selected);
        card.setAttribute("aria-pressed", String(selected));
      });
      modePanel.textContent = MODES[button.dataset.mode];
    });
    button.setAttribute("aria-pressed", String(button.classList.contains("active")));
  });
  modePanel.textContent = MODES.transcribe;

  document.getElementById("claim-ticket").addEventListener("click", () => {
    chrome.tabs.create({ url: "https://crozz.me/voice/" });
  });

  const ticketStatus = document.getElementById("ticket-status");
  const values = await getStorage(["ticket", "expires", "apiKey", "baseUrl", "model"]);
  const ticket = typeof values.ticket === "string" ? values.ticket.trim() : "";
  if (ticket) {
    const expiry = values.expires ? new Date(values.expires) : null;
    const validExpiry = expiry && !Number.isNaN(expiry.getTime());
    ticketStatus.textContent = `已领取：${ticket}${validExpiry ? ` · 有效期至 ${expiry.toLocaleString()}` : ""}`;
    ticketStatus.classList.remove("muted");
  } else {
    ticketStatus.textContent = "未领取票据。每日可前往 crozz.me 领取。";
  }

  const keyInput = document.getElementById("api-key");
  const keyStatus = document.getElementById("key-status");
  if (values.apiKey) {
    keyStatus.textContent = "已保存 API Key。为保护密钥，输入框不会回显已保存内容；留空保存可保留现有密钥。";
    keyStatus.classList.add("saved");
  } else {
    keyStatus.textContent = "密钥保存在此浏览器的本地扩展存储中。";
  }
  document.getElementById("base-url").value = values.baseUrl || "";
  document.getElementById("model").value = values.model || "";

  document.getElementById("settings-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const newKey = keyInput.value.trim();
    const baseUrl = document.getElementById("base-url").value.trim();
    const model = document.getElementById("model").value.trim();
    const update = { baseUrl, model };
    if (newKey) update.apiKey = newKey;
    await setStorage(update);
    keyInput.value = "";
    keyStatus.textContent = newKey || values.apiKey
      ? "已保存 API Key。为保护密钥，输入框不会回显已保存内容；留空保存可保留现有密钥。"
      : "尚未设置 API Key。";
    keyStatus.classList.toggle("saved", Boolean(newKey || values.apiKey));
    if (newKey) values.apiKey = newKey;
    values.baseUrl = baseUrl;
    values.model = model;
    document.getElementById("settings-message").textContent = "设置已保存。";
  });

  document.getElementById("clear-settings").addEventListener("click", async () => {
    await removeStorage(["apiKey", "baseUrl", "model"]);
    keyInput.value = "";
    document.getElementById("base-url").value = "";
    document.getElementById("model").value = "";
    keyStatus.textContent = "密钥保存在此浏览器的本地扩展存储中。";
    keyStatus.classList.remove("saved");
    values.apiKey = "";
    document.getElementById("settings-message").textContent = "API 设置已清除。";
  });

  const lookupInput = document.getElementById("lookup-input");
  const lookupResult = document.getElementById("lookup-result");
  const lookup = () => {
    const term = lookupInput.value.trim();
    if (!term) {
      lookupResult.textContent = "请输入一个单词或短语。";
      return;
    }
    const result = DICTIONARY[term.toLowerCase()] || DICTIONARY[term];
    if (result) {
      lookupResult.textContent = `${term}：${result}（本地词典）`;
      lookupResult.classList.remove("muted");
    } else {
      lookupResult.textContent = `${term}：本地词典未收录，翻译时将尝试使用 API。`;
      lookupResult.classList.add("muted");
    }
  };
  document.getElementById("lookup-button").addEventListener("click", lookup);
  lookupInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") lookup();
  });
});
