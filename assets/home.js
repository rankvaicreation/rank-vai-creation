
var HOME_TITLE = document.title;
var HOME_DESC = "AI automation agency in Mirpur, Kushtia — n8n workflows, AI chatbots and agents, SEO and WordPress websites for small businesses worldwide.";
/* The welcome post is not an article: it is excluded from the list
   entirely (its address redirects to the homepage — see the redirect
   in the <head> and in openArticle/route below), so the total stays
   at 119 articles. */
var WELCOME_SLUG = "welcome-to-rank-vai-creation";
/* Articles arrive newest-first in the data file; sort by date descending
   anyway so the homepage always shows the true latest four. */
/* SEO fix 14 Dec 2026: the full articles database (assets/articles.js,
   ~856 KB) is NOT loaded on the homepage any more. The latest-4 cards are
   baked into the HTML above (daily article runs rotate those baked cards),
   so the homepage needs no article data at all. The full file is lazy-loaded
   only when a visitor opens the in-page blog archive (#blog) or an article
   (#article/<slug>) view. */
var sortedArticles = [];
var articlesLoaded = false;
var articlesLoading = false;
var articlesWaiters = [];
function ensureArticles(cb){
  if (articlesLoaded){ if (cb) cb(); return; }
  if (cb) articlesWaiters.push(cb);
  if (articlesLoading) return;
  articlesLoading = true;
  var s = document.createElement("script");
  s.src = "assets/articles.js";
  s.onload = function(){
    sortedArticles = (typeof ARTICLES !== "undefined" ? ARTICLES : []).filter(function(a){ return a && a.slug !== WELCOME_SLUG; });
    sortedArticles.sort(function(x, y){
      return (Date.parse(y.date) || 0) - (Date.parse(x.date) || 0);
    });
    cats = ["All"];
    sortedArticles.forEach(function(a){ if (cats.indexOf(a.category) === -1) cats.push(a.category); });
    articlesLoaded = true; articlesLoading = false;
    renderBlogChips(); renderBlogGrid();
    var waiters = articlesWaiters; articlesWaiters = [];
    waiters.forEach(function(fn){ fn(); });
  };
  s.onerror = function(){ articlesLoading = false; articlesWaiters = []; };
  document.head.appendChild(s);
}

var homeView = document.getElementById("homeView");
var blogView = document.getElementById("blogView");
var articleView = document.getElementById("articleView");
var serviceView = document.getElementById("serviceView");
var currentSlug = null;
var currentView = "home";
var articleReturn = "home";

/* Consultation calendar: always renders the visitor's current month —
   correct starting weekday, correct day count, previous-month filler
   days (.off) and today highlighted (.sel). Nothing is hardcoded. */
(function renderCalendar(){
  var monthEl = document.getElementById("calMonth");
  var grid = document.getElementById("calGrid");
  if (!monthEl || !grid) return;
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var now = new Date();
  var year = now.getFullYear(), month = now.getMonth(), today = now.getDate();
  monthEl.textContent = MONTHS[month] + " " + year;
  var firstDow = new Date(year, month, 1).getDay();
  var daysInMonth = new Date(year, month + 1, 0).getDate();
  var daysInPrev = new Date(year, month, 0).getDate();
  var html = "", i = 0, d;
  for (d = daysInPrev - firstDow + 1; d <= daysInPrev; d++){
    html += '<span class="off" style="--i:' + (i++) + '">' + d + "</span>";
  }
  for (d = 1; d <= daysInMonth; d++){
    if (d === today) html += '<span class="sel" style="--i:' + (i++) + '">' + d + "</span>";
    else html += '<span style="--i:' + (i++) + '">' + d + "</span>";
  }
  grid.innerHTML = html;
})();

function makeArtCard(a, returnTo){
  var card = document.createElement("a");
  card.className = "art-card"; card.href = "/articles/" + a.slug + "/";
  card.setAttribute("aria-label", "Read article: " + a.title);
  if (a.img){
    var ph = document.createElement("img");
    ph.className = "art-photo"; ph.src = a.img; ph.alt = a.imgAlt || "";
    ph.width = a.imgW || 1312; ph.height = a.imgH || 1199; ph.loading = "lazy";
    card.appendChild(ph);
  }
  var meta = document.createElement("div"); meta.className = "meta";
  var c1 = document.createElement("span"); c1.className = "cat"; c1.textContent = a.category;
  var c2 = document.createElement("span"); c2.className = "date"; c2.textContent = a.date + " · " + a.read + " min read";
  meta.appendChild(c1); meta.appendChild(c2);
  var h = document.createElement("h3"); h.textContent = a.title;
  var p = document.createElement("p"); p.textContent = a.excerpt;
  var r = document.createElement("span"); r.className = "readmore"; r.textContent = "Read the guide →";
  card.appendChild(meta); card.appendChild(h); card.appendChild(p); card.appendChild(r);
  return card;
}

/* Homepage Insights: latest 4 only — the homepage never grows, however
   many articles are published. */
var homeGrid = document.getElementById("artGrid");
function renderHomeGrid(){
  /* Before the lazy load, keep the baked latest-4 cards and baked total. */
  if (!articlesLoaded) return;
  homeGrid.innerHTML = "";
  sortedArticles.slice(0, 4).forEach(function(a){ homeGrid.appendChild(makeArtCard(a, "home")); });
  var total = document.getElementById("homeArtTotal");
  if (total) total.textContent = sortedArticles.length;
}

/* Blog page: the full archive, with search, topic filter and Load more. */
var activeCat = "All";
var cats = ["All"];
sortedArticles.forEach(function(a){ if (cats.indexOf(a.category) === -1) cats.push(a.category); });
var BLOG_PAGE = 6;
var blogShown = BLOG_PAGE;
var blogGrid = document.getElementById("blogGrid");
var blogChipsBox = document.getElementById("blogChips");
var blogSearch = document.getElementById("blogSearch");
var blogCount = document.getElementById("blogCount");
var blogLoadMoreRow = document.getElementById("blogLoadMoreRow");

function blogFiltered(){
  var q = (blogSearch.value || "").toLowerCase().trim();
  return sortedArticles.filter(function(a){
    var okCat = activeCat === "All" || a.category === activeCat;
    var okQ = !q || (a.title + " " + a.description + " " + a.keyword + " " + a.category).toLowerCase().indexOf(q) !== -1;
    return okCat && okQ;
  });
}
function renderBlogChips(){
  blogChipsBox.innerHTML = "";
  cats.forEach(function(c){
    var b = document.createElement("button");
    b.type = "button"; b.className = "fchip"; b.textContent = c;
    b.setAttribute("aria-pressed", c === activeCat ? "true" : "false");
    b.addEventListener("click", function(){ activeCat = c; blogShown = BLOG_PAGE; renderBlogChips(); renderBlogGrid(); });
    blogChipsBox.appendChild(b);
  });
}
function renderBlogGrid(){
  var list = blogFiltered();
  blogGrid.innerHTML = "";
  if (!list.length){
    var d = document.createElement("div"); d.className = "art-empty";
    d.textContent = "No articles match that search yet — try another word, or ask us on WhatsApp and we may write it next.";
    blogGrid.appendChild(d);
  } else {
    list.slice(0, blogShown).forEach(function(a){ blogGrid.appendChild(makeArtCard(a, "blog")); });
  }
  var shown = Math.min(blogShown, list.length);
  blogCount.innerHTML = "";
  var bc = document.createElement("b"); bc.textContent = shown;
  blogCount.appendChild(document.createTextNode("Showing "));
  blogCount.appendChild(bc);
  blogCount.appendChild(document.createTextNode(" of "));
  var bt = document.createElement("b"); bt.textContent = list.length;
  blogCount.appendChild(bt);
  blogCount.appendChild(document.createTextNode(list.length === sortedArticles.length ? " articles · newest first" : " matching articles · newest first"));
  blogLoadMoreRow.hidden = blogShown >= list.length;
}
blogSearch.addEventListener("input", function(){ blogShown = BLOG_PAGE; if (articlesLoaded) renderBlogGrid(); else ensureArticles(null); });
document.getElementById("blogLoadMore").addEventListener("click", function(){
  blogShown += BLOG_PAGE; renderBlogGrid();
});

function setMeta(title, desc){
  document.title = title;
  var m = document.querySelector('meta[name="description"]');
  if (m) m.setAttribute("content", desc);
}
var BLOG_TITLE = "Blog — All Articles | Rank Vai Creation";
var BLOG_DESC = "Every article from Rank Vai Creation: AI automation, n8n workflows, SEO and WordPress — searchable, filterable by topic, newest first.";

/* Dedicated service pages: one page per service, each with its own SEO
   title, meta description and full content, so searches like
   "WhatsApp chatbot" or "SEO service in Kushtia" land on a page that is
   actually about that service — not on a homepage that lists everything. */
var SERVICES = [
  {
    slug: "n8n-workflow-automation",
    name: "n8n Workflow Automation",
    cat: "Automation",
    area: "Built in your accounts · Works worldwide",
    seoTitle: "n8n Workflow Automation Services | Rank Vai Creation",
    desc: "Custom n8n workflow automation from Rank Vai Creation: lead follow-up, invoice chasing, reminders and automatic reports that connect the apps you already use — built in your accounts, tested live with real data and handed over documented.",
    waText: "Hello Rank Vai Creation, I want to talk about n8n workflow automation for my business.",
    includes: [
      "Lead follow-up that never lets a new enquiry sit unanswered",
      "Invoice chasing and payment reminders that send themselves",
      "Client reminders on WhatsApp and email",
      "Automatic reports delivered to Google Sheets and Gmail",
      "Data moved between your CRM, forms, spreadsheets and inbox",
      "Built in your accounts, tested with real data, documented at handover"
    ],
    body: "<h2>The work that eats your week</h2><p>Every business has the same hidden workload: copying enquiries from one app into another, chasing invoices that should have been paid last week, reminding clients about appointments, and building the same report by hand every Monday. None of it needs a person. An n8n workflow does it the same way every time — at midnight, on weekends and on holidays — and it never forgets.</p><h2>How we build it</h2><p>We start from the task you repeat most, map it node by node, and build the workflow inside your own accounts wherever possible — so the system is yours, not rented from us. n8n connects the tools you already have: Gmail, Google Sheets, WhatsApp, Facebook, your CRM or booking system. If a tool has an API or webhook, we can usually connect it; if not, our Python specialist can often bridge the gap. Every workflow is tested live with real data before handover, and documented so you can see exactly what it does.</p><h2>Proof: the workflow that audits our own site</h2><p>Our own SEO is watched by a 16-node n8n workflow we built ourselves. Every Monday at 9:00 AM it pulls keyword positions from Search Console, checks speed with PageSpeed, crawls the sitemap for broken links, and has an AI agent write the report. On its first full run it checked 8 URLs and found 0 broken links, at an average keyword position of 4.31. The same kind of system can watch your leads, your invoices or your inbox.</p>",
    faq: [
      { q: "How much does a workflow cost?", a: "It depends on how many apps are connected and how much custom logic is involved — a single lead follow-up workflow costs far less than a full multi-step system. Projects start from $300. We quote a fixed scope after a short chat, before any work starts, and the quote explains what drives the price, line by line." },
      { q: "Do I need to change the tools I already use?", a: "Almost never. n8n connects the apps you already have — Gmail, Google Sheets, WhatsApp, Facebook, your CRM or booking system. If a tool has an API or webhook, we can usually connect it; if not, our Python specialist can often bridge the gap." },
      { q: "Who owns the workflow once it is built?", a: "You do. Wherever possible we build in your accounts, test with your real data, and hand over documentation — the system keeps running for you, not for us." }
    ]
  },
  {
    slug: "ai-chatbots-agents",
    name: "AI Chatbots & AI Agents",
    cat: "AI Chatbots",
    area: "Website · WhatsApp · Messenger",
    seoTitle: "AI Chatbot Services — Website, WhatsApp & Messenger Chatbots | Rank Vai Creation",
    desc: "AI chatbots and AI agents for your website, WhatsApp and Messenger that answer from your real business information, take bookings and orders, and hand over to a human when it matters. Built by Rank Vai Creation in Kushtia, for clients worldwide.",
    waText: "Hello Rank Vai Creation, I want to talk about an AI chatbot for my business.",
    includes: [
      "Website chat that answers visitors while they are still deciding",
      "WhatsApp chatbot for enquiries, bookings and orders",
      "Messenger bot connected to your Facebook Page",
      "AI email agent that drafts and handles routine replies",
      "Bookings and orders taken inside the chat",
      "Human handover with a summary, whenever a person is needed"
    ],
    body: "<h2>Answers in seconds — including at 2am</h2><p>Most enquiries are the same questions asked again and again: your hours, your prices, delivery, order status, how to book. A chatbot answers them instantly, in the channel the customer already chose, while the question is still warm. The customer does not wait until morning — and does not go to the competitor who replied first.</p><h2>Trained on your business, not the open internet</h2><p>Your bot answers from your real business information: your services, your prices, your policies, your delivery areas. It takes bookings and orders inside the chat, and it is set up to say so — and hand over — when a question goes beyond what it knows.</p><h2>A bot that knows when to step aside</h2><p>A chatbot does not replace your team; it replaces the repeat questions. Complaints and complex requests go to a human, with a summary of the conversation so far, so your team spends its time on the conversations that actually need a person.</p>",
    faq: [
      { q: "Will a chatbot replace my team?", a: "No — it replaces the repeat questions. The bot answers hours, prices, delivery and order status instantly, and hands complaints or complex requests to a human with a summary, so your team spends its time on conversations that actually need a person." },
      { q: "What if the bot does not know an answer?", a: "Then it says so and hands the conversation to a human instead of guessing. The bot only answers from the business information we set it up with — your services, prices and policies." },
      { q: "Which channel should I start with?", a: "Start where your customers already message you. For most small businesses that is WhatsApp or the website; we can add Messenger and an email agent on the same setup later." }
    ]
  },
  {
    slug: "facebook-whatsapp-automation",
    name: "Facebook & WhatsApp Automation",
    cat: "WhatsApp Chatbot",
    area: "For businesses whose customers live on WhatsApp",
    seoTitle: "WhatsApp Chatbot & Facebook Automation Services | Rank Vai Creation",
    desc: "WhatsApp chatbot and Facebook automation for small businesses: instant auto-replies, comment handling and lead capture on the channels your customers already use — so no enquiry sits unanswered while your team is busy or asleep.",
    waText: "Hello Rank Vai Creation, I want a WhatsApp chatbot / Facebook automation for my business.",
    includes: [
      "WhatsApp chatbot that answers enquiries and takes orders",
      "Instant auto-replies on Messenger, day and night",
      "Facebook Page comment handling, so questions get answered",
      "Lead capture into a Google Sheet or your CRM — nothing lost in a chat thread",
      "Order updates sent to customers automatically",
      "Review requests sent after delivery, while the experience is fresh"
    ],
    body: "<h2>Your customers are already on WhatsApp</h2><p>For most small businesses, the sale does not start on a website form. It starts with a short WhatsApp message — “Is this still available?”, “What is the price?”, “Can you deliver tomorrow?” If that message waits three hours for a reply, the customer has usually bought somewhere else. A WhatsApp chatbot answers in seconds, takes the details, and starts the order — at 9pm exactly as well as at 9am.</p><h2>What gets automated</h2><p>The repeat work on your busiest channels: first replies on WhatsApp and Messenger, answers to the questions under your Facebook posts, order updates, and review requests after a delivery. Every enquiry is captured into a sheet or your CRM as it arrives, so a lead never depends on someone scrolling back through a chat thread.</p><h2>Fast replies that still sound like you</h2><p>The automation answers from your real business information — your prices, your hours, your delivery areas — in the tone your business uses. And when a conversation needs a person, it hands over to one, with the story so far attached.</p>",
    faq: [
      { q: "Do I need a WhatsApp Business account?", a: "A WhatsApp Business number is the right base for a chatbot, and we will tell you honestly what your current setup can and cannot do before anything is built. The automation connects to the channels you already use." },
      { q: "What happens outside working hours?", a: "That is exactly when it earns its keep. The chatbot answers instantly while your team is busy or asleep, takes the customer's details, and your team picks up a captured lead in the morning instead of a missed one." },
      { q: "Will it sound robotic to my customers?", a: "It answers from your real information in your business's tone, and it hands over to a human when a conversation needs one. Customers get a fast, correct answer first — which is what most of them wanted." }
    ]
  },
  {
    slug: "seo-services",
    name: "SEO Services",
    cat: "SEO",
    area: "Kushtia, Bangladesh · Clients worldwide",
    seoTitle: "SEO Service in Kushtia, Bangladesh | Rank Vai Creation",
    desc: "SEO services in Kushtia and for clients worldwide: technical SEO, keyword-led content, local SEO and Google Business Profile — built on 10+ years of hands-on SEO work and checked every week by an automated audit workflow.",
    waText: "Hello Rank Vai Creation, I want to talk about SEO services for my website.",
    includes: [
      "Technical SEO audit — problems found and listed in plain language",
      "Keyword research and a content strategy built around it",
      "Local SEO for Kushtia and Bangladesh searches",
      "Google Business Profile setup and optimisation",
      "On-page SEO for the pages that matter most",
      "Weekly automated audit reports, so problems are caught early"
    ],
    body: "<h2>SEO built on 10+ years of doing it</h2><p>Rank Vai Creation grew out of more than a decade of hands-on SEO work, and that background shapes everything we build. Our SEO service starts with a technical audit of your site — speed, broken links, page structure, how Google sees each page — then keyword research, then content and on-page work aimed at the searches your customers actually make.</p><h2>কুষ্টিয়ার ব্যবসার জন্য লোকাল SEO</h2><p>আপনার দোকান বা সার্ভিস যদি কুষ্টিয়া, মিরপুর বা আশেপাশের এলাকার জন্য হয়, তাহলে লোকাল SEO-ই সবচেয়ে জরুরি। কেউ যখন Google-এ কাছের সার্ভিস খোঁজে, তখন আপনার ব্যবসা যেন সবার আগে দেখায় — এজন্য দরকার ঠিকমতো সাজানো Google Business Profile, সঠিক ঠিকানা ও ফোন নম্বর, আর এমন পেজ যা স্থানীয় খোঁজের সঙ্গে মেলে। আমরা এই কাজগুলো ধাপে ধাপে করে দিই, যাতে কাছের ক্রেতা প্রথমে আপনাকেই পায়।</p><h2>Our own site is the proof</h2><p>We hold our own website to the standard we sell: it is built to pass technical SEO checks, carries 345 live backlinks, and is audited every week by a 16-node workflow we built — the run that checked 8 URLs found 0 broken links at an average keyword position of 4.31. The same weekly audit system can watch your site, so a broken page or a slipping keyword is caught in days, not months.</p>",
    faq: [
      { q: "How long does SEO take to show results?", a: "Honestly: SEO is measured in months, not days, and anyone who promises you the first position next week is guessing. What we can promise is the work itself done properly — technical problems fixed, the right keywords targeted, content built around them — and weekly automated audits so you can see the movement yourself." },
      { q: "Do you only work with businesses in Kushtia?", a: "No. We are based in Mirpur, Kushtia and work remotely with clients across Bangladesh and worldwide — including the USA, UK, Canada and Australia. Local SEO for Kushtia businesses is one part of the service; the technical and content work is the same wherever you are." },
      { q: "What do you need from me to start?", a: "Access to your website and Google accounts (Search Console and your Business Profile if you have one), and a short conversation about your business and your customers. We start with the free audit if you want to see the problems first." }
    ]
  },
  {
    slug: "web-development",
    name: "Web Development — WordPress & Custom",
    cat: "Web Development",
    area: "WordPress · WooCommerce · Custom builds",
    seoTitle: "WordPress & Custom Website Development Services | Rank Vai Creation",
    desc: "Website development from Rank Vai Creation: WordPress and WooCommerce when you need to move fast and edit the site yourself, or fully custom websites in JavaScript, Laravel, PHP and Python — fast loading, clear on phones, built to turn visitors into enquiries.",
    waText: "Hello Rank Vai Creation, I want to talk about building a website.",
    includes: [
      "WordPress and WooCommerce websites you can edit yourself",
      "Fully custom websites in JavaScript, Laravel, PHP and Python",
      "Landing pages built to turn visitors into enquiries",
      "Speed and mobile optimisation — most of your visitors are on phones",
      "Business, service and hospital websites with clear structure",
      "Handover so you are not dependent on us for every small change"
    ],
    body: "<h2>WordPress or custom? An honest answer</h2><p>WordPress and WooCommerce are the right choice when you need to move fast, sell online, and edit pages yourself without calling a developer. A fully custom website — built with JavaScript, Laravel, PHP or Python — is the right choice when your project needs more than WordPress can do: unusual features, heavy integrations, or software-like behaviour. We build both, so the recommendation you get is based on your project, not on the only tool we happen to sell.</p><h2>Proof: websites for two hospitals</h2><p>We designed and built the public websites for <b>Salauddin Hospital</b> and <b>Lionabadal Hospital</b> — clear pages for departments, doctors and patient information, made to load fast and read easily on a phone. You can visit both from the homepage of this site and judge the work yourself.</p><h2>Built to turn visitors into enquiries</h2><p>Either way, the standard is the same: fast loading, clear on phones, and structured so a visitor can find your services, your proof and your contact button without hunting. A website that only looks good in a screenshot is not finished.</p>",
    faq: [
      { q: "WordPress or a custom website — which do I need?", a: "If you need to move fast, sell online and edit the site yourself, WordPress and WooCommerce usually win. If your project needs features WordPress cannot do well, a custom build in JavaScript, Laravel, PHP or Python is the honest answer. We will tell you which one fits — and why — before quoting." },
      { q: "Can I edit the website myself afterwards?", a: "Yes — that is one of the main reasons clients choose WordPress. We hand the site over so you can change text, pages and products yourself; for custom builds we agree at the start what you will manage and what stays with us." },
      { q: "How long does a website take?", a: "It depends on the size of the site and how much content is ready. The timeline is part of the fixed proposal you receive before any work starts — scope, pages and delivery date agreed in writing first." }
    ]
  },
  {
    slug: "software-development",
    name: "Software Development",
    cat: "Software",
    area: "Web apps · Dashboards · Internal tools",
    seoTitle: "Custom Software Development Services | Rank Vai Creation",
    desc: "Custom software built around how your business actually runs: web apps and dashboards in JavaScript, Laravel, PHP and Python that hold the information your team uses every day — planned with you first, then built and tested.",
    waText: "Hello Rank Vai Creation, I want to talk about custom software for my business.",
    includes: [
      "Web apps built around your actual process, not a generic template",
      "Dashboards for the numbers and records your team checks daily",
      "Internal tools that replace the spreadsheet passed around by hand",
      "API integrations and custom Python steps where standard tools stop",
      "Planned with you first — fixed scope and quote before building starts"
    ],
    body: "<h2>When a spreadsheet stops being enough</h2><p>Most businesses reach the same point: the real work lives in a spreadsheet that three people edit, a notebook, and somebody's memory. Custom software is what replaces that — a web app or dashboard that holds the information your team uses every day, in one place, built around how your business actually runs instead of how a generic tool thinks it should.</p><h2>How a software project runs</h2><p>The same way as everything else we ship. First a conversation about the process the software has to hold. Then a clear proposal: what will be built, what it connects to, and the timeline — a fixed scope and quote, agreed before any work starts. Then we build and test it like a system your team will depend on, with updates as we go, until it runs clean and is handed over to you.</p><h2>Built by the team behind the automations</h2><p>Our Python specialist writes the custom code inside our automation workflows — APIs, data cleaning, the steps no standard node can do. The software service is that same capability, aimed at a bigger target: the tool your whole team opens every morning.</p>",
    faq: [
      { q: "How is this different from a website?", a: "A website presents your business to visitors. Software runs part of your business for your team — records, dashboards, internal tools. If your team will log in and work inside it every day, it is software, and it is planned and priced differently from a website." },
      { q: "What do you build with?", a: "JavaScript, Laravel, PHP and Python — chosen per project, based on what the software has to do and what it has to connect to. The stack is part of the proposal, with the reasoning in plain language." },
      { q: "Where do we start?", a: "With the process, not the technology. Tell us the task or the records your team struggles with, and we will tell you honestly whether custom software is the answer — or whether a workflow or an existing tool would do the job for less." }
    ]
  },
  {
    slug: "ai-automation-training",
    name: "AI Automation Training",
    cat: "Training",
    area: "Live classes in Bangla · 6 days a week",
    seoTitle: "AI Automation Training — Live Classes in Bangla | Rank Vai Creation",
    desc: "Live AI automation classes in Bangla with Sohel Ahmed, six days a week: learn n8n and AI agents by building real workflows, explained node by node — the same systems Rank Vai Creation builds for clients.",
    waText: "Hello Rank Vai Creation, I want to know about the live AI automation classes.",
    includes: [
      "Live batches taught in Bangla by Sohel himself",
      "n8n from zero — no previous automation experience assumed",
      "Building AI agents and chatbots, step by step",
      "Real workflows explained node by node, not just shown finished",
      "Class notes from every session"
    ],
    body: "<h2>Learn it the way we build it</h2><p>These are not recorded lectures. Sohel teaches live AI automation classes six days a week, in Bangla, walking students through real workflows node by node — the same systems we build for clients. You see how each node is chosen, connected and tested, and where things usually break, because that is where the learning is.</p><h2>Who teaches</h2><p>Your teacher is the founder of this agency: Sohel Ahmed, AI Automation Specialist, who designs and builds the client systems himself during the day and teaches them in class. Teaching is not a side project here — it is why our client handovers are documented the way they are, and why the classes stay practical: every topic has to survive contact with a real business.</p><h2>What you will be able to do</h2><p>Start n8n from zero, connect the apps a business actually uses, build AI agents that answer, follow up and report — and understand your own workflows well enough to change them without help. Message us on WhatsApp for the current batch schedule and how to join.</p>",
    faq: [
      { q: "What language are the classes in?", a: "Bangla. Sohel teaches live in Bangla, six days a week, so nothing is lost between the concept and the explanation." },
      { q: "I am a complete beginner. Can I join?", a: "Yes — the training starts n8n from zero and builds up to AI agents step by step. What you need is a real interest in automation; the workflows are explained node by node as they are built." },
      { q: "When is the next batch, and how do I join?", a: "Batches run on a rolling schedule. Send us a WhatsApp message and we will tell you the current batch timing and how admission works." }
    ]
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    cat: "Marketing",
    area: "Ads · Video · Graphics · Content",
    seoTitle: "Digital Marketing Services — Google Ads, Facebook Ads & Creative | Rank Vai Creation",
    desc: "Digital marketing handled in one place: Google and Facebook ad campaigns plus the creative behind them — video editing, graphics design and content writing — from the same team that builds your website and automations.",
    waText: "Hello Rank Vai Creation, I want to talk about digital marketing for my business.",
    includes: [
      "Google Ads campaigns aimed at people searching to buy",
      "Facebook Ads campaigns aimed at the right audience",
      "Video editing for ads, posts and product videos",
      "Graphics design for campaigns and social posts",
      "Content writing for pages, posts and ads",
      "New leads connected straight into your follow-up automation"
    ],
    body: "<h2>Ads, creative and follow-up — one team</h2><p>Most businesses split their marketing across three strangers: one person runs the ads, another makes the graphics, a third writes the posts — and nobody owns the result. Our digital marketing service keeps it in one place: advertising campaigns on Google and Facebook, and the creative work behind them — video editing, graphics design and content writing — all from the same team that builds your website and your automations.</p><h2>The advantage of an automation agency doing your ads</h2><p>An ad is only the first half of a sale. The second half is what happens in the five minutes after someone clicks: the reply, the follow-up, the reminder. Because we also build n8n workflows and WhatsApp chatbots, the leads your ads produce can flow straight into automatic follow-up — answered in seconds, captured in a sheet, chased until they buy or say no. That connection is the part most ad services cannot offer.</p>",
    faq: [
      { q: "Google Ads or Facebook Ads — which should I start with?", a: "It depends on how your customers buy. Google Ads catches people already searching for what you sell; Facebook Ads puts your offer in front of the right audience before they search. In the free consultation we will tell you honestly which fits your business first." },
      { q: "Do you make the ad creative too?", a: "Yes — video editing, graphics design and content writing are part of this service, so your ads, posts and pages all come from the same team and say the same thing." },
      { q: "What budget do I need for ads?", a: "That depends on your market and your goal, and we would rather work it out with you than quote a number blind. Tell us what you sell and where, and we will suggest a starting budget that can actually be measured." }
    ]
  }
];
var SERVICES_BY_SLUG = {};
SERVICES.forEach(function(s){ SERVICES_BY_SLUG[s.slug] = s; });
var currentService = null;

function openService(slug, push){
  var s = SERVICES_BY_SLUG[slug];
  if (!s) return;
  currentService = slug;
  currentSlug = null;
  currentView = "service";
  document.getElementById("svCat").textContent = s.cat;
  document.getElementById("svArea").textContent = s.area;
  document.getElementById("svTitle").textContent = s.name;
  document.getElementById("svDesc").textContent = s.desc;
  document.getElementById("svWa").href = "https://wa.me/8801307261565?text=" + encodeURIComponent(s.waText);
  var inc = document.getElementById("svIncludes");
  inc.innerHTML = "";
  s.includes.forEach(function(item){
    var li = document.createElement("li");
    li.textContent = item;
    inc.appendChild(li);
  });
  document.getElementById("svBody").innerHTML = s.body;
  var faqBox = document.getElementById("svFaq");
  faqBox.innerHTML = "";
  s.faq.forEach(function(f){
    var d = document.createElement("details");
    d.className = "faq";
    var sum = document.createElement("summary");
    sum.textContent = f.q;
    var ans = document.createElement("div");
    ans.className = "ans";
    var p = document.createElement("p");
    p.textContent = f.a;
    ans.appendChild(p);
    d.appendChild(sum); d.appendChild(ans);
    faqBox.appendChild(d);
  });
  var rel = document.getElementById("svRelated");
  rel.innerHTML = "";
  SERVICES.forEach(function(o){
    if (o.slug === s.slug) return;
    var a = document.createElement("a");
    a.className = "svc-rel";
    a.href = "#service/" + o.slug;
    var b = document.createElement("b"); b.textContent = o.name;
    var sp = document.createElement("span"); sp.textContent = o.cat + " — see the service page";
    a.appendChild(b); a.appendChild(sp);
    a.addEventListener("click", function(e){ e.preventDefault(); openService(o.slug, true); });
    rel.appendChild(a);
  });
  homeView.style.display = "none";
  blogView.style.display = "none";
  articleView.style.display = "none";
  serviceView.style.display = "block";
  setMeta(s.seoTitle, s.desc);
  if (push && location.hash !== "#service/" + slug) history.pushState(null, "", "#service/" + slug);
  window.scrollTo(0, 0);
  document.getElementById("mainNav").classList.remove("open");
}
document.getElementById("svcBackBtn").addEventListener("click", function(){
  history.pushState(null, "", "#services");
  showHome("#services");
});
document.querySelectorAll("[data-service-link]").forEach(function(el){
  el.addEventListener("click", function(e){
    e.preventDefault();
    openService(el.getAttribute("data-service-link"), true);
  });
});

function redirectWelcomeHome(){
  try { history.replaceState(null, "", "#top"); } catch (e) {}
  showHome(null);
}

function openArticle(slug, push, returnTo){
  if (slug === WELCOME_SLUG){ redirectWelcomeHome(); return; }
  if (!articlesLoaded){ ensureArticles(function(){ openArticle(slug, push, returnTo); }); return; }
  var idx = -1;
  for (var i = 0; i < sortedArticles.length; i++) if (sortedArticles[i].slug === slug) idx = i;
  if (idx === -1) return;
  var a = sortedArticles[idx];
  if (returnTo) articleReturn = returnTo;
  currentSlug = slug;
  currentView = "article";
  document.getElementById("avCat").textContent = a.category;
  document.getElementById("avDate").textContent = a.date;
  document.getElementById("avRead").textContent = a.read + " min read";
  document.getElementById("avTitle").textContent = a.title;
  document.getElementById("avDesc").textContent = a.description;
  document.getElementById("avSeoTitle").textContent = a.seoTitle;
  document.getElementById("avMetaDesc").textContent = a.description;
  var kwRow = document.getElementById("avKwRow");
  if (a.keyword){ kwRow.style.display = ""; document.getElementById("avKeyword").textContent = a.keyword; }
  else kwRow.style.display = "none";
  /* Show the SEO details box only when at least one of its three values
     is present; keep it hidden while all three are empty. */
  var seoBox = document.getElementById("avSeoBox");
  seoBox.hidden = !((a.seoTitle && String(a.seoTitle).trim()) || (a.description && String(a.description).trim()) || (a.keyword && String(a.keyword).trim()));
  document.getElementById("avBody").innerHTML = a.html;
  var blog = document.getElementById("avBlogLink");
  blog.style.display = ""; blog.href = "#blog";
  var prev = sortedArticles[idx - 1], next = sortedArticles[idx + 1];
  var pb = document.getElementById("prevArt"), nb = document.getElementById("nextArt");
  if (prev){ pb.style.display = ""; pb.querySelector("b").textContent = prev.title; pb.onclick = function(){ openArticle(prev.slug, true); }; }
  else pb.style.display = "none";
  if (next){ nb.style.display = ""; nb.querySelector("b").textContent = next.title; nb.onclick = function(){ openArticle(next.slug, true); }; }
  else nb.style.display = "none";
  homeView.style.display = "none";
  blogView.style.display = "none";
  serviceView.style.display = "none";
  articleView.style.display = "block";
  setMeta(a.seoTitle, a.description);
  if (push && location.hash !== "#article/" + slug) history.pushState(null, "", "#article/" + slug);
  window.scrollTo(0, 0);
  document.getElementById("mainNav").classList.remove("open");
}
function showHome(anchor){
  currentSlug = null;
  currentView = "home";
  articleView.style.display = "none";
  blogView.style.display = "none";
  serviceView.style.display = "none";
  homeView.style.display = "";
  setMeta(HOME_TITLE, HOME_DESC);
  if (anchor){
    var el = document.querySelector(anchor);
    if (el) el.scrollIntoView();
  } else window.scrollTo(0, 0);
}
function showBlog(push){
  ensureArticles(null);
  currentSlug = null;
  currentView = "blog";
  articleView.style.display = "none";
  homeView.style.display = "none";
  serviceView.style.display = "none";
  blogView.style.display = "block";
  setMeta(BLOG_TITLE, BLOG_DESC);
  if (push && location.hash !== "#blog") history.pushState(null, "", "#blog");
  window.scrollTo(0, 0);
  document.getElementById("mainNav").classList.remove("open");
}
document.getElementById("backBtn").addEventListener("click", function(){
  if (articleReturn === "blog"){
    history.pushState(null, "", "#blog");
    showBlog(false);
  } else {
    history.pushState(null, "", "#articles");
    showHome("#articles");
  }
});
document.getElementById("blogBackBtn").addEventListener("click", function(){
  history.pushState(null, "", "#articles");
  showHome("#articles");
});
document.querySelectorAll("[data-blog-link]").forEach(function(el){
  el.addEventListener("click", function(e){
    e.preventDefault();
    document.getElementById("mainNav").classList.remove("open");
    showBlog(true);
  });
});
document.querySelectorAll("[data-home]").forEach(function(el){
  el.addEventListener("click", function(e){ if (currentView !== "home"){ e.preventDefault(); history.pushState(null, "", "#top"); showHome(null); } });
});
document.querySelectorAll("[data-home-link]").forEach(function(el){
  el.addEventListener("click", function(e){
    var href = el.getAttribute("href");
    document.getElementById("mainNav").classList.remove("open");
    if (currentView !== "home"){ e.preventDefault(); history.pushState(null, "", href); showHome(href); }
  });
});
window.addEventListener("popstate", function(){ route(); });
/* Any in-page link to the welcome post's address goes home, never to
   an article view. */
document.addEventListener("click", function(e){
  var a = e.target && e.target.closest ? e.target.closest('a[href*="welcome-to-rank-vai-creation"]') : null;
  if (!a) return;
  e.preventDefault();
  redirectWelcomeHome();
});
function route(){
  var h = location.hash || "";
  if (h.indexOf(WELCOME_SLUG) !== -1 || (location.pathname || "").indexOf(WELCOME_SLUG) !== -1){ redirectWelcomeHome(); return; }
  if (h.indexOf("#article/") === 0){ openArticle(h.slice(9), false); }
  else if (h.indexOf("#service/") === 0){ openService(h.slice(9), false); }
  else if (h === "#blog"){ if (currentView !== "blog") showBlog(false); }
  else if (currentView !== "home"){ showHome(h && h !== "#top" ? h : null); }
}
var menuBtn = document.getElementById("menuBtn");
var mainNav = document.getElementById("mainNav");
menuBtn.addEventListener("click", function(){
  var open = mainNav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
});
mainNav.querySelectorAll("a").forEach(function(a){ a.addEventListener("click", function(){ mainNav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }); });

function sendLead(name,contact,service,summary){try{fetch("/api/lead",{method:"POST",headers:{"Content-Type":"application/json"},keepalive:true,body:JSON.stringify({name:name||"Website visitor",contact:contact||"",service:service||"",summary:summary||"",kind:"lead",language:document.documentElement.lang||"en",pages:location.pathname})}).catch(function(){});}catch(e){}}
document.getElementById("enquiryForm").addEventListener("submit", function(e){
  e.preventDefault();
  var svc = document.getElementById("fService").value;
  var biz = document.getElementById("fBiz").value.trim();
  var contact = document.getElementById("fContact").value.trim();
  var msg = document.getElementById("fMsg").value.trim();
  var text = "Hello Rank Vai Creation, I need: " + svc + ".";
  if (biz) text += " My name/business: " + biz + ".";
  if (contact) text += " Reach me at: " + contact + ".";
  if (msg) text += " The task: " + msg;
  sendLead(biz,contact,svc,text);
  window.open("https://wa.me/8801307261565?text=" + encodeURIComponent(text), "_blank", "noopener");
});

/* Samples page pre-fill: ?service=<name> shows which sample the buyer came from. */
var auditServiceName = "";
try {
  var auditServiceParam = new URLSearchParams(window.location.search).get("service");
  if (auditServiceParam) auditServiceName = auditServiceParam.trim();
} catch (e) { auditServiceName = ""; }
if (auditServiceName) {
  var aServiceField = document.getElementById("aServiceField");
  var aServiceInput = document.getElementById("aService");
  if (aServiceField && aServiceInput) {
    aServiceInput.value = auditServiceName;
    aServiceField.style.display = "";
  }
}
document.getElementById("emailInstead").addEventListener("click", function(){
  var form = document.getElementById("enquiryForm");
  if (!form.checkValidity()){ form.reportValidity(); return; }
  var svc = document.getElementById("fService").value;
  var biz = document.getElementById("fBiz").value.trim();
  var contact = document.getElementById("fContact").value.trim();
  var msg = document.getElementById("fMsg").value.trim();
  var text = "Hello Rank Vai Creation, I need: " + svc + ".\nMy name/business: " + biz + "\nReach me at: " + contact;
  if (msg) text += "\nThe task: " + msg;
  sendLead(biz,contact,svc,text);
  window.location.href = "mailto:sohel.mirpur27@gmail.com?subject=" + encodeURIComponent("Project enquiry — Rank Vai Creation") + "&body=" + encodeURIComponent(text);
});
function auditFormValues(){
  return {
    name: document.getElementById("aName").value.trim(),
    contact: document.getElementById("aContact").value.trim(),
    type: document.getElementById("aType").value,
    link: document.getElementById("aLink").value.trim(),
    problem: document.getElementById("aProblem").value.trim()
  };
}
function auditFormMessage(v){
  var text = "Hello Rank Vai Creation, I would like a free service.\n";
  text += "Name: " + v.name + "\n";
  text += "My WhatsApp / email: " + v.contact + "\n";
  text += "I want: " + v.type;
  if (auditServiceName) text += "\nService: " + auditServiceName;
  if (v.link) text += "\nLink: " + v.link;
  if (v.problem) text += "\nWhat I need help with: " + v.problem;
  return text;
}
document.getElementById("auditForm").addEventListener("submit", function(e){
  e.preventDefault();
  var v = auditFormValues();
  sendLead(v.name,v.contact,v.type,auditFormMessage(v));
  window.open("https://wa.me/8801307261565?text=" + encodeURIComponent(auditFormMessage(v)), "_blank", "noopener");
});
document.getElementById("auditEmailBtn").addEventListener("click", function(){
  var form = document.getElementById("auditForm");
  if (!form.checkValidity()){ form.reportValidity(); return; }
  var v = auditFormValues();
  sendLead(v.name,v.contact,v.type,auditFormMessage(v));
  var subject = "Free service request: " + v.type;
  if (auditServiceName) subject += " — " + auditServiceName;
  window.location.href = "mailto:sohel.mirpur27@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(auditFormMessage(v));
});

/* Free Audit modal: every Free Audit button on the site opens this popup form.
   Card buttons carry data-audit-service, which pre-selects that service in the dropdown. */
var auditModal = document.getElementById("auditModal");
var auditModalForm = document.getElementById("auditModalForm");
var lastAuditOpener = null;
function openAuditModal(service){
  if (service){
    var sel = document.getElementById("mType");
    if (sel) sel.value = service;
  }
  auditModal.classList.add("open");
  document.body.classList.add("modal-locked");
  var first = document.getElementById("mName");
  if (first) first.focus();
}
function closeAuditModal(){
  auditModal.classList.remove("open");
  document.body.classList.remove("modal-locked");
  if (lastAuditOpener && lastAuditOpener.focus) lastAuditOpener.focus();
}
document.querySelectorAll('a[href="#audit"]').forEach(function(a){
  a.addEventListener("click", function(e){
    e.preventDefault();
    lastAuditOpener = a;
    openAuditModal(a.getAttribute("data-audit-service"));
  });
});
document.getElementById("auditModalClose").addEventListener("click", closeAuditModal);
auditModal.addEventListener("click", function(e){ if (e.target === auditModal) closeAuditModal(); });
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && auditModal.classList.contains("open")) closeAuditModal();
});
function auditModalValues(){
  return {
    name: document.getElementById("mName").value.trim(),
    contact: document.getElementById("mContact").value.trim(),
    type: document.getElementById("mType").value,
    link: document.getElementById("mLink").value.trim(),
    problem: document.getElementById("mProblem").value.trim()
  };
}
function auditModalMessage(v){
  var text = "Hello Rank Vai Creation, I would like a free service.\n";
  text += "Name: " + v.name + "\n";
  text += "My WhatsApp / email: " + v.contact + "\n";
  text += "I want: " + v.type;
  if (v.link) text += "\nLink: " + v.link;
  if (v.problem) text += "\nWhat I need help with: " + v.problem;
  return text;
}
auditModalForm.addEventListener("submit", function(e){
  e.preventDefault();
  var v = auditModalValues();
  sendLead(v.name,v.contact,v.type,auditModalMessage(v));
  var subject = "Free service request: " + v.type;
  window.location.href = "mailto:sohel.mirpur27@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(auditModalMessage(v));
});
document.getElementById("auditModalWa").addEventListener("click", function(e){
  e.preventDefault();
  if (!auditModalForm.checkValidity()){ auditModalForm.reportValidity(); return; }
  var v = auditModalValues();
  sendLead(v.name,v.contact,v.type,auditModalMessage(v));
  window.open("https://wa.me/8801307261565?text=" + encodeURIComponent(auditModalMessage(v)), "_blank", "noopener");
});

/* Client reviews. The approved reviews come from the live review feed
   (a Google Apps Script web app backed by a Google Sheet). A review a
   client sends in is checked by Sohel first; only the ones he approves
   are returned by the feed and rendered here. The front page always
   shows at most four reviews, and the total count always shows the
   full number of approved reviews.
   Snapshot baked into the page (10 Dec 2026): the four approved reviews
   below are also written directly in the HTML above and in the JSON-LD
   in the <head>, so search engines, AI assistants and link previews —
   anything that reads the page without running JavaScript — see the
   real reviews and the real total (4), never "0". When the page loads,
   the live feed is fetched and this snapshot is replaced with the
   feed's current data, so a newly approved review updates the section
   automatically on the next visit. If the feed cannot be loaded, the
   baked snapshot stays on screen instead of an empty state. */
var REVIEW_API_URL = "https://script.google.com/macros/s/AKfycby3m7SvYNPWIY3SfpZMUAuVOBY8j50OGVbOhF2-JrS8EyEzsUITYUL1nmn94LG8YhBD2w/exec";
var CLIENT_REVIEWS = [
  { name: "MD Khalil", service: "Software Development", rating: 5, body: "veri good" },
  { name: "Mahabub Rahman", service: "Digital Marketing", rating: 5, body: "Good service provider" },
  { name: "Jn thin", service: "SEO Services", rating: 5, body: "Good service" },
  { name: "Helal Uddin", service: "AI Chatbots & AI Agents", rating: 5, body: "He is a very good service proviter" }
];
var CLIENT_REVIEW_TOTAL = 4;
var reviewGrid = document.getElementById("reviewGrid");
var reviewTotal = document.getElementById("reviewTotal");
var reviewAvg = document.getElementById("reviewAvg");
var reviewAvgStars = document.getElementById("reviewAvgStars");
function reviewStarString(n){
  var s = "";
  for (var i = 1; i <= 5; i++) s += i <= n ? "★" : "☆";
  return s;
}
function renderReviews(){
  reviewTotal.textContent = CLIENT_REVIEW_TOTAL;
  /* Average rating, recomputed from the full approved list every time
     the reviews render — so the summary line stays correct when the
     live feed brings in a newly approved review. */
  if (reviewAvg && CLIENT_REVIEWS.length){
    var ratingSum = 0;
    CLIENT_REVIEWS.forEach(function(r){ ratingSum += r.rating; });
    var avg = ratingSum / CLIENT_REVIEWS.length;
    reviewAvg.textContent = avg.toFixed(1);
    if (reviewAvgStars) reviewAvgStars.textContent = reviewStarString(Math.round(avg));
  }
  /* Never show a "Total reviews: 0" line — while the count is zero the
     line is hidden entirely; it appears only when there are reviews. */
  var revTotalLine = reviewTotal.closest ? reviewTotal.closest(".rev-total") : reviewTotal.parentElement;
  if (revTotalLine) revTotalLine.style.display = CLIENT_REVIEW_TOTAL > 0 ? "" : "none";
  reviewGrid.innerHTML = "";
  if (!CLIENT_REVIEWS.length){
    var empty = document.createElement("div");
    empty.className = "rev-empty";
    var es = document.createElement("div");
    es.className = "rev-empty-stars";
    es.setAttribute("aria-hidden", "true");
    es.textContent = "☆☆☆☆☆";
    var eh = document.createElement("h3");
    eh.textContent = "Be the first to share your experience";
    var ep = document.createElement("p");
    ep.textContent = "No reviews have been published here yet. If we have worked together, use the form to tell other business owners how it went — your words help them decide.";
    empty.appendChild(es); empty.appendChild(eh); empty.appendChild(ep);
    reviewGrid.appendChild(empty);
    return;
  }
  CLIENT_REVIEWS.slice(0, 4).forEach(function(r){
    var card = document.createElement("article");
    card.className = "rev-card";
    var stars = document.createElement("div");
    stars.className = "stars";
    stars.setAttribute("aria-label", "Rated " + r.rating + " out of 5 stars");
    stars.textContent = reviewStarString(r.rating);
    var text = document.createElement("p");
    text.textContent = r.body || r.text || "";
    var who = document.createElement("div");
    who.className = "who";
    var b = document.createElement("b");
    b.textContent = r.name;
    var svc = document.createElement("span");
    svc.textContent = r.service;
    who.appendChild(b); who.appendChild(svc);
    card.appendChild(stars); card.appendChild(text); card.appendChild(who);
    reviewGrid.appendChild(card);
  });
}
renderReviews();

/* Load the approved reviews from the live feed. Try a plain JSON fetch
   first; if that fails (for example a CORS block), retry with JSONP. */
function applyReviewFeed(data){
  var list = null;
  var total = null;
  if (Array.isArray(data)){
    list = data;
  } else if (data && Array.isArray(data.reviews)){
    list = data.reviews;
    if (typeof data.total === "number") total = data.total;
  } else if (data && Array.isArray(data.data)){
    list = data.data;
    if (typeof data.total === "number") total = data.total;
  }
  if (!list) return false;
  CLIENT_REVIEWS = list.filter(function(r){
    return r && (r.body || r.text);
  }).map(function(r){
    var rating = parseInt(r.rating, 10);
    if (!(rating >= 1 && rating <= 5)) rating = 5;
    return { name: String(r.name || "Client"), service: String(r.service || ""), rating: rating, body: String(r.body || r.text || "") };
  });
  CLIENT_REVIEW_TOTAL = (typeof total === "number" && total >= CLIENT_REVIEWS.length) ? total : CLIENT_REVIEWS.length;
  renderReviews();
  return true;
}
function loadReviewsJsonp(){
  var cbName = "rankVaiReviewFeed_" + Date.now();
  var script = document.createElement("script");
  var timer = setTimeout(function(){ cleanup(); }, 12000);
  function cleanup(){
    clearTimeout(timer);
    try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
    if (script.parentNode) script.parentNode.removeChild(script);
  }
  window[cbName] = function(data){ cleanup(); applyReviewFeed(data); };
  script.onerror = function(){ cleanup(); };
  script.src = REVIEW_API_URL + "?callback=" + cbName;
  document.head.appendChild(script);
}
function loadReviews(){
  fetch(REVIEW_API_URL)
    .then(function(res){
      if (!res.ok) throw new Error("Feed request failed");
      return res.json();
    })
    .then(function(data){
      if (!applyReviewFeed(data)) loadReviewsJsonp();
    })
    .catch(function(){ loadReviewsJsonp(); });
}
loadReviews();

/* Review form: submitting sends the review to the review backend, where
   it waits for Sohel's approval. Nothing appears on the site until he
   approves it. */
var reviewForm = document.getElementById("reviewForm");
var ratingWords = { "1": "Poor", "2": "Fair", "3": "Good", "4": "Very good", "5": "Excellent" };
reviewForm.querySelectorAll('input[name="rRating"]').forEach(function(r){
  r.addEventListener("change", function(){
    document.getElementById("ratingHint").textContent = ratingWords[r.value] + " — " + r.value + " out of 5 stars";
  });
});
reviewForm.addEventListener("submit", function(e){
  e.preventDefault();
  if (!reviewForm.checkValidity()){ reviewForm.reportValidity(); return; }
  var name = document.getElementById("rName").value.trim();
  var service = document.getElementById("rService").value;
  var ratingEl = reviewForm.querySelector('input[name="rRating"]:checked');
  var rating = ratingEl ? parseInt(ratingEl.value, 10) : 0;
  var text = document.getElementById("rText").value.trim();
  var status = document.getElementById("reviewStatus");
  var submitBtn = document.getElementById("reviewSubmitBtn");
  function showStatus(msg){ status.textContent = msg; status.hidden = false; }
  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";
  showStatus("Sending your review…");
  fetch(REVIEW_API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ name: name, service: service, rating: rating, body: text })
  })
    .then(function(res){
      if (!res.ok) throw new Error("Review submission failed");
      return res.json().catch(function(){ return {}; });
    })
    .then(function(){
      reviewForm.reset();
      document.getElementById("ratingHint").textContent = "Tap a star to rate.";
      showStatus("Thank you! Your review has been received and is waiting for approval. Once it is approved, it will appear on this page.");
    })
    .catch(function(){
      showStatus("Sorry — your review could not be sent just now. Please try again, or email it to us at sohel.mirpur27@gmail.com instead.");
    })
    .then(function(){
      submitBtn.disabled = false;
      submitBtn.textContent = "Send your review";
    });
});

renderHomeGrid();
if (articlesLoaded){ renderBlogChips(); renderBlogGrid(); }
route();

