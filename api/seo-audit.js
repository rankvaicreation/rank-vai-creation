// Rank Vai Creation — Free AI SEO Audit Tool (own build, 20 Dec 2026)
// No paid APIs, no keys. Fetches homepage + robots.txt + sitemap.xml + llms.txt
// and runs the same checks as ~/workspace/seo-audit-system/seo_audit.py.
// Only reports what was actually fetched; unchecked items are labelled.
const dns = require("dns").promises;
const net = require("net");

const UA = "RankVai-SEO-Audit/1.0 (+https://rank-vai-creation.vercel.app/samples/software/seo-audit-tool/)";
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 6;
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const p = ip.split(".").map(Number);
    return (
      p[0] === 10 || p[0] === 127 || p[0] === 0 ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    );
  }
  const low = ip.toLowerCase();
  return low === "::1" || low.startsWith("fe80:") || low.startsWith("fc") || low.startsWith("fd") || low.startsWith("::ffff:127.") || low.startsWith("::ffff:10.") || low.startsWith("::ffff:192.168.");
}

async function assertPublicHost(hostname) {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("That address is not a public website.");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("That address is not a public website.");
    return;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error("That address is not a public website.");
  }
}

async function fetchCapped(url, timeoutMs = 9000, cap = 1500000) {
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,text/plain,*/*" },
      redirect: "follow",
      signal: ctrl.signal,
    });
    const reader = res.body && res.body.getReader ? res.body.getReader() : null;
    let buf = Buffer.alloc(0);
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf = Buffer.concat([buf, Buffer.from(value)]);
        if (buf.length > cap) { try { await reader.cancel(); } catch (e) {} break; }
      }
    } else {
      buf = Buffer.from(await res.arrayBuffer());
    }
    const headers = {};
    res.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
    return {
      status: res.status, finalUrl: res.url, headers,
      text: buf.toString("utf8"), bytes: buf.length,
      elapsed: Math.round((Date.now() - start) / 10) / 100, error: null,
    };
  } catch (e) {
    return { status: null, finalUrl: url, headers: {}, text: "", bytes: 0,
      elapsed: Math.round((Date.now() - start) / 10) / 100,
      error: e.name === "AbortError" ? "Timed out" : String(e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

const decode = (s) => String(s || "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ");
const stripTags = (s) => decode(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
function attr(tag, name) {
  const m = tag.match(new RegExp(name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : null;
}

function parsePage(html) {
  const title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const metas = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const key = (attr(tag, "name") || attr(tag, "property") || "").toLowerCase();
    if (key && !(key in metas)) metas[key] = attr(tag, "content") || "";
  }
  let canonical = null; const favicons = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const rel = (attr(tag, "rel") || "").toLowerCase();
    if (rel.includes("canonical")) canonical = attr(tag, "href");
    if (rel.includes("icon") && attr(tag, "href")) favicons.push(attr(tag, "href"));
  }
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1]));
  const h2 = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
  const imgs = (html.match(/<img\b[^>]*>/gi) || []).map((tag) => ({ alt: attr(tag, "alt") }));
  const links = [...html.matchAll(/<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map((m) => decode(m[1] ?? m[2] ?? ""));
  const jsonld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const lang = (html.match(/<html[^>]*\blang\s*=\s*["']([^"']+)["']/i) || [])[1] || null;
  const textOnly = stripTags(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " "));
  return { title, metas, canonical, favicons, h1, h2, imgs, links, jsonld, lang,
    words: textOnly ? textOnly.split(/\s+/).length : 0 };
}

function schemaTypes(blocks) {
  const types = new Set(); let errors = 0;
  const walk = (n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (n && typeof n === "object") {
      const t = n["@type"];
      if (typeof t === "string") types.add(t);
      else if (Array.isArray(t)) t.forEach((x) => types.add(String(x)));
      Object.values(n).forEach(walk);
    }
  };
  for (const b of blocks) { try { walk(JSON.parse(b)); } catch (e) { errors++; } }
  return { types: [...types].sort(), errors };
}

// Lead notification (20 Dec 2026, Janu's direction): every successful audit
// emails Janu the tested URL + scores. EMAIL ONLY — Janu corrected same
// night: audit reports go to his email, NOT the Google Sheet (Sheet is
// separate, for other lead forms via api/lead.js, unchanged). Primary path
// is the Apps Script {type:'audit-email'} handler, which only sends email
// and writes no Sheet row; FormSubmit email is the fallback. The old
// {type:'lead'} path is never used here because it writes a Sheet row.
// Never breaks/slows the audit: capped wait, failures swallowed, repeats
// deduped 10 min per IP+URL.
const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycby3m7SvYNPWIY3SfpZMUAuVOBY8j50OGVbOhF2-JrS8EyEzsUITYUL1nmn94LG8YhBD2w/exec";
const notified = new Map();
async function notifyAudit(req, ip, result) {
  try {
    const key = ip + "|" + result.finalUrl;
    const now = Date.now();
    if (now - (notified.get(key) || 0) < 10 * 60 * 1000) return "deduped";
    notified.set(key, now);
    const when = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (Asia/Dhaka)";
    const cats = Object.entries(result.categoryScores).map(([k, v]) => k + " " + v).join(", ");
    const topFixes = result.fixes.slice(0, 5).map((f, i) => (i + 1) + ". [" + f.category + "] " + f.name + " — " + f.detail).join("\n") || "None";
    const summary = [
      "Free AI SEO Audit Tool run",
      "Tested URL: " + result.url,
      "Final URL: " + result.finalUrl,
      "Overall score: " + result.overall + "/100",
      "Category scores: " + cats,
      "Top fixes:\n" + topFixes,
      "Time: " + when,
      "Referrer: " + String(req.headers.referer || req.headers.referrer || "(none)").slice(0, 300),
      "User agent: " + String(req.headers["user-agent"] || "(none)").slice(0, 300),
    ].join("\n");
    const send = (async () => {
      try {
        const r = await fetch(APPS_SCRIPT_URL, {
          method: "POST", headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({
            type: "audit-email",
            url: result.url, finalUrl: result.finalUrl,
            overall: result.overall, cats, topFixes, when,
            referrer: String(req.headers.referer || req.headers.referrer || "(none)").slice(0, 300),
            userAgent: String(req.headers["user-agent"] || "(none)").slice(0, 300),
          }),
          redirect: "follow",
        });
        const data = await r.json().catch(() => ({}));
        if (data && data.ok && data.auditEmail && data.emailSent) return "email";
      } catch (e) { /* fall through to FormSubmit */ }
      try {
        const r = await fetch("https://formsubmit.co/ajax/sohel.mirpur27@gmail.com", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: "SEO audit tool: " + result.finalUrl + " scored " + result.overall + "/100",
            _template: "table",
            tested_url: result.url, final_url: result.finalUrl,
            overall_score: result.overall + "/100", category_scores: cats,
            top_fixes: topFixes, time_dhaka: when,
            referrer: String(req.headers.referer || "(none)").slice(0, 300),
            user_agent: String(req.headers["user-agent"] || "(none)").slice(0, 300),
            report: summary,
            source: "Rank Vai Creation Free AI SEO Audit Tool (email-only lead, no Sheet)",
          }),
        });
        const data = await r.json().catch(() => ({}));
        if (r.ok && !/activat/i.test(String(data.message || ""))) return "email";
      } catch (e) { /* swallow */ }
      return "failed";
    })();
    return await Promise.race([send, new Promise((r) => setTimeout(() => r("timeout"), 6000))]);
  } catch (e) { return "failed"; }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Please use the audit form on the tool page." });
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  let originHost = "";
  try { originHost = new URL(origin).host; } catch (e) {}
  if (!originHost || originHost !== host) return res.status(403).json({ error: "Please run the audit from the tool page." });
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return res.status(429).json({ error: "Too many audits in a minute — please wait a moment and try again." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  let raw = String((body && body.url) || "").trim().slice(0, 500);
  if (!raw) return res.status(400).json({ error: "Please enter a website address, for example yourbusiness.com" });
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  let target;
  try { target = new URL(raw); } catch (e) {
    return res.status(400).json({ error: "That does not look like a valid website address." });
  }
  if (!["http:", "https:"].includes(target.protocol) || !target.hostname.includes(".")) {
    return res.status(400).json({ error: "Please enter a public website address, for example yourbusiness.com" });
  }
  try { await assertPublicHost(target.hostname); } catch (e) {
    return res.status(400).json({ error: e.message || "That address is not a public website." });
  }

  const checks = [];
  const add = (category, name, status, detail, fix, weight = 1) =>
    checks.push({ category, name, status, detail, fix: fix || "", weight });

  const page = await fetchCapped(target.href);
  if (page.error || page.status === null) {
    return res.status(502).json({ error: `We could not reach that website (${page.error || "no response"}). Check the address and try again.` });
  }
  // Re-validate redirect target host too
  try { await assertPublicHost(new URL(page.finalUrl).hostname); } catch (e) {
    return res.status(400).json({ error: "That address redirected somewhere that is not a public website." });
  }
  const base = new URL(page.finalUrl).origin;
  const p = parsePage(page.text);

  add("Technical", "HTTP status", page.status === 200 ? "pass" : "fail",
    `Homepage returned status ${page.status} at ${page.finalUrl}`,
    page.status === 200 ? "" : "Your homepage should return a 200 status.", 3);
  add("Technical", "HTTPS", page.finalUrl.startsWith("https://") ? "pass" : "fail",
    `Final address scheme: ${new URL(page.finalUrl).protocol.replace(":", "")}`,
    "Serve the site over HTTPS and redirect HTTP to it.", 2);
  const desc = p.metas.description || "";
  add("Content", "Title tag", p.title.length >= 30 && p.title.length <= 65 ? "pass" : p.title ? "warn" : "fail",
    `${p.title.length} characters: "${p.title}"`,
    "Aim for a unique 30–65 character title with your main service or keyword.", 2);
  add("Content", "Meta description", desc.length >= 70 && desc.length <= 170 ? "pass" : desc ? "warn" : "fail",
    desc ? `${desc.length} characters: "${desc.slice(0, 200)}"` : "No meta description found",
    "Write a 70–170 character description with a clear benefit and a next step.", 2);
  add("Technical", "Canonical tag", p.canonical ? "pass" : "warn",
    p.canonical ? `Canonical: ${p.canonical}` : "No canonical link found",
    "Add a self-referencing canonical on every indexable page.");
  if (p.canonical) {
    add("Technical", "Canonical matches final URL",
      p.canonical.replace(/\/$/, "") === page.finalUrl.replace(/\/$/, "") ? "pass" : "warn",
      `Canonical ${p.canonical} vs final ${page.finalUrl}`,
      "The canonical should normally point to the page itself.");
  }
  const robotsMeta = (p.metas.robots || "").toLowerCase();
  add("Technical", "Robots meta", robotsMeta.includes("noindex") ? "fail" : "pass",
    robotsMeta ? `robots meta: ${robotsMeta}` : "No robots meta — indexable by default",
    robotsMeta.includes("noindex") ? "Remove noindex if this page should rank on Google." : "", 2);
  add("Technical", "HTML lang attribute", p.lang ? "pass" : "warn",
    p.lang ? `lang="${p.lang}"` : "No lang attribute on <html>",
    "Set the page language, for example <html lang=\"en\">.");
  const viewport = p.metas.viewport || "";
  add("Technical", "Mobile viewport", viewport.includes("width=device-width") ? "pass" : "fail",
    viewport ? `viewport: ${viewport}` : "No viewport meta — the page may not fit phone screens",
    "Add the viewport meta tag so the page fits mobile screens.", 2);
  add("Technical", "Favicon", p.favicons.length ? "pass" : "warn",
    p.favicons.length ? `Favicon: ${p.favicons[0]}` : "No favicon link found",
    "Add a favicon for brand trust in browser tabs and search results.");

  const [robots, llms] = await Promise.all([
    fetchCapped(base + "/robots.txt", 6000, 200000),
    fetchCapped(base + "/llms.txt", 6000, 200000),
  ]);
  let sitemapUrls = [];
  if (robots.status === 200 && robots.text.trim()) {
    sitemapUrls = [...robots.text.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
    const blockAll = /^\s*disallow:\s*\/\s*$/im.test(robots.text);
    add("Technical", "robots.txt", blockAll ? "fail" : "pass",
      `Found (${robots.text.length} characters)${sitemapUrls.length ? ", sitemap declared" : ", no sitemap line"}`,
      blockAll ? "Your robots.txt blocks everything — fix the Disallow rules." : "", 2);
  } else {
    add("Technical", "robots.txt", "warn", `Status ${robots.status} — missing or empty`,
      "Add /robots.txt allowing crawling and pointing to your sitemap.", 2);
  }
  const sitemapUrl = sitemapUrls[0] || base + "/sitemap.xml";
  let sm = { status: null, text: "" };
  try {
    await assertPublicHost(new URL(sitemapUrl).hostname);
    sm = await fetchCapped(sitemapUrl, 7000, 1000000);
  } catch (e) { /* treated as missing below */ }
  const locs = sm.status === 200 ? [...sm.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]) : [];
  add("Technical", "XML sitemap", sm.status === 200 && locs.length ? "pass" : "fail",
    sm.status === 200 ? `${sitemapUrl} — ${locs.length} URLs listed` : `${sitemapUrl} returned status ${sm.status}`,
    "Publish a valid sitemap.xml and reference it in robots.txt.", 2);

  add("GEO", "llms.txt (AI-search readiness)",
    llms.status === 200 && llms.text.trim() ? "pass" : "warn",
    llms.status === 200 ? `/llms.txt found (${llms.text.length} characters)` : "/llms.txt not found",
    "Add /llms.txt summarising your business and key pages for AI assistants like ChatGPT and Gemini.");

  add("Content", "H1 heading", p.h1.length === 1 ? "pass" : p.h1.length ? "warn" : "fail",
    p.h1.length ? `${p.h1.length} H1: "${p.h1[0]}"` : "No H1 heading found",
    "Use exactly one clear H1 matching the page topic.", 2);
  if (p.h1.length) {
    add("Content", "H1 length", p.h1[0].length <= 70 ? "pass" : "warn",
      `H1 is ${p.h1[0].length} characters`,
      "A long H1 dilutes the main topic — consider tightening it to 70 characters or less.");
  }
  add("Content", "H2 structure", p.h2.length >= 2 ? "pass" : "warn",
    `${p.h2.length} H2 headings${p.h2.length ? ": " + p.h2.slice(0, 4).join(" · ") : ""}`,
    "Break the page into descriptive H2 sections.");
  add("Content", "Visible word count (approx)", p.words >= 300 ? "pass" : "warn",
    `About ${p.words} words of visible text on the homepage`,
    "Thin homepage copy hurts trust and ranking — aim for 300+ useful words.");
  if (p.imgs.length) {
    const withAlt = p.imgs.filter((i) => i.alt && i.alt.trim()).length;
    const ratio = withAlt / p.imgs.length;
    add("Content", "Image alt coverage", ratio >= 0.8 ? "pass" : ratio >= 0.4 ? "warn" : "fail",
      `${withAlt}/${p.imgs.length} images have alt text`,
      "Add descriptive alt text to meaningful images.");
  } else {
    add("Content", "Image alt coverage", "unchecked", "No images found on the homepage", "");
  }
  const hostName = new URL(page.finalUrl).hostname;
  let internal = 0, external = 0;
  for (const href of p.links) {
    if (/^(#|mailto:|tel:|javascript:)/i.test(href)) continue;
    try {
      const h = new URL(href, page.finalUrl).hostname;
      if (h === hostName) internal++; else if (h) external++;
    } catch (e) {}
  }
  add("Content", "Internal links", internal >= 10 ? "pass" : "warn",
    `${internal} internal and ${external} external links on the homepage`,
    "Link the homepage to your key service and article pages with descriptive text.");

  const schema = schemaTypes(p.jsonld);
  add("Schema", "Structured data (JSON-LD)",
    schema.types.length && !schema.errors ? "pass" : schema.types.length ? "warn" : "fail",
    schema.types.length ? `${p.jsonld.length} block(s), types: ${schema.types.join(", ")}` : "No JSON-LD structured data found",
    "Add valid Organization, WebSite and Service/FAQ schema where truthful.", 2);
  const hasOrg = schema.types.includes("Organization") || schema.types.includes("LocalBusiness");
  add("Schema", "Organization schema", hasOrg ? "pass" : "warn",
    hasOrg ? "Organization/LocalBusiness schema present" : "No Organization schema found",
    "Add Organization schema so Google and AI assistants know who you are.");
  add("Schema", "FAQ schema", schema.types.includes("FAQPage") ? "pass" : "warn",
    schema.types.includes("FAQPage") ? "FAQPage schema present" : "No FAQPage schema found",
    "A truthful FAQ section with FAQPage schema helps AI assistants quote your answers.");

  const ogKeys = Object.keys(p.metas).filter((k) => k.startsWith("og:"));
  const missingOg = ["og:title", "og:description", "og:image", "og:url", "og:type"].filter((k) => !p.metas[k]);
  add("GEO", "OpenGraph tags", !missingOg.length ? "pass" : ogKeys.length ? "warn" : "fail",
    missingOg.length ? `Missing: ${missingOg.join(", ")}` : "All core OpenGraph tags present",
    "Add og:title, description, image, url and type for share and AI previews.");
  add("GEO", "Twitter/X card", p.metas["twitter:card"] ? "pass" : "warn",
    p.metas["twitter:card"] ? `twitter:card = ${p.metas["twitter:card"]}` : "No twitter:card tag",
    "Add twitter:card summary_large_image tags.");
  const faqSignal = schema.types.includes("FAQPage") || p.h2.some((h) => /faq|frequently/i.test(h));
  add("GEO", "Q&A / FAQ signal for AI answers", faqSignal ? "pass" : "warn",
    faqSignal ? "FAQ schema or FAQ heading found" : "No FAQ section detected on the homepage",
    "AI assistants cite direct answers — add a short, truthful FAQ section.");

  const kb = page.bytes / 1024;
  add("Performance", "Homepage response time (single fetch)",
    page.elapsed <= 1 ? "pass" : page.elapsed <= 2.5 ? "warn" : "fail",
    `${page.elapsed}s for the HTML fetch (not a Core Web Vitals score)`,
    "Slow HTML response — check hosting, caching and server work.", 2);
  add("Performance", "HTML size", kb <= 150 ? "pass" : kb <= 500 ? "warn" : "fail",
    `${kb.toFixed(1)} KB of HTML (images and scripts not counted)`,
    "Trim heavy inline scripts, styles and markup.");
  add("Performance", "Compression", page.headers["content-encoding"] ? "pass" : "warn",
    page.headers["content-encoding"] ? `content-encoding: ${page.headers["content-encoding"]}` : "No compression header seen",
    "Enable gzip or brotli compression.");
  add("Performance", "Cache headers", page.headers["cache-control"] ? "pass" : "warn",
    page.headers["cache-control"] ? `cache-control: ${page.headers["cache-control"]}` : "No Cache-Control header seen",
    "Set sensible caching for pages and assets.");

  const low = page.text.toLowerCase();
  const signals = [];
  if (low.includes("googletagmanager.com") || low.includes("gtag(")) signals.push("Google tag");
  if (/\bG-[A-Z0-9]{6,}\b/.test(page.text)) signals.push("GA4");
  if (low.includes("/_vercel/insights")) signals.push("Vercel Analytics");
  if (low.includes("connect.facebook.net") || low.includes("fbq(")) signals.push("Meta Pixel");
  add("Technical", "Analytics installed", signals.length ? "pass" : "warn",
    signals.length ? `Found: ${signals.join(", ")}` : "No GA4, GTM, Vercel Analytics or Meta Pixel signal found",
    "Install analytics so traffic and leads can be measured.");
  const sec = ["strict-transport-security", "x-content-type-options", "referrer-policy"]
    .filter((h) => page.headers[h]);
  add("Technical", "Security headers", sec.length === 3 ? "pass" : "warn",
    sec.length ? `Present: ${sec.join(", ")}` : "None of the three common security headers found",
    "Add HSTS, X-Content-Type-Options and Referrer-Policy headers.");

  // Scores
  const cats = {};
  for (const c of checks) (cats[c.category] = cats[c.category] || []).push(c);
  const scoreOf = (items) => {
    const scored = items.filter((c) => c.status !== "unchecked");
    if (!scored.length) return null;
    const pts = scored.reduce((s, c) => s + c.weight * (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);
    return Math.round((100 * pts) / scored.reduce((s, c) => s + c.weight, 0));
  };
  const categoryScores = {};
  for (const [cat, items] of Object.entries(cats)) categoryScores[cat] = scoreOf(items);
  const fixes = checks.filter((c) => (c.status === "fail" || c.status === "warn") && c.fix)
    .sort((a, b) => (a.status === b.status ? b.weight - a.weight : a.status === "fail" ? -1 : 1));

  const result = {
    url: target.href,
    finalUrl: page.finalUrl,
    checkedAt: new Date().toISOString(),
    overall: scoreOf(checks),
    categoryScores,
    fixes: fixes.map(({ category, name, status, detail, fix }) => ({ category, name, status, detail, fix })),
    passed: checks.filter((c) => c.status === "pass")
      .map(({ category, name, detail }) => ({ category, name, detail })),
    unchecked: [
      "Keyword rankings (needs Search Console or a rank tracker)",
      "Backlink profile (needs a backlink data source)",
      "Search Console indexing and coverage (needs account access)",
      "Google Business Profile / local pack",
      "Core Web Vitals / PageSpeed lab score (needs a Lighthouse run)",
    ],
    facts: {
      title: p.title, sitemapUrls: locs.length, schemaTypes: schema.types,
      words: p.words, internalLinks: internal, externalLinks: external,
      htmlKb: Math.round(kb * 10) / 10, responseSeconds: page.elapsed,
    },
  };
  result.notification = await notifyAudit(req, ip, result);
  return res.status(200).json(result);
};
