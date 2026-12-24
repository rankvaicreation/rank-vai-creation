/* Rank Vai Creation — Instant Problem Solver (Bangladesh page, 24 Dec 2026).
   Visitor picks business type + writes problem -> instant rule-based
   tailored solution on screen (no price, no delivery date, no invented
   numbers) + lead copy to Sohel Ahmed via /api/lead. Name/WhatsApp are
   optional; without them the lead is still sent, marked not given. */
(function () {
  "use strict";

  var WA = "https://wa.me/8801307261565";

  var BIZ = {
    ecommerce: { label: "Online Shop / E-commerce", demo: "/bangladesh/ecommerce/", demoLabel: "E-commerce ব্যবসার page দেখুন" },
    clinic: { label: "Hospital / Clinic", demo: "/bangladesh/hospital-clinic/", demoLabel: "Hospital / Clinic ব্যবসার page দেখুন" },
    restaurant: { label: "Restaurant / খাবারের ব্যবসা", demo: "/bangladesh/restaurant/", demoLabel: "Restaurant ব্যবসার page দেখুন" },
    realestate: { label: "Real Estate", demo: "/bangladesh/real-estate/", demoLabel: "Real Estate ব্যবসার page দেখুন" },
    education: { label: "Education / শিক্ষা প্রতিষ্ঠান", demo: "/bangladesh/education/", demoLabel: "Education ব্যবসার page দেখুন" },
    other: { label: "অন্যান্য ব্যবসা", demo: "/samples/", demoLabel: "Sample demo গুলো দেখুন" }
  };

  var SOLUTIONS = [
    {
      key: "appointment",
      strong: /appointment|serial|booking|schedule|patient|doctor|chamber|সিরিয়াল|অ্যাপয়েন্টমেন্ট|বুকিং|রোগী|ডাক্তার|চেম্বার|ভর্তি|admission|এপয়েন্টমেন্ট|এপয়নমেন্ট|apointment|appointmant|সিরিয়াল নেওয়া|reserve|reservation|রিজার্ভ/i,
      service: "AI Receptionist ও Appointment Booking Automation",
      steps: [
        "Customer WhatsApp, Messenger, website বা phone-এ যোগাযোগ করলেই AI বাংলায় উত্তর দিয়ে নাম, সমস্যা আর পছন্দের সময় জেনে নেবে।",
        "আপনার ঠিক করা নিয়ম অনুযায়ী খালি সময় দেখিয়ে appointment/serial বুক করে Google Sheet বা calendar-এ লিখে রাখবে।",
        "Appointment-এর আগে auto reminder message যাবে, কেউ বাতিল করলে সেই জায়গা আবার খালি দেখাবে।",
        "জটিল বা জরুরি বিষয় এলে AI নিজে সিদ্ধান্ত না নিয়ে সরাসরি আপনার টিমের কাছে পাঠিয়ে দেবে।"
      ],
      result: "রাতেও booking নেওয়া বন্ধ থাকবে না, serial নিয়ে বারবার ফোন ধরার ঝামেলা কমবে, আর reminder-এর কারণে না এসে ফাঁকা পড়ে থাকা appointment কমবে।"
    },
    {
      key: "order",
      strong: /order|অর্ডার|delivery|ডেলিভারি|cash on|\bcod\b|অর্ডারিং|\boder\b|ordar|কুরিয়ার|courier|return parcel|refund|রিফান্ড|পার্সেল|payment|পেমেন্ট|bkash|বিকাশ|ডেলিভারী|delivary/i,
      medium: /price|দাম/i,
      weak: /stock|স্টক|product|পণ্য/i,
      service: "WhatsApp ও Messenger Order Automation (AI Chatbot + n8n)",
      steps: [
        "Customer message দিলেই AI বাংলায় পণ্যের তথ্য, দাম আর delivery-র নিয়ম জানিয়ে order নিতে শুরু করবে — রাত হলেও।",
        "নাম, ঠিকানা আর phone number ধাপে ধাপে নিয়ে order-টা Google Sheet-এ সাজিয়ে লিখে রাখবে।",
        "নতুন order এলেই আপনার কাছে সঙ্গে সঙ্গে notification যাবে, customer-ও confirmation message পাবে।",
        "Delivery update বা payment-এর মতো ধাপগুলো n8n workflow দিয়ে auto message আকারে পাঠানো যাবে।"
      ],
      result: "উত্তর দিতে দেরি হওয়ায় customer হারানোর সুযোগ কমবে, order-এর তথ্য এক জায়গায় গোছানো থাকবে, আর আপনার টিমকে একই প্রশ্নের উত্তর বারবার দিতে হবে না।"
    },
    {
      key: "call",
      strong: /\bcall\b|(?:^|\s)কল(?:\s|$|[,।])|phone call|voice agent|ভয়েস এজেন্ট|\bvoice\b|(?:^|\s)ভয়েস(?:\s|$|[,।])|receptionist|রিসিভ|\bkol\b|\bphon\b|hotline|হটলাইন|receive|ফোন কল|কল ধরা|call ধরা/i,
      medium: /phone|ফোন/i,
      
      service: "Bangla AI Voice Agent / AI Receptionist",
      steps: [
        "Customer ফোন করলে বা website-এর voice button চাপলে AI বাংলায় কথা বলে তার দরকারটা শুনবে।",
        "সাধারণ প্রশ্নের উত্তর নিজে দেবে, দরকার হলে নাম ও WhatsApp number নিয়ে lead হিসেবে লিখে রাখবে।",
        "Lead-টা সঙ্গে সঙ্গে আপনার email ও Google Sheet-এ পৌঁছাবে, যাতে আপনি পরে যোগাযোগ করতে পারেন।",
        "যে বিষয়ে মানুষের সিদ্ধান্ত দরকার, সেখানে AI কথা বাড়িয়ে না বলে আপনার কাছে পাঠিয়ে দেবে।"
      ],
      result: "ব্যস্ত সময়ে বা রাতে আসা call/message হাতছাড়া হবে না, আর প্রতিটা আগ্রহী customer-এর তথ্য গোছানোভাবে আপনার কাছে পৌঁছাবে।"
    },
    {
      key: "lead",
      strong: /crm|quotation|কোটেশন|lead(?! generation)|(?:^|\s)লিড(?:\s|$|[,।])|follow.?up|ফলো|inquiry|enquiry|ফলোআপ|folow up|followup|লিডস|leads/i,
      medium: /আগ্রহী|হারিয়ে/i,
      service: "Lead Capture ও Follow-up Automation (n8n + CRM/Sheet)",
      steps: [
        "Website, Facebook Page আর WhatsApp থেকে আসা প্রতিটা inquiry এক জায়গায় (Google Sheet/CRM) auto জমা হবে।",
        "নতুন lead এলেই আপনি সঙ্গে সঙ্গে notification পাবেন, customer-ও ধন্যবাদ জানিয়ে একটি message পাবে।",
        "উত্তর না পাওয়া lead-দের নির্দিষ্ট সময় পর ভদ্রভাবে follow-up message যাবে — আপনি চাইলে যেকোনো সময় থামানো যাবে।",
        "কে কতদূর এগোলো, সেটা sheet-এ দেখেই বুঝতে পারবেন, কারো কথা ভুলে যাওয়ার সুযোগ থাকবে না।"
      ],
      result: "আগ্রহী customer চুপচাপ হারিয়ে যাওয়া কমবে, আর follow-up-এর কাজটা মনে রাখার বদলে system নিজে সামলাবে।"
    },
    {
      key: "review",
      strong: /review|rating|feedback|রিভিউ|মতামত|রিভিও|riviu|revu|রেটিং|অভিযোগ|complaint|survey|সার্ভে|\bstar\b|স্টার/i,
      service: "Review ও Customer Feedback Automation",
      steps: [
        "কাজ শেষ বা delivery-র পর customer-কে auto message-এ মতামত জানাতে বলা হবে।",
        "ভালো অভিজ্ঞতা হলে Google/Facebook review দেওয়ার link সহজভাবে পাঠানো হবে।",
        "অভিযোগ এলে সেটা public হওয়ার আগেই আপনার কাছে পৌঁছাবে, যাতে আপনি নিজে সামলাতে পারেন।",
        "সব মতামত এক জায়গায় জমা থাকবে, কোন জায়গায় উন্নতি দরকার তা চোখে পড়বে।"
      ],
      result: "নিয়মিত আসল review জমবে, নতুন customer-এর বিশ্বাস বাড়বে, আর অভিযোগ আগেভাগে জানা যাবে।"
    },
    {
      key: "content",
      strong: /content|কনটেন্ট|article|আর্টিকেল|blog|ব্লগ|লেখা|post লিখ|পোস্ট লিখ|social media|কন্টেন্ট|kontent|contant|ক্যাপশন|caption|পোস্ট করা|post idea|পোস্টের আইডিয়া|আইডিয়া|copywriting|script|স্ক্রিপ্ট|regular post|post দিতে/i,
      medium: /page|পেজ|facebook page|ফেসবুক পেজ/i,
      weak: /post|পোস্ট/i,
      service: "AI Content Writing ও Social Media Automation",
      steps: [
        "আপনার ব্যবসার বিষয় অনুযায়ী post-এর idea আর খসড়া লেখা AI দিয়ে তৈরি হবে, আপনি দেখে ঠিক করে দেবেন।",
        "ছবিসহ post নির্দিষ্ট সময়ে Page-এ যাওয়ার ব্যবস্থা করা যাবে, প্রতিদিন হাতে বসে লিখতে হবে না।",
        "Comment এলে সাধারণ প্রশ্নের উত্তরে AI সাহায্য করবে, জটিল হলে আপনার কাছে আসবে।",
        "কোন post-এ সাড়া বেশি, সেটা দেখে পরের content সেই অনুযায়ী সাজানো যাবে।"
      ],
      result: "Page নিয়মিত সক্রিয় থাকবে, content নিয়ে প্রতিদিনের চাপ কমবে, আর customer-এর চোখে ব্যবসাটা জীবন্ত দেখাবে।"
    },
    {
      key: "seo",
      strong: /seo|rank|র‍্যাংক|র‍্যাঙ্ক|search result|organic|google.{0,20}(rank|search|first page)|এসইও|এস ই ও|র্যাংক|র্যাংকিং|ranking|র‍্যাংকিং|backlink|ব্যাকলিংক|search engine|visitor (আসে না|nai|kom)|traffic (kom|nai|barano|কম|নাই|বাড়ানো)/i,
      medium: /google|search|গুগল|traffic|ট্রাফিক/i,
      weak: /visitor|ভিজিটর/i,
      service: "AI SEO Automation ও Website উন্নতি",
      steps: [
        "আগে আপনার website-এর free AI SEO audit করে কোথায় সমস্যা আছে তা পরিষ্কার করে দেখানো হবে।",
        "Customer যে শব্দ লিখে search করে, সেই অনুযায়ী page-এর লেখা আর গঠন সাজানো হবে।",
        "নিয়মিত article/content আর সঠিক internal link দিয়ে Google-এ ধীরে ধীরে উপস্থিতি বাড়ানো হবে।",
        "অগ্রগতি report আকারে পাবেন — কোনো বানানো সংখ্যা বা ranking-এর গ্যারান্টি আমরা দিই না।"
      ],
      result: "Google থেকে আসা আসল আগ্রহী visitor বাড়ার পথ তৈরি হবে, আর website-টা শুধু সাজানো page না থেকে customer আনার কাজে লাগবে।"
    },

    {
      key: "website",
      strong: /website|ওয়েবসাইট|web ?site|landing page|online store|site nai|website nai|সাইট নেই|ওয়েবসাইট নেই|নতুন সাইট|ওয়েব সাইট|websait|webseit|ওয়েবসাইড|ওয়েব পেজ|webpage|domain|hosting|ডোমেইন|হোস্টিং|wordpress|redesign/i,
      medium: /সাইট|\bsite\b/i,
      weak: /slow|ধীর|broken|ভাঙা/i,
      service: "Web Development (WordPress / Custom Website)",
      link: "/services/web-development/", linkLabel: "Web Development service দেখুন",
      steps: [
        "আগে আপনার ব্যবসা আর customer কী খোঁজে সেটা শুনে page-এর গঠন ঠিক করা হবে — শুধু সাজানো design নয়, customer যেন সহজে যোগাযোগ/order করতে পারে।",
        "Phone-এ দ্রুত খোলে এমনভাবে website বানানো হবে, WhatsApp ও call বাটন সামনে থাকবে।",
        "আপনার আসল তথ্য, ছবি আর service দিয়ে page সাজানো হবে; চাইলে AI chatbot/voice assistant-ও যোগ করা যাবে।",
        "Live করার পর কীভাবে নিজে তথ্য বদলাবেন, সেটা বুঝিয়ে দেওয়া হবে।"
      ],
      result: "Customer Google বা Facebook থেকে এসে বিশ্বাসযোগ্য একটা জায়গা পাবে, আর যোগাযোগ করার পথটা পরিষ্কার থাকায় inquiry হারানোর সুযোগ কমবে।"
    },
    {
      key: "ads",
      strong: /ক্যাম্পেইন|ক্যাম্পেন|campaign|campeign|campain|campaing|campein|facebook ads?|meta ads?|google ads?|\bads?\b|advertis|বিজ্ঞাপন|boost|বুস্ট|promotion|প্রমোশন|ad account|pixel|targeting|টার্গেটিং|ad result|ads? থেকে|page growth|follower|ফলোয়ার|\breach\b|রিচ|customer আসে না|customer ashe na|ক্রেতা আসে না|sales? (kom|kome|nai|আসে না|কম)|বিক্রি (কম|আসে না|বাড়|বাড়)|roas|\bctr\b|marketing|মার্কেটিং|বুস্টিং|\bbust\b|boosting|ক্যাম্পেইন করা|ad chalano|বিজ্ঞাপন দেওয়া|ফেসবুক অ্যাড|facebook boost|\bsell(?:ing|s)?\b|পণ্য বিক্রি|বিক্রি (?:হচ্ছে না|হয় না|হচ্ছেনা|বাড়ানো|বাড়াতে|বাড়ানো|বাড়াতে|নেই)|bikri (?:barano|barate|hocche na|hoi na|hoy na|kom|nai)|customer (?:barano|barate|baraite|chai|asche na|ase na|বাড়ানো|বাড়াতে)|ক্রেতা (?:বাড়ানো|বাড়াতে|চাই|নেই|কম)|buyer (?:chai|barano|চাই)|more customers?|(?:order|অর্ডার)\s*(?:asche na|ase na|ashe na|আসছে না|আসে না|kom|kome|কম|nai|নেই|not coming|pachi na|পাচ্ছি না)|(?:কাস্টমার|ক্রেতা|customer|buyer|client)\s*(?:কিভাবে|কীভাবে|কেমনে|kivabe|ki vabe|kemne)?\s*(?:পাবো|পাব|পেতে|পাই না|পাচ্ছি না|পাচ্ছিনা|আসবে|বাড়াবো|pabo|pete|pai na|pachi na|pachhi na|asbe|barabo)|(?:কাস্টমার|ক্রেতা|customer)\s*(?:নেই|nai|kom)|how (?:to get|can i get|do i get) (?:more )?(?:customers?|buyers?|clients?|sales)|get (?:more )?(?:customers?|buyers?|clients?)/i,
      medium: /sale|sales|বিক্রি|(?:^|\s)সেল(?:\s|$|[,।])|buyer|ক্রেতা/i,
      weak: /customer|facebook|ফেসবুক/i,
      service: "Digital Marketing (Facebook/Google Ads + Creative)",
      link: "/services/digital-marketing/", linkLabel: "Digital Marketing service দেখুন",
      steps: [
        "আগে দেখা হবে আপনার customer কারা আর তারা কোথায় সময় কাটায় — সেই অনুযায়ী Facebook/Google ad সাজানো হবে।",
        "Ad-এর ছবি/video আর লেখা একই টিম বানাবে, যাতে বার্তাটা পরিষ্কার থাকে।",
        "Ad থেকে আসা lead যেন হারিয়ে না যায়, তার জন্য WhatsApp reply ও follow-up ব্যবস্থা জুড়ে দেওয়া যাবে।",
        "কোন ad-এ সাড়া আসছে তা report-এ দেখে বাজেট সেদিকেই ঘোরানো হবে — বিক্রির গ্যারান্টি আমরা দিই না, সৎ report দিই।"
      ],
      result: "সঠিক মানুষের কাছে পৌঁছানোর সুযোগ বাড়বে, আর ad থেকে আসা আগ্রহী customer-এর follow-up ফাঁক থাকবে না।"
    },
    {
      key: "video-design",
      strong: /video edit|ভিডিও|video|\breel\b|রিল|graphics|design(?:er|ing)?\b|ডিজাইন|poster|পোস্টার|flyer|visiting card|animation|অ্যানিমেশন|shorts|শর্টস|photo edit|ছবি বানানো|image design|logo|লোগো|banner|ব্যানার|thumbnail|youtube|ইউটিউব|ভিডিও এডিটিং|vidio|vdo|desing|গ্রাফিক্স|গ্রাফিক ডিজাইন|লোগো ডিজাইন/i,
      weak: /ছবি|photo/i,
      service: "Video Editing ও Graphics Design (Digital Marketing)",
      link: "/services/digital-marketing/", linkLabel: "Digital Marketing service দেখুন",
      steps: [
        "আপনার পণ্য/service-এর আসল ছবি-ভিডিও দিয়ে ad ও post-এর জন্য video edit আর graphics design করা হবে।",
        "প্রতিটা design-এ একটাই পরিষ্কার বার্তা থাকবে — customer যেন এক নজরে বোঝে কী পাচ্ছে।",
        "Facebook, YouTube বা website — যেখানে ব্যবহার করবেন সেই মাপে file দেওয়া হবে।",
        "চাইলে নিয়মিত content-এর ব্যবস্থাও একসাথে সাজানো যাবে।"
      ],
      result: "Post/ad দেখতে পেশাদার লাগবে, customer-এর চোখে বিশ্বাস বাড়বে, আর নিজে edit করার সময় বাঁচবে।"
    },
    {
      key: "email-inbox",
      strong: /e-?mail|ইমেইল|gmail|মেইল|ইমেল|imel|e mail|মেইল চেক|\bmail\b|newsletter|নিউজলেটার/i,
      medium: /inbox/i,
      service: "Email ও Inbox Triage Automation (n8n)",
      link: "/services/n8n-workflow-automation/", linkLabel: "n8n Workflow Automation দেখুন",
      steps: [
        "আসা email গুলো AI দিয়ে ভাগ করা হবে — জরুরি, সাধারণ, অপ্রয়োজনীয়।",
        "সাধারণ email-এর উত্তরের খসড়া AI বানিয়ে রাখবে, পাঠানোর আগে আপনি দেখে approve করবেন।",
        "গুরুত্বপূর্ণ email এলে সঙ্গে সঙ্গে notification পাবেন।",
        "এই ধরনের workflow আমাদের founder-এর তৈরি template n8n-এর official Creator Hub-এ প্রকাশিতও হয়েছে।"
      ],
      result: "Inbox গোছানো থাকবে, জরুরি email চোখ এড়াবে না, আর একই ধরনের উত্তরে সময় কম লাগবে।"
    },
    {
      key: "workflow",
      strong: /excel|sheet|data entry|report|invoice|হিসাব|রিপোর্ট|manual|document|ডকুমেন্ট|n8n|workflow|এক্সেল|ইনভয়েস|invoic|অটোমেট|automate|ওয়ার্কফ্লো|বারবার একই|copy.?paste|zapier|জ্যাপিয়ার|repeat কাজ|\bpdf\b/i,
      medium: /automation|অটোমেশন/i,
      weak: /হাতে|বারবার|repeat|copy|কপি/i,
      service: "n8n Workflow Automation",
      link: "/services/n8n-workflow-automation/", linkLabel: "n8n Workflow Automation দেখুন",
      steps: [
        "যে কাজটা বারবার হাতে করেন, সেটা ধাপে ধাপে map করে workflow বানানো হবে।",
        "Gmail, Google Sheets, WhatsApp, Facebook — আপনি যেসব tool ব্যবহার করেন সেগুলোই জুড়ে দেওয়া হবে।",
        "আসল data দিয়ে test করে তারপর live করা হবে, কীভাবে চলছে তা বুঝিয়ে দেওয়া হবে।",
        "কোথাও আটকালে যেন জানতে পারেন, সেই notification-এর ব্যবস্থাও থাকবে।"
      ],
      result: "বারবারের হাতের কাজ কমবে, ভুলের সুযোগ কমবে, আর টিমের সময় আসল কাজে যাবে।"
    },
    {
      key: "software",
      strong: /software|সফটওয়্যার|\bapp\b|(?:^|\s)অ্যাপ(?:\s|$|[,।])|dashboard|inventory|\bpos\b|billing|stock manage|সফটওয়ার|softwer|softwere|ড্যাশবোর্ড|ইনভেন্টরি|বিলিং|অ্যাপ বানানো|app banano|payment gateway/i,
      medium: /system|সিস্টেম/i,
      
      service: "Custom Software Development",
      link: "/services/software-development/", linkLabel: "Software Development service দেখুন",
      steps: [
        "আগে আপনার কাজের ধরন শুনে ঠিক করা হবে আসলেই custom software দরকার, নাকি সহজ automation-এই হবে — দরকার না হলে সৎভাবে বলবো।",
        "দরকার হলে আপনার ব্যবসার নিয়ম অনুযায়ী ছোট করে শুরু করে ধাপে ধাপে বড় করা হবে।",
        "আপনার টিম যেন সহজে ব্যবহার করতে পারে, সেভাবে screen সাজানো হবে।",
        "Live করার পর ব্যবহার বুঝিয়ে দেওয়া হবে।"
      ],
      result: "ছড়িয়ে থাকা হিসাব এক জায়গায় আসবে, আর ব্যবসা বড় হলেও system-টা সাথে সাথে চলতে পারবে।"
    },
    {
      key: "training",
      strong: /training|শিখতে|শেখা|course|কোর্স|টিমকে শেখ|নিজে শিখ|ট্রেনিং|trenig|trainig|কোর্স করা|শেখানো|\blearn\b|শিখব|shikhte|shikhano|live class/i,
      medium: /class|ক্লাস/i,
      weak: /staff/i,
      service: "AI Automation Training (বাংলায় live class)",
      link: "/services/ai-automation-training/", linkLabel: "AI Automation Training দেখুন",
      steps: [
        "বাংলায় live class-এ হাতে-কলমে AI automation শেখানো হয় — chatbot, n8n workflow, voice agent।",
        "আপনার নিজের ব্যবসার উদাহরণ দিয়েই অনুশীলন করা যাবে।",
        "Class-এর বাইরেও প্রশ্ন করার সুযোগ থাকে।",
        "শেখা শেষে নিজের ব্যবসার ছোট automation নিজেই বানাতে পারবেন।"
      ],
      result: "বাইরের ওপর পুরোপুরি নির্ভর না করে নিজের টিমই automation সামলাতে পারবে।"
    },
    {
      key: "leadgen",
      strong: /lead generation|new customer|নতুন customer|নতুন ক্রেতা|scrap|তালিকা|list collect|খুঁজে বের|স্ক্র্যাপিং|স্ক্রাপিং|scraping|scrapping|ডেটা সংগ্রহ|data collect|customer list|lead list|prospect|outreach|আউটরিচ|lead collect|নতুন লিড|new leads?/i,
      weak: /নতুন/i,
      service: "Lead Generation ও Web Scraping AI Agent",
      link: "/samples/web-scraping-ai-agent/", linkLabel: "Web Scraping sample demo দেখুন",
      steps: [
        "কোন ধরনের customer খুঁজছেন সেটা ঠিক করে public website থেকে তথ্য সংগ্রহের ব্যবস্থা করা হবে।",
        "সংগ্রহ করা lead গোছানো list আকারে Google Sheet-এ আসবে।",
        "তারপর ভদ্রভাবে যোগাযোগ ও follow-up-এর workflow জুড়ে দেওয়া যাবে।",
        "কারো ব্যক্তিগত তথ্য অনৈতিকভাবে সংগ্রহ করা হয় না — শুধু public ব্যবসায়িক তথ্য।"
      ],
      result: "নতুন সম্ভাব্য customer-এর গোছানো তালিকা হাতে পাবেন, আর যোগাযোগের কাজটা system ধরে রাখবে।"
    },
    {
      key: "message",
      strong: /message|মেসেজ|reply|রিপ্লাই|উত্তর|chatbot|চ্যাটবট|\bchat\b|messenger inbox|মেসেজের উত্তর|meseg|massage reply|চ্যাট বট|chat bot|মেসেঞ্জার|হোয়াটসঅ্যাপ|whats app/i,
      medium: /whatsapp|messenger|হোয়াটসঅ্যাপ|মেসেঞ্জার/i,
      weak: /inbox|রাত|night/i,
      service: "WhatsApp ও Messenger AI Chatbot (বাংলা)",
      steps: [
        "Customer যেকোনো সময় message দিলেই AI বাংলায় (বাংলা/English/Banglish) সঙ্গে সঙ্গে উত্তর দেবে — রাতেও।",
        "আপনার ব্যবসার তথ্য, দাম আর নিয়ম দিয়ে chatbot-টা সাজানো হবে, তাই উত্তর হবে আপনার কথামতোই।",
        "Order, appointment বা lead-এর দরকার হলে AI নাম ও number নিয়ে Google Sheet-এ লিখে আপনাকে জানাবে।",
        "যে প্রশ্নে মানুষের উত্তর দরকার, সেখানে chatbot থেমে আপনার টিমের কাছে পাঠিয়ে দেবে।"
      ],
      result: "উত্তর না পেয়ে customer অন্য জায়গায় চলে যাওয়া কমবে, আর আপনার টিমের সময় বাঁচবে আসল কাজের জন্য।"
    }
  ];


  // Weighted scoring: a clear intent word (ক্যাম্পেইন, rank, appointment)
  // must outrank channel/context words (whatsapp, customer, page, sale).
  function countMatches(re, p) {
    if (!re) return 0;
    var m = p.match(new RegExp(re.source, "gi"));
    return m ? m.length : 0;
  }
  function scoreOf(sol, p) {
    return (countMatches(sol.strong, p) ? 10 : 0) +
      (countMatches(sol.medium, p) ? 5 : 0) +
      Math.min(countMatches(sol.weak, p) * 2, 6);
  }
  var PRIORITY = ["ads", "seo", "website", "video-design", "software",
    "training", "leadgen", "appointment", "order", "call", "email-inbox",
    "review", "lead", "workflow", "content", "message"];

  var GENERIC = {
    key: "generic",
    service: "Free Consultation-এ সমস্যা বুঝে সঠিক service প্রস্তাব",
    steps: [
      "আপনার লেখা সমস্যাটা আমরা নিজে পড়ে বুঝবো — কোন service দিয়ে সত্যিই solve হবে, সেটা অনুমান করে বলবো না।",
      "Free consultation-এ আপনার ব্যবসা আর সমস্যাটা শুনে, আমাদের সব service-এর মধ্যে যেটা মেলে সেটাই প্রস্তাব করবো।",
      "চাইলে নিচের WhatsApp বাটনে চাপ দিয়ে সরাসরি Sohel Ahmed-এর সঙ্গে কথা বলুন — আপনার লেখা সমস্যাটা message-এ সাজানো থাকবে।"
    ],
    result: "ভুল service কিনে টাকা নষ্ট হওয়ার বদলে, আগে সমস্যাটা ঠিকমতো বুঝে তারপর সঠিক সমাধান পাবেন।"
  };

  function buildSolution(bizType, problem) {
    var p = String(problem || "").trim();
    if (!p) return null;
    var biz = BIZ[bizType] || BIZ.other;
    var BOOSTS = [
      [/landing page/i, "website", 3],
      [/email marketing|ইমেইল মার্কেটিং/i, "email-inbox", 6],
      [/content marketing/i, "content", 6],
      [/scrap|data collect|তালিকা|list collect|lead collect/i, "leadgen", 6],
      [/new customer|নতুন customer|নতুন ক্রেতা|নতুন লিড|new leads?/i, "leadgen", 6],
      [/(?:কাস্টমার|ক্রেতা|customer|buyer|client)\s*(?:কিভাবে|কীভাবে|কেমনে|kivabe|ki vabe|kemne)?\s*(?:পাবো|পাব|পেতে|পাই না|পাচ্ছি না|আসবে|pabo|pete|pai na|pachi na|asbe)|how (?:to get|can i get) (?:more )?(?:customers?|buyers?|clients?)/i, "leadgen", 10],
      [/traffic|visitor (আসে না|nai|kom)|ভিজিটর (আসে না|নাই|কম)/i, "seo", 6],
      [/(?:\bapp\b|অ্যাপ বানানো)[\s\S]*(?:website|ওয়েবসাইট)|(?:website|ওয়েবসাইট)[\s\S]*(?:\bapp\b|অ্যাপ বানানো)/i, "software", 3],
      [/শিখতে (চাই )?না|shikhte na|training (chai na|na,)|course (chai na|na,)|শেখা না/i, "training", -20]
    ];
    var scored = SOLUTIONS.map(function (s, i) {
      var sc = scoreOf(s, p);
      BOOSTS.forEach(function (b) { if (b[1] === s.key && b[0].test(p)) sc += b[2]; });
      return { sol: s, score: sc, order: i };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) {
        return b.score - a.score ||
          PRIORITY.indexOf(a.sol.key) - PRIORITY.indexOf(b.sol.key);
      });
    var found, supporting = null;
    // Below threshold = only generic/context words matched. Never claim a
    // specific service (e.g. chatbot) for an unrelated problem; be honest
    // and offer a free consultation instead. Lead email still goes out.
    if (scored.length && scored[0].score >= 5) {
      found = scored[0].sol;
      if (scored.length > 1 && scored[1].score >= 10) supporting = scored[1].sol;
    } else {
      found = GENERIC;
    }
    var lines = [
      "আপনার ব্যবসা: " + biz.label,
      "আপনার সমস্যা: " + p,
      "",
      "আমাদের প্রস্তাবিত solution: " + found.service
    ];
    if (supporting) lines.push("সহায়ক service: " + supporting.service);
    lines.push("", "কীভাবে solve করবো:");
    found.steps.forEach(function (s, n) { lines.push((n + 1) + ". " + s); });
    lines.push("", "আপনি যে result পাবেন: " + found.result);
    lines.push("", "সঠিক দাম ও সময় free consultation-এর পর Sohel Ahmed নিজে confirm করবেন — এখানে কোনো দাম বা তারিখের প্রতিশ্রুতি দেওয়া হচ্ছে না।");
    return {
      key: found.key,
      supportingKey: supporting ? supporting.key : "",
      bizLabel: biz.label,
      service: found.service,
      supporting: supporting ? supporting.service : "",
      steps: found.steps.slice(),
      result: found.result,
      demo: found.link || biz.demo,
      demoLabel: found.linkLabel || biz.demoLabel,
      summaryText: lines.join("\n")
    };
  }


  /* Visitor intel parity with voice assistant (24 Dec 2026): same labels
     and same storage keys, so Janu reads both lead emails the same way. */
  function deviceInfoFromUA(ua, screenSize) {
    ua = String(ua || "");
    var type = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))
      ? "tablet" : (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua) ? "mobile" : "desktop");
    var os = /Windows/i.test(ua) ? "Windows" : /Android/i.test(ua) ? "Android"
      : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Mac OS X/i.test(ua) ? "macOS"
      : /Linux/i.test(ua) ? "Linux" : "unknown OS";
    var browser = /Edg\//i.test(ua) ? "Edge" : /OPR\/|Opera/i.test(ua) ? "Opera"
      : /SamsungBrowser/i.test(ua) ? "Samsung Internet" : /Firefox\//i.test(ua) ? "Firefox"
      : /CriOS|Chrome\//i.test(ua) ? "Chrome" : /Safari\//i.test(ua) ? "Safari" : "unknown browser";
    return type + ", " + browser + " on " + os + (screenSize ? ", screen " + screenSize : "");
  }
  function fmtDur(secs) {
    secs = Math.max(0, Math.round(secs));
    if (secs < 60) return secs + "s";
    var m = Math.floor(secs / 60), r = secs % 60;
    if (m < 60) return m + "m" + (r ? " " + r + "s" : "");
    return Math.floor(m / 60) + "h " + (m % 60) + "m";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildSolution: buildSolution, BIZ: BIZ, deviceInfoFromUA: deviceInfoFromUA, fmtDur: fmtDur };
  }
  if (typeof document === "undefined") return;

  var pageStart = Date.now();
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function visitorSource() {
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
      var q = new URLSearchParams(location.search), utm = [];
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
    var out = parts.join(" | ").slice(0, 600);
    try { sessionStorage.setItem("rvc-va-source", out); } catch (e) {}
    return out;
  }
  function visitorIntel() {
    // Same storage keys as voice-assistant.js: session start, pages and
    // repeat-visitor record are shared, never double-counted (the
    // rvc-va-visit-counted flag guards the visit counter).
    var sessionStart = pageStart;
    try {
      var t = +sessionStorage.getItem("rvc-va-session-start") || 0;
      if (!t) { t = Date.now(); sessionStorage.setItem("rvc-va-session-start", String(t)); }
      sessionStart = t;
    } catch (e) {}
    var rec = { visits: 1, firstSeen: new Date().toISOString() };
    try {
      var old = JSON.parse(localStorage.getItem("rvc-va-visitor") || "null");
      var counted = sessionStorage.getItem("rvc-va-visit-counted");
      if (old && old.firstSeen) {
        rec.firstSeen = old.firstSeen;
        rec.visits = (old.visits || 1) + (counted ? 0 : 1);
      }
      if (!counted) {
        sessionStorage.setItem("rvc-va-visit-counted", "1");
        localStorage.setItem("rvc-va-visitor", JSON.stringify({
          visits: rec.visits, firstSeen: rec.firstSeen, lastSeen: new Date().toISOString()
        }));
      }
    } catch (e) {}
    var pages = [];
    try { pages = JSON.parse(sessionStorage.getItem("rvc-va-pages") || "[]"); } catch (e) {}
    if (pages[pages.length - 1] !== location.pathname) {
      pages.push(location.pathname);
      try { sessionStorage.setItem("rvc-va-pages", JSON.stringify(pages.slice(-15))); } catch (e) {}
    }
    var scr = "";
    try { scr = window.screen.width + "x" + window.screen.height; } catch (e) {}
    var parts = ["Device: " + deviceInfoFromUA(navigator.userAgent || "", scr)];
    parts.push(rec.visits > 1
      ? "Repeat visitor: visit #" + rec.visits + ", first seen " + String(rec.firstSeen).slice(0, 10)
      : "New visitor (first visit)");
    parts.push("Time on site before submit: " + fmtDur((Date.now() - sessionStart) / 1000));
    parts.push("Pages viewed before submit: " + (pages.join(" > ") || location.pathname));
    parts.push("Current page: " + location.pathname);
    parts.push("Language: Bangla (instant solution form)");
    return parts.join(" | ").slice(0, 1500);
  }

  function init() {
    var overlay = document.getElementById("rvc-solver-overlay");
    if (!overlay) return;
    var form = document.getElementById("rvc-solver-form");
    var resultBox = document.getElementById("rvc-solver-result");
    var status = document.getElementById("rvc-solver-status");
    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      var first = document.getElementById("rvc-solver-type");
      if (first) first.focus();
    }
    function close() {
      overlay.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    document.querySelectorAll("[data-instant-solution]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); open(); });
    });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    document.getElementById("rvc-solver-close").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !overlay.hidden) close();
    });

    var submitBtn = form.querySelector(".rvc-solver-submit");
    var sending = false;

    function summaryFor(sol, problem, bizLabel) {
      var lines = [
        "আপনার ব্যবসা: " + bizLabel,
        "আপনার সমস্যা: " + problem,
        "",
        "আমাদের প্রস্তাবিত solution: " + sol.service
      ];
      if (sol.supporting) lines.push("সহায়ক service: " + sol.supporting);
      lines.push("", "কীভাবে solve করবো:");
      sol.steps.forEach(function (st, n) { lines.push((n + 1) + ". " + st); });
      lines.push("", "আপনি যে result পাবেন: " + sol.result);
      lines.push("", "সঠিক দাম ও সময় free consultation-এর পর Sohel Ahmed নিজে confirm করবেন — এখানে কোনো দাম বা তারিখের প্রতিশ্রুতি দেওয়া হচ্ছে না।");
      return lines.join("\n");
    }
    function demoFor(key, bizType) {
      var biz = BIZ[bizType] || BIZ.other;
      for (var i = 0; i < SOLUTIONS.length; i++) {
        if (SOLUTIONS[i].key === key && SOLUTIONS[i].link) {
          return { demo: SOLUTIONS[i].link, demoLabel: SOLUTIONS[i].linkLabel };
        }
      }
      return { demo: biz.demo, demoLabel: biz.demoLabel };
    }
    function renderAndSend(sol, source, type, problem, name, contact) {
      var biz = BIZ[type] || BIZ.other;
      sol.summaryText = summaryFor(sol, problem, biz.label);
      var waText = "আসসালামু আলাইকুম, website-এর instant solution থেকে আসছি।\n\n" + sol.summaryText;
      var waHref = WA + "?text=" + encodeURIComponent(waText);
      resultBox.innerHTML =
        '<h3>আপনার জন্য instant solution</h3>' +
        '<p><b>আপনার সমস্যা:</b> ' + esc(problem) + '</p>' +
        '<p><b>প্রস্তাবিত service:</b> ' + esc(sol.service) + '</p>' +
        (sol.supporting ? '<p><b>সহায়ক service:</b> ' + esc(sol.supporting) + '</p>' : '') +
        '<p><b>কীভাবে solve করবো:</b></p><ol>' +
        sol.steps.map(function (st) { return "<li>" + esc(st) + "</li>"; }).join("") +
        '</ol><p><b>আপনি যে result পাবেন:</b> ' + esc(sol.result) + '</p>' +
        '<p class="rvc-solver-note">সঠিক দাম ও সময় free consultation-এর পর Sohel Ahmed নিজে confirm করবেন — এখানে কোনো দাম বা তারিখের প্রতিশ্রুতি দেওয়া হচ্ছে না।</p>' +
        '<div class="rvc-solver-actions">' +
        '<a class="btn btn-green" target="_blank" rel="noopener" href="' + waHref + '">WhatsApp-এ এই solution নিয়ে কথা বলুন</a>' +
        '<a class="btn btn-outline" href="' + sol.demo + '">' + esc(sol.demoLabel) + '</a>' +
        '</div>';
      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      status.textContent = "Solution তৈরি — আপনার তথ্য পাঠানো হচ্ছে…";

      var payload = {
        name: name || "নাম দেওয়া হয়নি",
        contact: contact || "যোগাযোগ দেওয়া হয়নি",
        service: "Instant Solution — " + sol.service,
        summary: "Instant problem solver (Bangladesh page)\n" + sol.summaryText +
          "\nSolution source: " + (source === "ai" ? "AI (Gemini read the problem)" : "rule-based fallback") +
          "\nContact given: " + (contact ? "yes (" + contact + ")" : "NO — contact not given") +
          "\nName given: " + (name ? "yes" : "no"),
        language: "Bangla",
        pages: location.pathname,
        source: visitorSource(),
        intel: visitorIntel(),
        kind: "instant-solution"
      };
      fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        status.textContent = r.ok
          ? "ধন্যবাদ! আপনার সমস্যা ও এই solution-টা Sohel Ahmed-এর email-এ পৌঁছেছে।" +
            (contact ? " তিনি WhatsApp-এ যোগাযোগ করবেন।" : " Number দেননি, তাই সরাসরি কথা বলতে উপরের WhatsApp বাটনটা ব্যবহার করুন।")
          : "Solution উপরে দেখানো হয়েছে। তথ্য পাঠাতে সমস্যা হয়েছে — সরাসরি WhatsApp বাটনে চাপ দিয়ে কথা বলুন।";
      }).catch(function () {
        status.textContent = "Solution উপরে দেখানো হয়েছে। তথ্য পাঠাতে সমস্যা হয়েছে — সরাসরি WhatsApp বাটনে চাপ দিয়ে কথা বলুন।";
      }).then(function () {
        sending = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Instant Solution দেখুন"; }
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var type = document.getElementById("rvc-solver-type").value;
      var problem = document.getElementById("rvc-solver-problem").value.trim().slice(0, 1000);
      var name = document.getElementById("rvc-solver-name").value.trim();
      var contact = document.getElementById("rvc-solver-whatsapp").value.trim();
      if (!problem) {
        status.textContent = "অনুগ্রহ করে আপনার সমস্যাটা এক-দুই লাইনে লিখুন — তাহলেই instant solution দেখাতে পারবো।";
        document.getElementById("rvc-solver-problem").focus();
        return;
      }
      if (contact && contact.replace(/\D/g, "").length < 7) {
        status.textContent = "WhatsApp number-টা ঠিকমতো লিখুন, অথবা খালি রেখে দিন — number ছাড়াও solution পাবেন।";
        document.getElementById("rvc-solver-whatsapp").focus();
        return;
      }
      sending = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "AI আপনার সমস্যাটা পড়ছে…"; }
      status.textContent = "AI আপনার সমস্যাটা পড়ছে, একটু অপেক্ষা করুন…";
      resultBox.hidden = true;

      var fallback = function () {
        var sol = buildSolution(type, problem);
        renderAndSend(sol, "fallback", type, problem, name, contact);
      };
      var ctrl = ("AbortController" in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 45000) : null;
      fetch("/api/solution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessType: type, problem: problem }),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error("ai_unavailable");
        return r.json();
      }).then(function (d) {
        if (!d || !d.ok || !d.service || !d.steps || !d.steps.length) throw new Error("ai_invalid");
        var dm = demoFor(d.key, type);
        renderAndSend({
          key: d.key, service: d.service, supporting: d.supporting || "",
          steps: d.steps, result: d.result, demo: dm.demo, demoLabel: dm.demoLabel
        }, "ai", type, problem, name, contact);
      }).catch(function () {
        if (timer) clearTimeout(timer);
        fallback();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }
})();
