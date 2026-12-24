/* Mock tests for api/live-token.js voice key-pool rotation (24 Dec 2026).
   Run: node tests/live-token-keypool.js */
const assert = require("assert");
const handler = require("../api/live-token.js");
const { buildVoiceKeyPool, mintWithPool } = handler._test;

const pool = buildVoiceKeyPool({
  GEMINI_VOICE_API_KEYS: " voiceA , voiceB,,voiceA ",
  GEMINI_API_KEY: "voiceOld",
});
assert.deepStrictEqual(pool, ["voiceA", "voiceB", "voiceOld"]);
assert.deepStrictEqual(buildVoiceKeyPool({}), []);
assert.deepStrictEqual(buildVoiceKeyPool({ GEMINI_API_KEY: "v" }), ["v"]);
console.log("voice pool build OK: order+dedupe+fallback, 0/1-key graceful");

const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

(async () => {
  // First key quota 429 (both bodies) -> second key mints token
  const calls = [];
  const fetch1 = async (url, opts) => {
    const k = opts.headers["x-goog-api-key"];
    calls.push(k);
    return k === "voiceA" ? resp(429, {}) : resp(200, { name: "auth_tokens/test-token" });
  };
  let out = await mintWithPool(["voiceA", "voiceB"], "models/gemini-3.8-live", { fetchImpl: fetch1 });
  assert.strictEqual(out.token, "auth_tokens/test-token");
  assert.strictEqual(out.keyIndex, 1);
  assert.deepStrictEqual(calls, ["voiceA", "voiceA", "voiceB"]);
  console.log("voice rotation OK: voiceA 429 -> voiceB token minted");

  // All keys fail -> error, statuses carry no key material
  out = await mintWithPool(["voiceA", "voiceB"], "m", { fetchImpl: async () => resp(429, {}) });
  assert.ok(!out.token && out.error === "no_key_worked" && out.status === 429);
  assert.ok(!JSON.stringify(out).includes("voiceA"));
  console.log("voice all-fail OK:", out.statuses.join(" "));

  // Handler: 0 keys -> 503 no_key; pool env rotation -> 200, no key leak
  delete process.env.GEMINI_VOICE_API_KEYS;
  delete process.env.GEMINI_API_KEY;
  const mk = () => {
    const r = { code: 0, payload: null, setHeader() {},
      status(c) { this.code = c; return this; }, json(p) { this.payload = p; return this; } };
    return r;
  };
  const req = { method: "POST", headers: { host: "x.test", origin: "https://x.test", "x-forwarded-for": "9.9.9.1" }, body: {} };
  let res = mk();
  await handler(req, res);
  assert.strictEqual(res.code, 503);
  assert.strictEqual(res.payload.reason, "no_key");

  process.env.GEMINI_VOICE_API_KEYS = "envVoice1,envVoice2";
  const realFetch = global.fetch;
  global.fetch = async (url, opts) =>
    opts.headers["x-goog-api-key"] === "envVoice1" ? resp(429, {}) : resp(200, { name: "auth_tokens/t2" });
  req.headers["x-forwarded-for"] = "9.9.9.2";
  res = mk();
  await handler(req, res);
  global.fetch = realFetch;
  assert.strictEqual(res.code, 200);
  assert.strictEqual(res.payload.token, "auth_tokens/t2");
  assert.ok(!JSON.stringify(res.payload).includes("envVoice"));
  console.log("voice handler OK: 0-key 503, rotation 200, no key in response");
  console.log("ALL VOICE KEY-POOL TESTS PASS");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
