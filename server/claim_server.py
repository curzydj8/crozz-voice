#!/usr/bin/env python3
"""crozz-voice 每日票据签发服务。

Ed25519 私钥只存服务器文件(600,不进 web 根/仓库)。
票据格式与客户端 packages/core/src/ticket.js 一致:
  base64url(JSON payload) + "." + base64url(Ed25519 签名,签 encodedPayload 的 ASCII)
payload: {iss, deviceId, date(Asia/Shanghai 当天), iat, expiresAt(当天 24:00 CST 的 epoch ms)}
人机验证:算术题 + HMAC 签名 token(5 分钟有效,一次性 nonce 防重放)。
限流:每 IP 每小时签发上限。
"""
import base64, hashlib, hmac, json, os, random, re, secrets, time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

CST = timezone(timedelta(hours=8))
KEY_PATH = os.environ.get("VOICE_CLAIM_KEY", os.path.expanduser("~/.voice-claim/ed25519.pem"))
PORT = int(os.environ.get("VOICE_CLAIM_PORT", "8018"))
RATE_LIMIT = 30  # 每 IP 每小时
DEVICE_RE = re.compile(r"^[A-Za-z0-9._:\-]{4,128}$")

def load_or_create_key():
    if os.path.exists(KEY_PATH):
        with open(KEY_PATH, "rb") as f:
            return serialization.load_pem_private_key(f.read(), password=None)
    os.makedirs(os.path.dirname(KEY_PATH), mode=0o700, exist_ok=True)
    key = Ed25519PrivateKey.generate()
    pem = key.private_bytes(serialization.Encoding.PEM,
                            serialization.PrivateFormat.PKCS8,
                            serialization.NoEncryption())
    fd = os.open(KEY_PATH, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as f:
        f.write(pem)
    return key

KEY = load_or_create_key()
PUB_RAW = KEY.public_key().public_bytes(serialization.Encoding.Raw,
                                        serialization.PublicFormat.Raw)
HMAC_SECRET = hashlib.sha256(b"captcha:" + KEY.private_bytes(
    serialization.Encoding.Raw, serialization.PrivateFormat.Raw,
    serialization.NoEncryption())).digest()

used_nonces = {}
rate = defaultdict(list)

def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()

def sign_captcha(answer: int, exp: int, nonce: str) -> str:
    msg = f"{answer}:{exp}:{nonce}".encode()
    return hmac.new(HMAC_SECRET, msg, hashlib.sha256).hexdigest()

ALLOWED_ORIGINS = {
    "https://curzydj8.github.io",  # GitHub Pages 领码页跨域领票
    "https://crozz.me",
    "https://www.crozz.me",
}

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def cors_origin(self):
        origin = self.headers.get("Origin", "")
        return origin if origin in ALLOWED_ORIGINS else None

    def send_cors(self):
        origin = self.cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_cors()
        self.end_headers()
        self.wfile.write(body)

    def client_ip(self):
        return self.headers.get("X-Real-IP") or self.client_address[0]

    def do_GET(self):
        if self.path == "/health":
            return self.send_json(200, {"ok": True, "service": "voice-claim"})
        if self.path == "/pubkey":
            return self.send_json(200, {"alg": "Ed25519", "publicKey": b64u(PUB_RAW)})
        if self.path == "/captcha":
            a, b = random.randint(3, 49), random.randint(3, 49)
            op = random.choice(["+", "-", "*"])
            if op == "-" and b > a:
                a, b = b, a
            if op == "*":
                a, b = random.randint(3, 12), random.randint(3, 9)
            answer = {"+": a + b, "-": a - b, "*": a * b}[op]
            exp = int(time.time()) + 300
            nonce = secrets.token_hex(8)
            token = f"{exp}.{nonce}.{sign_captcha(answer, exp, nonce)}"
            return self.send_json(200, {"question": f"{a} {op} {b} = ?", "token": token})
        return self.send_json(404, {"error": "not found"})

    def do_POST(self):
        if self.path != "/claim":
            return self.send_json(404, {"error": "not found"})
        try:
            length = min(int(self.headers.get("Content-Length", 0)), 4096)
            data = json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            return self.send_json(400, {"error": "请求格式错误"})
        device_id = str(data.get("deviceId", "")).strip()
        token = str(data.get("token", ""))
        try:
            answer = int(data.get("answer"))
        except (TypeError, ValueError):
            return self.send_json(400, {"error": "请填写验证码答案"})
        if not DEVICE_RE.match(device_id):
            return self.send_json(400, {"error": "设备 ID 格式不正确(4-128 位字母数字)"})
        parts = token.split(".")
        if len(parts) != 3:
            return self.send_json(400, {"error": "验证码已过期,请刷新"})
        exp_s, nonce, sig = parts
        now = int(time.time())
        if not exp_s.isdigit() or int(exp_s) < now:
            return self.send_json(400, {"error": "验证码已过期,请刷新"})
        if nonce in used_nonces:
            return self.send_json(400, {"error": "验证码已用过,请刷新"})
        if not hmac.compare_digest(sig, sign_captcha(answer, int(exp_s), nonce)):
            return self.send_json(400, {"error": "验证码答案不对"})
        used_nonces[nonce] = now
        for n, t in list(used_nonces.items()):
            if t < now - 600:
                del used_nonces[n]
        ip = self.client_ip()
        hits = [t for t in rate[ip] if t > now - 3600]
        if len(hits) >= RATE_LIMIT:
            return self.send_json(429, {"error": "领取太频繁,请稍后再来"})
        hits.append(now)
        rate[ip] = hits

        today = datetime.now(CST)
        end_of_day = (today.replace(hour=0, minute=0, second=0, microsecond=0)
                      + timedelta(days=1))
        payload = {
            "iss": "crozz.me",
            "deviceId": device_id,
            "date": today.strftime("%Y-%m-%d"),
            "iat": now,
            "expiresAt": int(end_of_day.timestamp() * 1000),
        }
        encoded = b64u(json.dumps(payload, separators=(",", ":")).encode())
        signature = KEY.sign(encoded.encode())
        ticket = f"{encoded}.{b64u(signature)}"
        return self.send_json(200, {"ticket": ticket, "date": payload["date"],
                                    "deviceId": device_id,
                                    "expiresAt": payload["expiresAt"]})

if __name__ == "__main__":
    print(f"voice-claim on 127.0.0.1:{PORT}, pubkey={b64u(PUB_RAW)}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
