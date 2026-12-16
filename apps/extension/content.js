"use strict";

(() => {
  const ROOT_ID = "crozz-voice-root";
  if (document.getElementById(ROOT_ID)) return;

  const DICTIONARY = {
    hello: "你好", world: "世界", love: "爱；喜欢", good: "好；优秀的",
    morning: "早晨", night: "夜晚", water: "水", food: "食物", book: "书",
    friend: "朋友", family: "家庭；家人", time: "时间", day: "日子；白天",
    work: "工作", home: "家；家庭", school: "学校", computer: "电脑",
    language: "语言", voice: "声音；语音", meeting: "会议", note: "笔记",
    thanks: "谢谢", please: "请", sorry: "抱歉", yes: "是；对", no: "不；没有",
    help: "帮助", learn: "学习", speak: "说话", listen: "听", read: "阅读",
    write: "写；写作", apple: "苹果", beautiful: "美丽的", happy: "快乐的",
    small: "小的", large: "大的", quick: "快速的", important: "重要的",
    translate: "翻译", today: "今天", tomorrow: "明天", "你好": "hello",
    "谢谢": "thank you", "再见": "goodbye", "苹果": "apple", "朋友": "friend",
    "家庭": "family", "水": "water", "时间": "time", "工作": "work",
    "学习": "learn", "帮助": "help", "美丽": "beautiful", "快乐": "happy",
    "早上": "morning", "晚上": "evening", "世界": "world"
  };

  const style = document.createElement("style");
  style.textContent = `
    #${ROOT_ID}{all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#17231f}
    #${ROOT_ID} *{box-sizing:border-box}
    #${ROOT_ID} .cv-bubble{position:fixed;display:none;max-width:340px;min-width:150px;padding:10px 12px;border:1px solid #dce8e1;border-radius:10px;background:#fff;color:#17231f;box-shadow:0 8px 28px #10251c2b;font:13px/1.5 system-ui,sans-serif;pointer-events:auto}
    #${ROOT_ID} .cv-bubble button,#${ROOT_ID} .cv-subtitle button{border:0;border-radius:6px;padding:4px 7px;background:#edf5f0;color:#337457;font:11px system-ui,sans-serif;cursor:pointer}
    #${ROOT_ID} .cv-bubble-head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:5px;font-weight:700}
    #${ROOT_ID} .cv-result{white-space:pre-wrap;overflow-wrap:anywhere;color:#526159}
    #${ROOT_ID} .cv-subtitle{position:fixed;display:none;left:50%;bottom:12%;transform:translateX(-50%);width:min(680px,85vw);padding:8px 12px;border:1px solid #ffffff42;border-radius:9px;background:#111c;color:white;text-align:center;box-shadow:0 4px 18px #0006;font:16px/1.5 system-ui,sans-serif;pointer-events:auto;cursor:move;touch-action:none}
    #${ROOT_ID} .cv-subtitle button{position:absolute;right:5px;top:5px}
    #${ROOT_ID} .cv-line{padding:2px 22px}
    #${ROOT_ID} .cv-line + .cv-line{color:#b8f0d0;font-size:14px}
  `;
  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.innerHTML = `
    <div class="cv-bubble" role="status"><div class="cv-bubble-head"><span class="cv-title">翻译</span><button class="cv-close" type="button" aria-label="关闭">关闭</button></div><div class="cv-result"></div></div>
    <div class="cv-subtitle" aria-live="polite"><button class="cv-toggle" type="button" aria-label="关闭字幕">关闭</button><div class="cv-line cv-original">原文字幕将在此显示</div><div class="cv-line cv-translated">Translation will appear here</div></div>
  `;
  (document.head || document.documentElement).append(style);
  (document.documentElement || document.body).append(root);

  const bubble = root.querySelector(".cv-bubble");
  const result = root.querySelector(".cv-result");
  const bubbleTitle = root.querySelector(".cv-title");
  let lookupTimer;

  function displayBubble(text, x, y, title = "翻译") {
    bubbleTitle.textContent = title;
    result.textContent = text;
    bubble.style.display = "block";
    const left = Math.max(8, Math.min(x, window.innerWidth - 350));
    const top = Math.max(8, Math.min(y + 12, window.innerHeight - 130));
    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
  }

  root.querySelector(".cv-close").addEventListener("click", () => {
    bubble.style.display = "none";
  });

  document.addEventListener("mouseup", (event) => {
    if (root.contains(event.target)) return;
    clearTimeout(lookupTimer);
    lookupTimer = setTimeout(() => {
      const selection = window.getSelection();
      const text = selection ? selection.toString().trim() : "";
      if (!text) {
        bubble.style.display = "none";
        return;
      }
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const pointX = rect.left + Math.min(rect.width / 2, 120);
      const pointY = rect.bottom;
      if (text.length <= 40 && /^[\p{L}\p{M}'’-]+$/u.test(text)) {
        const translation = DICTIONARY[text.toLowerCase()] || DICTIONARY[text];
        if (translation) {
          displayBubble(`${text}：${translation}（本地词典）`, pointX, pointY, "本地查词");
          return;
        }
      }
      displayBubble("正在请求翻译…", pointX, pointY);
      chrome.runtime.sendMessage({ type: "TRANSLATE", text }, (response) => {
        if (chrome.runtime.lastError) {
          displayBubble(`翻译请求失败：${chrome.runtime.lastError.message}`, pointX, pointY);
          return;
        }
        displayBubble(response && response.ok ? response.translation : (response && response.error) || "翻译失败，请检查 API 设置。", pointX, pointY);
      });
    }, 80);
  });

  const subtitle = root.querySelector(".cv-subtitle");
  let subtitlesEnabled = true;
  function syncVideoLayer() {
    const hasVideo = Boolean(document.querySelector("video"));
    if (hasVideo && subtitlesEnabled) subtitle.style.display = "block";
    else subtitle.style.display = "none";
  }
  root.querySelector(".cv-toggle").addEventListener("click", (event) => {
    event.stopPropagation();
    subtitlesEnabled = !subtitlesEnabled;
    root.querySelector(".cv-toggle").textContent = subtitlesEnabled ? "关闭" : "开启";
    syncVideoLayer();
  });
  const observer = new MutationObserver(syncVideoLayer);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  syncVideoLayer();

  let drag = null;
  subtitle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    const rect = subtitle.getBoundingClientRect();
    drag = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    subtitle.style.transform = "none";
    subtitle.setPointerCapture(event.pointerId);
  });
  subtitle.addEventListener("pointermove", (event) => {
    if (!drag) return;
    subtitle.style.left = `${Math.max(0, Math.min(event.clientX - drag.x, innerWidth - subtitle.offsetWidth))}px`;
    subtitle.style.top = `${Math.max(0, Math.min(event.clientY - drag.y, innerHeight - subtitle.offsetHeight))}px`;
    subtitle.style.bottom = "auto";
  });
  subtitle.addEventListener("pointerup", () => { drag = null; });
  subtitle.addEventListener("pointercancel", () => { drag = null; });

  chrome.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== "SUBTITLE_UPDATE") return;
    if (typeof message.original === "string") root.querySelector(".cv-original").textContent = message.original;
    if (typeof message.translation === "string") root.querySelector(".cv-translated").textContent = message.translation;
    subtitlesEnabled = true;
    root.querySelector(".cv-toggle").textContent = "关闭";
    syncVideoLayer();
  });
})();
