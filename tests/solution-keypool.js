const assert = require("assert");
const handler = require("../api/solution.js");
const { buildKeyPool, callGeminiPool, resetModels } = handler._test;

// 1. Pool building: split, trim, dedupe, order, voice key last
const pool = buildKeyPool({
  GEMINI_SOLUTION_API_KEYS: " keyA , keyB,,keyA ,keyC ",
  GEMINI_SOLUTION_API_KEY: "keyB",
  GEMINI_API_KEY: "voiceKey",
});
assert.deepStrictEqual(pool, ["keyA", "keyB", "keyC", "voiceKey"]);
assert.deepStrictEqual(buildKeyPool({}), []);
assert.deepStrictEqual(buildKeyPool({ GEMINI_API_KEY: "v" }), ["v"]);
console.log("pool build OK:", pool.length, "keys, dedupe+order correct");

const okBody = {
  candidates: [{ content: { parts: [{ text: JSON.stringify({
    key: "ads", supportingKey: "leadgen",
    steps: ["ধাপ এক", "ধাপ দুই", "ধাপ তিন"],
    result: "আরও customer আসবে।",
  }) }] } }],
};
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

(async () => {
  // 2. First key 429 -> second key succeeds (same first model)
  resetModels();
  const calls = [];
  const fetch1 = async (url, opts) => {
    const k = opts.headers["x-goog-api-key"];
    calls.push(k + " @ " + url.split("/models/")[1].split(":")[0]);
    return k === "keyA" ? resp(429, {}) : resp(200, okBody);
  };
  let out = await callGeminiPool(["keyA", "keyB"], "prompt", { fetchImpl: fetch1, retryDelayMs: 0 });
  assert.ok(out.solution, "solution expected");
  assert.strictEqual(out.solution.key, "ads");
  assert.strictEqual(out.keyIndex, 1);
  assert.strictEqual(calls.length, 2);
  assert.ok(calls[0].startsWith("keyA") && calls[1].startsWith("keyB"));
  assert.strictEqual(calls[0].split("@ ")[1], calls[1].split("@ ")[1], "same model retried on next key");
  console.log("rotation OK: keyA 429 -> keyB success, calls:", calls.join(" | "));

  // 3. All keys 429 on all models -> error (browser falls back), after one backoff retry
  resetModels();
  let n = 0;
  const fetch2 = async () => { n++; return resp(429, {}); };
  out = await callGeminiPool(["keyA", "keyB"], "prompt", { fetchImpl: fetch2, retryDelayMs: 0 });
  assert.ok(!out.solution && out.error === "no_model");
  assert.strictEqual(out.status, 429);
  console.log("all-429 OK: no_model after", n, "attempts (2 keys x models x 2 rounds), fallback will run");

  // 4. Bad key (403) rotates too; 404 model skips to next model
  resetModels();
  const seen = [];
  const fetch3 = async (url, opts) => {
    const model = url.split("/models/")[1].split(":")[0];
    const k = opts.headers["x-goog-api-key"];
    seen.push(k + "/" + model);
    if (model === "gemini-3.5-flash-lite") return resp(404, {});
    return k === "badKey" ? resp(403, {}) : resp(200, okBody);
  };
  out = await callGeminiPool(["badKey", "goodKey"], "prompt", { fetchImpl: fetch3, retryDelayMs: 0 });
  assert.ok(out.solution && out.keyIndex === 1);
  console.log("403-rotate + 404-model-skip OK:", seen.join(" | "));

  // 5. Handler end-to-end with mocked global fetch + env pool
  resetModels();
  process.env.GEMINI_SOLUTION_API_KEYS = "envKey1, envKey2";
  delete process.env.GEMINI_SOLUTION_API_KEY;
  process.env.GEMINI_API_KEY = "voiceKey";
  const realFetch = global.fetch;
  global.fetch = async (url, opts) =>
    opts.headers["x-goog-api-key"] === "envKey1" ? resp(429, {}) : resp(200, okBody);
  let statusCode, payload;
  const req = { method: "POST", headers: { host: "x.test", origin: "https://x.test", "x-forwarded-for": "1.2.3.4" },
                body: { businessType: "ecommerce", problem: "কাস্টমার কিভাবে পেতে পারে" } };
  const res = { setHeader() {}, status(c) { statusCode = c; return this; }, json(p) { payload = p; return this; } };
  await handler(req, res);
  global.fetch = realFetch;
  assert.strictEqual(statusCode, 200);
  assert.strictEqual(payload.source, "ai");
  assert.strictEqual(payload.key, "ads");
  assert.ok(!JSON.stringify(payload).includes("envKey"), "key must never leak in response");
  console.log("handler OK: 200 ai/ads via rotated key, no key in response");

  // 6. Status 0 (timeout/network) twice on first model -> skip to
  // next model instead of trying every key on the slow model.
  resetModels();
  const seen6 = [];
  const fetch6 = async (url, opts) => {
    const model = url.split("/models/")[1].split(":")[0];
    seen6.push(model);
    if (model === "gemini-3.5-flash-lite") throw new Error("network down");
    return resp(200, okBody);
  };
  out = await callGeminiPool(["k1", "k2", "k3", "k4"], "prompt", { fetchImpl: fetch6, retryDelayMs: 0 });
  assert.ok(out.solution, "solution expected after model skip");
  assert.strictEqual(seen6.filter((m) => m === "gemini-3.5-flash-lite").length, 2,
    "slow model tried on 2 keys only, then skipped");
  console.log("status-0 model-skip OK:", seen6.join(" | "));
  console.log("ALL KEY-POOL TESTS PASS");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
