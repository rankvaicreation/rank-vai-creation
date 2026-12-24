// Instant Problem Solver — AI reading (24 Dec 2026, Janu's request):
// whatever the visitor writes (Bangla/English/Banglish, right or wrong),
// Gemini reads it and suggests which Rank Vai Creation service fits.
// Constrained: primary + optional supporting ONLY from the 16 real
// services below (same keys/names as assets/instant-solution.js), Bangla
// explanation, NO price, NO delivery date, NO invented numbers/results.
// Outside services / unclear / gibberish -> honest "generic" consultation.
// The API key stays server-side in GEMINI_API_KEY (same key as the voice
// assistant). Any failure returns an error and the browser silently
// falls back to the rule-based solver, so the form never breaks.
// Only business type + problem text are sent to Gemini — no name,
// no phone, no IP, no visitor intel.

const SERVICES = {
  appointment: "AI Receptionist ও Appointment Booking Automation",
  order: "WhatsApp ও Messenger Order Automation (AI Chatbot + n8n)",
  call: "Bangla AI Voice Agent / AI Receptionist",
  lead: "Lead Capture ও Follow-up Automation (n8n + CRM/Sheet)",
  review: "Review ও Customer Feedback Automation",
  content: "AI Content Writing ও Social Media Automation",
  seo: "AI SEO Automation ও Website উন্নতি",
  website: "Web Development (WordPress / Custom Website)",
  ads: "Digital Marketing (Facebook/Google Ads + Creative)",
  "video-design": "Video Editing ও Graphics Design (Digital Marketing)",
  "email-inbox": "Email ও Inbox Triage Automation (n8n)",
  workflow: "n8n Workflow Automation",
  software: "Custom Software Development",
  training: "AI Automation Training (বাংলায় live class)",
  leadgen: "Lead Generation ও Web Scraping AI Agent",
  message: "WhatsApp ও Messenger AI Chatbot (বাংলা)",
  generic: "Free Consultation-এ সমস্যা বুঝে সঠিক service প্রস্তাব",
};

const BIZ_LABELS = {
  ecommerce: "Online Shop / E-commerce",
  clinic: "Hospital / Clinic",
  restaurant: "Restaurant / খাবারের ব্যবসা",
  realestate: "Real Estate",
  education: "Education / শিক্ষা প্রতিষ্ঠান",
  other: "অন্যান্য ব্যবসা",
};

// Text models to try in order (404 = model not available on this key,
// try next). GEMINI_TEXT_MODEL env var overrides.
const MODELS = process.env.GEMINI_TEXT_MODEL
  ? [process.env.GEMINI_TEXT_MODEL]
  : ["gemini-3.5-flash", "gemini-2.5-flash", "gemini-2.5-flash-lite",
      "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-3-flash"];

// Simple per-IP rate limit (best effort, per serverless instance),
// same pattern as api/live-token.js.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const max = 8;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

function buildPrompt(bizLabel, problem) {
  const list = Object.keys(SERVICES)
    .filter((k) => k !== "generic")
    .map((k) => `- ${k}: ${SERVICES[k]}`)
    .join("\n");
  return [
    "You are the instant problem solver of Rank Vai Creation, a Bangladeshi",
    "AI automation / digital agency (Mirpur, Kushtia, working since 2017).",
    "A visitor wrote their business problem below. It may be in Bangla,",
    "English, Banglish (Bangla in English letters), misspelled, very short,",
    "or vague. Read and understand what they actually mean, then suggest",
    "which ONE of our services fits best, plus optionally ONE supporting",
    "service. Choose ONLY from this exact list (use the key):",
    list,
    "",
    "Rules:",
    "- If the problem is clearly outside our services (e.g. home repair,",
    "  medical advice, personal matters), or gibberish/meaningless, or too",
    "  unclear to judge, use key \"generic\" and no supporting service.",
    "- BUT any real business problem (customers, sales, marketing,",
    "  messages, orders, bookings, accounts, staff time, online",
    "  presence) MUST map to the closest service above. Use generic",
    "  ONLY for truly out-of-scope or gibberish text, never merely",
    "  because the wording is short, vague or unusual.",
    "  Never force a service that does not fit.",
    "- Understand intent, not keywords: e.g. \"dokane lok ashe na\" (no",
    "  customers come to the shop) = ads; \"amar product kew kene na\"",
    "  (nobody buys my product) = ads; \"rate message er reply dite pari",
    "  na\" = message; \"order ashe na\" = ads but \"order nite deri hoy\"",
    "  = order.",
    "- Wanting/getting more customers, buyers or sales (e.g. \"কাস্টমার",
    "  কিভাবে পেতে পারে\", \"customer kivabe pabo\", \"customer pai na\")",
    "  = ads as primary, leadgen as supporting. Never generic for this.",
    "- Write steps and result in simple Bangla (Bangla script), friendly,",
    "  specific to THEIR problem, not generic marketing copy.",
    "- steps: 3-4 short steps, how we would solve it.",
    "- result: 1-2 sentences, qualitative only.",
    "- NEVER mention any price, cost, budget, delivery date, timeline,",
    "  percentage, number of sales/customers, ranking guarantee, or",
    "  invented client/result. No numbers at all except step counts.",
    "- Never ask for password, card or payment.",
    "",
    `Business type: ${bizLabel}`,
    `Visitor's problem (their exact words): ${JSON.stringify(problem)}`,
    "",
    "Reply with ONLY a JSON object, no markdown, in this shape:",
    '{"key":"<service key or generic>","supportingKey":"<key or empty>",',
    '"steps":["...","...","..."],"result":"..."}',
  ].join("\n");
}

// Validate/repair the model output. Returns null if unusable.
function validateSolution(raw) {
  if (!raw || typeof raw !== "object") return null;
  let key = String(raw.key || "").trim();
  if (!Object.prototype.hasOwnProperty.call(SERVICES, key)) return null;
  let supportingKey = String(raw.supportingKey || "").trim();
  if (
    !supportingKey ||
    supportingKey === key ||
    supportingKey === "generic" ||
    key === "generic" ||
    !Object.prototype.hasOwnProperty.call(SERVICES, supportingKey)
  ) {
    supportingKey = "";
  }
  let steps = Array.isArray(raw.steps)
    ? raw.steps.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 4)
    : [];
  let result = String(raw.result || "").trim();
  // Hard guard: no price/date/number promises may reach the visitor.
  const banned = /(টাকা|taka|৳|\$|usd|price|দাম\s*(হবে|মাত্র|থেকে)|discount|ছাড়|%|শতাংশ|দিনে|দিনের মধ্যে|সপ্তাহে|মাসে|guarantee|গ্যারান্টি)/i;
  steps = steps.filter((s) => !banned.test(s));
  if (banned.test(result)) result = "";
  if (steps.length < 2 || !result) return null;
  steps = steps.map((s) => s.slice(0, 400));
  result = result.slice(0, 500);
  return { key, supportingKey, steps, result };
}

let cachedModels = null;
async function listModels(key) {
  if (cachedModels) return cachedModels;
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",
      { headers: { "x-goog-api-key": key } }
    );
    if (!r.ok) return MODELS;
    const data = await r.json();
    const names = (data.models || [])
      .filter((m) =>
        (m.supportedGenerationMethods || []).includes("generateContent") &&
        /flash/i.test(m.name) &&
        !/live|tts|image|audio|embedding|translate/i.test(m.name))
      .map((m) => m.name.replace(/^models\//, ""));
    // Prefer plain flash (not lite/preview/exp), newest-looking first.
    names.sort((a, b) => {
      const score = (n) =>
        (/lite|preview|exp|thinking/i.test(n) ? 10 : 0) -
        (parseFloat((n.match(/gemini-([0-9.]+)/) || [])[1]) || 0);
      return score(a) - score(b);
    });
    cachedModels = names.length
      ? Array.from(new Set(names.concat(MODELS))).slice(0, 8)
      : MODELS;
  } catch (e) {
    return MODELS;
  }
  return cachedModels;
}

async function callGemini(key, prompt, isRetry) {
  let lastStatus = 0;
  const statuses = [];
  const models = cachedModels || MODELS;
  for (const model of models) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    let r;
    try {
      r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 900,
              thinkingConfig: { thinkingBudget: 0 },
              responseMimeType: "application/json",
            },
          }),
          signal: ctrl.signal,
        }
      );
    } catch (e) {
      clearTimeout(timer);
      lastStatus = 0;
      continue;
    }
    clearTimeout(timer);
    lastStatus = r.status;
    statuses.push(model + ":" + r.status);
    if (r.status === 404) continue; // model not on this key, try next
    if (!r.ok) {
      // 429 = this model's free quota is exhausted; other models have
      // separate quota buckets, so try the next model instead of
      // giving up on AI entirely. Same for transient 5xx.
      if (r.status === 429 || r.status >= 500) continue;
      return { error: "upstream", status: r.status };
    }
    const data = await r.json().catch(() => null);
    const text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts.map((p) => p.text || "").join("");
    if (!text) return { error: "empty" };
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) {
        try { parsed = JSON.parse(m[0]); } catch (e2) { parsed = null; }
      }
    }
    const sol = validateSolution(parsed);
    if (!sol) return { error: "invalid" };
    cachedModels = [model].concat((cachedModels || []).filter((m) => m !== model));
    return { solution: sol, model };
  }
  if (!cachedModels && !process.env.GEMINI_TEXT_MODEL) {
    const discovered = await listModels(key);
    if (!isRetry && discovered.length) {
      cachedModels = discovered;
      return callGemini(key, prompt);
    }
  }
  // All models quota-exhausted (429): one short-backoff retry of the
  // whole chain, per-minute quota may have reset.
  if (!isRetry && statuses.length && statuses.every((x) => x.endsWith(":429") || x.endsWith(":404"))) {
    await new Promise((res2) => setTimeout(res2, 2500));
    return callGemini(key, prompt, true);
  }
  return { error: "no_model", status: lastStatus, statuses };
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
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  const problem = String((body && body.problem) || "").trim().slice(0, 1000);
  const bizType = String((body && body.businessType) || "other");
  if (!problem) {
    return res.status(400).json({ error: "problem_required" });
  }
  // Separate key for the solution form if set (own quota pool, does
  // not compete with the voice assistant); falls back to shared key.
  const key = process.env.GEMINI_SOLUTION_API_KEY || process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(503).json({ error: "busy", reason: "no_key" });
  }
  const bizLabel = BIZ_LABELS[bizType] || BIZ_LABELS.other;
  const out = await callGemini(key, buildPrompt(bizLabel, problem));
  if (!out.solution) {
    return res.status(503).json({ error: "busy", reason: out.error, upstream: out.status || 0, statuses: out.statuses || [] });
  }
  const s = out.solution;
  return res.status(200).json({
    ok: true,
    source: "ai",
    key: s.key,
    supportingKey: s.supportingKey,
    service: SERVICES[s.key],
    supporting: s.supportingKey ? SERVICES[s.supportingKey] : "",
    steps: s.steps,
    result: s.result,
    model: out.model,
  });
};

// Exported for local tests only.
module.exports._test = { validateSolution, buildPrompt, SERVICES };
