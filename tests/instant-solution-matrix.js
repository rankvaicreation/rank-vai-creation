/* Regression matrix for assets/instant-solution.js (24 Dec 2026).
   Janu caught two defects himself (ক্যাম্পেইন -> chatbot, Product sell ->
   order automation) and asked for every service to be set in one pass,
   written every realistic way. Run: node tests/instant-solution-matrix.js
   Each case: [businessType, problemText, expectedServiceKey].
   Business type must never outweigh explicit problem intent. */
"use strict";
const { buildSolution } = require("../assets/instant-solution.js");

const BIZ = ["ecommerce", "clinic", "restaurant", "realestate", "education", "other"];
let bi = 0;
const C = [];
function add(key, problems) {
  problems.forEach((p) => C.push([BIZ[bi++ % BIZ.length], p, key]));
}

/* ---------------- appointment ---------------- */
add("appointment", [
  "appointment", "সিরিয়াল", "রোগী সিরিয়াল পায় না", "doctor serial nite problem",
  "booking system chai", "table booking nite pari na", "apointment",
  "schedule manage korte pari na", "চেম্বারে রোগী বেশি serial এলোমেলো",
  "patient appointment miss hoy", "salon booking", "slot booking system",
  "সময় বুকিং করা যায় না", "সিরিয়াল নেওয়া ঝামেলা", "doctor chamber serial",
  "রোগীরা ফোনে সিরিয়াল চায়", "call করে appointment নিতে চায়",
  "phone booking", "ভর্তি নেওয়ার serial", "admission serial system",
  "appointment reminder jay na", "serial dite pari na", "বুকিং কনফার্ম হয় না",
  "class booking system chai", "এপয়েন্টমেন্ট নিতে সমস্যা", "table reserve korte pari na", "reservation system chai"
]);

/* ---------------- order ---------------- */
add("order", [
  "order", "অর্ডার নিতে দেরি হয়", "delivery update দিতে পারি না",
  "COD order manage", "cash on delivery order", "oder nite problem",
  "অর্ডার ম্যানেজ করা কঠিন", "খাবার অর্ডার system", "food order system chai",
  "order confirm করতে দেরি", "ডেলিভারি দিতে দেরি হয়", "order tracking nai",
  "অর্ডারিং সিস্টেম চাই", "parcel delivery update", "কুরিয়ার update দিতে পারি না",
  "courier tracking problem", "return parcel manage", "refund process ঝামেলা",
  "whatsapp order nite somoy lage", "অর্ডার এলেই জানতে পারি না",
  "delivery charge হিসাব ভুল হয়", "ordar system", "ডেলিভারী আপডেট",
  "order নেওয়ার লোক নেই রাতে", "online order manage korte pari na", "bkash payment nite problem", "online payment system chai"
]);

/* ---------------- call (voice agent) ---------------- */
add("call", [
  "call", "কল ধরা হয় না", "phone call miss হয়", "voice agent chai",
  "ভয়েস এজেন্ট চাই", "receptionist নেই", "ফোন কল ধরার লোক নেই",
  "call receive করতে পারি না", "missed call বেশি", "কল মিস হয়ে যায়",
  "hotline number e keu dhore na", "হটলাইন চালু করতে চাই",
  "phone ধরার লোক নেই", "ফোনে কথা বলার AI চাই", "voice call automation",
  "kol dhora hoi na", "phon call problem", "whatsapp call ধরতে পারি না",
  "রাতে কল আসলে ধরা হয় না", "call center type system chai",
  "customer call kore pai na", "কল রিসিভ করা হয় না", "ai receptionist chai",
  "phone e order neyar voice system"
]);

/* ---------------- lead (capture + follow-up) ---------------- */
add("lead", [
  "lead follow up", "লিড ফলোআপ হয় না", "inquiry হারিয়ে যায়",
  "followup করতে ভুলে যাই", "লিডস ম্যানেজ করা যায় না",
  "customer inquiry follow up nai", "quotation follow up korte pari na",
  "কোটেশন পাঠিয়ে follow up হয় না", "CRM nai lead hariye jay",
  "lead manage system chai", "lead track korte pari na", "enquiry follow up",
  "ফলো আপ করা হয় না", "follow-up system", "lead nurture korte chai",
  "আগ্রহী customer হারিয়ে যায়", "inquiry ashle mone thake na",
  "lead gulo sheet e sajano nai", "পুরনো lead follow up", "folow up problem",
  "lead capture system", "inquiry management", "লিড ধরে রাখতে পারি না"
]);

/* ---------------- review ---------------- */
add("review", [
  "review", "রিভিউ পাই না", "google review barate chai", "rating কম",
  "feedback নেওয়া হয় না", "customer মতামত জানতে চাই",
  "customer review barate chai", "5 star review chai", "স্টার রেটিং কম",
  "অভিযোগ আগে জানতে চাই", "complaint manage", "negative review beshi",
  "riviu pai na", "রিভিও আসে না", "feedback system chai",
  "customer satisfaction survey", "সার্ভে করতে চাই", "রেটিং বাড়াতে চাই",
  "review chaite lojja lage system chai", "মতামত সংগ্রহ করা হয় না"
]);

/* ---------------- content ---------------- */
add("content", [
  "content", "কনটেন্ট লিখতে পারি না", "blog article লেখা হয় না",
  "পোস্ট লিখতে সময় নেই", "caption লেখা কঠিন", "social media post regular hoy na",
  "page post করা হয় না", "facebook page চালানো হয় না", "পেজে পোস্ট দেওয়া হয় না",
  "article writing service chai", "content calendar nai", "post idea pai na",
  "পোস্টের আইডিয়া পাই না", "regular post দিতে পারি না", "script লেখা",
  "copywriting problem", "ক্যাপশন লিখতে পারি না", "kontent banano hoy na",
  "content marketing korte chai", "লেখা লিখতে সময় পাই না",
  "post লিখে দেওয়ার ব্যবস্থা", "social media content system"
]);

/* ---------------- seo ---------------- */
add("seo", [
  "seo", "rank", "google rank করে না", "র‍্যাংক হচ্ছে না",
  "search result এ আসে না", "organic traffic nai", "website traffic কম",
  "traffic barate chai", "google এ পাওয়া যায় না", "গুগলে খুঁজে পায় না",
  "keyword rank nai", "backlink nai", "ব্যাকলিংক দরকার", "search engine e ashe na",
  "local seo chai", "এসইও করা হয়নি", "ranking কমে গেছে",
  "website এ visitor আসে না", "google first page e nai", "র্যাংকিং নাই",
  "search kore customer pay na", "seo audit chai", "google map ranking kom"
]);

/* ---------------- website ---------------- */
add("website", [
  "website", "ওয়েবসাইট নেই", "landing page chai", "online store banano",
  "site slow", "website slow khole", "ওয়েবসাইট বানাতে চাই", "websait nai",
  "ecommerce website chai", "ওয়েব পেজ দরকার", "webpage banano",
  "site redesign chai", "website update kora jay na", "domain hosting bujhi na",
  "ডোমেইন হোস্টিং সমস্যা", "wordpress site chai", "নতুন সাইট বানানো",
  "website design chai", "ওয়েব সাইট দরকার", "site nai business er",
  "landing page for campaign", "webseit problem", "ওয়েবসাইড বানানো"
]);

/* ---------------- ads / digital marketing ---------------- */
add("ads", [
  "ক্যাম্পেইন", "campaign", "campeign", "Product sell", "product sell hocche na",
  "কাস্টমার কিভাবে পেতে পারে", "কাস্টমার কিভাবে পাবো", "কাস্টমার পেতে পারি কিভাবে",
  "customer kivabe pabo", "customer pai na", "customer pachi na",
  "ক্রেতা কিভাবে পাবো", "কাস্টমার পাই না", "how to get more customers",
  "get more buyers", "client kivabe pabo", "কাস্টমার আসবে কিভাবে",
  "বিক্রি হচ্ছে না", "sales কম", "sale barano", "sales barate chai",
  "customer আসে না", "customer barano", "ক্রেতা বাড়ানো", "ক্রেতা কম",
  "buyer chai", "more customers chai", "order আসছে না", "order asche na",
  "boost", "বুস্ট করা", "বিজ্ঞাপন দিলেও বিক্রি হয় না", "facebook ads result valo na",
  "meta ads", "google ads chalano", "ad account problem", "pixel setup nai",
  "targeting bujhi na", "page growth hocche na", "follower barano",
  "reach কম", "page reach nai", "marketing korte chai", "digital marketing chai",
  "facebook marketing", "ফেসবুক অ্যাড", "ad chalano shikhte na kore den",
  "roas kom", "promotion korte chai", "প্রমোশন দরকার", "বিক্রি বাড়াতে চাই",
  "bikri barano", "sell barate chai", "customer barate chai", "ক্রেতা চাই",
  "campaign result valo na", "Facebook campaign থেকে sale আসে না",
  "whatsapp campaign chalate chai", "online marketing problem",
  "বিক্রি কমে গেছে", "sales nai", "customer ashe na dokane"
]);

/* ---------------- video-design ---------------- */
add("video-design", [
  "video", "ভিডিও বানানো", "reel banano", "design", "ডিজাইন করা",
  "logo design", "লোগো বানানো", "banner design", "ব্যানার দরকার",
  "thumbnail banano", "youtube video edit", "ইউটিউব ভিডিও", "graphics design",
  "গ্রাফিক্স ডিজাইন", "ছবি বানানো", "photo editing", "poster design",
  "পোস্টার বানানো", "flyer design", "visiting card design", "image design chai",
  "animation video", "অ্যানিমেশন দরকার", "motion graphics", "shorts banano",
  "vidio edit", "desing problem", "video content banate chai",
  "product photo edit", "reel content chai"
]);

/* ---------------- email-inbox ---------------- */
add("email-inbox", [
  "email", "ইমেইল চেক করতে সময় যায়", "gmail inbox ভরা", "মেইল উত্তর দেওয়া হয় না",
  "inbox manage korte pari na", "mail check korte somoy jay", "newsletter pathate chai",
  "নিউজলেটার পাঠানো", "email automation chai", "email marketing korte chai",
  "ইমেইল মার্কেটিং", "email reply draft chai", "imel problem",
  "important email miss hoy", "ইমেল সাজানো নেই", "mail inbox triage",
  "customer email er reply dite deri", "email list e mail pathano"
]);

/* ---------------- workflow (n8n) ---------------- */
add("workflow", [
  "excel", "sheet update হাতে করতে হয়", "report বানাতে সময় লাগে",
  "invoice বানানো হাতে", "হিসাব মেলাতে কষ্ট", "manual কাজ বেশি",
  "document সাজানো", "n8n workflow chai", "data entry problem",
  "google sheet update auto chai", "হাতে হিসাব রাখি", "বারবার একই কাজ করতে হয়",
  "copy paste কাজ বেশি", "excel report", "zapier automation", "জ্যাপিয়ার",
  "automation chai", "অটোমেশন দরকার", "google form data sheet e sajano",
  "stock হিসাব excel এ", "ইনভয়েস তৈরি", "workflow automation",
  "repeat কাজ auto korte chai", "pdf report banano auto"
]);

/* ---------------- software ---------------- */
add("software", [
  "software", "সফটওয়্যার বানানো", "app banano", "অ্যাপ বানানো",
  "dashboard chai", "inventory manage", "pos system", "billing system",
  "mobile app chai", "android app", "custom software", "stock manage software",
  "ড্যাশবোর্ড দরকার", "crm software chai", "school management system",
  "hospital management software", "সিস্টেম বানানো দরকার", "softwer problem",
  "ইনভেন্টরি সিস্টেম", "বিলিং সফটওয়্যার", "dashboard report dekhte chai",
  "app ও website দুটোই বানানো", "billing invoice software", "payment gateway setup chai"
]);

/* ---------------- training ---------------- */
add("training", [
  "training", "শিখতে চাই", "course korte chai", "টিমকে শেখাতে চাই",
  "নিজে শিখতে চাই", "ট্রেনিং দরকার", "ai শিখতে চাই", "staff training",
  "কোর্স করা", "শেখানো দরকার", "learn automation", "শিখবো automation",
  "live class korte chai", "team ke ai shikhano", "trenig chai",
  "নিজে করতে শিখতে চাই", "automation শেখা", "class e shikhte chai"
]);

/* ---------------- leadgen ---------------- */
add("leadgen", [
  "lead generation", "new customer chai", "নতুন ক্রেতা খুঁজছি",
  "scraping korte chai", "তালিকা সংগ্রহ", "list collect korte chai",
  "customer খুঁজে বের করতে চাই", "data collect korte chai",
  "customer list chai", "lead list collect", "business list collect",
  "email list collect", "নতুন customer খুঁজে বের করা", "prospect list chai",
  "outreach korte chai", "data scraping", "website থেকে data collect",
  "স্ক্র্যাপিং শিখতে না করে দিন", "lead collect korte chai",
  "নতুন লিড চাই", "new lead chai onek"
]);

/* ---------------- message (chatbot) ---------------- */
add("message", [
  "message", "মেসেজের উত্তর দেওয়া হয় না", "reply দিতে দেরি হয়",
  "chatbot chai", "চ্যাটবট বানানো", "messenger inbox reply",
  "রাতে message উত্তর পায় না customer", "customer message reply dite pari na",
  "whatsapp reply auto chai", "মেসেঞ্জার উত্তর দেওয়া হয় না",
  "হোয়াটসঅ্যাপ মেসেজ উত্তর", "inbox message reply problem",
  "auto reply system chai", "instant reply chai", "message আসলে উত্তর দিতে দেরি",
  "customer কে reply দিতে পারি না", "chat bot banano", "meseg reply problem",
  "whatsapp e customer prosno kore uttor dite pari na",
  "রিপ্লাই দিতে সময় পাই না", "উত্তর দিতে দেরি হয় message e"
]);

/* ---------------- generic (honest fallback) ---------------- */
add("generic", [
  "customer", "আমার ব্যবসায় সমস্যা হচ্ছে", "business valo cholche na",
  "help chai", "কী করব বুঝি না", "টাকা কম", "staff নেই", "সময় নেই",
  "growth chai", "সমস্যা অনেক"
]);

/* ---------------- run ---------------- */
const counts = {}, pass = {}, failures = [];
C.forEach(([biz, problem, expected]) => {
  counts[expected] = (counts[expected] || 0) + 1;
  const sol = buildSolution(biz, problem);
  const ok = sol && sol.key === expected &&
    sol.summaryText.includes(sol.service) && sol.steps.length >= 3 &&
    !sol.summaryText.includes("৳");
  if (ok) pass[expected] = (pass[expected] || 0) + 1;
  else failures.push({ biz, problem, expected, got: sol ? sol.key : null,
    supporting: sol ? sol.supportingKey : null });
});
console.log("Per-service coverage (pass/total):");
Object.keys(counts).sort().forEach((k) =>
  console.log("  " + k + ": " + (pass[k] || 0) + "/" + counts[k]));
console.log("TOTAL: " + (C.length - failures.length) + "/" + C.length + " pass");
if (failures.length) {
  console.log("\nFAILURES:");
  failures.forEach((f) => console.log(
    "  [" + f.biz + "] \"" + f.problem + "\" expected=" + f.expected +
    " got=" + f.got + (f.supporting ? " supporting=" + f.supporting : "")));
  process.exit(1);
}
