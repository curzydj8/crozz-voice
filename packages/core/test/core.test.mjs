import test from "node:test";
import assert from "node:assert/strict";
import { lookupWord } from "../src/dict.js";
import { createTranslator } from "../src/translate.js";
import { segmentsToMarkdown, segmentsToSrt, segmentsToTxt, segmentsToVtt } from "../src/export.js";
import { checkTicket, parseTicket } from "../src/ticket.js";

function encodeBase64Url(value) {
  return Buffer.from(value).toString("base64url");
}

test("词典包含双向中英词条并支持简单词形归一", () => {
  assert.ok(lookupWord("hello"));
  assert.equal(lookupWord("你好"), "hello");
  assert.equal(lookupWord("books"), "书");
  assert.equal(lookupWord("working"), "工作");
  assert.equal(lookupWord("unknown"), null);
});

test("长句无 API key 时返回需要 key", async () => {
  const translator = createTranslator({ apiKey: "" });
  assert.deepEqual(await translator.translate("This is a complete sentence.", { from: "en", to: "zh" }), {
    ok: false,
    needKey: true,
  });
});

test("字幕和文本导出格式可用", () => {
  const segments = [{ start: 1.25, end: 2.5, text: "Hello" }];
  assert.match(segmentsToSrt(segments), /00:00:01,250 --> 00:00:02,500/u);
  assert.equal(segmentsToTxt(segments), "Hello");
  assert.match(segmentsToMarkdown(segments), /Hello/u);
  assert.match(segmentsToVtt(segments), /^WEBVTT/u);
});

test("票据解析并检查日期过期", async () => {
  const payload = { date: "2024-01-01", deviceId: "device-1", expiresAt: "2024-01-02T00:00:00Z" };
  const encoded = encodeBase64Url(JSON.stringify(payload));
  const raw = `${encoded}.${encodeBase64Url("signature")}`;
  assert.deepEqual(parseTicket(raw).payload, payload);
  const result = await checkTicket(raw, "device-1", new Date("2024-01-03T00:00:00Z"));
  assert.equal(result.ok, false);
  assert.equal(result.reason, "expired");
});
