// Lead capture for the website voice assistant.
// Primary: the existing free Google Sheets + Apps Script web app (same one
// as the review system), extended with {type:'lead'} -> 'Leads' sheet tab
// + email to sohel.mirpur27@gmail.com. Fallback: FormSubmit free AJAX
// (needs one-time activation click in Janu's inbox).
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby3m7SvYNPWIY3SfpZMUAuVOBY8j50OGVbOhF2-JrS8EyEzsUITYUL1nmn94LG8YhBD2w/exec";
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}
const clean = (v, n) => String(v == null ? "" : v).slice(0, n).trim();
// 17 Dec 2026: probe posts (name/contact "x", cloud metadata / localhost
// URLs in summary) reached the sheet + inbox. Reject internal-address
// payloads and placeholder leads before forwarding anywhere.
const INTERNAL = /(169\.254\.|127\.0\.0\.1|0\.0\.0\.0|::1|localhost|metadata\.google|latest\/meta-data)/i;
const PLACEHOLDER = /^(x+|test|testing|probe|none|n\/a|unknown|asdf+|qwerty)$/i;
function validContact(c) {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)) return true;
  const digits = c.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15 && /^[+\d][\d\s\-()]*$/.test(c);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  let originHost = "";
  try { originHost = new URL(origin).host; } catch (e) { /* no/invalid origin */ }
  if (!originHost || originHost !== host) return res.status(403).json({ error: "forbidden" });
  const net = require("net");
  const rawIp = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    String(req.headers["x-real-ip"] || "").trim();
  const ip = net.isIP(rawIp) ? rawIp : "unknown";
  if (rateLimited(ip)) return res.status(429).json({ error: "busy" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  const lead = {
    name: clean(body.name, 120),
    contact: clean(body.contact, 160),
    service: clean(body.service, 160),
    summary: clean(body.summary, 1500),
    language: clean(body.language, 40),
    pages: clean(body.pages, 500),
    // Visitor source (22 Dec 2026): referrer / landing / UTM / timezone
    // captured in the browser, plus Vercel's IP-geo country as a hint.
    source: clean(body.source, 600),
    // Visitor intel (22 Dec 2026): device/browser, pre-call pages + time,
    // repeat visitor, call duration, language spoken — all automatic.
    intel: clean(body.intel, 1500),
    kind: clean(body.kind, 40) || "lead",
  };
  // Server-side visitor location + submit time (24 Dec 2026): Vercel IP
  // geolocation headers. City/region are approximate area only, never an
  // exact address; absent headers are reported as not available.
  const safeDecode = (v) => { try { return decodeURIComponent(v || ""); } catch (e) { return String(v || ""); } };
  const geoCountry = clean(req.headers["x-vercel-ip-country"], 8);
  const geoRegion = clean(safeDecode(req.headers["x-vercel-ip-country-region"]), 60);
  const geoCity = clean(safeDecode(req.headers["x-vercel-ip-city"]), 60);
  let countryName = geoCountry;
  try {
    if (geoCountry) countryName = new Intl.DisplayNames(["en"], { type: "region" }).of(geoCountry) || geoCountry;
  } catch (e) { /* keep code */ }
  lead.location = geoCountry
    ? "Country: " + countryName + " (" + geoCountry + ")" +
      " | Region/State: " + (geoRegion || "not available") +
      " | City/Area (IP, approximate): " + (geoCity || "not available")
    : "Location (IP): not available";
  lead.submittedAt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
  }).format(new Date()) + " (Asia/Dhaka)";
  // Client IP (24 Dec 2026, Janu asked): connection/ISP identifier only —
  // often shared/dynamic (mobile CGNAT), not a person or exact address.
  // Same endpoint serves voice-agent + solver leads, so both get it.
  lead.ip = ip;
  if (geoCountry) {
    lead.source = (lead.source ? lead.source + " | " : "") +
      "Country (IP): " + geoCountry +
      (geoRegion ? ", " + geoRegion : "") + (geoCity ? " (" + geoCity + ")" : "");
  }
  if (!["lead", "meeting", "summary", "instant-solution"].includes(lead.kind)) {
    return res.status(400).json({ error: "invalid_kind" });
  }
  if (INTERNAL.test([lead.name, lead.contact, lead.service, lead.summary, lead.pages, lead.source, lead.intel].join(" "))) {
    return res.status(400).json({ error: "invalid_lead" });
  }
  // Instant problem solver (24 Dec 2026): name/WhatsApp are optional so
  // visitors still get a solution; the lead is sent either way, clearly
  // marked when contact was not given. A real contact, if given, must
  // still look valid; the summary (business + problem + solution) is
  // always required.
  if (lead.kind === "instant-solution") {
    const noName = lead.name === "নাম দেওয়া হয়নি";
    const noContact = lead.contact === "যোগাযোগ দেওয়া হয়নি";
    if (lead.summary.length < 10) {
      return res.status(400).json({ error: "missing_summary" });
    }
    if (!noName && (lead.name.replace(/[^\p{L}]/gu, "").length < 2 || PLACEHOLDER.test(lead.name))) {
      return res.status(400).json({ error: "invalid_lead" });
    }
    if (!noContact && (PLACEHOLDER.test(lead.contact) || !validContact(lead.contact))) {
      return res.status(400).json({ error: "invalid_lead" });
    }
  } else if (lead.kind !== "summary") {
    if (!lead.name || !lead.contact) {
      return res.status(400).json({ error: "missing_name_or_contact" });
    }
    if (lead.name.replace(/[^\p{L}]/gu, "").length < 2 || PLACEHOLDER.test(lead.name) ||
        PLACEHOLDER.test(lead.contact) || !validContact(lead.contact)) {
      return res.status(400).json({ error: "invalid_lead" });
    }
  }

  // Append source to the summary too: the Apps Script email/Sheet shows
  // the summary field for sure, even if it ignores the extra source key.
  // Structured visitor-intel block in the summary (the Apps Script email
  // and Sheet always show summary), same labels as voice-agent leads.
  const intelBlock = [
    "",
    "--- Visitor intel (automatic, visitor was not asked) ---",
    "Submitted: " + lead.submittedAt,
    "IP address: " + lead.ip,
    lead.location,
    lead.source ? "Source: " + lead.source : "",
    lead.intel ? "Visitor: " + lead.intel : "",
  ].filter(Boolean).join("\n");
  lead.summary = (lead.summary + "\n" + intelBlock).slice(0, 5000);

  // 1) Google Sheets + Apps Script (free, same system as reviews).
  try {
    const r = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ type: "lead", ...lead }),
      redirect: "follow",
    });
    const data = await r.json().catch(() => ({}));
    if (data && data.ok && data.lead) {
      return res.status(200).json({ ok: true, via: "sheet", emailSent: !!data.emailSent });
    }
  } catch (e) { /* fall through */ }

  // 2) FormSubmit fallback.
  try {
    const r = await fetch("https://formsubmit.co/ajax/sohel.mirpur27@gmail.com", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: (lead.kind === "summary" ? "Voice assistant call summary"
          : lead.kind === "instant-solution" ? "Instant solution lead (Bangladesh page)"
          : "New lead from website voice assistant") +
          (lead.service ? " — " + lead.service : ""),
        _template: "table",
        name: lead.name || "(not given)",
        contact: lead.contact || "(not given)",
        service: lead.service || "(not specified)",
        summary: lead.summary,
        language: lead.language,
        pages_viewed: lead.pages,
        visitor_source: lead.source || "(unknown)",
        visitor_intel: lead.intel || "(unknown)",
        submitted_at: lead.submittedAt,
        visitor_location: lead.location,
        ip_address: lead.ip,
        source: "Rank Vai Creation website voice assistant",
      }),
    });
    const data = await r.json().catch(() => ({}));
    const activation = /activat/i.test(String(data.message || ""));
    return res.status(200).json({ ok: r.ok && !activation, via: "formsubmit", activation_required: activation, upstream: r.status });
  } catch (e) {
    return res.status(502).json({ ok: false, error: "forward_failed" });
  }
};
