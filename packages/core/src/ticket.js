function decodeBase64Url(value) {
  const normalized = value.replace(/-/gu, "+").replace(/_/gu, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);

  if (typeof atob === "function") {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  if (typeof Buffer !== "undefined") return Buffer.from(padded, "base64").toString("utf8");
  throw new Error("当前环境不支持 Base64 解码");
}

export function parseTicket(str) {
  if (typeof str !== "string") throw new TypeError("票据必须是字符串");
  const parts = str.trim().split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error("票据格式无效");

  let payload;
  try {
    payload = JSON.parse(decodeBase64Url(parts[0]));
  } catch {
    throw new Error("票据 payload 无效");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("票据 payload 必须是对象");
  }
  return { payload, signature: parts[1], encodedPayload: parts[0] };
}

// crozz.me 签票服务公钥(Ed25519,私钥只在服务器)。领码页:https://crozz.me/voice/
export const TICKET_PUBLIC_KEY = "TUahDwxkpJ_SW_BzfL_KF6K73IVpIDWoyTm9cpYW45w";
export const CLAIM_URL = "https://crozz.me/voice/";

function b64uToBytes(value) {
  const normalized = value.replace(/-/gu, "+").replace(/_/gu, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  if (typeof atob === "function") {
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  }
  return new Uint8Array(Buffer.from(padded, "base64"));
}

export async function verifyTicketSignature(encodedPayload, signature) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return false;
  const key = await subtle.importKey(
    "raw", b64uToBytes(TICKET_PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
  return subtle.verify({ name: "Ed25519" }, key,
    b64uToBytes(signature), new TextEncoder().encode(encodedPayload));
}

export async function checkTicket(ticket, deviceId, now = new Date(), verifyFn = verifyTicketSignature) {
  let parsed;
  try {
    parsed = typeof ticket === "string" ? parseTicket(ticket) : ticket;
    if (!parsed?.payload || typeof parsed.signature !== "string") {
      return { ok: false, reason: "invalid" };
    }
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const payload = parsed.payload;
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  // 票据 date 按 Asia/Shanghai 当天签发,校验同样按 CST 算今天
  const today = new Date(nowMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const ticketDate = payload.date ?? payload.day;
  if (ticketDate && ticketDate !== today) return { ok: false, reason: "expired" };
  if (payload.deviceId && payload.deviceId !== deviceId) return { ok: false, reason: "device" };

  if (payload.expiresAt !== undefined) {
    const expiry = typeof payload.expiresAt === "number"
      ? payload.expiresAt
      : Date.parse(payload.expiresAt);
    if (!Number.isFinite(expiry) || nowMs >= expiry) return { ok: false, reason: "expired" };
  }

  if (typeof verifyFn !== "function") {
    return { ok: true, unverified: true, payload };
  }

  try {
    const valid = await verifyFn(parsed.encodedPayload, parsed.signature, payload);
    return valid
      ? { ok: true, unverified: false, payload }
      : { ok: false, reason: "signature" };
  } catch {
    return { ok: false, reason: "signature" };
  }
}
