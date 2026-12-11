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

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  if (origin && host && !origin.endsWith(host)) return res.status(403).json({ error: "forbidden" });
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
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
    kind: clean(body.kind, 40) || "lead",
  };
  if (lead.kind === "lead" && (!lead.name || !lead.contact)) {
    return res.status(400).json({ error: "missing_name_or_contact" });
  }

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
        _subject: (lead.kind === "summary" ? "Voice assistant call summary" : "New lead from website voice assistant") +
          (lead.service ? " — " + lead.service : ""),
        _template: "table",
        name: lead.name || "(not given)",
        contact: lead.contact || "(not given)",
        service: lead.service || "(not specified)",
        summary: lead.summary,
        language: lead.language,
        pages_viewed: lead.pages,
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
