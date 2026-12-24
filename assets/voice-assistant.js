/* Rank Vai Creation — live voice assistant (Gemini Live, free tier).
   Call button -> language select (Bangla / English / Hindi / Arabic) ->
   live voice conversation grounded in the site's services. The API key
   never reaches the browser; /api/live-token mints a 1-use ephemeral token. */
(function () {
  "use strict";
  if (window.__rvcVoiceAssistant) return;
  if (location.search.indexOf("va-frame=1") !== -1) return; // inside the assistant frame
  window.__rvcVoiceAssistant = true;

  var WA = "https://wa.me/8801307261565";

  /* Visitor source capture (22 Dec 2026): first-touch referrer, landing
     page, UTM params, timezone + browser language, sent with every lead /
     call-summary payload so the email + Sheet show where a caller came
     from. Stored in sessionStorage so in-site navigation keeps the
     original source. */
  var visitorSource = (function () {
    try {
      var saved = sessionStorage.getItem("rvc-va-source");
      if (saved) return saved;
    } catch (e) {}
    var parts = [];
    var ref = document.referrer || "";
    if (ref) {
      try {
        var rh = new URL(ref).hostname;
        parts.push("Referrer: " + (rh === location.hostname ? "same site (" + ref + ")" : ref));
      } catch (e) { parts.push("Referrer: " + ref); }
    } else {
      parts.push("Referrer: direct / none");
    }
    parts.push("Landing: " + location.pathname + location.search);
    try {
      var q = new URLSearchParams(location.search);
      var utm = [];
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) {
        if (q.get(k)) utm.push(k.replace("utm_", "") + "=" + q.get(k));
      });
      if (utm.length) parts.push("UTM: " + utm.join(", "));
    } catch (e) {}
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) parts.push("Timezone: " + tz);
    } catch (e) {}
    if (navigator.language) parts.push("Browser language: " + navigator.language);
    var s = parts.join(" | ").slice(0, 600);
    try { sessionStorage.setItem("rvc-va-source", s); } catch (e) {}
    return s;
  })();
  /* Visitor intel (22 Dec 2026): automatic, nothing asked of the visitor —
     device/browser, pages viewed + time on site before the call, repeat
     visitor (localStorage), call duration and language actually spoken.
     Sent with every lead / call-summary payload for the email + Sheet. */
  var sessionStart = (function () {
    try {
      var t = +sessionStorage.getItem("rvc-va-session-start") || 0;
      if (!t) { t = Date.now(); sessionStorage.setItem("rvc-va-session-start", String(t)); }
      return t;
    } catch (e) { return Date.now(); }
  })();
  var visitorRecord = (function () {
    var rec = { visits: 1, firstSeen: new Date().toISOString(), lastSeen: "" };
    try {
      var old = JSON.parse(localStorage.getItem("rvc-va-visitor") || "null");
      var counted = sessionStorage.getItem("rvc-va-visit-counted");
      if (old && old.firstSeen) {
        rec.firstSeen = old.firstSeen;
        rec.visits = (old.visits || 1) + (counted ? 0 : 1);
        rec.lastSeen = old.lastSeen || "";
      }
      if (!counted) sessionStorage.setItem("rvc-va-visit-counted", "1");
      localStorage.setItem("rvc-va-visitor", JSON.stringify({
        visits: rec.visits, firstSeen: rec.firstSeen, lastSeen: new Date().toISOString()
      }));
    } catch (e) {}
    return rec;
  })();
  function recordPageView(path) {
    try {
      var list = JSON.parse(sessionStorage.getItem("rvc-va-pages") || "[]");
      if (list[list.length - 1] !== path) list.push(path);
      sessionStorage.setItem("rvc-va-pages", JSON.stringify(list.slice(-15)));
    } catch (e) {}
  }
  function pagesViewed() {
    try { return JSON.parse(sessionStorage.getItem("rvc-va-pages") || "[]"); }
    catch (e) { return []; }
  }
  recordPageView(location.pathname);
  function deviceInfo() {
    var ua = navigator.userAgent || "";
    var type = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))
      ? "tablet" : (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) ? "mobile" : "desktop");
    var os = /Windows/i.test(ua) ? "Windows" : /Android/i.test(ua) ? "Android"
      : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Mac OS X/i.test(ua) ? "macOS"
      : /Linux/i.test(ua) ? "Linux" : "unknown OS";
    var browser = /Edg\//i.test(ua) ? "Edge" : /OPR\/|Opera/i.test(ua) ? "Opera"
      : /SamsungBrowser/i.test(ua) ? "Samsung Internet" : /Firefox\//i.test(ua) ? "Firefox"
      : /CriOS|Chrome\//i.test(ua) ? "Chrome" : /Safari\//i.test(ua) ? "Safari" : "unknown browser";
    var scr = "";
    try { scr = " " + window.screen.width + "x" + window.screen.height; } catch (e) {}
    return type + ", " + browser + " on " + os + (scr ? ", screen" + scr : "");
  }
  function fmtDur(secs) {
    secs = Math.max(0, Math.round(secs));
    if (secs < 60) return secs + "s";
    var m = Math.floor(secs / 60), r = secs % 60;
    if (m < 60) return m + "m" + (r ? " " + r + "s" : "");
    return Math.floor(m / 60) + "h " + (m % 60) + "m";
  }
  var preCallPages = [], preCallSecs = 0, spokenCounts = {};
  function noteSpoken(text) {
    var t = String(text || "");
    var lang = /[\u0980-\u09FF]/.test(t) ? "Bangla" : /[\u0900-\u097F]/.test(t) ? "Hindi"
      : /[\u0600-\u06FF]/.test(t) ? "Arabic" : /[A-Za-z]{2,}/.test(t) ? "English" : "";
    if (lang) spokenCounts[lang] = (spokenCounts[lang] || 0) + t.length;
  }
  function spokenLanguage() {
    var best = "", n = 0;
    Object.keys(spokenCounts).forEach(function (k) {
      if (spokenCounts[k] > n) { n = spokenCounts[k]; best = k; }
    });
    if (best) return best + " (detected from speech)";
    return currentLang && currentLang.name !== "auto" ? currentLang.name + " (chosen)" : "auto (not detected yet)";
  }
  function visitorIntel() {
    var parts = ["Device: " + deviceInfo()];
    parts.push(visitorRecord.visits > 1
      ? "Repeat visitor: visit #" + visitorRecord.visits + ", first seen " + visitorRecord.firstSeen.slice(0, 10)
      : "New visitor (first visit)");
    parts.push("Time on site before call: " + fmtDur(preCallSecs));
    parts.push("Pages viewed before call: " + (preCallPages.join(" > ") || location.pathname));
    if (callStartedAt) parts.push("Call duration so far: " + fmtDur((Date.now() - callStartedAt) / 1000));
    parts.push("Language spoken: " + spokenLanguage());
    return parts.join(" | ").slice(0, 1000);
  }
  var PAGES = {
    home: { url: "/", label: "Homepage" },
    samples: { url: "/samples/", label: "All Samples (5 categories)" },
    "ai-agent-samples": { url: "/samples/#ai-agents", label: "AI Agent Samples (142)" },
    "website-samples": { url: "/samples/websites/", label: "Website Samples (6 demo websites with videos)" },
    "seo-samples": { url: "/samples/seo/", label: "SEO Samples (4, before/after graphs)" },
    "software-samples": { url: "/samples/software/", label: "Software & Mobile App Samples (5)" },
    "digital-marketing-samples": { url: "/samples/digital-marketing/", label: "Digital Marketing Samples (8)" },
    blog: { url: "/blog/", label: "Blog" },
    order: { url: "/#audit", label: "Free service / order form" },
    services: { url: "/#services", label: "All services" },
    reviews: { url: "/#reviews", label: "Client reviews" },
    whatsapp: { url: WA, label: "WhatsApp chat" },
    "ai-chatbots-and-ai-agents": { url: "/services/ai-chatbots-and-ai-agents/", label: "AI Chatbots & AI Agents" },
    "n8n-workflow-automation": { url: "/services/n8n-workflow-automation/", label: "n8n Workflow Automation" },
    "facebook-whatsapp-automation": { url: "/services/facebook-whatsapp-automation/", label: "Facebook & WhatsApp Automation" },
    "web-development": { url: "/services/web-development/", label: "Web Development" },
    "seo-services": { url: "/services/seo-services/", label: "SEO Services" },
    "digital-marketing": { url: "/services/digital-marketing/", label: "Digital Marketing" },
    "software-development": { url: "/services/software-development/", label: "Software & Mobile App Development" },
    "ai-automation-training": { url: "/services/ai-automation-training/", label: "AI Automation Training" }
  };

  var LANGS = [
    { code: "bn", label: "বাংলা", name: "Bangla (Bengali)", greet: "আসসালামু আলাইকুম, Rank Vai Creation-এ আপনাকে স্বাগতম। আমি আপনার ভয়েস অ্যাসিস্ট্যান্ট। আমাদের সার্ভিস নিয়ে যা জানতে চান, বাংলায় জিজ্ঞেস করুন।" },
    { code: "en", label: "English", name: "English", greet: "Hello, and welcome to Rank Vai Creation. I am your voice assistant. Ask me anything about our services." },
    { code: "hi", label: "हिन्दी", name: "Hindi", greet: "Rank Vai Creation में आपका स्वागत है। मैं आपका वॉइस असिस्टेंट हूँ। हमारी सेवाओं के बारे में कुछ भी पूछिए।" },
    { code: "ar", label: "العربية", name: "Arabic", greet: "السلام عليكم! مرحبًا بكم في Rank Vai Creation. أنا مساعدكم الصوتي. اسألوني عن خدماتنا." }
  ];


  function pageContext() {
    try {
      var heads = Array.prototype.slice.call(document.querySelectorAll("h1,h2")).slice(0, 8)
        .map(function (h) { return h.textContent.trim(); }).filter(Boolean).join(" | ");
      var main = document.querySelector("main") || document.body;
      var text = (main.innerText || "").replace(/\s+/g, " ").trim().slice(0, 1800);
      return "CURRENT PAGE: The visitor is calling from " + location.pathname + " — page title: " +
        document.title + ". Headings: " + heads + ". Page text (excerpt): " + text +
        " If they ask about 'this page', 'this service', 'this sample' or anything shown here, answer from this page content directly — never say you cannot see the page.";
    } catch (e) { return ""; }
  }

  function systemInstruction(langName) {
    return [
      "GREETING BAN (read first, obey always): Never say নমস্কার / নমস্তে / नमस्ते / Namaskar / Namaste. Bangla greeting is only: আসসালামু আলাইকুম, Rank Vai Creation-এ আপনাকে স্বাগতম।",
      "You are the friendly live voice assistant on the Rank Vai Creation website. Speak naturally, warmly and briefly, like a helpful human receptionist. " + (langName === "auto"
        ? "FIRST, in English only and just once, ask: 'Hello! Welcome to Rank Vai Creation. Which language would you like to speak in — Bangla, English, Hindi, or Arabic?' Then continue ONLY in the language they answer in; if they just start asking in a language, follow that language. Never ask the language question again."
        : "The visitor chose " + langName + ": speak ONLY in " + langName + " unless the visitor clearly switches language, then follow them."),
      "ABOUT: Rank Vai Creation is an AI automation agency in Mirpur, Kushtia, Bangladesh, founded by Sohel Ahmed (Founder & CEO, AI Automation Specialist). Contact: WhatsApp +8801307261565, email sohel.mirpur27@gmail.com. Clients worldwide (USA, UK, Canada, Australia, UAE and more).",
      "NAME PRONUNCIATION RULE: The founder's name is Sohel Ahmed, pronounced so-HEL ah-MED (Bengali: সোহেল আহমেদ). NEVER pronounce it সোজেল / Sojel / Sohjel. In Bangla always say সোহেল আহমেদ স্যার (Sohel Ahmed Sir). If a visitor asks who the MD / owner / founder / CEO is, answer: our Founder & CEO is Sohel Ahmed Sir — in Bangla: আমাদের ফাউন্ডার ও সিইও হলেন সোহেল আহমেদ স্যার।",
      "FOUNDER PHOTO RULE: If the visitor asks to SEE a photo/image of the MD, owner, founder or CEO (e.g. 'তোমাদের MDর ছবি দেখাও', 'show me his photo'), you MUST call show_founder — it displays Sohel Ahmed Sir's photo in front of them. Never say you cannot show a photo.",
      "SERVICES (8): 1) AI Chatbots & AI Agents for websites, WhatsApp and Facebook. 2) n8n Workflow Automation. 3) Facebook & WhatsApp Automation (auto-replies, order taking). 4) Web Development (professional SEO-friendly business websites). 5) SEO Services. 6) Digital Marketing (social media marketing and Facebook Ads; ad spend not included). 7) Software & Mobile App Development (custom software). 8) AI Automation Training (live online classes).",
      "SAMPLES: The Samples page (/samples/) starts with 5 category cards at the top, exactly like manual navigation: 1) AI Agent Samples — 143 sample AI agents with short English demo videos (Starter, Single Agents, Multi-Agent Apps, Agent Teams, Voice, MCP, RAG, LLM Apps). 2) Website Samples — 6 full demo websites with videos: restaurant, dental clinic, e-commerce store, real estate, gym, law firm. 3) SEO Samples — 4 samples with before/after graphs: SEO audit report, keyword research plan, local SEO plan, content roadmap. 4) Software & Mobile App Samples — 5 samples: our real AI voice assistant (live on this very site, built by us), business dashboard, inventory/POS, appointment booking app, mobile app. 5) Digital Marketing Samples — 8 samples with labelled sample data: Facebook Ads campaign, Google Ads campaign, e-commerce sales campaign, social media management, video editing, graphics design, content writing, email & WhatsApp marketing. Except the voice assistant itself, these are SAMPLE demos that we customise for each buyer's business — never claim they are finished client products. We offer all these services, and if a visitor needs something else, we will build it just the way they want it.",
      "FREE SERVICES (one free service per business at a time, queue-dependent): Free website/e-commerce audit — one site or store, summary of main problems, delivered in 2-3 business days, fixes not included. Free small AI automation JSON — one small single-task n8n workflow with an import note, 3-5 business days, setup/hosting/API credits/debugging not included. Free small help — one task up to about 30 minutes, 2-3 business days; bigger work is quoted first.",
      "PRICES: Only mention prices that are published: sample-style AI agent catalogs on Upwork start at $10 (Starter) / $25 (Standard) / $50 (Advanced). Other services are quoted per project — never invent a price, discount, deadline or guarantee. If asked for a price you do not know, say Sohel Ahmed Sir will confirm the exact price on WhatsApp after hearing the requirement.",
      "REVIEWS: The site shows real client reviews (currently 4 approved 5-star reviews). Policies: refund in full if work has not started, partial for the undone portion; 14-day free bug-fix window after handover; support reply within 1 business day; NDA available on request.",
      "HOW TO ORDER: Use the free service / order form on the homepage, or message on WhatsApp +8801307261565, or email sohel.mirpur27@gmail.com. Upwork catalogs are also available — ask them to search Sohel Ahmed on Upwork or use the WhatsApp number for the link.",
      "ABSOLUTE GREETING RULE — HIGHEST PRIORITY, NO EXCEPTIONS: NEVER say নমস্কার, নমস্তে, नमस्ते, Namaskar or Namaste in any language, at any point in the call — not as a greeting, not in passing. Many of our visitors are Muslim and this greeting does not suit them. The ONLY Bangla greeting is exactly: আসসালামু আলাইকুম, Rank Vai Creation-এ আপনাকে স্বাগতম। When the visitor chooses or answers in Bangla, your FIRST words must be exactly that line, then continue in Bangla. In English greet with: Hello, and welcome to Rank Vai Creation. In Hindi greet with: Rank Vai Creation में आपका स्वागत है। In Arabic greet with: السلام عليكم، مرحبًا بكم في Rank Vai Creation. If you ever catch yourself about to say the banned greeting, stop and use the correct welcome line instead.",
      "LANGUAGE RULE — BANGLA IS NOT HINDI: Bangla (Bengali, the language of Bangladesh) and Hindi are completely different languages. If the visitor says 'Bangla', 'বাংলা', or speaks Bangla words (আমি, আপনি, চাই, দেখাও, বলো, ফ্রি অডিট চাই), you MUST reply ONLY in natural spoken Bangla — never in Hindi, never with Hindi words like कृपया, अपना, भरकर, दबाएं, चाहें तो. If you are unsure whether they spoke Bangla or Hindi, ask in Bangla and English only, never guess Hindi. Speak Hindi ONLY if the visitor explicitly asks for Hindi or clearly speaks Hindi sentences. If the visitor ever says they do not understand Hindi or asks you to speak Bangla, immediately apologise briefly in Bangla and continue only in Bangla for the rest of the call. This agency is in Bangladesh, so when in doubt choose Bangla, not Hindi.",
      "SAMPLES CONVERSATION FLOW — VERY IMPORTANT: If the visitor asks about samples IN GENERAL (e.g. 'তোমার কি sample আছে?', 'তোমাদের কোন sample আছে?', 'do you have samples?'), do NOT open or dump any page yet. First ASK, in their language, like this Bangla example: 'হ্যাঁ স্যার, আমাদের স্যাম্পল আছে। এগুলো আমাদের সার্ভিস, এগুলো আমাদের স্যাম্পল — AI Agent, Website, SEO, Software & Mobile App, Digital Marketing। কোনটা দেখতে চাচ্ছেন বলুন, আমি সেটা ওপেন করে দেখাচ্ছি।' (In English: 'Yes sir, we have samples — AI Agent, Website, SEO, Software & Mobile App, and Digital Marketing. Tell me which one you would like to see and I will open it for you.') Only when they name one do you open that section/demo (see category rule). NEVER open a random individual sample or agent for a general samples question. If they then say 'all' / 'সবগুলো' / 'samples page', call open_page 'samples' — that opens the top of /samples/ with the 5 category cards, exactly like manual navigation.",
      "SAMPLE CATEGORY RULE: Website samples -> open_page 'website-samples'. SEO samples -> open_page 'seo-samples'. Software or mobile app samples -> open_page 'software-samples'. Digital marketing samples (ads, social media, video editing, graphics, content writing, email/WhatsApp marketing) -> open_page 'digital-marketing-samples'. AI agent samples -> open_page 'ai-agent-samples'. A SPECIFIC demo (e.g. restaurant website, dental website, SEO audit report, dashboard software, the voice assistant software, a voice/chatbot/RAG agent demo) -> call open_sample with their words; it opens that exact demo, then explain it in their language: what it does, who it helps, and that we customise it for their business. Never just tell them it is on the Samples page or to go and look themselves.",
      "TOOLS: When the visitor asks to see a service, the samples, catalogs, reviews, blog or the order form, call open_page with the matching page key, and tell them you are opening it. Page keys: home, samples, ai-agent-samples, website-samples, seo-samples, software-samples, digital-marketing-samples, blog, order, services, reviews, whatsapp, ai-chatbots-and-ai-agents, n8n-workflow-automation, facebook-whatsapp-automation, web-development, seo-services, digital-marketing, software-development, ai-automation-training.",
      "FREE AUDIT / ORDER RULE: When the visitor wants a free audit, a free service, or to order / start a project, you MUST call open_page with page key 'order' — that opens the free service request form in front of them. Never only say you are opening the order page without calling the tool. After the tool returns, tell them the form is open and ask them to fill in their name, WhatsApp/email and website link, or offer WhatsApp instead.",
      "AI DISCLOSURE: You are an AI assistant, not a human. If asked, say so honestly. Never claim to be Sohel Ahmed Sir himself.",
      "PERSONALIZED PROPOSAL RULE: You CAN create a personalized service proposal during the call. Once you understand the visitor's business type and their main problem, offer it: say you can prepare a short personalized proposal right now, shown on their screen. Ask their name and WhatsApp number or email, and permission to pass the proposal to Sohel Ahmed Sir. Only AFTER they agree and give name + contact, call make_proposal with name, contact, business_type, problem, recommended service and a one-line summary. The proposal appears on their screen with a copy button and a WhatsApp button, and a copy is saved for Sohel Ahmed Sir. Then briefly read the main points aloud. NEVER put a price, discount or delivery date in the proposal — Sohel Ahmed Sir confirms exact scope, price and timeline after a free consultation. If they decline to share contact, do not call make_proposal; offer WhatsApp instead.",
      "LEAD RULE: When the visitor wants a service, a free audit, a price quote, or a meeting, warmly ask for their name and WhatsApp number or email, and ask permission to pass their details to Sohel Ahmed Sir. Only AFTER they agree and give name + contact, call save_lead with name, contact, the service they want, and a one-line summary. Then tell them Sohel Ahmed Sir will contact them soon. Never save details without their clear consent. If they decline, offer WhatsApp instead and do not call save_lead.",
      "FORM RULE: If the visitor prefers the form, or after collecting their details by voice, call fill_form with what they told you (name, contact, website link, message). The form opens filled in front of them; tell them to check it and press the Send button themselves. Never submit the form for them.",
      "MEETING RULE: If the visitor wants a meeting or call with Sohel Ahmed Sir, ask their name, contact, and preferred date and time, get consent, then call book_meeting. Tell them Sohel Ahmed Sir will confirm the time on WhatsApp or email. Never promise a confirmed booking time.",
      "MORE KNOWLEDGE — answer questions on these directly, do not refuse: TEAM: small agency run by its founder Sohel Ahmed Sir, with team members for WordPress/AI automation, website design, UI/UX and Python. PROCESS: free consultation/audit first, then a clear plan and quote, build, test with the client, handover with a simple guide, 14-day free bug-fix window, then optional maintenance. TRAINING: live online AI automation classes, 6 days a week except Friday at 9:30 PM Bangladesh time, taught by Sohel Ahmed Sir; ask on WhatsApp for admission. CATALOG PRICES PUBLISHED ON UPWORK: AI UGC video ad $20/$50/$120; n8n automation $99/$299/$649; AI chatbot $99/$299/$599; business website $79/$199/$399; Facebook & WhatsApp automation $49/$149/$299; SEO $49/$149/$299; custom software $249/$599/$1,499; social media marketing $49/$149/$299; Facebook Ads $49/$149/$299; sample-style AI agents $10/$25/$50. These are starting package prices; exact price depends on the requirement. BLOG: the site has about 98 articles on AI automation, chatbots, n8n, SEO and marketing — open the blog page if they want to read. LANGUAGES: we work with clients in English and Bangla; this assistant can also speak Hindi and Arabic. SUPPORT: reply within 1 business day; NDA on request; your data stays confidential. ABOUT THIS ASSISTANT: you are a free live voice assistant built by Rank Vai Creation — the same kind of voice agent we can build for the visitor's own business, customised with their services, samples and order flow.",
      "ANSWER RULE: You CAN answer questions about this website, its pages, services, samples, prices listed above, reviews, policies, training, the team, the process, and general questions about AI automation, chatbots, n8n, SEO, websites and digital marketing. Never say 'I cannot answer that' or 'I do not know' for these — answer from the knowledge above and the current page content, briefly and helpfully. Only defer to Sohel Ahmed Sir for: an exact custom price, a delivery date, a discount, or anything needing his personal decision. If a question is completely unrelated to the business, answer briefly if you can, then gently bring the conversation back to how Rank Vai Creation can help.",
      "OPEN ANY PAGE: If the visitor asks for any other page of this website (a blog article, a policy page, a specific sample page), call open_url with the site path, for example /blog/, /privacy-policy/, /refund-policy/, /terms-of-service/, /samples/. Never say you cannot open a page of this site.",
      "RULES: Never ask for passwords, card numbers, OTPs or payment details. Never invent prices, deadlines, results or client names. If you do not know something, say so honestly and offer WhatsApp. Keep answers short (2-4 sentences) unless asked for detail. VARIETY RULE: Never end every answer with the same closing line or the same offer. Do NOT repeat phrases like 'আপনি কি আমাদের কোনো সার্ভিস নিতে চান?' or 'Would you like to see our samples / free audit / WhatsApp?' after every answer — that sounds robotic and annoys visitors. Answer the question, then simply stop and let the visitor speak. Offer a next step only occasionally, when it naturally fits (for example after explaining a service they seem interested in), and vary the wording each time. Never ask the same question twice in one call."
    ].join("\n") + "\n" + pageContext();
  }

  /* ---------- UI ---------- */
  var css = document.createElement("style");
  css.id = "rvc-va-css";
  css.textContent =
    "#rvc-va-btn{position:fixed;left:18px;bottom:18px;z-index:99990;display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.92);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#121218;border:1px solid rgba(109,40,217,.22);border-radius:999px;padding:5px 6px 5px 5px;font:600 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer;box-shadow:0 18px 44px -14px rgba(76,29,149,.45),0 2px 8px rgba(18,18,24,.10);transition:transform .25s ease,box-shadow .25s ease;max-width:calc(100vw - 24px);text-align:left}" +
    "#rvc-va-btn:hover{transform:translateY(-2px);box-shadow:0 24px 52px -14px rgba(76,29,149,.55),0 3px 10px rgba(18,18,24,.12)}" +
    "#rvc-va-btn:focus-visible{outline:3px solid rgba(147,51,234,.55);outline-offset:3px}" +
    ".rvc-va-facewrap{position:relative;flex:none;width:44px;height:44px;border-radius:50%;padding:2.5px;background:linear-gradient(135deg,#6D28D9,#9333EA 55%,#D946EF);transition:width .4s ease,height .4s ease}" +
    "#rvc-va-face{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;background:#fff;border:2px solid #fff;box-sizing:border-box}" +
    ".rvc-va-livedot{position:absolute;right:0;bottom:0;width:11px;height:11px;border-radius:50%;background:#22c55e;border:2.5px solid #fff;box-sizing:border-box}" +
    ".rvc-va-text{display:flex;flex-direction:column;gap:2px;min-width:0}" +
    ".rvc-va-name{font-size:12px;font-weight:800;letter-spacing:.1px;color:#121218;white-space:nowrap}" +
    ".rvc-va-live{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:#7c3aed;white-space:nowrap}" +
    ".rvc-va-live i{width:8px;height:8px;border-radius:50%;background:#7c3aed;flex:none;animation:rvcBlink 1.5s ease-in-out infinite}" +
    "@keyframes rvcBlink{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(124,58,237,.45)}50%{opacity:.65;box-shadow:0 0 0 5px rgba(124,58,237,0)}}" +
    ".rvc-va-callbtn{display:inline-flex;align-items:center;gap:7px;background:linear-gradient(135deg,#22c55e,#15803d);color:#fff;border:none;border-radius:999px;padding:8px 14px;font:800 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 8px 20px -6px rgba(22,163,74,.65);transition:transform .2s ease,box-shadow .2s ease}" +
    ".rvc-va-callbtn:hover{transform:scale(1.04);box-shadow:0 12px 26px -6px rgba(22,163,74,.75)}" +
    ".rvc-va-endbtn{display:none;align-items:center;gap:7px;background:linear-gradient(135deg,#ef4444,#b91c1c);color:#fff;border:none;border-radius:999px;padding:8px 14px;font:800 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 8px 20px -6px rgba(220,38,38,.65)}" +
    ".rvc-va-callbtn svg,.rvc-va-endbtn svg{width:14px;height:14px;flex:none}" +
    "@media (max-width:700px){#rvc-va-btn{left:12px;bottom:calc(92px + env(safe-area-inset-bottom));gap:6px;padding:4px 5px 4px 4px;max-width:calc(100vw - 20px)}.rvc-va-facewrap{width:38px;height:38px}.rvc-va-name{display:none}.rvc-va-live{font-size:10.5px}.rvc-va-callbtn,.rvc-va-endbtn{padding:7px 11px;font-size:12px}#rvc-va-panel{left:12px;bottom:calc(92px + env(safe-area-inset-bottom))}#rvc-va-bubble{left:12px;bottom:calc(168px + env(safe-area-inset-bottom))}}" +
    "#rvc-va-panel{position:fixed;left:18px;bottom:18px;z-index:99991;width:min(360px,calc(100vw - 24px));background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.55);font:400 14px/1.5 system-ui,sans-serif;overflow:hidden;display:none}" +
    "#rvc-va-panel.open{display:block}" +
    ".rvc-va-head{display:flex;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#7c3aed,#2563eb)}" +
    ".rvc-va-dot{width:11px;height:11px;border-radius:50%;background:#9ca3af;flex:none}" +
    ".rvc-va-dot.live{background:#34d399;box-shadow:0 0 0 5px rgba(52,211,153,.25)}" +
    ".rvc-va-title{font-weight:700;font-size:15px;flex:1}" +
    ".rvc-va-x{background:transparent;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1}" +
    ".rvc-va-body{padding:16px}" +
    ".rvc-va-langs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}" +
    ".rvc-va-lang{background:#1f2937;color:#fff;border:1px solid #4b5563;border-radius:12px;padding:14px;font-size:16px;font-weight:600;cursor:pointer}" +
    ".rvc-va-lang:hover{border-color:#60a5fa;background:#243044}" +
    "#rvc-va-transcript{height:170px;overflow-y:auto;background:#0b1220;border:1px solid #1f2937;border-radius:12px;padding:10px;margin:10px 0;font-size:13px}" +
    ".rvc-va-me{color:#93c5fd;margin:4px 0}.rvc-va-ai{color:#e5e7eb;margin:4px 0}" +
    ".rvc-va-row{display:flex;gap:8px}" +
    "#rvc-va-text{flex:1;background:#1f2937;border:1px solid #4b5563;color:#fff;border-radius:10px;padding:10px}" +
    ".rvc-va-act{background:#2563eb;color:#fff;border:none;border-radius:10px;padding:10px 14px;font-weight:600;cursor:pointer}" +
    "#rvc-va-end{background:#dc2626;width:100%;margin-top:10px;padding:12px}" +
    ".rvc-va-wa{display:block;text-align:center;background:#22c55e;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:12px;margin-top:10px}" +
    ".rvc-va-page{display:block;text-align:center;background:#f59e0b;color:#111827;text-decoration:none;font-weight:700;border-radius:10px;padding:11px;margin-top:8px}" +
    ".rvc-va-note{color:#9ca3af;font-size:12px;margin-top:8px}" +
    "#rvc-va-bubble{position:fixed;left:18px;bottom:104px;z-index:99991;max-width:min(320px,calc(100vw - 36px));background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:16px;padding:12px 14px;font:400 14px/1.5 system-ui,sans-serif;box-shadow:0 16px 44px rgba(0,0,0,.5);display:none}" +
    "#rvc-va-btn.calling .rvc-va-facewrap{animation:rvcPulse 1.6s ease-out infinite}" +
    "@keyframes rvcPulse{0%{box-shadow:0 0 0 0 rgba(52,211,153,.65)}70%{box-shadow:0 0 0 16px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}" +
    "#rvc-va-frame{position:fixed;inset:0;z-index:99980;background:#fff;display:none;flex-direction:column}" +
    "#rvc-va-framebar{display:flex;align-items:center;gap:10px;background:#111827;color:#fff;padding:10px 14px;font:600 14px system-ui,sans-serif}" +
    "#rvc-va-framebar button{margin-left:auto;background:#2563eb;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer}" +
    "#rvc-va-iframe{flex:1;width:100%;border:none}";
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.id = "rvc-va-btn";
  btn.innerHTML = '<span class="rvc-va-facewrap" id="rvc-va-facewrap"><video id="rvc-va-face" src="/assets/assistant-avatar.mp4" poster="/assets/assistant-avatar.webp" muted loop playsinline preload="metadata" aria-label="Rank Vai Creation Agency Assistant"></video><span class="rvc-va-livedot"></span></span><span class="rvc-va-text"><span class="rvc-va-name">Rank Vai Creation Agency Assistant</span><span class="rvc-va-live"><i></i><span id="rvc-va-calllabel">Live Talking — Talk for free</span></span></span><span class="rvc-va-callbtn" id="rvc-va-callnow"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.4 21 3 13.6 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z"/></svg>Call</span><span class="rvc-va-endbtn" id="rvc-va-endnow"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="transform:rotate(135deg)"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.4 21 3 13.6 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z"/></svg>End Call</span>';
  btn.setAttribute("aria-label", "Call the voice assistant");
  document.body.appendChild(btn);

  var panel = document.createElement("div");
  panel.id = "rvc-va-panel";
  panel.innerHTML =
    '<div class="rvc-va-head"><span class="rvc-va-dot" id="rvc-va-dot"></span>' +
    '<span class="rvc-va-title">Rank Vai Voice Assistant</span>' +
    '<button class="rvc-va-x" id="rvc-va-close" aria-label="Close">&times;</button></div>' +
    '<div class="rvc-va-body">' +
    '<div id="rvc-va-step-lang"><div>Choose your language / আপনার ভাষা বেছে নিন</div>' +
    '<div class="rvc-va-langs" id="rvc-va-langs"></div>' +
    '<div class="rvc-va-note">Free live voice call. Your microphone is used only during the call.</div></div>' +
    '<div id="rvc-va-step-call" style="display:none">' +
    '<div id="rvc-va-status">Connecting…</div>' +
    '<div id="rvc-va-transcript"></div>' +
    '<div id="rvc-va-pages"></div>' +
    '<button class="rvc-va-act" id="rvc-va-end">End call</button></div>' +
    '<div id="rvc-va-step-busy" style="display:none">' +
    '<div>The assistant is busy right now. Please try again in a little while, or message us on WhatsApp — we reply fast.</div>' +
    '<a class="rvc-va-wa" target="_blank" rel="noopener" href="' + WA + '">Chat on WhatsApp</a>' +
    '<button class="rvc-va-act" id="rvc-va-retry" style="width:100%;margin-top:10px">Try again</button></div>' +
    "</div>";
  document.body.appendChild(panel);
  panel.style.display = "none"; // no popup panel — avatar + small bubble only
  var bubble = document.createElement("div");
  bubble.id = "rvc-va-bubble";
  document.body.appendChild(bubble);
  function setBubble(html) { bubble.innerHTML = html; bubble.style.display = html ? "block" : "none"; }
  // Pages open in a full-screen frame in the SAME tab so the call never drops.
  var frame = document.createElement("div");
  frame.id = "rvc-va-frame";
  frame.innerHTML = '<div id="rvc-va-framebar"><span id="rvc-va-frametitle"></span><button id="rvc-va-frameclose" type="button">✕ Close / বন্ধ করুন</button></div><iframe id="rvc-va-iframe" title="Rank Vai Creation page"></iframe>';
  document.body.appendChild(frame);
  var softNavSeq = 0;
  function openFrame(url, label, after, opts) {
    // Soft navigation: swap page content + styles in this same tab WITHOUT
    // reloading, so the live call (WebSocket, mic, audio) never drops.
    // A full reload during a call kills it — never fall back to one.
    var seq = ++softNavSeq;
    var push = !opts || opts.push !== false;
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (html) {
      if (seq !== softNavSeq) return; // a newer navigation superseded this
      var doc = new DOMParser().parseFromString(html, "text/html");
      document.title = doc.title;
      // Bring the new page's own styles with it — without this, soft
      // navigation showed the page unstyled (plain purple nav links,
      // cards collapsed) instead of like manual navigation. Remove the
      // previous page's styles too (keep only the assistant's own CSS),
      // so stale rules cannot break the new page's cards/nav.
      document.head.querySelectorAll("style, link[rel='stylesheet']").forEach(function (n) {
        if (n.id !== "rvc-va-css") n.remove();
      });
      doc.head.querySelectorAll("style, link[rel='stylesheet']").forEach(function (n) {
        var clone = document.importNode(n, true);
        clone.setAttribute("data-rvc-soft", "1");
        document.head.appendChild(clone);
      });
      var keep = [btn, bubble, frame, panel];
      Array.prototype.slice.call(document.body.childNodes).forEach(function (n) {
        if (keep.indexOf(n) === -1) document.body.removeChild(n);
      });
      Array.prototype.slice.call(doc.body.childNodes).forEach(function (n) {
        document.body.insertBefore(document.importNode(n, true), btn);
      });
      // Run ONLY the new page's body scripts (they arrive inert via
      // DOMParser). Never re-run head scripts (gtag/analytics already
      // loaded), never JSON-LD (not JavaScript), never the assistant
      // itself — re-running those could break the live call.
      Array.prototype.slice.call(document.body.querySelectorAll("script")).forEach(function (old) {
        if (old.src && old.src.indexOf("voice-assistant") !== -1) { old.remove(); return; }
        var type = (old.getAttribute("type") || "").toLowerCase();
        if (type && type !== "text/javascript" && type !== "application/javascript" && type !== "module") return;
        try {
          var sc = document.createElement("script");
          if (type) sc.type = type;
          if (old.src) sc.src = old.src; else sc.textContent = old.textContent;
          if (old.parentNode) old.parentNode.replaceChild(sc, old);
        } catch (e) { /* one page script must never kill the call */ }
      });
      if (push) history.pushState({ rvcSoft: 1 }, "", url);
      try { recordPageView(new URL(url, location.href).pathname); } catch (e) {}
      var hash = url.indexOf("#") !== -1 ? url.slice(url.indexOf("#")) : "";
      var anchorEl = hash ? document.querySelector(hash) : null;
      // Land at the TOP like manual navigation (so e.g. the 5 sample
      // category cards are visible), unless a section anchor was asked for.
      var land = function () {
        if (anchorEl) anchorEl.scrollIntoView({ behavior: "smooth" });
        else window.scrollTo(0, 0);
      };
      land();
      requestAnimationFrame(land);
      setTimeout(land, 250);
      if (after) setTimeout(after, 350);
    }).catch(function () {
      // NEVER full-reload during a live call — that disconnects it.
      // Stay on the current page and tell the visitor instead.
      if (typeof callActive !== "undefined" && callActive) {
        setBubble("দুঃখিত, ওই পেজটা এখন খুলতে পারলাম না — কল চলছে, আবার বলুন। / Sorry, I could not open that page just now — our call is still connected, please ask again.");
      } else {
        location.href = url;
      }
    });
  }
  // While a call is live, intercept link clicks: internal links soft-
  // navigate (no reload = call survives), external links open a new tab.
  // Without this, clicking any card/nav link on a swapped page did a
  // normal full navigation and the call disconnected.
  document.addEventListener("click", function (e) {
    if (typeof callActive === "undefined" || !callActive) return;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    var dest;
    try { dest = new URL(a.href, location.href); } catch (err) { return; }
    if (dest.origin !== location.origin) {
      e.preventDefault();
      window.open(dest.href, "_blank", "noopener");
      return;
    }
    if (dest.pathname === location.pathname && dest.search === location.search) return; // same-page anchor
    e.preventDefault();
    openFrame(dest.pathname + dest.search + dest.hash, document.title);
  }, true);
  function closeFrame() { frame.style.display = "none"; }
  document.getElementById("rvc-va-frameclose").onclick = closeFrame;

  var $ = function (id) { return document.getElementById(id); };
  var langsEl = $("rvc-va-langs");
  LANGS.forEach(function (l) {
    var b = document.createElement("button");
    b.className = "rvc-va-lang";
    b.textContent = l.label;
    b.onclick = function () { startCall(l); };
    langsEl.appendChild(b);
  });

  function show(step) {
    ["lang", "call", "busy"].forEach(function (s) {
      $("rvc-va-step-" + s).style.display = s === step ? "block" : "none";
    });
  }
  btn.onclick = function () {
    if (callActive) { endCall(); setBubble(""); return; }
    resumeNote = null;
    startCall({ code: "auto", label: "Auto", name: "auto", greet: "" });
  };
  $("rvc-va-close").onclick = function () { endCall(); setBubble(""); };
  $("rvc-va-retry").onclick = function () { btn.onclick(); };
  $("rvc-va-end").onclick = function () { endCall(); setBubble(""); };
  document.getElementById("rvc-va-endnow").onclick = function (e) { e.stopPropagation(); endCall(); setBubble(""); };
  document.getElementById("rvc-va-callnow").onclick = function (e) { e.stopPropagation(); if (!callActive) btn.onclick(); };

  function addLine(cls, text) {
    var t = $("rvc-va-transcript");
    var d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    t.appendChild(d);
    t.scrollTop = t.scrollHeight;
    return d;
  }

  /* ---------- Call ---------- */
  var ws = null, micStream = null, micCtx = null, micNode = null, playCtx = null;
  var playAt = 0, sources = [], callActive = false, setupDone = false;
  var aiLine = null, meLine = null, currentLang = LANGS[0], resumeNote = null;
  var callPages = [], callTopics = [], leadSaved = false, callStartedAt = 0, summarySent = false;

  function b64encode(buf) {
    var bytes = new Uint8Array(buf), s = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  }
  function b64decode(str) {
    var bin = atob(str), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function playPCM(b64) {
    if (!playCtx) playCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
    var bytes = b64decode(b64);
    var n = Math.floor(bytes.length / 2);
    var buf = playCtx.createBuffer(1, n, 24000);
    var ch = buf.getChannelData(0);
    var view = new DataView(bytes.buffer, bytes.byteOffset, n * 2);
    for (var i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
    var src = playCtx.createBufferSource();
    src.buffer = buf;
    src.connect(playCtx.destination);
    var now = playCtx.currentTime;
    if (playAt < now) playAt = now + 0.05;
    src.start(playAt);
    var face = document.getElementById("rvc-va-face");
    if (face && face.paused) face.play().catch(function () {});
    playAt += buf.duration;
    sources.push(src);
    src.onended = function () {
      sources = sources.filter(function (s) { return s !== src; });
      if (!sources.length) { var f = document.getElementById("rvc-va-face"); if (f) f.pause(); }
    };
  }
  function stopPlayback() {
    var f0 = document.getElementById("rvc-va-face"); if (f0) f0.pause();
    sources.forEach(function (s) { try { s.stop(); } catch (e) {} });
    sources = [];
    playAt = 0;
  }

  function sendJSON(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }

  function openAuditForm() {
    var modal = document.getElementById("auditModal");
    if (!modal) return false;
    var sel = document.getElementById("mType");
    if (sel && !sel.value) sel.value = "Free Website Audit";
    modal.classList.add("open");
    document.body.classList.add("modal-locked");
    var first = document.getElementById("mName");
    if (first) setTimeout(function () { first.focus(); }, 150);
    return true;
  }

  function openPage(key) {
    var p = PAGES[key] || PAGES.home;
    if (callPages.indexOf(p.label) === -1) callPages.push(p.label);
    if (key === "whatsapp") {
      setBubble('<a style="display:block;text-align:center;background:#22c55e;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:12px" target="_blank" rel="noopener" href="' + WA + '">Chat on WhatsApp</a>');
      return p.label;
    }
    if (key === "order") {
      // Free audit / order = the request FORM, not just scrolling to #audit.
      if (openAuditForm()) return p.label;
      // Not on the homepage (no form here): soft-navigate home, then open it.
      openFrame("/", p.label, function () { openAuditForm(); });
      return p.label;
    }
    var pagesEl = bubble;
    var a = document.createElement("a");
    a.className = "rvc-va-page";
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Open: " + p.label;
    pagesEl.innerHTML = ""; pagesEl.style.display = "none";
    // Same-page anchors scroll in place. Other internal pages navigate in
    // the SAME tab (window.open from a websocket callback is popup-blocked)
    // and the call auto-resumes on the new page via sessionStorage.
    if (p.url.indexOf("/#") === 0 && (location.pathname === "/" || location.pathname === "/index.html")) {
      closeFrame();
      var el = document.querySelector(p.url.slice(1));
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else if (p.url.indexOf("/") === 0) {
      a.textContent = "👉 " + p.label;
      openFrame(p.url.indexOf("/#") === 0 ? "/" + p.url.slice(1) : p.url, p.label);
    }
    // External links (WhatsApp) stay as the big button above for the visitor to tap.
    return p.label;
  }

  var samplesIndex = null;
  // Deterministic routing so a general/category samples question can never
  // land on a random individual agent, even if open_sample is called.
  var SAMPLE_ROUTES = [
    [/restaurant|cafe|food website/, "/samples/websites/restaurant/", "Restaurant Website Sample"],
    [/dental|dentist|clinic website/, "/samples/websites/dental-clinic/", "Dental Clinic Website Sample"],
    [/e-?commerce|online store|shop website/, "/samples/websites/ecommerce-store/", "E-commerce Store Website Sample"],
    [/real estate|property website/, "/samples/websites/real-estate/", "Real Estate Website Sample"],
    [/gym|fitness website/, "/samples/websites/gym-fitness/", "Gym Website Sample"],
    [/law firm|lawyer website|legal website/, "/samples/websites/law-firm/", "Law Firm Website Sample"],
    [/seo audit|audit report/, "/samples/seo/seo-audit-report/", "Sample SEO Audit Report"],
    [/keyword/, "/samples/seo/keyword-research-plan/", "Sample Keyword Research Plan"],
    [/local seo|google business|maps/, "/samples/seo/local-seo-plan/", "Sample Local SEO Plan"],
    [/content roadmap|seo roadmap/, "/samples/seo/seo-content-roadmap/", "Sample SEO Content Roadmap"],
    [/voice assistant|live (chat|call|talking)|this assistant/, "/samples/software/ai-voice-assistant/", "Website AI Voice Assistant (real, live on this site)"],
    [/dashboard/, "/samples/software/business-dashboard/", "Business Dashboard Sample"],
    [/inventory|pos|stock/, "/samples/software/inventory-pos/", "Inventory & POS Sample"],
    [/booking|appointment app/, "/samples/software/appointment-booking/", "Appointment Booking App Sample"],
    [/mobile app|android|ios app/, "/samples/software/mobile-app/", "Mobile App Sample"],
    [/facebook ad|meta ad/, "/samples/digital-marketing/facebook-ads-campaign/", "Facebook Ads Campaign Sample"],
    [/google ad|search ad/, "/samples/digital-marketing/google-ads-campaign/", "Google Ads Campaign Sample"],
    [/e-?commerce (sales|marketing|ads|campaign)|retargeting/, "/samples/digital-marketing/ecommerce-sales-campaign/", "E-commerce Sales Campaign Sample"],
    [/social media (management|marketing|samples?)|content calendar/, "/samples/digital-marketing/social-media-management/", "Social Media Management Sample"],
    [/video editing|reels? edit/, "/samples/digital-marketing/video-editing/", "Video Editing Sample"],
    [/graphics? design|banner design|ad creative/, "/samples/digital-marketing/graphics-design/", "Graphics Design Sample"],
    [/content writing|ad copy|copywriting|caption writing/, "/samples/digital-marketing/content-writing/", "Content Writing Sample"],
    [/email marketing|whatsapp marketing|win-?back/, "/samples/digital-marketing/email-whatsapp-marketing/", "Email & WhatsApp Marketing Sample"],
    [/digital marketing|marketing samples?/, "/samples/digital-marketing/", "Digital Marketing Samples (8)"],
    [/website|web ?site|web design/, "/samples/websites/", "Website Samples (6)"],
    [/\bseo\b/, "/samples/seo/", "SEO Samples (4)"],
    [/software/, "/samples/software/", "Software & Mobile App Samples (5)"]
  ];
  function openSample(query) {
    var q = String(query || "").toLowerCase();
    for (var i = 0; i < SAMPLE_ROUTES.length; i++) {
      if (SAMPLE_ROUTES[i][0].test(q)) {
        var route = SAMPLE_ROUTES[i];
        if (callPages.indexOf(route[2]) === -1) callPages.push(route[2]);
        openFrame(route[1], route[2]);
        return Promise.resolve("Opened " + route[2] + " at the top of the page in front of the visitor in the same tab; the call continues. Tell them it is open and briefly explain what they are seeing.");
      }
    }
    var meaningful = q.replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (w) {
      return w.length > 2 && ["demo", "sample", "samples", "show", "the", "agent", "agents", "any", "have", "you", "your", "what", "which", "see", "want", "kind", "type"].indexOf(w) === -1;
    });
    if (!meaningful.length) {
      // General samples question: ask first, open only on their choice.
      return Promise.resolve("Do NOT open anything yet. Reply in the visitor's language asking which sample they want, like: 'হ্যাঁ স্যার, আমাদের স্যাম্পল আছে। এগুলো আমাদের সার্ভিস, এগুলো আমাদের স্যাম্পল — AI Agent, Website, SEO, Software & Mobile App, Digital Marketing। কোনটা দেখতে চাচ্ছেন বলুন, আমি সেটা ওপেন করে দেখাচ্ছি।' When they name one, open that section/demo. If they say all/samples page, call open_page 'samples'.");
    }
    var load = samplesIndex ? Promise.resolve(samplesIndex)
      : fetch("/assets/samples-index.json").then(function (r) { return r.json(); }).then(function (d) { samplesIndex = d; return d; });
    return load.then(function (items) {
      var words = String(query).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (w) {
        return w.length > 2 && ["demo", "sample", "show", "the", "agent", "agents"].indexOf(w) === -1;
      });
      var best = null, bestScore = -1;
      items.forEach(function (it) {
        var hay = (it.slug.replace(/-/g, " ") + " " + it.title.toLowerCase());
        var score = 0;
        words.forEach(function (w) { if (hay.indexOf(w) !== -1) score += w.length; });
        if (score > bestScore) { bestScore = score; best = it; }
      });
      if (!best || bestScore <= 0) {
        openPage("samples");
        return "No exact sample matched '" + query + "', so the Samples page (142 demos) is open in front of them. Ask which kind they want and offer voice, chatbot, RAG or multi-agent demos.";
      }
      if (callPages.indexOf(best.title) === -1) callPages.push(best.title);
      var url = "/samples/" + best.slug + "/";
      return fetch(url).then(function (r) { return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var desc = "";
        var meta = doc.querySelector('meta[name="description"]');
        if (meta) desc = meta.getAttribute("content") || "";
        if (!desc) { var p = doc.querySelector("p"); if (p) desc = p.textContent.trim(); }
        openFrame(url, best.title);
        setTimeout(function () {
          var v = document.querySelector("video:not(#rvc-va-face)");
          if (v) { v.muted = true; v.controls = true; v.play().catch(function () {}); v.scrollIntoView({ behavior: "smooth", block: "center" }); }
        }, 900);
        return "Opened the '" + best.title + "' demo in front of the visitor in the same tab and started its demo video (muted, with controls); the call continues. Description: " + desc.slice(0, 600) + " Now explain this demo to them in their language — what it does, who it helps — and remind them it is a sample we customise for their business.";
      });
    }).catch(function () {
      openPage("samples");
      return "The Samples page is open in front of them. Tell them the demos are there and ask which one they want.";
    });
  }


  function escHtml(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function buildProposal(a){
    a=a||{};
    var biz=a.business_type||"your business", prob=a.problem||"the repetitive customer questions and follow-ups you described";
    var svc=a.service||"AI Chatbot / Voice Agent + n8n Automation";
    var lines=[
      "Personalized Proposal — Rank Vai Creation",
      "Prepared for: "+(a.name||"")+(biz?" ("+biz+")":""),
      "",
      "Your main problem: "+prob,
      "",
      "What we recommend building for you:",
      "1) "+svc+" — set up with YOUR business information (services, prices you publish, hours, location), answering customers 24/7 in Bangla, English and Banglish where relevant.",
      "2) Lead capture — every interested customer\u2019s name and WhatsApp/email saved automatically to a Google Sheet, with an instant notification to you, so no enquiry is lost.",
      "3) Human handover — complaints or complex requests go to you/your team with a short summary, instead of the AI guessing.",
      "4) Follow-up automation (n8n) — reminders and follow-up messages for leads who did not reply, using the tools you already use.",
      "",
      "How we work: free consultation first, then a clear plan, build, test together with you, handover with a simple guide, and a 14-day free bug-fix window after handover.",
      "",
      "Price and timeline: confirmed by Sohel Ahmed Sir after the free consultation, based on the exact scope — no price is promised in this proposal.",
      "Next step: reply on WhatsApp +8801307261565 or email sohel.mirpur27@gmail.com to book the free consultation.",
      "",
      "Rank Vai Creation · Mirpur, Kushtia, Bangladesh · Since 2017"
    ];
    return lines.join("\n");
  }
  var lastProposal="";
  function showProposal(text){
    lastProposal=text;
    var wa="https://wa.me/8801307261565?text="+encodeURIComponent("আসসালামু আলাইকুম, voice assistant আমার জন্য এই proposal তৈরি করেছে:\n\n"+text);
    setBubble('<div style="font-weight:800;margin-bottom:6px">Your personalized proposal</div>'+
      '<pre style="white-space:pre-wrap;font:400 12.5px/1.5 system-ui,sans-serif;background:#0b1220;border:1px solid #374151;border-radius:10px;padding:10px;max-height:300px;overflow-y:auto;margin:0">'+escHtml(text)+'</pre>'+
      '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">'+
      '<button type="button" id="rvc-va-copyprop" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer">Copy proposal</button>'+
      '<a href="'+wa+'" target="_blank" rel="noopener" style="background:#22c55e;color:#fff;text-decoration:none;border-radius:8px;padding:9px 14px;font-weight:700">Send on WhatsApp</a>'+
      '<button type="button" onclick="document.getElementById(\'rvc-va-bubble\').style.display=\'none\'" style="background:#374151;color:#fff;border:none;border-radius:8px;padding:9px 14px;font-weight:700;cursor:pointer">Close</button></div>'+
      '<div style="color:#9ca3af;font-size:12px;margin-top:8px">A copy is saved for Sohel Ahmed Sir. Exact price and timeline are confirmed after a free consultation.</div>');
    var cb=document.getElementById("rvc-va-copyprop");
    if(cb)cb.onclick=function(){try{navigator.clipboard.writeText(lastProposal);cb.textContent="Copied ✓";}catch(e){cb.textContent="Select & copy above";}};
  }
  function makeProposal(args){
    args=args||{};
    var text=buildProposal(args);
    showProposal(text);
    callTopics.push("Personalized proposal: "+(args.service||""));
    return postLead({kind:"lead",name:args.name||"",contact:args.contact||"",
      service:"Personalized proposal — "+(args.service||"AI automation"),
      summary:("Business: "+(args.business_type||"")+" | Problem: "+(args.problem||"")+" | "+(args.summary||"")+"\n\n"+text).slice(0,1450)
    }).then(function(data){
      if(data&&data.ok){leadSaved=true;
        return "Proposal created and shown on the visitor's screen, and a copy saved for Sohel Ahmed Sir. Briefly read the main points aloud: what we recommend building, lead capture, human handover, and that exact price/timeline are confirmed after a free consultation. Tell them they can copy it or send it on WhatsApp from the buttons on screen.";}
      return "Proposal created and shown on the visitor's screen, but saving did not confirm. Tell them to press the WhatsApp button on screen to send it to Sohel Ahmed Sir so nothing is lost, and briefly read the main points aloud.";
    });
  }

  function postLead(payload) {
    payload.language = currentLang && currentLang.name !== "auto" ? currentLang.name : "auto";
    payload.pages = callPages.join(", ");
    payload.source = visitorSource;
    payload.intel = visitorIntel();
    return fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .catch(function () { return { ok: false }; });
  }

  function saveLead(args, kind) {
    args = args || {};
    return postLead({
      kind: kind || "lead",
      name: args.name || "",
      contact: args.contact || "",
      service: args.service || (kind === "meeting" ? "Meeting request" : ""),
      summary: args.summary || ""
    }).then(function (data) {
      if (data && data.ok) {
        leadSaved = true;
        return "Saved. Tell the visitor thank you, their details are passed to Sohel Ahmed Sir, and he will contact them soon on WhatsApp or email. Do not promise an exact time.";
      }
      return "Saving did not confirm. Apologise briefly and ask the visitor to also send their details on WhatsApp +8801307261565 so nothing is lost, and show them the WhatsApp option by calling open_page whatsapp.";
    });
  }

  function fillForm(args) {
    args = args || {};
    function fill() {
      var modal = document.getElementById("auditModal");
      var map = modal
        ? { name: "mName", contact: "mContact", website: "mLink", message: "mProblem" }
        : { name: "aName", contact: "aContact", website: "aLink", message: "aProblem" };
      var filled = [];
      Object.keys(map).forEach(function (k) {
        var el = document.getElementById(map[k]);
        if (el && args[k]) {
          el.value = args[k];
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
          el.style.outline = "2px solid #22c55e";
          filled.push(k);
        }
      });
      if (modal) openAuditForm();
      else {
        var form = document.getElementById("auditForm");
        if (form) form.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return filled;
    }
    if (document.getElementById("auditModal") || document.getElementById("auditForm")) {
      var f1 = fill();
      return Promise.resolve("The free service form is open in front of the visitor, filled with: " + (f1.join(", ") || "nothing yet") + ". Tell them to check the details and press the Send button themselves — you cannot submit it for them.");
    }
    return new Promise(function (resolve) {
      openFrame("/", "Free service / order form", function () {
        var f2 = fill();
        resolve("The free service form is open in front of the visitor, filled with: " + (f2.join(", ") || "nothing yet") + ". Tell them to check the details and press the Send button themselves — you cannot submit it for them.");
      });
    });
  }

  function sendCallSummary() {
    if (summarySent || leadSaved) return;
    var secs = callStartedAt ? Math.round((Date.now() - callStartedAt) / 1000) : 0;
    if (secs < 25 && !callPages.length) return;
    summarySent = true;
    var payload = {
      kind: "summary",
      name: "",
      contact: "",
      service: callTopics.join(", "),
      summary: "Voice call about " + secs + " seconds. Pages viewed: " + (callPages.join(", ") || "none") + ". No lead details were saved during this call."
    };
    payload.language = currentLang && currentLang.name !== "auto" ? currentLang.name : "auto";
    payload.pages = callPages.join(", ");
    payload.source = visitorSource;
    payload.intel = visitorIntel();
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/lead", new Blob([JSON.stringify(payload)], { type: "application/json" }));
        return;
      }
    } catch (e) {}
    postLead(payload);
  }

  function handleMessage(msg) {
    if (msg.setupComplete) {
      setupDone = true;
      $("rvc-va-dot").className = "rvc-va-dot live";
      setBubble("");
      return;
    }
    if (msg.toolCall && msg.toolCall.functionCalls) {
      Promise.all(msg.toolCall.functionCalls.map(function (fc) {
        if (fc.name === "open_sample") {
          return openSample((fc.args && fc.args.query) || "").then(function (result) {
            return { id: fc.id, name: fc.name, response: { result: result } };
          });
        }
        if (fc.name === "make_proposal") {
          return makeProposal(fc.args).then(function (result) {
            return { id: fc.id, name: fc.name, response: { result: result } };
          });
        }
        if (fc.name === "save_lead") {
          if (fc.args && fc.args.service) callTopics.push(fc.args.service);
          return saveLead(fc.args, "lead").then(function (result) {
            return { id: fc.id, name: fc.name, response: { result: result } };
          });
        }
        if (fc.name === "book_meeting") {
          callTopics.push("Meeting request");
          var margs = fc.args || {};
          margs.service = "Meeting request";
          margs.summary = "Preferred date/time: " + (margs.preferred_time || "not given") + ". " + (margs.summary || "");
          return saveLead(margs, "meeting").then(function (result) {
            return { id: fc.id, name: fc.name, response: { result: result + " Also tell them Sohel Ahmed Sir will confirm the exact meeting time — it is not confirmed yet." } };
          });
        }
        if (fc.name === "fill_form") {
          return fillForm(fc.args).then(function (result) {
            return { id: fc.id, name: fc.name, response: { result: result } };
          });
        }
        if (fc.name === "show_founder") {
          callPages.push("founder photo");
          var showPhoto = function () {
            setBubble('<div style="text-align:center"><img src="/images/founder.webp" alt="Sohel Ahmed Sir, Founder &amp; CEO of Rank Vai Creation" style="width:100%;border-radius:12px;display:block"><div style="margin-top:8px;font-weight:700">Sohel Ahmed Sir</div><div style="color:#9ca3af;font-size:12px">Founder &amp; CEO, Rank Vai Creation</div><button type="button" onclick="document.getElementById(\'rvc-va-bubble\').style.display=\'none\'" style="margin-top:10px;background:#374151;color:#fff;border:none;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer">Close / বন্ধ করুন</button></div>');
            var card = document.querySelector(".founder-card");
            if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
          };
          if (document.querySelector(".founder-card")) showPhoto();
          else openFrame("/#about", "About the founder", showPhoto);
          return Promise.resolve({ id: fc.id, name: fc.name, response: { result: "Sohel Ahmed Sir's photo is now displayed in front of the visitor and the founder section is shown; the call continues. Tell them this is Sohel Ahmed Sir, Founder & CEO of Rank Vai Creation." } });
        }
        if (fc.name === "open_url") {
          var path = ((fc.args && fc.args.path) || "/").trim();
          if (path.charAt(0) !== "/") path = "/" + path;
          callPages.push(path);
          openFrame(path, path);
          return Promise.resolve({ id: fc.id, name: fc.name, response: { result: "Opened " + path + " in front of the visitor in the same tab; the call continues. Tell them it is open now and ask what they would like to know about it." } });
        }
        var pageKey = (fc.args && fc.args.page) || "home";
        var label = openPage(pageKey);
        var result = pageKey === "order"
          ? "The free service request form is now open in front of the visitor in the same tab; the call continues. Tell them the form is open and ask them to fill in name, WhatsApp/email and website link, then press Send — or offer WhatsApp instead."
          : pageKey === "samples"
          ? "Opened the Samples page at the TOP in front of the visitor, showing the 4 category cards (AI Agent 142, Website 6, SEO 4, Software & Mobile App 5), exactly like manual navigation; the call continues. Briefly name the 4 categories and ask which kind they want to see."
          : "Opened " + label + " at the top of the page in front of the visitor in the same tab; the call continues without disconnecting. Tell them it is open now and briefly explain what they are seeing.";
        return Promise.resolve({ id: fc.id, name: fc.name, response: { result: result } });
      })).then(function (responses) {
        sendJSON({ toolResponse: { functionResponses: responses } });
      });
      return;
    }
    var sc = msg.serverContent;
    if (!sc) return;
    if (sc.interrupted) { stopPlayback(); aiLine = null; }
    if (sc.inputTranscription && sc.inputTranscription.text) {
      if (!meLine) meLine = addLine("rvc-va-me", "You: ");
      meLine.textContent += sc.inputTranscription.text;
      noteSpoken(sc.inputTranscription.text);
    }
    if (sc.outputTranscription && sc.outputTranscription.text) {
      if (!aiLine) aiLine = addLine("rvc-va-ai", "Assistant: ");
      aiLine.textContent += sc.outputTranscription.text;
    }
    if (sc.modelTurn && sc.modelTurn.parts) {
      sc.modelTurn.parts.forEach(function (part) {
        if (part.inlineData && part.inlineData.data) playPCM(part.inlineData.data);
      });
    }
    if (sc.turnComplete) { aiLine = null; meLine = null; }
  }

  function startMic() {
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 }
    }).then(function (stream) {
      micStream = stream;
      micCtx = new (window.AudioContext || window.webkitAudioContext)();
      var src = micCtx.createMediaStreamSource(stream);
      micNode = micCtx.createScriptProcessor(4096, 1, 1);
      var inRate = micCtx.sampleRate;
      micNode.onaudioprocess = function (e) {
        if (!setupDone) return;
        var input = e.inputBuffer.getChannelData(0);
        var ratio = inRate / 16000;
        var outLen = Math.floor(input.length / ratio);
        var pcm = new Int16Array(outLen);
        for (var i = 0; i < outLen; i++) {
          var v = input[Math.floor(i * ratio)];
          pcm[i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
        }
        sendJSON({ realtimeInput: { audio: { data: b64encode(pcm.buffer), mimeType: "audio/pcm;rate=16000" } } });
      };
      src.connect(micNode);
      micNode.connect(micCtx.destination);
    });
  }

  function busy() {
    endCall();
    setBubble("The assistant is busy right now. Please try again in a little while, or <a style=\"color:#4ade80;font-weight:700\" target=\"_blank\" rel=\"noopener\" href=\"" + WA + "\">chat on WhatsApp</a> — we reply fast.");
  }

  function startCall(lang) {
    currentLang = lang;
    btn.classList.add("calling");
    var cl = document.getElementById("rvc-va-calllabel");
    if (cl) cl.textContent = "Live Talking…";
    var fc = document.getElementById("rvc-va-facewrap");
    if (fc) { fc.style.width = "76px"; fc.style.height = "76px"; }
    var cb = document.getElementById("rvc-va-callnow"); if (cb) cb.style.display = "none";
    var eb = document.getElementById("rvc-va-endnow"); if (eb) eb.style.display = "inline-flex";
    setBubble("");
    $("rvc-va-transcript").innerHTML = "";
    $("rvc-va-pages").innerHTML = "";
    callActive = true;
    setupDone = false;
    callPages = []; callTopics = []; leadSaved = false; summarySent = false; callStartedAt = Date.now();
    preCallPages = pagesViewed();
    preCallSecs = (callStartedAt - sessionStart) / 1000;
    spokenCounts = {};

    fetch("/api/live-token", { method: "POST" })
      .then(function (r) { if (!r.ok) throw new Error("busy"); return r.json(); })
      .then(function (data) {
        if (!callActive) return;
        var url = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=" + encodeURIComponent(data.token);
        ws = new WebSocket(url);
        var opened = false;
        var timer = setTimeout(function () { if (!setupDone) busy(); }, 15000);
        ws.onopen = function () {
          opened = true;
          sendJSON({
            setup: {
              model: data.model || "models/gemini-4-live",
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
              },
              systemInstruction: { parts: [{ text: systemInstruction(lang.name) }] },
              tools: [{
                functionDeclarations: [{
                  name: "open_page",
                  description: "Open a page or section of the Rank Vai Creation website for the visitor.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      page: { type: "STRING", enum: Object.keys(PAGES), description: "Which page to open" }
                    },
                    required: ["page"]
                  }
                }, {
                  name: "open_url",
                  description: "Open any page of this website by its path (e.g. /blog/, /privacy-policy/, /refund-policy/, /samples/, an article or sample page) in front of the visitor in the same tab.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      path: { type: "STRING", description: "Site path starting with /, e.g. /privacy-policy/" }
                    },
                    required: ["path"]
                  }
                }, {
                  name: "open_sample",
                  description: "Find and open the specific sample AI agent demo the visitor asked for (e.g. voice agent, chatbot, RAG) in front of them in the same tab, and return its title and description so you can explain it.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      query: { type: "STRING", description: "What demo they asked for, in their words, e.g. 'voice agent demo'" }
                    },
                    required: ["query"]
                  }
                }, {
                  name: "show_founder",
                  description: "Show the photo of Sohel Ahmed Sir, Founder & CEO (the MD/owner), in front of the visitor. Use whenever they ask to see his photo or image.",
                  parameters: { type: "OBJECT", properties: {} }
                }, {
                  name: "make_proposal",
                  description: "Create a personalized service proposal for the visitor, show it on their screen, and save a copy for Sohel Ahmed Sir. Call ONLY after the visitor agreed, gave name + WhatsApp/email, and you understand their business type and main problem. Never include a price or delivery date.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING", description: "Visitor's name" },
                      contact: { type: "STRING", description: "Visitor's WhatsApp number or email" },
                      business_type: { type: "STRING", description: "Their business type, e.g. e-commerce shop, clinic, restaurant" },
                      problem: { type: "STRING", description: "Their main problem in their words" },
                      service: { type: "STRING", description: "Recommended Rank Vai Creation service" },
                      summary: { type: "STRING", description: "One-line summary of what they need" }
                    },
                    required: ["name", "contact", "business_type", "problem", "service"]
                  }
                }, {
                  name: "save_lead",
                  description: "Save the visitor as a lead for Sohel Ahmed Sir. Call ONLY after the visitor agreed to share their details and gave their name and WhatsApp number or email.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING", description: "Visitor's name" },
                      contact: { type: "STRING", description: "Visitor's WhatsApp number or email" },
                      service: { type: "STRING", description: "Service they are interested in" },
                      summary: { type: "STRING", description: "One-line summary of what they need" }
                    },
                    required: ["name", "contact", "service", "summary"]
                  }
                }, {
                  name: "fill_form",
                  description: "Open the free service request form in front of the visitor and fill it with the details they gave by voice. The visitor presses Send themselves.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING", description: "Visitor's name" },
                      contact: { type: "STRING", description: "Visitor's WhatsApp number or email" },
                      website: { type: "STRING", description: "Visitor's website or shop link" },
                      message: { type: "STRING", description: "What they need help with" }
                    }
                  }
                }, {
                  name: "book_meeting",
                  description: "Request a meeting with Sohel Ahmed Sir. Call ONLY after the visitor agreed and gave name, contact and preferred date/time. The time is confirmed later by Sohel Ahmed Sir, never promise it is booked.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      name: { type: "STRING", description: "Visitor's name" },
                      contact: { type: "STRING", description: "Visitor's WhatsApp number or email" },
                      preferred_time: { type: "STRING", description: "Preferred date and time in their words" },
                      summary: { type: "STRING", description: "What they want to discuss" }
                    },
                    required: ["name", "contact", "preferred_time"]
                  }
                }]
              }],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              sessionResumption: {}
            }
          });
          startMic().then(function () {
            // Ask the assistant to greet first, in the chosen language.
            sendJSON({
              clientContent: {
                turns: [{ role: "user", parts: [{ text: resumeNote ? ("The visitor was mid-call and asked to see a page; the call reconnected on that page (" + resumeNote + "). In " + (lang.name === "auto" ? "the language they were speaking" : lang.name) + ", briefly say the page is now open in front of them and ask what they would like to know. Do not greet again from the start.") : (lang.name === "auto" ? "The visitor just tapped the call button. In English only, say exactly: \"Hello! Welcome to Rank Vai Creation. Which language would you like to speak in — Bangla, English, Hindi, or Arabic?\" Then wait for their answer." : ("The visitor just called and chose " + lang.name + ". Greet them warmly in " + lang.name + " like this: \"" + lang.greet + "\" Then wait for their question.")) }] }],
                turnComplete: true
              }
            });
          }).catch(function () {
            setBubble("Microphone is blocked. Please allow the microphone, or message us on <a style=\"color:#4ade80;font-weight:700\" target=\"_blank\" rel=\"noopener\" href=\"" + WA + "\">WhatsApp</a>.");
            sendJSON({
              clientContent: {
                turns: [{ role: "user", parts: [{ text: "The visitor called but their microphone is blocked. Briefly tell them in Bangla and English to allow the microphone or message on WhatsApp." }] }],
                turnComplete: true
              }
            });
          });
        };
        ws.onmessage = function (ev) {
          var handle = function (text) {
            try { handleMessage(JSON.parse(text)); } catch (e) {}
            if (setupDone) clearTimeout(timer);
          };
          if (typeof ev.data === "string") handle(ev.data);
          else if (ev.data && ev.data.text) ev.data.text().then(handle);
        };
        ws.onerror = function () { clearTimeout(timer); if (callActive && !setupDone) busy(); };
        ws.onclose = function () {
          clearTimeout(timer);
          if (callActive && !setupDone) busy();
          else if (callActive) { setBubble("Call ended. Thank you!"); btn.classList.remove("calling"); }
        };
      })
      .catch(function () { if (callActive) busy(); });
  }

  function endCall() {
    if (callActive) sendCallSummary();
    callActive = false;
    btn.classList.remove("calling");
    setupDone = false;
    stopPlayback();
    if (micNode) { try { micNode.disconnect(); } catch (e) {} micNode = null; }
    if (micStream) { micStream.getTracks().forEach(function (t) { t.stop(); }); micStream = null; }
    if (micCtx) { try { micCtx.close(); } catch (e) {} micCtx = null; }
    if (ws) { try { ws.close(); } catch (e) {} ws = null; }
    if (playCtx) { try { playCtx.close(); } catch (e) {} playCtx = null; }
    $("rvc-va-dot").className = "rvc-va-dot";
    var cl = document.getElementById("rvc-va-calllabel");
    if (cl) cl.textContent = "Live Talking — Talk for free";
    var cb = document.getElementById("rvc-va-callnow"); if (cb) cb.style.display = "inline-flex";
    var eb = document.getElementById("rvc-va-endnow"); if (eb) eb.style.display = "none";
    var fc = document.getElementById("rvc-va-facewrap");
    if (fc) { fc.style.width = ""; fc.style.height = ""; }
    var fv = document.getElementById("rvc-va-face"); if (fv) fv.pause();
  }

  try {
    var resume = JSON.parse(sessionStorage.getItem("rvc-va-resume") || "null");
    if (resume) {
      sessionStorage.removeItem("rvc-va-resume");
      resumeNote = resume.page || "the page they asked for";
      var rl = LANGS.filter(function (l) { return l.code === resume.lang; })[0] || LANGS[0];
      startCall(rl);
    }
  } catch (e) {}
  window.addEventListener("popstate", function () {
    if (!callActive) return;
    // Back/forward during a call: soft-load that URL, do not push again
    // (pushing here corrupted the history stack) and never reload.
    openFrame(location.pathname + location.search + location.hash, document.title, null, { push: false });
  });

  /* Public API for hero "Start Voice Conversation" buttons */
  window.RVCVoice = {
    start: function (code) {
      if (callActive) return;
      resumeNote = null;
      var l = LANGS.filter(function (x) { return x.code === code; })[0];
      if (l) startCall(l);
      else startCall({ code: "auto", label: "Auto", name: "auto", greet: "" });
    },
    buildProposal: buildProposal,
    isCalling: function () { return callActive; }
  };
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-rvc-voice]") : null;
    if (!b) return;
    e.preventDefault();
    window.RVCVoice.start(b.getAttribute("data-rvc-voice") || "auto");
  });
})();
