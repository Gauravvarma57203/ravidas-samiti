import { DISTRICTS, HOME_STATE, STATES } from "./areas";
import { ageOn, ascii, GENDERS, realDay, YESNO, type Errors, type Option } from "./census";
import { CATS, isCat } from "./cats";
import { cleanPhone } from "./contact";
import type { Lang, Text } from "./content";
import { GROUPS, jobOptions } from "./occupations";
import { CAUSES } from "./rupees";

// Every Phase 3 form is described here once. The same description draws the form, checks it on the server and shows the answers.
export type Field = { key: string; label: Text; type: "text" | "area" | "select" | "picks" | "date" | "phone" | "number" | "tick"; options?: Option[]; grouped?: boolean; optional?: boolean; min?: number; max?: number; hint?: Text; secret?: boolean; chips?: number[] };
export type Part = { title: Text; fields: Field[] };
export type Answers = Record<string, string>;
export type Kind = "match" | "job" | "business" | "scholarship" | "partner";
export type Reg = "pass" | "meet" | "wedding" | "yatra";

const T = (hi: string, en: string): Text => ({ hi, en });
const o = (value: string, hi: string, en: string): Option => ({ value, label: T(hi, en) });
const f = (type: Field["type"], key: string, hi: string, en: string, more: Partial<Field> = {}): Field => ({ type, key, label: T(hi, en), ...more });
const opt = { optional: true };

export const WED = [o("single", "अविवाहित", "Never married"), o("divorced", "तलाकशुदा", "Divorced"), o("widowed", "विधुर / विधवा", "Widowed")];
export const EDU = [o("1", "10वीं से कम", "Below Class 10"), o("2", "10वीं", "Class 10"), o("3", "12वीं", "Class 12"), o("4", "आई.टी.आई. या डिप्लोमा", "ITI or diploma"), o("5", "स्नातक", "Graduate"), o("6", "स्नातकोत्तर", "Postgraduate"), o("7", "पीएच.डी.", "Doctorate")];
export const WORK = [o("government", "शासकीय सेवा", "Government service"), o("private", "निजी नौकरी", "Private job"), o("business", "स्वयं का व्यापार", "Own business"), o("professional", "डॉक्टर, इंजीनियर, वकील आदि", "Doctor, engineer, lawyer or similar"), o("student", "अध्ययनरत", "Studying"), o("other", "अन्य", "Other")];
export const INCOME = [o("0", "आय नहीं, या बताना नहीं चाहते", "No income, or prefer not to say"), o("1", "1 लाख रुपये तक", "Up to ₹1 lakh"), o("2", "1 से 3 लाख", "₹1 to 3 lakh"), o("3", "3 से 5 लाख", "₹3 to 5 lakh"), o("4", "5 से 10 लाख", "₹5 to 10 lakh"), o("5", "10 लाख से अधिक", "Over ₹10 lakh")];
const HEIGHT = Array.from({ length: 37 }, (_, i) => { const n = 48 + i, a = Math.floor(n / 12), b = n % 12; return o(String(n), `${a} फीट ${b} इंच`, `${a} ft ${b} in`); });
const FOOD = [o("veg", "शाकाहारी", "Vegetarian"), o("nonveg", "मांसाहारी", "Non-vegetarian")];
const CLEAN = [o("yes", "हां", "Yes"), o("no", "नहीं", "No")];
const JOBTYPE = [o("full", "पूरे समय", "Full time"), o("part", "आधे समय", "Part time"), o("contract", "ठेका या कुछ समय के लिए", "Contract or temporary"), o("training", "प्रशिक्षण", "Training")];
export const TRADES = GROUPS.flatMap((_, i) => jobOptions(i));
const count = (key: string, hi: string, en: string) => f("number", key, hi, en, { min: 0, max: 20 });

export const LISTINGS: Record<Kind, { title: Text; one: Text; add: Text; parts: Part[]; files: { slot: string; label: Text; need: boolean; pdf: boolean; hint?: Text }[] }> = {
  match: {
    title: T("वैवाहिक प्रोफाइल", "Matrimonial profiles"), one: T("वैवाहिक प्रोफाइल", "Matrimonial profile"), add: T("प्रोफाइल बनाएं", "Create a profile"),
    parts: [
      { title: T("व्यक्तिगत जानकारी", "Personal details"), fields: [
        f("picks", "wed", "वैवाहिक स्थिति", "Marital status", { options: WED }), f("select", "height", "ऊंचाई", "Height", { options: HEIGHT }), f("text", "complexion", "रंग (वैकल्पिक)", "Complexion (optional)", { ...opt, max: 40 }),
        f("text", "birthPlace", "जन्म स्थान, शहर और राज्य", "Place of birth, city and state"), f("text", "birthTime", "जन्म समय (वैकल्पिक)", "Time of birth (optional)", { ...opt, max: 40, secret: true, hint: T("जैसे सुबह 6:20। दोनों परिवारों की सहमति के बाद ही दिखेगा।", "For example 6:20 am. Shown only after both families agree.") }),
        f("text", "gotra", "अपना गोत्र", "Own gotra"), f("text", "motherGotra", "मामा का गोत्र", "Mother's family gotra"),
        f("picks", "food", "खान-पान", "Food", { options: FOOD }), f("picks", "clean", "धूम्रपान और शराब से दूर", "Does not smoke or drink", { options: CLEAN }),
        f("area", "health", "विकलांगता या स्वास्थ्य की कोई बात जो बताना जरूरी हो (वैकल्पिक)", "Any disability or health condition the other family should know (optional)", { ...opt, max: 500, secret: true, hint: T("दोनों परिवारों की सहमति के बाद ही दिखेगा।", "Shown only after both families agree.") }),
        f("area", "about", "अपने बारे में (वैकल्पिक)", "About the person (optional)", { ...opt, max: 800, hint: T("यहां मोबाइल नंबर या पता न लिखें।", "Do not write a phone number or address here.") }) ] },
      { title: T("शिक्षा और काम", "Education and work"), fields: [
        f("select", "edu", "शिक्षा का स्तर", "Level of education", { options: EDU }), f("text", "degree", "डिग्री या विषय", "Degree or subject"), f("select", "work", "काम का क्षेत्र", "Field of work", { options: WORK }),
        f("text", "post", "पद और संस्था (वैकल्पिक)", "Post and organisation (optional)", opt), f("text", "workCity", "काम का शहर (वैकल्पिक)", "City of work (optional)", opt), f("select", "income", "सालाना आय", "Yearly income", { options: INCOME }) ] },
      { title: T("परिवार", "Family"), fields: [
        f("text", "father", "पिता का नाम और काम", "Father's name and work"), f("text", "mother", "माता का नाम और काम", "Mother's name and work"),
        count("bm", "विवाहित भाई", "Married brothers"), count("bs", "अविवाहित भाई", "Unmarried brothers"), count("sm", "विवाहित बहनें", "Married sisters"), count("ss", "अविवाहित बहनें", "Unmarried sisters"),
        f("picks", "home", "परिवार का प्रकार", "Type of family", { options: [o("joint", "संयुक्त", "Joint"), o("nuclear", "एकल", "Nuclear")] }) ] },
      { title: T("जीवनसाथी से अपेक्षा", "Hopes for a partner"), fields: [
        f("number", "ageFrom", "उम्र, कम से कम", "Age from", { min: 18, max: 80 }), f("number", "ageTo", "उम्र, अधिक से अधिक", "Age to", { min: 18, max: 80 }), f("text", "wantWork", "शिक्षा और काम (वैकल्पिक)", "Education and work (optional)", opt), f("text", "wantPlace", "स्थान या शहर (वैकल्पिक)", "Place or city (optional)", opt) ] },
      { title: T("संपर्क और निजता", "Contact and privacy"), fields: [
        f("text", "contact", "संपर्क करने वाले अभिभावक का नाम", "Name of the guardian to contact", { secret: true, hint: T("नाम और नंबर दोनों परिवारों की सहमति के बाद ही दिखेंगे।", "The name and numbers are shown only after both families agree.") }), f("phone", "phone", "मोबाइल नंबर 1", "Mobile number 1", { secret: true }), f("phone", "phone2", "मोबाइल नंबर 2 (वैकल्पिक)", "Mobile number 2 (optional)", { ...opt, secret: true }),
        f("picks", "photos", "फोटो कौन देखे?", "Who may see the photos?", { secret: true, options: [o("match", "जिन परिवारों की अपनी जांची हुई प्रोफाइल है", "Families with a checked profile of their own"), o("agreed", "केवल वह परिवार जिससे सहमति हो जाए", "Only a family we have agreed with")] }),
        f("tick", "own", "जिनकी यह प्रोफाइल है वे स्वयं इसके लिए सहमत हैं।", "The person in this profile has agreed to it themselves."), f("tick", "true", "सभी जानकारी सही है। समिति इसकी जांच कर सकती है और जांच के बाद इसे दूसरे परिवारों को दिखा सकती है।", "All details are true. The samiti may check them and then show them to other families.") ] },
    ],
    files: [
      { slot: "face", label: T("चेहरे की नई फोटो", "Recent photo of the face"), need: true, pdf: false }, { slot: "full", label: T("पूरी लंबाई की फोटो", "Full-length photo"), need: false, pdf: false },
      { slot: "kundli", label: T("जन्म कुंडली या बायोडाटा", "Kundli or biodata"), need: false, pdf: true, hint: T("दोनों परिवारों की सहमति के बाद ही दिखेगी।", "Shown only after both families agree.") },
      { slot: "proof", label: T("उम्र और पहचान का प्रमाण", "Proof of age and identity"), need: true, pdf: true, hint: T("10वीं की अंकसूची, वोटर कार्ड या लाइसेंस दें। आधार दें तो पहले 8 अंक ढक दें। इसे केवल समिति देखेगी और जांच के बाद यह हट जाएगा।", "Give a Class 10 mark sheet, voter card or licence. If you give Aadhaar, cover the first 8 digits. Only the samiti sees this, and it is deleted after the check.") },
      { slot: "proof2", label: T("शिक्षा या काम का प्रमाण", "Proof of education or work"), need: false, pdf: true, hint: T("यह भी जांच के बाद हट जाएगा।", "This too is deleted after the check.") },
    ],
  },
  job: {
    title: T("मेरी नौकरी की सूचनाएं", "My job posts"), one: T("नौकरी की सूचना", "Job post"), add: T("नौकरी की सूचना डालें", "Post a job"), files: [],
    parts: [
      { title: T("काम", "The job"), fields: [f("text", "title", "पद का नाम", "Job title", { max: 100 }), f("text", "company", "संस्था या दुकान का नाम", "Name of the business"), f("text", "place", "काम की जगह, शहर और राज्य", "Place of work, city and state"), f("select", "type", "काम का प्रकार", "Type of work", { options: JOBTYPE }), f("number", "count", "कितने लोग चाहिए?", "How many people are needed?", { min: 1, max: 500 }), f("text", "salary", "वेतन", "Pay", { hint: T("जैसे 12,000 रुपये महीना", "For example ₹12,000 a month") }), f("text", "education", "शिक्षा या अनुभव", "Education or experience"), f("date", "until", "आवेदन की आखिरी तारीख", "Last date to apply"), f("area", "about", "काम क्या है?", "What does the work involve?", { max: 2000, hint: T("यहां मोबाइल नंबर न लिखें। आवेदन आपको यहीं मिलेंगे।", "Do not write a phone number here. You will receive applications on this website.") })] },
      { title: T("आपका वचन", "Your promise"), fields: [f("tick", "honest", "यह असली नौकरी है। मैं किसी आवेदक से पैसा नहीं लूंगा/लूंगी और उनकी जानकारी केवल भर्ती के लिए उपयोग करूंगा/करूंगी।", "This is a real job. I will not take money from any applicant and will use their details only for recruitment.")] },
    ],
  },
  business: {
    title: T("मेरा व्यापार", "My business"), one: T("व्यापार या सेवा", "Business or service"), add: T("व्यापार या सेवा जोड़ें", "Add a business or service"), files: [],
    parts: [
      { title: T("व्यापार या सेवा", "Business or service"), fields: [f("text", "name", "दुकान, संस्था या सेवा का नाम", "Name of the shop, firm or service", { max: 100 }), f("text", "owner", "संचालक का नाम", "Name of the person who runs it", { max: 100 }), f("select", "trade", "काम का प्रकार", "Type of work", { options: TRADES, grouped: true }), f("text", "timings", "समय (वैकल्पिक)", "Timings (optional)", { ...opt, max: 80 }), f("area", "about", "आप क्या सेवा देते हैं?", "What do you offer?", { max: 800 })] },
      { title: T("पता और संपर्क", "Address and contact"), fields: [f("text", "address", "पता", "Address", { max: 250 }), f("text", "city", "शहर या गांव", "City or village"), f("select", "state", "राज्य", "State", { options: STATES }), f("phone", "phone", "मोबाइल नंबर", "Mobile number"), f("tick", "public", "यह नाम, पता और नंबर वेबसाइट पर सबको दिखाया जा सकता है।", "This name, address and number may be shown to everyone on the website.")] },
    ],
  },
  scholarship: {
    title: T("छात्रवृत्ति के आवेदन", "Scholarship applications"), one: T("छात्रवृत्ति का आवेदन", "Scholarship application"), add: T("छात्रवृत्ति के लिए आवेदन करें", "Apply for a scholarship"),
    parts: [
      { title: T("पढ़ाई", "Studies"), fields: [f("text", "course", "अभी की कक्षा या कोर्स", "Current class or course"), f("text", "school", "स्कूल या कॉलेज", "School or college"), f("text", "last", "पिछली परीक्षा", "Last exam passed", { hint: T("जैसे 12वीं, 2026", "For example Class 12, 2026") }), f("number", "marks", "पिछली परीक्षा में प्रतिशत", "Percentage in the last exam", { min: 0, max: 100 })] },
      { title: T("जरूरत", "The need"), fields: [f("select", "income", "परिवार की सालाना आय", "Family's yearly income", { options: INCOME.slice(1) }), f("number", "amount", "कितनी मदद चाहिए? (रुपये)", "How much help is needed? (₹)", { min: 100, max: 1000000 }), f("text", "other", "दूसरी छात्रवृत्ति मिलती हो तो नाम और राशि (वैकल्पिक)", "Any other scholarship received, with the amount (optional)", opt), f("area", "why", "मदद किस काम के लिए चाहिए?", "What is the help for?", { max: 1500 }), f("tick", "true", "सभी जानकारी सही है। समिति इसकी जांच कर सकती है। विद्यार्थी 18 वर्ष से छोटा है तो अभिभावक सहमत हैं।", "All details are true and the samiti may check them. If the student is under 18, a guardian agrees.")] },
    ],
    files: [
      { slot: "marks", label: T("पिछली कक्षा की अंकसूची", "Last mark sheet"), need: true, pdf: true }, { slot: "income", label: T("आय प्रमाण पत्र", "Income certificate"), need: false, pdf: true },
      { slot: "fees", label: T("फीस की रसीद या प्रवेश पत्र", "Fee receipt or admission letter"), need: false, pdf: true },
    ],
  },
  partner: {
    title: T("मेरी पार्टनर दुकान", "My partner business"), one: T("पार्टनर आवेदन", "Partner application"), add: T("पार्टनर बनने का आवेदन करें", "Apply to become a partner"),
    parts: [
      { title: T("दुकान या सेवा", "Shop or service"), fields: [f("text", "name", "फर्म या दुकान का नाम", "Name of the firm or shop", { max: 100 }), f("text", "owner", "संचालक का नाम", "Name of the person who runs it", { max: 100 }), f("select", "cat", "आप क्या देते हैं?", "What do you provide?", { options: Object.entries(CATS).map(([value, c]) => ({ value, label: c.label })) }), f("text", "serve", "कहां तक सेवा देते हैं?", "Which places do you serve?", { max: 200, hint: T("जैसे सागर, दमोह और आसपास 60 किमी", "For example Sagar, Damoh and 60 km around") }), f("area", "about", "अपने काम के बारे में बताएं", "Tell us about your work", { max: 1500, hint: T("यहां कीमत न लिखें। दरें आवेदन स्वीकृत होने के बाद जोड़ी जाती हैं।", "Do not write prices here. Rates are added after the application is approved.") })] },
      { title: T("पता और संपर्क", "Address and contact"), fields: [f("text", "address", "दुकान का पता", "Address of the shop", { max: 250 }), f("text", "city", "शहर या गांव", "City or village"), f("select", "state", "राज्य", "State", { options: STATES }), f("select", "district", "जिला", "District", { options: [...DISTRICTS, o("other", "मध्य प्रदेश के बाहर", "Outside Madhya Pradesh")] }), f("phone", "phone", "मोबाइल नंबर", "Mobile number")] },
      { title: T("लाइसेंस और पंजीयन", "Licence and registration"), fields: [f("text", "gst", "GST नंबर (हो तो)", "GST number (if any)", { ...opt, max: 15, secret: true }), f("text", "shop", "गुमास्ता या दुकान पंजीयन नंबर (GST न हो तो जरूरी)", "Gumasta or shop registration number (needed if there is no GST number)", { ...opt, max: 60, secret: true }), f("text", "licence", "FSSAI लाइसेंस या वाहन परमिट नंबर", "FSSAI licence or vehicle permit number", { ...opt, max: 60, hint: T("किराना और कैटरिंग के लिए FSSAI और वाहन के लिए परमिट जरूरी है। बाकी काम में खाली छोड़ें।", "Groceries and catering need FSSAI, and vehicles need a permit. Leave this empty for other work.") }), f("date", "until", "यह लाइसेंस या परमिट कब तक मान्य है?", "Until when is this licence or permit valid?", { ...opt, secret: true })] },
      { title: T("घोषणा", "Declaration"), fields: [f("tick", "rules", "मैंने पार्टनर के नियम पढ़ लिए हैं और उनका पालन करूंगा/करूंगी। समिति की मंजूरी के बिना दाम नहीं बढ़ाऊंगा/बढ़ाऊंगी।", "I have read the partner rules and will follow them. I will not raise a price without the samiti's approval."), f("tick", "honest", "मैं हर बिक्री का पक्का बिल दूंगा/दूंगी, सही तौल और शुद्ध सामान दूंगा/दूंगी और समिति को कभी भी जांच करने दूंगा/दूंगी।", "I will give a proper bill for every sale, correct weight and pure goods, and will let the samiti inspect at any time."), f("tick", "fund", "मैं पूरे हुए हर ऑर्डर पर तय अंशदान समिति के कल्याण कोष में जमा करूंगा/करूंगी।", "I will pay the agreed share of every completed order into the samiti's welfare fund."), f("tick", "public", "स्वीकृति के बाद फर्म का नाम, पता और नंबर वेबसाइट पर सबको दिखाया जा सकता है।", "After approval, the firm's name, address and number may be shown to everyone on the website."), f("text", "sign", "घोषणा करने वाले का पूरा नाम", "Full name of the person making this declaration", { max: 100, secret: true })] },
    ],
    files: [
      { slot: "registration", label: T("GST या गुमास्ता प्रमाण पत्र", "GST or Gumasta certificate"), need: true, pdf: true },
      { slot: "licence", label: T("FSSAI लाइसेंस, या वाहन का परमिट और बीमा", "FSSAI licence, or vehicle permit and insurance"), need: false, pdf: true, hint: T("किराना, कैटरिंग और वाहन सेवा के लिए जरूरी।", "Needed for groceries, catering and vehicles.") },
      { slot: "mou", label: T("हस्ताक्षर किया हुआ अनुबंध (MOU)", "Signed agreement (MOU)"), need: false, pdf: true, hint: T("आवेदन सहेजने के बाद इसे छापकर हस्ताक्षर करें, या समिति के कार्यालय में हस्ताक्षर करें।", "Print and sign it after saving the application, or sign it at the samiti's office.") },
    ],
  },
};
export const isKind = (v: unknown): v is Kind => typeof v === "string" && Object.hasOwn(LISTINGS, v);
export const PERSONAL: Kind[] = ["match", "scholarship"]; // about one member of the family

const YOU: Field[] = [f("text", "name", "आपका नाम", "Your name", { max: 100 }), f("phone", "phone", "मोबाइल नंबर", "Mobile number"), f("text", "place", "शहर या गांव", "City or village")];
const side = (k: "g" | "b", hi: string, en: string): Part => ({ title: T(hi, en), fields: [
  f("text", `${k}Name`, "पूरा नाम", "Full name", { max: 100 }), f("date", `${k}Dob`, "जन्मतिथि", "Date of birth"), f("text", `${k}Father`, "पिता का नाम", "Father's name", { max: 100 }), f("text", `${k}Mother`, "माता का नाम", "Mother's name", { max: 100 }),
  f("text", `${k}Gotra`, "गोत्र", "Gotra"), f("picks", `${k}Wed`, "वैवाहिक स्थिति", "Marital status", { options: WED }), f("text", `${k}Address`, "पता", "Address", { max: 250 }), f("phone", `${k}Phone`, "मोबाइल नंबर", "Mobile number")] });
export const REGS: Record<Reg, { title: Text; hint: Text; button: Text; parts: Part[] }> = {
  pass: { title: T("प्रवेश पास लें", "Get an entry pass"), hint: T("पास तुरंत मिलेगा और निःशुल्क है।", "The pass is free and you get it straight away."), button: T("पास बनाएं", "Get the pass"), parts: [{ title: T("आपकी जानकारी", "Your details"), fields: [...YOU, f("number", "people", "कुल कितने लोग आएंगे?", "How many people will come in all?", { min: 1, max: 10 })] }] },
  meet: { title: T("परिचय सम्मेलन में पंजीयन", "Register for the introduction meet"), hint: T("युवक की उम्र 21 और युवती की 18 वर्ष या अधिक होनी चाहिए। सम्मेलन में उम्र का प्रमाण साथ लाएं।", "Men must be 21 or older and women 18 or older. Bring proof of age to the meet."), button: T("पंजीयन करें", "Register"), parts: [
    { title: T("युवक या युवती", "The young man or woman"), fields: [f("text", "name", "पूरा नाम", "Full name", { max: 100 }), f("picks", "gender", "लिंग", "Gender", { options: GENDERS.slice(0, 2) }), f("date", "dob", "जन्मतिथि", "Date of birth"), f("picks", "wed", "वैवाहिक स्थिति", "Marital status", { options: WED }), f("text", "gotra", "गोत्र", "Gotra"), f("select", "edu", "शिक्षा", "Education", { options: EDU }), f("text", "work", "काम", "Work")] },
    { title: T("अभिभावक और संपर्क", "Guardian and contact"), fields: [f("text", "guardian", "अभिभावक का नाम", "Guardian's name", { max: 100 }), f("phone", "phone", "मोबाइल नंबर", "Mobile number"), f("text", "place", "शहर या गांव", "City or village"), f("number", "people", "कुल कितने लोग आएंगे?", "How many people will come in all?", { min: 1, max: 6 }), f("tick", "own", "युवक या युवती स्वयं सहमत हैं। समिति यह जानकारी सम्मेलन के आयोजन में उपयोग कर सकती है।", "The young man or woman has agreed to this. The samiti may use these details to run the meet.")] }] },
  wedding: { title: T("सामूहिक विवाह के लिए आवेदन", "Apply for the mass wedding"), hint: T("विवाह के दिन वर की उम्र 21 और वधू की 18 वर्ष या अधिक होनी चाहिए। समिति फोन करेगी और मूल कागज देखेगी, फिर पास चालू होगा।", "On the wedding day the groom must be 21 or older and the bride 18 or older. The samiti will call you and see the original papers before the pass becomes valid."), button: T("आवेदन भेजें", "Send application"), parts: [
    side("g", "वर", "Groom"), side("b", "वधू", "Bride"),
    { title: T("संकल्प", "Pledge"), fields: [f("tick", "own", "वर और वधू दोनों स्वयं इस विवाह के लिए सहमत हैं।", "The bride and the groom have both agreed to this marriage themselves."), f("tick", "dowry", "विवाह दहेज और नशे के बिना होगा।", "The wedding will be free of dowry and intoxicants."), f("tick", "true", "सभी जानकारी सही है और समिति इसकी जांच कर सकती है।", "All details are true and the samiti may check them.")] }] },
  yatra: { title: T("यात्रा के लिए पंजीयन", "Register for the journey"), hint: T("समिति फोन करके जगह पक्की करेगी। उसके बाद ही किराया दें।", "The samiti will call you to confirm the seats. Pay the fare only after that."), button: T("पंजीयन भेजें", "Send registration"), parts: [
    { title: T("मुख्य यात्री", "Main traveller"), fields: [...YOU, f("text", "board", "कहां से बैठेंगे?", "Where will you board?")] },
    { title: T("सभी यात्री", "All travellers"), fields: [f("number", "people", "कुल यात्री, आपको मिलाकर", "Travellers in all, including you", { min: 1, max: 10 }), f("area", "list", "हर यात्री का नाम और उम्र", "Name and age of every traveller", { max: 900, hint: T("एक पंक्ति में एक यात्री, जैसे: राम अहिरवार, 45", "One traveller on each line, for example: Ram Ahirwar, 45") }), f("area", "health", "किसी यात्री की बीमारी, दवा या जरूरत (वैकल्पिक)", "Any illness, medicine or need (optional)", { ...opt, max: 500, secret: true })] },
    { title: T("जरूरत पड़ने पर किसे फोन करें?", "Whom should we call in an emergency?"), fields: [f("text", "sosName", "घर के किसी व्यक्ति का नाम, जो यात्रा में नहीं है", "Name of someone at home who is not travelling", { max: 100 }), f("phone", "sosPhone", "उनका मोबाइल नंबर", "Their mobile number"), f("tick", "own", "सभी यात्री सहमत हैं। 18 वर्ष से छोटे यात्री के साथ उनके अभिभावक हैं और समिति यह जानकारी यात्रा के लिए उपयोग कर सकती है।", "All travellers agree. Anyone under 18 is with a guardian, and the samiti may use these details for the journey.")] }] },
};
export const isReg = (v: unknown): v is Reg => typeof v === "string" && Object.hasOwn(REGS, v);

const fieldsOf = (parts: Part[]) => parts.flatMap((p) => p.fields);
export function tidyForm(parts: Part[], raw: unknown): Answers {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(fieldsOf(parts).map((x) => {
    const s = typeof r[x.key] === "string" ? (r[x.key] as string).replaceAll("\0", "").trim() : "";
    return [x.key, x.type === "number" ? ascii(s).slice(0, 12) : s.slice(0, x.type === "area" ? 5000 : 300)];
  }));
}
export function checkForm(parts: Part[], v: Answers, hi: boolean): Errors {
  const t = (a: string, b: string) => (hi ? a : b), e: Errors = {};
  for (const x of fieldsOf(parts)) {
    const s = v[x.key] ?? "", max = x.max ?? 150;
    if (x.type === "tick") { if (s !== "yes") e[x.key] = t("आगे बढ़ने के लिए यह जरूरी है।", "This is needed to continue."); continue; }
    if (!s) { if (!x.optional) e[x.key] = x.options ? t("एक विकल्प चुनें।", "Please choose one.") : t("यह जानकारी भरें।", "Please fill this in."); continue; }
    if (x.options) { if (!x.options.some((k) => k.value === s)) e[x.key] = t("एक विकल्प चुनें।", "Please choose one."); }
    else if (x.type === "phone") { if (!cleanPhone(s)) e[x.key] = t("10 अंकों का सही मोबाइल नंबर लिखें। विदेश का नंबर + से शुरू करें।", "Enter a valid 10-digit mobile number. Start overseas numbers with +."); }
    else if (x.type === "date") { if (!realDay(s)) e[x.key] = t("सही तारीख चुनें।", "Choose a valid date."); }
    else if (x.type === "number") { if (!/^\d{1,8}$/.test(s) || Number(s) < x.min! || Number(s) > x.max!) e[x.key] = t(`${x.min} से ${x.max} के बीच की संख्या लिखें।`, `Enter a number from ${x.min} to ${x.max}.`); }
    else if (s.length > max) e[x.key] = t(`${max} अक्षरों से छोटा रखें।`, `Keep this under ${max} characters.`);
    else if (s.length < 2) e[x.key] = t("यह जानकारी भरें।", "Please fill this in.");
  }
  return e;
}
// The legal age of marriage in India.
export const marriageAge = (gender: string) => (gender === "male" ? 21 : 18);
export function checkListing(kind: Kind, v: Answers, hi: boolean, today: string) {
  const e = checkForm(LISTINGS[kind].parts, v, hi), t = (a: string, b: string) => (hi ? a : b);
  if (kind === "match" && !e.ageFrom && !e.ageTo && Number(v.ageFrom) > Number(v.ageTo)) e.ageTo = t("यह पहली उम्र से कम नहीं हो सकती।", "This cannot be lower than the first age.");
  if (kind === "job" && !e.until) { const last = new Date(Date.parse(today) + 90 * 864e5).toISOString().slice(0, 10); if (v.until < today || v.until > last) e.until = t("आज से 90 दिन के भीतर की तारीख चुनें।", "Choose a date within the next 90 days."); }
  if (kind === "partner") {
    const need = t("इस काम के लिए यह जरूरी है।", "This is needed for this kind of work."), food = isCat(v.cat) && CATS[v.cat].food, must = food || v.cat === "travel";
    if (!v.gst && !v.shop) e.shop = t("GST या गुमास्ता में से एक नंबर लिखें।", "Give a GST number or a shop registration number.");
    if (v.gst && !/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]{3}$/i.test(v.gst)) e.gst = t("GST नंबर 15 अक्षरों का होता है।", "A GST number has 15 characters.");
    if (must && !v.licence) e.licence = need;
    else if (food && !/^\d{14}$/.test(ascii(v.licence))) e.licence = t("FSSAI नंबर 14 अंकों का होता है।", "An FSSAI number has 14 digits.");
    if ((must || v.licence) && !v.until) e.until = need;
    else if (v.until && v.until < today) e.until = t("यह लाइसेंस खत्म हो चुका है।", "This licence has expired.");
    if (!e.state && !e.district && (v.state === HOME_STATE) === (v.district === "other")) e.district = t("राज्य के अनुसार जिला चुनें।", "Choose the district that matches the state.");
  }
  return e;
}
// One traveller on each line, with the age at the end.
export const travellers = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean).map((x) => { const m = /^(.*?\D)[\s,.:-]*(\d{1,3})\D*$/.exec(ascii(x)); return { name: m ? m[1].replace(/[\s,.:-]+$/, "") : "", age: m ? Number(m[2]) : -1 }; });
export function checkReg(reg: Reg, v: Answers, hi: boolean, day: string) {
  const e = checkForm(REGS[reg].parts, v, hi), who: [string, string][] = reg === "meet" ? [["dob", v.gender]] : reg === "wedding" ? [["gDob", "male"], ["bDob", "female"]] : [];
  for (const [k, g] of who) if (!e[k] && !e.gender) {
    const age = ageOn(v[k], day), min = marriageAge(g);
    if (age < min) e[k] = hi ? `कार्यक्रम के दिन उम्र ${min} वर्ष या अधिक होनी चाहिए।` : `They must be ${min} or older on the day of the event.`;
    else if (age > 100) e[k] = hi ? "सही जन्मतिथि चुनें।" : "Choose a valid date of birth.";
  }
  if (reg === "yatra" && !e.list && !e.people) {
    const all = travellers(v.list), bad = all.findIndex((x) => x.name.length < 2 || x.age < 0 || x.age > 110);
    if (bad >= 0) e.list = hi ? `पंक्ति ${bad + 1} में नाम और उम्र लिखें, जैसे: राम अहिरवार, 45` : `Write a name and an age on line ${bad + 1}, for example: Ram Ahirwar, 45`;
    else if (all.length !== Number(v.people)) e.list = hi ? `${v.people} यात्रियों के नाम लिखें। अभी ${all.length} हैं।` : `Write the names of ${v.people} travellers. There are ${all.length} now.`;
    else if (!all.some((x) => x.age >= 18)) e.list = hi ? "कम से कम एक यात्री 18 वर्ष या अधिक का होना चाहिए।" : "At least one traveller must be 18 or older.";
  }
  return e;
}
// ---- Phase 4: donations, ceremonies, halls and hostels ----
const PHONE = f("phone", "phone", "मोबाइल नंबर", "Mobile number"), WHERE = [f("text", "city", "शहर या गांव", "City or village"), f("select", "state", "राज्य", "State", { options: STATES }), f("select", "district", "जिला", "District", { options: [...DISTRICTS, o("other", "मध्य प्रदेश के बाहर", "Outside Madhya Pradesh")] })];
const WHY = [f("select", "income", "परिवार की सालाना आय", "Family's yearly income", { options: INCOME.slice(1, 4) }), f("area", "why", "परिवार की स्थिति बताएं", "Tell us about the family's situation", { max: 800, hint: T("समिति इसे गोपनीय रखेगी और फोन करके पूछेगी।", "The samiti keeps this confidential and will call you.") })];
export const DONATION = (tax: boolean): Part[] => [
  { title: T("राशि", "Amount"), fields: [f("number", "amount", "कितना दान देना है? (रुपये)", "How much would you like to give? (₹)", { min: 10, max: 500000, chips: [251, 501, 1100, 2100, 5100] }), f("picks", "cause", "किस काम के लिए?", "What is it for?", { options: CAUSES })] },
  { title: T("आपकी जानकारी", "Your details"), fields: [f("text", "name", "नाम, जैसा रसीद पर चाहिए", "Name for the receipt", { max: 100 }), PHONE, f("text", "place", "शहर या गांव", "City or village"), f("text", "email", "ईमेल (वैकल्पिक)", "Email (optional)", { ...opt, max: 120 }), ...(tax ? [f("text", "pan", "पैन नंबर (वैकल्पिक)", "PAN (optional)", { ...opt, max: 10, hint: T("आयकर छूट के लिए जरूरी है।", "Needed to claim the income-tax deduction.") })] : []),
    f("tick", "indian", "मैं भारतीय नागरिक हूं और यह मेरा अपना पैसा है। (समिति अभी विदेशी नागरिकों या विदेशी संस्थाओं से दान नहीं ले सकती।)", "I am an Indian citizen and this is my own money. (The samiti cannot accept donations from foreign citizens or foreign organisations at present.)")] },
];
export const SANSKAR = (free: boolean, kit: boolean): Part[] => [
  { title: T("कब और कहां", "When and where"), fields: [f("date", "day", "तारीख", "Date"), f("text", "time", "समय", "Time", { max: 60, hint: T("जैसे सुबह 10 बजे। मुहूर्त पूछना हो तो वही लिखें।", "For example 10 am. If you need an auspicious time, write that.") }), f("text", "address", "पता", "Address", { max: 250 }), ...WHERE] },
  { title: T("संपर्क", "Contact"), fields: [f("text", "name", "आपका नाम", "Your name", { max: 100 }), PHONE, ...(kit ? [f("picks", "kit", "पूजन सामग्री किट चाहिए?", "Do you need the kit of materials?", { options: YESNO })] : []), f("area", "words", "और कुछ बताना हो (वैकल्पिक)", "Anything else (optional)", { ...opt, max: 800 })] },
  ...(free ? [{ title: T("निःशुल्क सेवा", "Free service"), fields: [f("picks", "free", "क्या परिवार आर्थिक रूप से कमजोर है और निःशुल्क सेवा चाहिए?", "Is the family in financial need and asking for a free service?", { options: YESNO }), ...WHY.map((x): Field => ({ ...x, optional: true, label: T(`${x.label.hi} (केवल निःशुल्क सेवा के लिए)`, `${x.label.en} (only for a free service)`) }))] }] : []),
];
export const HALL: Part[] = [
  { title: T("तारीख और कार्यक्रम", "Dates and programme"), fields: [f("date", "from", "पहला दिन", "First day"), f("date", "to", "आखिरी दिन", "Last day"), f("text", "purpose", "किस कार्यक्रम के लिए?", "What is it for?", { max: 120 }), f("number", "people", "कितने लोग आएंगे?", "How many people will come?", { min: 1, max: 5000 })] },
  { title: T("संपर्क", "Contact"), fields: [f("text", "name", "आपका नाम", "Your name", { max: 100 }), PHONE, f("area", "words", "और कुछ बताना हो (वैकल्पिक)", "Anything else (optional)", { ...opt, max: 800 }), f("tick", "rules", "मैंने भवन के नियम पढ़ लिए हैं और उनका पालन करूंगा/करूंगी।", "I have read the rules of the building and will follow them.")] },
];
export const HOSTEL: Part[] = [
  { title: T("विद्यार्थी", "The student"), fields: [f("text", "name", "पूरा नाम", "Full name", { max: 100 }), f("date", "dob", "जन्मतिथि", "Date of birth"), f("picks", "gender", "लिंग", "Gender", { options: GENDERS }), f("text", "course", "कक्षा या कोर्स", "Class or course"), f("text", "school", "स्कूल या कॉलेज", "School or college"), f("number", "marks", "पिछली परीक्षा में प्रतिशत", "Percentage in the last exam", { min: 0, max: 100 }), f("date", "since", "कब से रहना है?", "From which date?")] },
  { title: T("अभिभावक", "Guardian"), fields: [f("text", "guardian", "अभिभावक का नाम", "Guardian's name", { max: 100 }), PHONE, f("text", "address", "घर का पता", "Home address", { max: 250 }), f("select", "income", "परिवार की सालाना आय", "Family's yearly income", { options: INCOME.slice(1) }), f("area", "health", "कोई बीमारी या जरूरत जो वार्डन को पता होनी चाहिए (वैकल्पिक)", "Any illness or need the warden should know about (optional)", { ...opt, max: 500 })] },
  { title: T("सहमति", "Consent"), fields: [f("tick", "rules", "विद्यार्थी और अभिभावक ने छात्रावास के नियम पढ़ लिए हैं और उनका पालन करेंगे।", "The student and the guardian have read the hostel rules and will follow them."), f("tick", "true", "सभी जानकारी सही है। विद्यार्थी 18 वर्ष से छोटा है तो अभिभावक सहमत हैं।", "All details are true. If the student is under 18, the guardian agrees.")] },
];
const person = (k: string, hi: string, en: string): Field[] => [f("text", `${k}Name`, `${hi} का पूरा नाम`, `${en}: full name`, { max: 100 }), f("date", `${k}Dob`, `${hi} की जन्मतिथि`, `${en}: date of birth`), f("text", `${k}Father`, `${hi} के पिता`, `${en}: father`, { max: 100 }), f("text", `${k}Mother`, `${hi} की माता`, `${en}: mother`, { max: 100 })];
export const CERTS: Record<"marriage" | "naming", { title: Text; parts: Part[] }> = {
  marriage: { title: T("विवाह संस्कार प्रमाण पत्र", "Certificate of Marriage Ceremony"), parts: [{ title: T("वर", "Groom"), fields: person("g", "वर", "Groom") }, { title: T("वधू", "Bride"), fields: person("b", "वधू", "Bride") }, { title: T("विवाह", "Wedding"), fields: [f("text", "place", "विवाह का स्थान", "Place of the wedding", { max: 200 }), f("text", "w1", "साक्षी 1", "Witness 1", { max: 100 }), f("text", "w2", "साक्षी 2", "Witness 2", { max: 100 }), f("tick", "seen", "दोनों की उम्र और पहचान के मूल कागज देख लिए गए हैं।", "The original proofs of age and identity of both have been seen.")] }] },
  naming: { title: T("नामकरण संस्कार प्रमाण पत्र", "Certificate of Naming Ceremony"), parts: [{ title: T("शिशु", "Child"), fields: [f("text", "cName", "शिशु का नाम", "Child's name", { max: 100 }), f("date", "cDob", "जन्मतिथि", "Date of birth"), f("text", "cPlace", "जन्म स्थान", "Place of birth", { max: 150 }), f("text", "father", "पिता का नाम", "Father's name", { max: 100 }), f("text", "mother", "माता का नाम", "Mother's name", { max: 100 }), f("text", "place", "संस्कार का स्थान", "Place of the ceremony", { max: 200 })] }] },
};
const ahead = (day: string, from: string, to: string) => day >= from && day <= to;
const year = (today: string) => new Date(Date.parse(today) + 365 * 864e5).toISOString().slice(0, 10);
export function checkDonation(v: Answers, tax: boolean, hi: boolean) {
  const e = checkForm(DONATION(tax), v, hi);
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = hi ? "ईमेल सही नहीं है।" : "This email address is not valid.";
  if (v.pan && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(v.pan)) e.pan = hi ? "पैन 10 अक्षरों का होता है, जैसे ABCDE1234F।" : "A PAN has 10 characters, such as ABCDE1234F.";
  return e;
}
export function checkSanskar(v: Answers, free: boolean, kit: boolean, hi: boolean, today: string) {
  const e = checkForm(SANSKAR(free, kit), v, hi), t = (a: string, b: string) => (hi ? a : b);
  if (!e.day && !ahead(v.day, today, year(today))) e.day = t("आज से एक साल के भीतर की तारीख चुनें।", "Choose a date within the next year.");
  if (!e.state && !e.district && (v.state === HOME_STATE) === (v.district === "other")) e.district = v.state === HOME_STATE ? t("अपना जिला चुनें।", "Choose your district.") : t("“मध्य प्रदेश के बाहर” चुनें।", "Choose “Outside Madhya Pradesh”.");
  if (free && v.free === "yes") { if (!v.income) e.income = t("एक विकल्प चुनें।", "Please choose one."); if (v.why.length < 10) e.why = t("परिवार की स्थिति दो-तीन वाक्यों में लिखें।", "Describe the situation in two or three sentences."); }
  return e;
}
export function checkHall(v: Answers, places: number | null, hi: boolean, today: string) {
  const e = checkForm(HALL, v, hi), t = (a: string, b: string) => (hi ? a : b);
  if (!e.from && !ahead(v.from, today, year(today))) e.from = t("आज से एक साल के भीतर की तारीख चुनें।", "Choose a date within the next year.");
  if (!e.from && !e.to && (v.to < v.from || Date.parse(v.to) - Date.parse(v.from) > 14 * 864e5)) e.to = t("पहले दिन से 15 दिन के भीतर की तारीख चुनें।", "Choose a day within 15 days of the first day.");
  if (!e.people && places && Number(v.people) > places) e.people = t(`इस भवन में ${places} लोगों की जगह है।`, `This building holds ${places} people.`);
  return e;
}
export function checkHostel(v: Answers, hi: boolean, today: string) {
  const e = checkForm(HOSTEL, v, hi), t = (a: string, b: string) => (hi ? a : b);
  if (!e.dob) { const age = ageOn(v.dob, today); if (age < 5 || age > 40) e.dob = t("सही जन्मतिथि चुनें।", "Choose a valid date of birth."); }
  if (!e.since && !ahead(v.since, today, year(today))) e.since = t("आज से एक साल के भीतर की तारीख चुनें।", "Choose a date within the next year.");
  return e;
}
export function checkCert(kind: "marriage" | "naming", v: Answers, day: string) {
  const e = checkForm(CERTS[kind].parts, v, true);
  if (kind === "naming") { if (!e.cDob && v.cDob > day) e.cDob = "सही जन्मतिथि चुनें।"; }
  else for (const [k, g] of [["gDob", "male"], ["bDob", "female"]]) if (!e[k] && ageOn(v[k], day) < marriageAge(g)) e[k] = `विवाह के दिन उम्र ${marriageAge(g)} वर्ष या अधिक होनी चाहिए।`;
  return e;
}
// Answers as label and text, in the order of the form. `secret` answers are left out unless asked for.
export const shown = (x: Field, s: string, lang: Lang) => (x.options ? x.options.find((k) => k.value === s)?.label[lang] ?? s : s);
export const facts = (part: Part, v: Answers, lang: Lang, secrets = false) =>
  part.fields.filter((x) => x.type !== "tick" && v[x.key] && (secrets || !x.secret)).map((x) => ({ key: x.key, type: x.type, label: x.label[lang].replace(/ \((वैकल्पिक|optional)\)$/, ""), text: shown(x, v[x.key], lang) }));

// ---- Phase 5: orders and nominations ----
export const ORDER = (wedding: boolean): Part[] => [{ title: T("कब और कहां", "When and where"), fields: [f("date", "day", wedding ? "विवाह की तारीख" : "कब चाहिए?", wedding ? "Date of the wedding" : "When do you need it?"), f("text", "name", "आपका नाम", "Your name", { max: 100 }), PHONE, f("text", "city", "शहर या गांव", "City or village"), f("text", "address", wedding ? "विवाह स्थल का पता" : "पूरा पता", wedding ? "Address of the venue" : "Full address", { max: 250 }), f("area", "words", "और कुछ बताना हो (वैकल्पिक)", "Anything else (optional)", { ...opt, max: 800 }),
  f("tick", "direct", "मैं पैसा सीधे पार्टनर को दूंगा/दूंगी और पक्का बिल लूंगा/लूंगी। समिति इस वेबसाइट पर इसका पैसा नहीं लेती।", "I will pay the partner directly and take a proper bill. The samiti does not take money for this on the website."), ...(wedding ? [f("tick", "clean", "विवाह दहेज और नशे के बिना होगा।", "The wedding will be free of dowry and intoxicants.")] : [])] }];
export const checkOrder = (wedding: boolean, v: Answers, hi: boolean, today: string) => {
  const e = checkForm(ORDER(wedding), v, hi), last = new Date(Date.parse(today) + 365 * 864e5).toISOString().slice(0, 10);
  if (!e.day && (v.day < today || v.day > last)) e.day = hi ? "आज से एक वर्ष के भीतर की तारीख चुनें।" : "Choose a date within the next year.";
  return e;
};
export const NOMINATION = (people: { id: string; name: string }[], posts: { id: string; name: Text }[]): Part[] => [
  { title: T("उम्मीदवार और पद", "Candidate and post"), fields: [f("select", "member", "कौन चुनाव लड़ेगा?", "Who is standing?", { options: people.map((p) => o(p.id, p.name, p.name)) }), f("select", "post", "किस पद के लिए?", "For which post?", { options: posts.map((p) => ({ value: p.id, label: p.name })) }), f("area", "about", "समाज के लिए आपका काम और संकल्प", "Your work and pledge for the community", { max: 1200, hint: T("नामांकन स्वीकार होने पर यह सबको दिखेगा। यहां मोबाइल नंबर न लिखें।", "Everyone will see this once the nomination is accepted. Do not write a phone number here.") })] },
  { title: T("प्रस्तावक और समर्थक", "Proposer and seconder"), fields: [f("text", "proposer", "प्रस्तावक का परिवार क्रमांक", "Proposer's family number", { max: 20, secret: true, hint: T("प्रस्तावक और समर्थक इसी क्षेत्र के दो अलग सत्यापित परिवारों से हों। समिति उन्हें फोन करेगी।", "The proposer and seconder must come from two different verified families of this area. The samiti will call them.") }), f("text", "seconder", "समर्थक का परिवार क्रमांक", "Seconder's family number", { max: 20, secret: true })] },
  { title: T("घोषणा", "Declaration"), fields: [f("tick", "own", "उम्मीदवार स्वयं यह नामांकन भर रहे हैं और सभी जानकारी सही है।", "The candidate is making this nomination personally and all details are true."), f("tick", "rules", "उम्मीदवार समिति के नियम और चुनाव का परिणाम मानेंगे।", "The candidate will follow the samiti's rules and accept the result."), f("tick", "public", "नामांकन स्वीकार होने पर नाम, फोटो, शहर और संकल्प सबको दिखाए जा सकते हैं।", "If accepted, the name, photo, city and pledge may be shown to everyone.")] },
];
