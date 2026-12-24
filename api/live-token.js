// Mints a short-lived Gemini Live ephemeral token for the website voice
// assistant (default) or the private meeting translator
// (POST body {"purpose":"translator"}). Real API keys stay server-side
// and never reach the browser. Free tier only: no billing is enabled.
//
// Key pool (Janu's plan, 24 Dec 2026): voice agent gets 2 keys from
// distinct projects/accounts via GEMINI_VOICE_API_KEYS (comma-separated,
// tried in order), with the existing GEMINI_API_KEY as fallback. If
// minting a token with one key fails (quota 429, bad key, transient
// 5xx, network), the next key is tried immediately. Works gracefully
// with 0, 1 or many keys. Keys are never logged or returned.
const MODEL = "models/gemini-3.8-live";
const TRANSLATOR_MODEL = "models/gemini-4-live-translate";

// Simple per-IP rate limit (best effort, per serverless instance).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const max = 6;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > max;
}

// Build the voice key pool from env, in priority order, deduped.
function buildVoiceKeyPool(env) {
  env = env || process.env;
  const pool = [];
  const add = (k) => {
    k = String(k || "").trim();
    if (k && !pool.includes(k)) pool.push(k);
  };
  String(env.GEMINI_VOICE_API_KEYS || "").split(",").forEach(add);
  add(env.GEMINI_API_KEY);
  return pool;
}

// Mint one ephemeral token with one key. Never logs the key.
async function mintToken(key, model, fetchImpl) {
  const now = Date.now();
  const base = {
    uses: 1,
    expireTime: new Date(now + 20 * 60 * 1000).toISOString(),
    newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
  };
  const bodies = [
    {
      ...base,
      fieldMask: "model",
      bidiGenerateContentSetup: { model },
    },
    base,
  ];
  let lastStatus = 0;
  for (const body of bodies) {
    let r;
    try {
      r = await fetchImpl(
        "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify(body),
        }
      );
    } catch (e) {
      return { status: 0 };
    }
    lastStatus = r.status;
    if (!r.ok) continue; // try plainer body on same key (proven path)
    const data = await r.json().catch(() => null);
    if (data && data.name) return { status: r.status, token: data.name };
    return { status: r.status };
  }
  return { status: lastStatus };
}

// Try keys in order; on any mint failure switch to the next key.
async function mintWithPool(keys, model, opts) {
  opts = opts || {};
  const fetchImpl = opts.fetchImpl || fetch;
  let lastStatus = 0;
  const statuses = [];
  for (let ki = 0; ki < keys.length; ki++) {
    const out = await mintToken(keys[ki], model, fetchImpl);
    lastStatus = out.status;
    statuses.push("k" + (ki + 1) + ":" + out.status);
    if (out.token) return { token: out.token, keyIndex: ki, statuses };
  }
  return { error: "no_key_worked", status: lastStatus, statuses };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    return res.status(405).json({ error: "method_not_allowed" });
  }
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  if (origin && host && !origin.endsWith(host)) {
    return res.status(403).json({ error: "forbidden" });
  }
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "busy" });
  }
  const keys = buildVoiceKeyPool();
  if (!keys.length) {
    return res.status(503).json({ error: "busy", reason: "no_key" });
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  const model =
    body && body.purpose === "translator" ? TRANSLATOR_MODEL : MODEL;
  const out = await mintWithPool(keys, model);
  if (!out.token) {
    return res
      .status(503)
      .json({ error: "busy", upstream: out.status || 0, statuses: out.statuses });
  }
  return res.status(200).json({ token: out.token, model });
};

// Exported for local tests only.
module.exports._test = { buildVoiceKeyPool, mintWithPool, mintToken };
