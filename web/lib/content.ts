export type Lang = "hi" | "en";
export type Text = { hi: string; en: string };
export type Item = { slug: string; label: Text };
export type Section = { slug: string; label: Text; items: Item[] };

export const isLang = (v: string): v is Lang => v === "hi" || v === "en";
const t = (hi: string, en: string): Text => ({ hi, en });
const i = (slug: string, hi: string, en: string): Item => ({ slug, label: t(hi, en) });

export const PHONE = "9170420634";
export const NAME = t("श्री गुरु रविदास अखाड़ा समिति", "Shri Guru Ravidas Akhada Samiti");
export const ADDRESS = t(
  "गुरु रविदास धाम, मनोरमा कॉलोनी के पास, गुरु रविदास कॉलोनी, मधुकर शाह वार्ड क्र. 04, सागर, मध्य प्रदेश 470001",
  "Guru Ravidas Dham, near Manorama Colony, Guru Ravidas Colony, Madhukar Shah Ward No. 04, Sagar, Madhya Pradesh 470001",
);

export const NAV: Section[] = [
  { slug: "about", label: t("हमारे बारे में", "About"), items: [
    i("history", "समाज का इतिहास", "Community history"),
    i("gotra", "गोत्र एवं वंशावली", "Gotra and lineage"),
    i("culture", "संस्कृति और त्योहार", "Culture and festivals"),
    i("bye-laws", "संविधान एवं नियमावली", "Constitution and bye-laws"),
  ] },
  { slug: "mahapurush", label: t("हमारे महापुरुष", "Our great souls"), items: [
    i("sant-ravidas", "संत रविदास जी महाराज", "Sant Ravidas Ji Maharaj"),
    i("dr-ambedkar", "बाबा साहब डॉ. अम्बेडकर जी", "Babasaheb Dr. Ambedkar"),
    i("sants", "प्रमुख संत", "Revered sants"),
    i("others", "अन्य महापुरुष", "Other great figures"),
  ] },
  { slug: "guru-ghar", label: t("गुरु घर और कार्यालय", "Guru Ghar and offices"), items: [
    i("temples", "मंदिर एवं गुरु घर", "Temples and Guru Ghar"),
    i("offices", "हमारे कार्यालय", "Our offices"),
    i("sanskar", "जन्म से मोक्ष तक सेवाएं", "Services from birth to last rites"),
    i("properties", "धर्मशाला एवं छात्रावास", "Dharamshala and hostels"),
  ] },
  { slug: "organization", label: t("संगठन", "Organization"), items: [
    i("national", "राष्ट्रीय कार्यकारिणी", "National committee"),
    i("state", "प्रदेश कार्यकारिणी", "State committees"),
    i("district", "जिला एवं ग्रामीण समितियां", "District and village committees"),
    i("youth-women", "युवा एवं महिला प्रकोष्ठ", "Youth and women's wings"),
    i("elections", "समिति के चुनाव", "Samiti elections"),
  ] },
  { slug: "services", label: t("समाज सेवाएं", "Services"), items: [
    i("directory", "सदस्य सूची", "Member directory"), i("blood-donors", "रक्तदाता सूची", "Blood donors"),
    i("matrimonial", "वैवाहिक परिचय", "Matrimonial"), i("stories", "सफलता की कहानियां", "Success stories"),
    i("scholarships", "शिक्षा एवं छात्रवृत्ति", "Education and scholarships"),
    i("achievers", "प्रतिभा सम्मान", "Achievers"),
    i("jobs", "रोजगार एवं भर्ती", "Jobs and recruitment"), i("business", "व्यापार और पेशेवर सूची", "Business directory"),
    i("welfare", "स्वास्थ्य एवं कानूनी सहायता", "Health and legal help"),
  ] },
  { slug: "market", label: t("बाजार", "Market"), items: [
    i("store", "समाज सहकारी स्टोर", "Community store"),
    i("packages", "विवाह पैकेज", "Wedding packages"),
    i("partners", "सत्यापित पार्टनर", "Verified partners"),
    i("join", "पार्टनर बनें", "Become a partner"),
  ] },
  { slug: "events", label: t("कार्यक्रम", "Events"), items: [
    i("calendar", "आगामी कार्यक्रम", "Upcoming events"),
    i("yatra", "तीर्थ यात्रा", "Pilgrimage"),
    i("news", "समाचार", "News"),
    i("gallery", "फोटो एवं वीडियो", "Photos and videos"),
    i("magazine", "ई-पत्रिका", "E-magazine"),
  ] },
  { slug: "contact", label: t("संपर्क", "Contact"), items: [
    i("programme", "सत्संग, दरबार या कार्यक्रम हेतु", "Satsang, darbar or programme"),
    i("complaint", "शिकायत हेतु", "Make a complaint"),
  ] },
];

export const REGISTER: Section = { slug: "register", label: t("पंजीयन", "Register"), items: [
  i("family", "परिवार जनगणना", "Family census"),
  i("student", "विद्यार्थी", "Student"),
  i("shopkeeper", "दुकानदार / व्यापारी", "Shopkeeper or trader"),
  i("employee", "नौकरीपेशा", "Employee"),
  i("politician", "जनप्रतिनिधि / नेता", "Political leader"),
  i("sadhu", "साधु / संत", "Sadhu or sant"),
  i("occupation", "अन्य व्यवसाय", "Other occupation"),
  i("temple", "मंदिर / कार्यालय", "Temple or office"),
] };

export const FOOTER: Section = { slug: "legal", label: t("नियम", "Policies"), items: [
  i("privacy", "गोपनीयता नीति", "Privacy policy"),
  i("terms", "नियम एवं शर्तें", "Terms and conditions"),
  i("refunds", "रिफंड नीति", "Refund policy"),
  i("faq", "अक्सर पूछे जाने वाले प्रश्न", "FAQs"),
] };

export const DONATE: Section = { slug: "donate", label: t("सहयोग करें", "Support us"), items: [i("audit", "आय-व्यय और ऑडिट रिपोर्ट", "Accounts and audit reports")] };

export const SECTIONS = [...NAV, REGISTER, DONATE, FOOTER];

export const STAGES: { name: Text; body: Text }[] = [
  { name: t("जन्म", "Birth"), body: t("गोद भराई, छठी, नामकरण और कुण्डली", "Godh bharai, chhathi, naming and kundli") },
  { name: t("शिक्षा", "Education"), body: t("कोचिंग, पुस्तकालय और छात्रवृत्ति", "Coaching, library and scholarships") },
  { name: t("रोजगार", "Work"), body: t("कंप्यूटर, सिलाई, तकनीकी प्रशिक्षण और नौकरी", "Computer, tailoring and technical training, and jobs") },
  { name: t("विवाह", "Marriage"), body: t("परिचय, सगाई और सामूहिक विवाह", "Introductions, engagement and mass weddings") },
  { name: t("परिवार", "Family"), body: t("जन्मदिन, गृह प्रवेश और सहकारी स्टोर", "Birthdays, house-warming and co-operative store") },
  { name: t("सत्संग", "Satsang"), body: t("गुरु रविदास जयंती, दरबार, भजन और भंडारा", "Guru Ravidas Jayanti, darbar, bhajan and bhandara") },
  { name: t("तीर्थ", "Pilgrimage"), body: t("सीर गोवर्धनपुर, वाराणसी सहित सामूहिक यात्रा", "Group journeys, including Seer Goverdhanpur, Varanasi") },
  { name: t("अंतिम संस्कार", "Last rites"), body: t("स्वर्ग रथ, अस्थि विसर्जन और शांति सभा", "Funeral vehicle, immersion of ashes and prayer meeting") },
];

export const SANTS: Text[] = [
  t("ब्रह्मलीन स्वामी 108 श्री पिपल दास जी महाराज", "Brahmleen Swami 108 Shri Pipal Dass Ji Maharaj"),
  t("ब्रह्मलीन 108 संत श्री सरवण दास जी महाराज", "Brahmleen 108 Sant Shri Sarwan Dass Ji Maharaj"),
  t("ब्रह्मलीन 108 संत श्री हरि दास जी महाराज", "Brahmleen 108 Sant Shri Hari Dass Ji Maharaj"),
  t("ब्रह्मलीन 108 संत श्री ग़रीब दास जी महाराज", "Brahmleen 108 Sant Shri Garib Dass Ji Maharaj"),
  t("अमर शहीद स्वामी रामानन्द जी महाराज", "Amar Shaheed Swami Ramanand Ji Maharaj"),
  t("ब्रह्मलीन 108 संत काशीदास जी महाराज", "Brahmleen 108 Sant Kashi Dass Ji Maharaj"),
  t("108 संत श्री निरंजन दास जी महाराज, गुरु गद्दी पर विराजमान", "108 Sant Shri Niranjan Dass Ji Maharaj, the present Gaddi Nashin"),
];

export const PEOPLE: { photo: string; name: Text; pos?: string; href?: string }[] = [
  { photo: "ravidas", href: "sant-ravidas", name: t("संत रविदास जी महाराज", "Sant Ravidas Ji Maharaj") },
  { photo: "ambedkar-portrait", href: "dr-ambedkar", name: t("डॉ. अम्बेडकर जी", "Dr. Ambedkar"), pos: "50% 0" },
  { photo: "ramanand", href: "sants", name: t("संत रामानन्द जी", "Sant Ramanand Ji"), pos: "50% 0" },
  { photo: "sant-white", name: t("नाम की पुष्टि बाकी", "Name to be confirmed"), pos: "42% 0" },
  { photo: "sevak", name: t("नाम की पुष्टि बाकी", "Name to be confirmed"), pos: "50% 0" },
];

export const TEMPLES: { photo: string; name: Text }[] = [
  { photo: "temple-seer-goverdhanpur", name: t("श्री गुरु रविदास जन्मस्थान मंदिर, सीर गोवर्धनपुर, वाराणसी", "Shri Guru Ravidas Birthplace Temple, Seer Goverdhanpur, Varanasi") },
  { photo: "temple-raj-ghat", name: t("गुरु रविदास मंदिर, राजघाट, वाराणसी", "Guru Ravidas Temple, Raj Ghat, Varanasi") },
];
