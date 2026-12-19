/* Rank Vai Creation language switcher: English / Bangla / Hindi / Arabic / Japanese.
   Translates main UI strings; article bodies stay in English. */
(function () {
  "use strict";
  var LANGS = [
    { code: "en", label: "English", short: "EN" },
    { code: "bn", label: "বাংলা", short: "বাংলা" },
    { code: "hi", label: "हिन्दी", short: "हिन्दी" },
    { code: "ar", label: "العربية", short: "العربية" },
    { code: "ja", label: "日本語", short: "日本語" }
  ];
  /* English -> [bn, hi, ar, ja] */
  var D = {
    "AI Automation Agency": ["AI অটোমেশন এজেন্সি", "AI ऑटोमेशन एजेंसी", "وكالة أتمتة الذكاء الاصطناعي", "AIオートメーション・エージェンシー"],
    "Services": ["সার্ভিস", "सेवाएँ", "الخدمات", "サービス"],
    "Samples": ["স্যাম্পল", "नमूने", "النماذج", "サンプル"],
    "Our Work": ["আমাদের কাজ", "हमारा काम", "أعمالنا", "実績"],
    "Team": ["টিম", "टीम", "الفريق", "チーム"],
    "Insights": ["ইনসাইট", "जानकारी", "رؤى", "インサイト"],
    "Blog": ["ব্লগ", "ब्लॉग", "المدونة", "ブログ"],
    "Contact": ["যোগাযোগ", "संपर्क", "اتصل بنا", "お問い合わせ"],
    "Home": ["হোম", "होम", "الرئيسية", "ホーム"],
    "Free Audit": ["ফ্রি অডিট", "मुफ़्त ऑडिट", "تدقيق مجاني", "無料診断"],
    "Book a free consultation": ["ফ্রি পরামর্শ বুক করুন", "मुफ़्त परामर्श बुक करें", "احجز استشارة مجانية", "無料相談を予約"],
    "Get a Free Audit": ["ফ্রি অডিট নিন", "मुफ़्त ऑडिट पाएँ", "احصل على تدقيق مجاني", "無料診断を受ける"],
    "Get a Free Audit →": ["ফ্রি অডিট নিন →", "मुफ़्त ऑडिट पाएँ →", "احصل على تدقيق مجاني ←", "無料診断を受ける →"],
    "See our work": ["আমাদের কাজ দেখুন", "हमारा काम देखें", "شاهد أعمالنا", "実績を見る"],
    "Accepting new projects · Mirpur, Kushtia, Bangladesh": ["নতুন প্রজেক্ট নেওয়া হচ্ছে · মিরপুর, কুষ্টিয়া, বাংলাদেশ", "नए प्रोजेक्ट स्वीकार किए जा रहे हैं · मीरपुर, कुश्तिया, बांग्लादेश", "نستقبل مشاريع جديدة · ميربور، كوشتيا، بنغلاديش", "新規案件受付中 · バングラデシュ、クシュティア、ミルプール"],
    "Rank Vai Creation is a founder-led agency. We build automations that answer customers, follow up leads and file reports on their own — so your team can spend its time on the work only humans can do.": ["Rank Vai Creation প্রতিষ্ঠাতার নেতৃত্বে চলা একটি এজেন্সি। আমরা এমন অটোমেশন বানাই যা নিজে নিজে কাস্টমারকে উত্তর দেয়, লিড ফলো-আপ করে আর রিপোর্ট তৈরি করে — যাতে আপনার টিম শুধু মানুষের করার মতো কাজেই সময় দিতে পারে।", "Rank Vai Creation संस्थापक के नेतृत्व वाली एजेंसी है। हम ऐसे ऑटोमेशन बनाते हैं जो खुद ग्राहकों को जवाब देते हैं, लीड्स का फ़ॉलो-अप करते हैं और रिपोर्ट बनाते हैं — ताकि आपकी टीम सिर्फ़ वही काम करे जो इंसान ही कर सकता है।", "Rank Vai Creation وكالة يقودها المؤسس. نبني أنظمة أتمتة ترد على العملاء وتتابع العملاء المحتملين وتعدّ التقارير تلقائيًا — ليتفرغ فريقك للعمل الذي لا يقوم به إلا الإنسان.", "Rank Vai Creationは創業者主導のエージェンシーです。顧客対応、リードのフォロー、レポート作成を自動化し、チームが人間にしかできない仕事に集中できるようにします。"],
    "Trusted by": ["বিশ্বাস করেছেন", "इनका भरोसा", "يثق بنا", "導入実績"],
    "Years of SEO experience": ["বছরের SEO অভিজ্ঞতা", "वर्षों का SEO अनुभव", "سنوات من خبرة SEO", "年のSEO経験"],
    "Agency founded in Kushtia": ["কুষ্টিয়ায় এজেন্সি প্রতিষ্ঠিত", "कुश्तिया में एजेंसी की स्थापना", "تأسست الوكالة في كوشتيا", "クシュティアで創業"],
    "Team members, each a specialist": ["জন টিম সদস্য, প্রত্যেকেই বিশেষজ্ঞ", "टीम सदस्य, हर एक विशेषज्ञ", "أعضاء فريق، كلٌّ منهم متخصص", "名の専門チームメンバー"],
    "Nodes in our SEO audit workflow": ["আমাদের SEO অডিট ওয়ার্কফ্লোতে নোড", "हमारे SEO ऑडिट वर्कफ़्लो में नोड", "عقدة في سير عمل تدقيق SEO", "SEO診断ワークフローのノード数"],
    "SEO score on our own site": ["আমাদের নিজের সাইটের SEO স্কোর", "हमारी अपनी साइट का SEO स्कोर", "نتيجة SEO لموقعنا", "自社サイトのSEOスコア"],
    "Live backlinks earned": ["লাইভ ব্যাকলিংক অর্জিত", "लाइव बैकलिंक अर्जित", "روابط خلفية حية مكتسبة", "獲得したライブ被リンク"],
    "Articles published on our blog": ["আমাদের ব্লগে প্রকাশিত আর্টিকেল", "हमारे ब्लॉग पर प्रकाशित लेख", "مقالة منشورة في مدونتنا", "ブログ公開記事"],
    "Days a week Sohel teaches live AI automation classes": ["দিন সপ্তাহে সোহেল লাইভ AI অটোমেশন ক্লাস নেন", "दिन प्रति सप्ताह सोहेल लाइव AI ऑटोमेशन क्लास लेते हैं", "أيام في الأسبوع يدرّس سهيل أتمتة الذكاء الاصطناعي مباشرة", "日／週、ソヘルがAIオートメーションをライブ講義"],
    "✓ Officially Published · n8n Creator Hub": ["✓ অফিসিয়ালি প্রকাশিত · n8n Creator Hub", "✓ आधिकारिक रूप से प्रकाशित · n8n Creator Hub", "✓ منشور رسميًا · n8n Creator Hub", "✓ 公式公開 · n8n Creator Hub"],
    "In December 2026, n8n reviewed and published our founder Sohel Ahmed’s template on its official Creator Hub. It sorts every incoming email, drafts the reply with AI, and waits for a human to approve before anything is sent — so your inbox answers itself, without ever going off-script. That is the standard behind every workflow we build for clients: tested, documented, and safe to run in a real business. More of our templates are in n8n’s review queue right now.": ["ডিসেম্বর ২০২৬-এ n8n আমাদের প্রতিষ্ঠাতা সোহেল আহমেদের টেমপ্লেট রিভিউ করে অফিসিয়াল Creator Hub-এ প্রকাশ করেছে। এটি প্রতিটি ইমেইল সাজায়, AI দিয়ে উত্তর খসড়া করে, আর পাঠানোর আগে মানুষের অনুমোদনের জন্য অপেক্ষা করে — তাই আপনার ইনবক্স নিজে উত্তর দেয়, ভুল পথে না গিয়ে। ক্লায়েন্টদের জন্য বানানো প্রতিটি ওয়ার্কফ্লোর মান এটাই: টেস্ট করা, ডকুমেন্ট করা, আসল ব্যবসায় নিরাপদ। আমাদের আরও টেমপ্লেট এখন n8n-এর রিভিউতে আছে।", "दिसंबर 2026 में n8n ने हमारे संस्थापक सोहेल अहमद के टेम्पलेट की समीक्षा कर उसे अपने आधिकारिक Creator Hub पर प्रकाशित किया। यह हर ईमेल को छाँटता है, AI से जवाब का ड्राफ़्ट बनाता है और भेजने से पहले इंसानी मंज़ूरी का इंतज़ार करता है। ग्राहकों के लिए बनाए हर वर्कफ़्लो का यही मानक है: परीक्षण किया हुआ, दस्तावेज़ सहित और असली व्यवसाय में सुरक्षित। हमारे और टेम्पलेट अभी n8n की समीक्षा में हैं।", "في ديسمبر 2026 راجعت n8n قالب مؤسسنا سهيل أحمد ونشرته في Creator Hub الرسمي. يفرز كل بريد وارد، ويصوغ الرد بالذكاء الاصطناعي، وينتظر موافقة إنسان قبل الإرسال. هذا هو معيار كل سير عمل نبنيه للعملاء: مُختبَر وموثّق وآمن في عمل حقيقي. ولدينا قوالب أخرى قيد مراجعة n8n الآن.", "2026年12月、n8nは創業者ソヘル・アーメドのテンプレートを審査し、公式Creator Hubに公開しました。受信メールを分類し、AIで返信案を作成し、送信前に人の承認を待ちます。クライアント向けのすべてのワークフローがこの基準です。テスト済み、文書化済み、実務で安全です。他のテンプレートも現在n8nの審査中です。"],
    "Published template:": ["প্রকাশিত টেমপ্লেট:", "प्रकाशित टेम्पलेट:", "القالب المنشور:", "公開テンプレート："],
    "Reviewed by n8n": ["n8n রিভিউ করেছে", "n8n द्वारा समीक्षित", "راجعته n8n", "n8n審査済み"],
    "Free for anyone to use": ["সবার জন্য ফ্রি", "सभी के लिए मुफ़्त", "مجاني للجميع", "誰でも無料で利用可能"],
    "Human approval built in": ["মানুষের অনুমোদন বিল্ট-ইন", "इंसानी मंज़ूरी अंतर्निहित", "موافقة بشرية مدمجة", "人の承認を組み込み"],
    "View the published template": ["প্রকাশিত টেমপ্লেট দেখুন", "प्रकाशित टेम्पलेट देखें", "عرض القالب المنشور", "公開テンプレートを見る"],
    "Sample AI Agents": ["স্যাম্পল AI এজেন্ট", "नमूना AI एजेंट", "وكلاء ذكاء اصطناعي تجريبيون", "サンプルAIエージェント"],
    "Chatbots & customer support": ["চ্যাটবট ও কাস্টমার সাপোর্ট", "चैटबॉट और ग्राहक सहायता", "روبوتات محادثة ودعم العملاء", "チャットボット＆カスタマーサポート"],
    "Voice AI agents": ["ভয়েস AI এজেন্ট", "वॉइस AI एजेंट", "وكلاء صوتيون", "音声AIエージェント"],
    "RAG & document search": ["RAG ও ডকুমেন্ট সার্চ", "RAG और दस्तावेज़ खोज", "RAG والبحث في المستندات", "RAG＆ドキュメント検索"],
    "Multi-agent apps & agent teams": ["মাল্টি-এজেন্ট অ্যাপ ও এজেন্ট টিম", "मल्टी-एजेंट ऐप और एजेंट टीमें", "تطبيقات متعددة الوكلاء وفرق الوكلاء", "マルチエージェントアプリ＆チーム"],
    "MCP agents": ["MCP এজেন্ট", "MCP एजेंट", "وكلاء MCP", "MCPエージェント"],
    "Always-on agents": ["সবসময় চালু এজেন্ট", "हमेशा चालू एजेंट", "وكلاء يعملون دائمًا", "常時稼働エージェント"],
    "Generative UI": ["জেনারেটিভ UI", "जेनरेटिव UI", "واجهة توليدية", "生成UI"],
    "See all 142 sample agents": ["সব ১৪২টি স্যাম্পল এজেন্ট দেখুন", "सभी 142 नमूना एजेंट देखें", "عرض جميع الوكلاء التجريبيين الـ142", "142のサンプルエージェントをすべて見る"],
    "Watch the demos": ["ডেমো দেখুন", "डेमो देखें", "شاهد العروض", "デモを見る"],
    "What we do": ["আমরা যা করি", "हम क्या करते हैं", "ماذا نفعل", "私たちの仕事"],
    "Every engagement starts with the repetitive work that eats your week. We connect the apps you already use — no rip-and-replace, no new platform to learn.": ["প্রতিটি কাজ শুরু হয় আপনার সপ্তাহ খেয়ে ফেলা পুনরাবৃত্ত কাজ দিয়ে। আপনি যেসব অ্যাপ ব্যবহার করেন সেগুলোই আমরা যুক্ত করি — বদলানোর ঝামেলা নেই, নতুন প্ল্যাটফর্ম শেখার দরকার নেই।", "हर काम उस दोहराव वाले काम से शुरू होता है जो आपका सप्ताह खा जाता है। हम आपके मौजूदा ऐप्स को जोड़ते हैं — कोई बदलाव नहीं, नया प्लेटफ़ॉर्म सीखने की ज़रूरत नहीं।", "يبدأ كل تعاون بالعمل المتكرر الذي يستهلك أسبوعك. نربط التطبيقات التي تستخدمها بالفعل — دون استبدال أو تعلّم منصة جديدة.", "すべての案件は、あなたの時間を奪う繰り返し作業から始まります。今お使いのアプリをそのままつなぎます。入れ替えも、新しいプラットフォームの習得も不要です。"],
    "n8n Workflow Automation": ["n8n ওয়ার্কফ্লো অটোমেশন", "n8n वर्कफ़्लो ऑटोमेशन", "أتمتة سير عمل n8n", "n8nワークフロー自動化"],
    "Custom n8n workflows that move data between your apps, chase invoices, remind clients and keep records — running the same way at midnight, on weekends and on holidays.": ["কাস্টম n8n ওয়ার্কফ্লো যা আপনার অ্যাপগুলোর মধ্যে ডেটা পাঠায়, ইনভয়েসের পেছনে লাগে, ক্লায়েন্টকে মনে করিয়ে দেয় আর রেকর্ড রাখে — মাঝরাতে, সাপ্তাহিক ছুটিতে, সবসময় একইভাবে চলে।", "कस्टम n8n वर्कफ़्लो जो आपके ऐप्स के बीच डेटा भेजते हैं, इनवॉइस का पीछा करते हैं, ग्राहकों को याद दिलाते हैं और रिकॉर्ड रखते हैं — आधी रात, सप्ताहांत और छुट्टियों में भी उसी तरह चलते हैं।", "سير عمل n8n مخصص ينقل البيانات بين تطبيقاتك، ويتابع الفواتير، ويذكّر العملاء، ويحفظ السجلات — يعمل بالطريقة نفسها في منتصف الليل وعطلات نهاية الأسبوع.", "アプリ間のデータ連携、請求の督促、顧客へのリマインド、記録管理を行うカスタムn8nワークフロー。深夜も週末も同じように稼働します。"],
    "AI Chatbots & AI Agents": ["AI চ্যাটবট ও AI এজেন্ট", "AI चैटबॉट और AI एजेंट", "روبوتات محادثة ووكلاء ذكاء اصطناعي", "AIチャットボット＆AIエージェント"],
    "Chatbots for your website, WhatsApp and Messenger that answer from your real business information, take bookings and orders, and hand over to a human when it matters.": ["আপনার ওয়েবসাইট, WhatsApp আর Messenger-এর জন্য চ্যাটবট, যা আপনার আসল ব্যবসার তথ্য থেকে উত্তর দেয়, বুকিং ও অর্ডার নেয়, আর দরকার হলে মানুষের কাছে পাঠিয়ে দেয়।", "आपकी वेबसाइट, WhatsApp और Messenger के लिए चैटबॉट, जो आपके असली व्यवसाय की जानकारी से जवाब देते हैं, बुकिंग और ऑर्डर लेते हैं, और ज़रूरत पड़ने पर इंसान को सौंप देते हैं।", "روبوتات محادثة لموقعك وواتساب وماسنجر ترد من معلومات عملك الحقيقية، وتأخذ الحجوزات والطلبات، وتحوّل إلى إنسان عند الحاجة.", "Webサイト、WhatsApp、Messenger向けチャットボット。実際の事業情報から回答し、予約・注文を受け、必要なときは人へ引き継ぎます。"],
    "Facebook & WhatsApp Automation": ["Facebook ও WhatsApp অটোমেশন", "Facebook और WhatsApp ऑटोमेशन", "أتمتة فيسبوك وواتساب", "Facebook＆WhatsApp自動化"],
    "Automatic replies, comment handling and lead capture on the channels your customers already use — so no enquiry sits unanswered while your team is busy or asleep.": ["আপনার কাস্টমাররা যেসব চ্যানেল ব্যবহার করে সেখানেই অটো রিপ্লাই, কমেন্ট হ্যান্ডলিং আর লিড ক্যাপচার — টিম ব্যস্ত বা ঘুমিয়ে থাকলেও কোনো জিজ্ঞাসা উত্তর ছাড়া থাকে না।", "आपके ग्राहक जिन चैनलों का उपयोग करते हैं वहीं ऑटो-रिप्लाई, कमेंट हैंडलिंग और लीड कैप्चर — टीम व्यस्त या सो रही हो तब भी कोई पूछताछ बिना जवाब नहीं रहती।", "ردود تلقائية ومعالجة تعليقات والتقاط عملاء محتملين في القنوات التي يستخدمها عملاؤك — فلا يبقى أي استفسار دون رد.", "顧客が使うチャネルで自動返信、コメント対応、リード獲得。チームが忙しい時も就寝中も、問い合わせを放置しません。"],
    "SEO Services": ["SEO সার্ভিস", "SEO सेवाएँ", "خدمات SEO", "SEOサービス"],
    "Technical SEO, keyword-led content and automated weekly audits, built on 10+ years of hands-on SEO work. Our own site is audited by a workflow we built — the same system can watch yours.": ["টেকনিক্যাল SEO, কীওয়ার্ড-ভিত্তিক কনটেন্ট আর অটোমেটেড সাপ্তাহিক অডিট, ১০+ বছরের হাতে-কলমে SEO অভিজ্ঞতার ওপর দাঁড়িয়ে। আমাদের নিজের সাইট আমাদের বানানো ওয়ার্কফ্লো দিয়েই অডিট হয় — একই সিস্টেম আপনারটাও দেখতে পারে।", "तकनीकी SEO, कीवर्ड-आधारित कंटेंट और स्वचालित साप्ताहिक ऑडिट, 10+ वर्षों के व्यावहारिक SEO अनुभव पर आधारित। हमारी अपनी साइट हमारे बनाए वर्कफ़्लो से ऑडिट होती है — वही सिस्टम आपकी साइट भी देख सकता है।", "SEO تقني ومحتوى مبني على الكلمات المفتاحية وتدقيق أسبوعي مؤتمت، بخبرة عملية تتجاوز 10 سنوات. موقعنا يُدقَّق بسير عمل بنيناه — والنظام نفسه يمكنه مراقبة موقعك.", "テクニカルSEO、キーワード主導のコンテンツ、週次自動診断。10年以上の実務経験に基づきます。自社サイトも自作ワークフローで診断しており、同じ仕組みで貴社サイトも監視できます。"],
    "Web Development — WordPress & Custom": ["ওয়েব ডেভেলপমেন্ট — WordPress ও কাস্টম", "वेब डेवलपमेंट — WordPress और कस्टम", "تطوير الويب — ووردبريس ومخصص", "Web開発 — WordPress＆カスタム"],
    "Software & Mobile App Development": ["সফটওয়্যার ও মোবাইল অ্যাপ ডেভেলপমেন্ট", "सॉफ़्टवेयर और मोबाइल ऐप डेवलपमेंट", "تطوير البرمجيات وتطبيقات الجوال", "ソフトウェア＆モバイルアプリ開発"],
    "AI Automation Training": ["AI অটোমেশন ট্রেনিং", "AI ऑटोमेशन प्रशिक्षण", "تدريب أتمتة الذكاء الاصطناعي", "AIオートメーション研修"],
    "Live AI automation classes in Bangla, taught by Sohel six days a week — real workflows explained node by node, the same systems we build for clients.": ["বাংলায় লাইভ AI অটোমেশন ক্লাস, সোহেল সপ্তাহে ছয় দিন নেন — আসল ওয়ার্কফ্লো নোড ধরে ধরে বোঝানো হয়, ক্লায়েন্টদের জন্য বানানো একই সিস্টেম।", "बांग्ला में लाइव AI ऑटोमेशन क्लास, सोहेल सप्ताह में छह दिन लेते हैं — असली वर्कफ़्लो नोड-दर-नोड समझाए जाते हैं, वही सिस्टम जो हम ग्राहकों के लिए बनाते हैं।", "دروس مباشرة في أتمتة الذكاء الاصطناعي بالبنغالية، يدرّسها سهيل ستة أيام في الأسبوع — سير عمل حقيقي يُشرح عقدة بعقدة.", "ベンガル語のAIオートメーション・ライブ講義。ソヘルが週6日、実際のワークフローをノードごとに解説します。"],
    "Digital Marketing": ["ডিজিটাল মার্কেটিং", "डिजिटल मार्केटिंग", "التسويق الرقمي", "デジタルマーケティング"],
    "See the full service page →": ["পুরো সার্ভিস পেজ দেখুন →", "पूरी सेवा पेज देखें →", "عرض صفحة الخدمة كاملة ←", "サービス詳細を見る →"],
    "Our work": ["আমাদের কাজ", "हमारा काम", "أعمالنا", "実績"],
    "Client reviews": ["ক্লায়েন্ট রিভিউ", "ग्राहक समीक्षाएँ", "آراء العملاء", "クライアントの声"],
    "Leave a review": ["রিভিউ দিন", "समीक्षा दें", "اترك تقييمًا", "レビューを書く"],
    "About us": ["আমাদের সম্পর্কে", "हमारे बारे में", "من نحن", "私たちについて"],
    "Getting started": ["শুরু করা", "शुरुआत", "البدء", "はじめ方"],
    "The team": ["টিম", "टीम", "الفريق", "チーム"],
    "FAQ": ["সাধারণ প্রশ্ন", "सामान्य प्रश्न", "الأسئلة الشائعة", "よくある質問"],
    "Free services": ["ফ্রি সার্ভিস", "मुफ़्त सेवाएँ", "خدمات مجانية", "無料サービス"],
    "Request a free service": ["ফ্রি সার্ভিসের অনুরোধ করুন", "मुफ़्त सेवा का अनुरोध करें", "اطلب خدمة مجانية", "無料サービスを申し込む"],
    "Your name": ["আপনার নাম", "आपका नाम", "اسمك", "お名前"],
    "Your WhatsApp number or email": ["আপনার WhatsApp নম্বর বা ইমেইল", "आपका WhatsApp नंबर या ईमेल", "رقم واتساب أو بريدك الإلكتروني", "WhatsApp番号またはメール"],
    "What do you want?": ["আপনি কী চান?", "आप क्या चाहते हैं?", "ماذا تريد؟", "ご希望は？"],
    "Your website or Facebook Page link": ["আপনার ওয়েবসাইট বা Facebook Page-এর লিংক", "आपकी वेबसाइट या Facebook Page का लिंक", "رابط موقعك أو صفحة فيسبوك", "WebサイトまたはFacebookページのリンク"],
    "What do you need done? Tell us in detail": ["কী কাজ দরকার? বিস্তারিত বলুন", "आपको क्या करवाना है? विस्तार से बताएँ", "ما الذي تحتاجه؟ أخبرنا بالتفصيل", "必要な作業を詳しく教えてください"],
    "Send by email": ["ইমেইলে পাঠান", "ईमेल से भेजें", "إرسال بالبريد", "メールで送信"],
    "Send via WhatsApp": ["WhatsApp-এ পাঠান", "WhatsApp से भेजें", "إرسال عبر واتساب", "WhatsAppで送信"],
    "Email instead": ["ইমেইল করুন", "ईमेल करें", "راسلنا بالبريد", "メールする"],
    "Chat on WhatsApp": ["WhatsApp-এ চ্যাট করুন", "WhatsApp पर चैट करें", "تحدث عبر واتساب", "WhatsAppで相談"],
    "View all articles": ["সব আর্টিকেল দেখুন", "सभी लेख देखें", "عرض جميع المقالات", "記事をすべて見る"],
    "All Articles": ["সব আর্টিকেল", "सभी लेख", "جميع المقالات", "すべての記事"],
    "Facebook Page": ["Facebook Page", "Facebook Page", "صفحة فيسبوك", "Facebookページ"],
    "Email": ["ইমেইল", "ईमेल", "البريد الإلكتروني", "メール"],
    "Privacy Policy": ["প্রাইভেসি পলিসি", "गोपनीयता नीति", "سياسة الخصوصية", "プライバシーポリシー"],
    "Terms of Service": ["সার্ভিসের শর্তাবলি", "सेवा की शर्तें", "شروط الخدمة", "利用規約"],
    "Refund Policy": ["রিফান্ড পলিসি", "धनवापसी नीति", "سياسة الاسترداد", "返金ポリシー"],
    "Data Security & Confidentiality": ["ডেটা নিরাপত্তা ও গোপনীয়তা", "डेटा सुरक्षा और गोपनीयता", "أمن البيانات والسرية", "データセキュリティと機密保持"],
    "Client Onboarding": ["ক্লায়েন্ট অনবোর্ডিং", "क्लाइंट ऑनबोर्डिंग", "بدء العمل مع العميل", "クライアント・オンボーディング"],
    "Maintenance & Support": ["রক্ষণাবেক্ষণ ও সাপোর্ট", "रखरखाव और सहायता", "الصيانة والدعم", "保守＆サポート"],
    "Email Sohel Ahmed": ["সোহেল আহমেদকে ইমেইল করুন", "सोहेल अहमद को ईमेल करें", "راسل سهيل أحمد", "ソヘル・アーメドへメール"],
    "© 2026 Rank Vai Creation. All rights reserved.": ["© ২০২৬ Rank Vai Creation. সর্বস্বত্ব সংরক্ষিত।", "© 2026 Rank Vai Creation. सर्वाधिकार सुरक्षित।", "© 2026 Rank Vai Creation. جميع الحقوق محفوظة.", "© 2026 Rank Vai Creation. All rights reserved."],
    "Load more articles": ["আরও আর্টিকেল দেখুন", "और लेख देखें", "تحميل المزيد من المقالات", "記事をもっと見る"],
    "← Back to home": ["← হোমে ফিরুন", "← होम पर वापस", "→ العودة إلى الرئيسية", "← ホームへ戻る"],
    "← All services": ["← সব সার্ভিস", "← सभी सेवाएँ", "→ جميع الخدمات", "← サービス一覧"],
    "What's included": ["যা যা থাকছে", "क्या शामिल है", "ما الذي يشمله", "含まれる内容"],
    "Common questions": ["সাধারণ প্রশ্ন", "सामान्य प्रश्न", "أسئلة شائعة", "よくある質問"],
    "Other services": ["অন্যান্য সার্ভিস", "अन्य सेवाएँ", "خدمات أخرى", "その他のサービス"],
    "Want this running in your business?": ["এটা আপনার ব্যবসায় চালাতে চান?", "क्या आप इसे अपने व्यवसाय में चलाना चाहते हैं?", "هل تريد تشغيل هذا في عملك؟", "あなたのビジネスでも動かしませんか？"],
    "Previous": ["আগের", "पिछला", "السابق", "前へ"],
    "Next": ["পরের", "अगला", "التالي", "次へ"]
  };
  /* Elements whose inner markup is translated as a whole: selector -> [bn,hi,ar,ja] */
  var H = [
    [".hero h1", [
      "আপনার AI অটোমেশন পার্টনার, যে <span class='it'>n8n ওয়ার্কফ্লো,</span> <span class='it'>চ্যাটবট</span> ও <span class='it'>SEO</span>-কে এক গ্রোথ ইঞ্জিনে জুড়ে দেয়",
      "आपका AI ऑटोमेशन पार्टनर, जो <span class='it'>n8n वर्कफ़्लो,</span> <span class='it'>चैटबॉट</span> और <span class='it'>SEO</span> को एक ग्रोथ इंजन में जोड़ता है",
      "شريكك في أتمتة الذكاء الاصطناعي الذي يجمع <span class='it'>سير عمل n8n</span> و<span class='it'>روبوتات المحادثة</span> و<span class='it'>SEO</span> في محرك نمو واحد",
      "<span class='it'>n8nワークフロー</span>、<span class='it'>チャットボット</span>、<span class='it'>SEO</span>を一つの成長エンジンに統合するAIオートメーション・パートナー"]],
    [".samples-panel h2", [
      "কেনার আগে <span class='it'>১৪২টি স্যাম্পল AI এজেন্ট</span> দেখুন",
      "खरीदने से पहले <span class='it'>142 नमूना AI एजेंट</span> देखें",
      "شاهد <span class='it'>142 وكيل ذكاء اصطناعي تجريبيًا</span> قبل الشراء",
      "購入前に<span class='it'>142のサンプルAIエージェント</span>をご覧ください"]],
    ["#services .sec-head h2", [
      "আমাদের <span class='it acc'>সার্ভিস</span>", "हमारी <span class='it acc'>सेवाएँ</span>",
      "<span class='it acc'>خدماتنا</span>", "提供<span class='it acc'>サービス</span>"]],
    [".n8n-proof h3 a", [
      "আমাদের ওয়ার্কফ্লো শুধু চলেই না।<br>n8n-এর নিজের রিভিউতেও পাস করে।",
      "हमारे वर्कफ़्लो सिर्फ़ चलते नहीं।<br>वे n8n की अपनी समीक्षा भी पास करते हैं।",
      "سير عملنا لا يعمل فقط.<br>بل يجتاز مراجعة n8n نفسها.",
      "私たちのワークフローは動くだけではありません。<br>n8n自身の審査も通過します。"]],
    ["#work .sec-head h2", [
      "আমাদের <span class='it acc'>কেস</span>", "हमारे <span class='it acc'>केस</span>",
      "<span class='it acc'>حالاتنا</span>", "導入<span class='it acc'>事例</span>"]]
  ];
  var IDX = { bn: 0, hi: 1, ar: 2, ja: 3 };
  var origText = new WeakMap(), origHTML = new WeakMap(), origPh = new WeakMap();
  var current = "en";
  try { current = localStorage.getItem("rvc-lang") || "en"; } catch (e) {}
  if (!LANGS.some(function (l) { return l.code === current; })) current = "en";

  function apply(lang) {
    current = lang;
    try { localStorage.setItem("rvc-lang", lang); } catch (e) {}
    document.documentElement.lang = lang === "bn" ? "bn" : lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    var i = IDX[lang];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest(".rvc-lang")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      if (!origText.has(node)) origText.set(node, node.nodeValue);
      var orig = origText.get(node), key = orig.trim().replace(/\s+/g, " ");
      if (lang === "en" || !D[key]) { node.nodeValue = orig; return; }
      var lead = orig.match(/^\s*/)[0], trail = orig.match(/\s*$/)[0];
      node.nodeValue = lead + D[key][i] + trail;
    });
    document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach(function (el) {
      if (!origPh.has(el)) origPh.set(el, el.getAttribute("placeholder"));
      var o = origPh.get(el);
      el.setAttribute("placeholder", lang !== "en" && D[o] ? D[o][i] : o);
    });
    H.forEach(function (pair) {
      document.querySelectorAll(pair[0]).forEach(function (el) {
        if (!origHTML.has(el)) origHTML.set(el, el.innerHTML);
        setSafeHTML(el, lang === "en" ? origHTML.get(el) : pair[1][i]);
      });
    });
    var lbl = document.querySelector(".rvc-lang-btn .rvc-lang-cur");
    if (lbl) lbl.textContent = LANGS.filter(function (l) { return l.code === lang; })[0].short;
    document.querySelectorAll(".rvc-lang-menu button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.lang === lang);
      b.setAttribute("aria-checked", b.dataset.lang === lang ? "true" : "false");
    });
  }

  function setSafeHTML(el, html) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var stack = [el], re = /<span class=['"]([^'"]*)['"]>|<\/span>|<br\s*\/?>|[^<]+/g, m;
    while ((m = re.exec(html))) {
      var tok = m[0];
      if (tok.indexOf("<span") === 0) { var sp = document.createElement("span"); sp.className = m[1]; stack[stack.length-1].appendChild(sp); stack.push(sp); }
      else if (tok === "</span>") { if (stack.length > 1) stack.pop(); }
      else if (tok.indexOf("<br") === 0) stack[stack.length-1].appendChild(document.createElement("br"));
      else stack[stack.length-1].appendChild(document.createTextNode(tok.replace(/&amp;/g, "&").replace(/&rsquo;/g, "\u2019").replace(/&lsquo;/g, "\u2018").replace(/&quot;/g, '"')));
    }
  }
  function build() {
    var style = document.createElement("style");
    style.textContent =
      "header nav a{white-space:nowrap}header .topbar{flex-wrap:nowrap;gap:12px}header .brand{white-space:nowrap;flex:none}.rvc-lang{flex:none}" +
      "@media(max-width:760px){header .topbar{flex-wrap:wrap}header nav a{white-space:normal}}" +
      ".rvc-lang{position:relative;display:inline-flex;margin-inline-start:10px;vertical-align:middle;z-index:1200}" +
      ".rvc-lang-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid rgba(120,90,200,.45);background:rgba(255,255,255,.85);color:#241b3a;font:600 13px/1 inherit;cursor:pointer;white-space:nowrap}" +
      ".rvc-lang-btn:hover{border-color:#7c5cd6}.rvc-lang-btn svg{width:15px;height:15px;flex:none}" +
      ".rvc-lang-menu{position:absolute;top:calc(100% + 8px);inset-inline-end:0;min-width:168px;background:#fff;border:1px solid #e6def7;border-radius:14px;box-shadow:0 18px 44px rgba(30,16,70,.22);padding:6px;display:none}" +
      ".rvc-lang.open .rvc-lang-menu{display:block}" +
      ".rvc-lang-menu button{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;padding:9px 11px;border:0;border-radius:9px;background:none;color:#241b3a;font:500 14px/1.2 inherit;cursor:pointer;text-align:start}" +
      ".rvc-lang-menu button:hover{background:#f3efff}.rvc-lang-menu button.active{background:#ece4ff;font-weight:700}" +
      ".rvc-lang-menu .tick{opacity:0;color:#6d4bd8}.rvc-lang-menu button.active .tick{opacity:1}" +
      "[dir=rtl] body{text-align:right}[dir=rtl] .rvc-lang-menu{inset-inline-end:auto;inset-inline-start:0}" +
      "@media(max-width:720px){.rvc-lang-btn{padding:6px 9px;font-size:12px}.rvc-lang{margin-inline-start:auto}header .brand small{display:none}#menuBtn{margin-left:0!important}}";
    document.head.appendChild(style);
    var wrap = document.createElement("div");
    wrap.className = "rvc-lang";
    var btn0 = document.createElement("button");
    btn0.type = "button"; btn0.className = "rvc-lang-btn";
    btn0.setAttribute("aria-haspopup", "menu"); btn0.setAttribute("aria-expanded", "false");
    btn0.setAttribute("aria-label", "Change language / ভাষা বদলান");
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor"); svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("aria-hidden", "true");
    var circ = document.createElementNS(NS, "circle");
    circ.setAttribute("cx", "12"); circ.setAttribute("cy", "12"); circ.setAttribute("r", "9");
    var path = document.createElementNS(NS, "path");
    path.setAttribute("d", "M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z");
    svg.appendChild(circ); svg.appendChild(path); btn0.appendChild(svg);
    var cur = document.createElement("span"); cur.className = "rvc-lang-cur"; cur.textContent = "EN";
    var caret = document.createElement("span"); caret.setAttribute("aria-hidden", "true"); caret.textContent = "▾";
    btn0.appendChild(cur); btn0.appendChild(caret); wrap.appendChild(btn0);
    var menu = document.createElement("div");
    menu.className = "rvc-lang-menu"; menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "Language");
    LANGS.forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "menuitemradio");
      b.dataset.lang = l.code; b.setAttribute("lang", l.code);
      var s1 = document.createElement("span"); s1.textContent = l.label;
      var s2 = document.createElement("span"); s2.className = "tick"; s2.textContent = "✓";
      b.appendChild(s1); b.appendChild(s2); menu.appendChild(b);
    });
    wrap.appendChild(menu);
    var header = document.querySelector("header .hbar, header .topbar, header .head, header .wrap, header");
    var menuBtn = document.getElementById("menuBtn");
    if (menuBtn && menuBtn.parentNode) menuBtn.parentNode.insertBefore(wrap, menuBtn);
    else if (header && header.querySelector("nav")) header.querySelector("nav").appendChild(wrap);
    else if (header) header.appendChild(wrap);
    else { wrap.style.cssText = "position:fixed;top:12px;inset-inline-end:12px"; document.body.appendChild(wrap); }
    var btn = wrap.querySelector(".rvc-lang-btn");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = wrap.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function () {
      wrap.classList.remove("open"); btn.setAttribute("aria-expanded", "false");
    });
    wrap.querySelectorAll(".rvc-lang-menu button").forEach(function (b) {
      b.addEventListener("click", function () {
        apply(b.dataset.lang);
        wrap.classList.remove("open"); btn.setAttribute("aria-expanded", "false");
      });
    });
    apply(current);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
  window.RVCLanguage = { set: apply, get: function () { return current; } };
})();
