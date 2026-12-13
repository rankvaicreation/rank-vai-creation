// Mints a short-lived Gemini Live ephemeral token for the website voice
// assistant (default) or the private meeting translator
// (POST body {"purpose":"translator"}). The real API key stays server-side
// in GEMINI_API_KEY and never reaches the browser. Free tier only: no
// billing is enabled on the key.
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
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(503).json({ error: "busy", reason: "no_key" });
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  const model =
    body && body.purpose === "translator" ? TRANSLATOR_MODEL : MODEL;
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
  try {
    let r = null;
    for (const body of bodies) {
      r = await fetch(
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
      if (r.ok) break;
    }
    if (!r || !r.ok) {
      return res
        .status(503)
        .json({ error: "busy", upstream: r ? r.status : 0 });
    }
    const data = await r.json();
    if (!data || !data.name) {
      return res.status(503).json({ error: "busy" });
    }
    return res.status(200).json({ token: data.name, model });
  } catch (e) {
    return res.status(503).json({ error: "busy" });
  }
};
