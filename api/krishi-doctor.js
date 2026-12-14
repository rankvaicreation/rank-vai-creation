// AI Krishi Doctor demo: crop leaf photo -> probable disease in Bangla.
// Uses the existing GEMINI_API_KEY (free tier) server-side only.
// Safety: never returns a brand name or a final pesticide dose.
const MODELS = ["gemini-3.5-flash-lite", "gemini-flash-latest"];
module.exports.config = { maxDuration: 60 };

const CROPS = {
  rice: { bn: "ধান", diseases: "blast (ব্লাস্ট), bacterial leaf blight (ব্যাকটেরিয়াল লিফ ব্লাইট), brown spot (বাদামি দাগ), sheath blight (শীথ ব্লাইট)" },
  potato: { bn: "আলু", diseases: "late blight (লেট ব্লাইট / নাবি ধসা), early blight (আর্লি ব্লাইট / আগাম ধসা)" },
  tomato: { bn: "টমেটো", diseases: "early blight (আর্লি ব্লাইট), late blight (লেট ব্লাইট), leaf curl virus (পাতা কোঁকড়ানো ভাইরাস), bacterial spot (ব্যাকটেরিয়াল স্পট)" },
  tobacco: { bn: "তামাক", diseases: "mosaic virus (মোজাইক ভাইরাস), frog-eye leaf spot (ব্যাঙচোখ দাগ), bacterial wilt (ব্যাকটেরিয়াল উইল্ট / ঢলে পড়া), damping-off (চারা পচা)" },
};

const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  if (origin && host && !origin.endsWith(host)) return res.status(403).json({ error: "forbidden" });
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return res.status(429).json({ error: "busy" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: "busy", reason: "no_key" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const crop = body && CROPS[body.crop] ? body.crop : null;
  const image = body && typeof body.image === "string" ? body.image : "";
  const mime = body && body.mime === "image/png" ? "image/png" : "image/jpeg";
  if (!crop || !image || image.length > 4_500_000) {
    return res.status(400).json({ error: "bad_request" });
  }
  const c = CROPS[crop];
  const prompt = [
    `তুমি বাংলাদেশের কৃষকের জন্য ফসলের রোগ শনাক্তকরণে সাহায্যকারী AI। ছবিটি ${c.bn} গাছের পাতার।`,
    `শুধু এই সম্ভাবনাগুলোর মধ্যে থেকে বেছে নাও: ${c.diseases}, পুষ্টির ঘাটতি, সুস্থ পাতা, অথবা অনিশ্চিত (ছবি অস্পষ্ট হলে বা পাতা না হলে)।`,
    "কঠোর নিয়ম: কোনো ওষুধের ব্র্যান্ড নাম বলবে না। ওষুধের চূড়ান্ত ডোজ/পরিমাণ বলবে না — শুধু ওষুধের ধরন (যেমন ছত্রাকনাশক) আর প্যাকেটের লেবেল মেনে চলার সতর্কতা।",
    "ছবির গাছ নির্বাচিত ফসলের সাথে না মিললে বা অন্য ফসল হলে status uncertain দাও, অনুমান করে রোগ বলবে না। নিশ্চয়তা কম হলে status uncertain দাও এবং বিশেষজ্ঞের পরামর্শ নিতে বলো।",
    "সব লেখা সহজ বাংলায়, কৃষক যেন বোঝেন। শুধু JSON দাও, এই আকারে:",
    '{"status":"disease|healthy|nutrient|uncertain","disease_bn":"রোগের বাংলা নাম","disease_en":"English name","confidence":0-100,"severity_bn":"হালকা/মাঝারি/গুরুতর","symptoms_bn":"ছবিতে দেখা লক্ষণ","cause_bn":"রোগের কারণ","steps_bn":["করণীয় ধাপ ১","ধাপ ২","ধাপ ৩"],"medicine_type_bn":"ওষুধের ধরন বা ওষুধ লাগবে না","safety_bn":"স্প্রে ও সুরক্ষার সাবধানতা","harvest_wait_bn":"ফসল তোলার আগে অপেক্ষা সম্পর্কে","expert_note_bn":"বিশেষজ্ঞের পরামর্শ সম্পর্কে এক লাইন"}',
  ].join("\n");

  let lastErr = "";
  for (const model of MODELS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: image } }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2, maxOutputTokens: 1200, thinkingConfig: { thinkingBudget: 0 } },
          }),
        }
      ).finally(() => clearTimeout(timer));
      if (!r.ok) { const t = await r.text().catch(()=>""); lastErr += `${model}:${r.status}:${t.slice(0,200)} | `; continue; }
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      const parsed = JSON.parse(text);
      return res.status(200).json({ ok: true, crop, result: parsed });
    } catch (e) {
      lastErr = `${model}:${e.message}`;
    }
  }
  return res.status(502).json({ error: "ai_unavailable", detail: lastErr });
};
