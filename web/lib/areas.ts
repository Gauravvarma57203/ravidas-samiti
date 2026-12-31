import type { Text } from "./content";

// English names are saved; Madhya Pradesh districts are chosen from a list so that each district office sees the right families.
const pairs = (s: string) => s.trim().split("\n").map((l) => { const [en, hi] = l.split("|"); return { value: en, label: { hi, en } as Text }; });
export const HOME_STATE = "Madhya Pradesh", ABROAD = "Outside India";
export const STATES = pairs(`Madhya Pradesh|मध्य प्रदेश
Andhra Pradesh|आंध्र प्रदेश
Arunachal Pradesh|अरुणाचल प्रदेश
Assam|असम
Bihar|बिहार
Chhattisgarh|छत्तीसगढ़
Goa|गोवा
Gujarat|गुजरात
Haryana|हरियाणा
Himachal Pradesh|हिमाचल प्रदेश
Jharkhand|झारखंड
Karnataka|कर्नाटक
Kerala|केरल
Maharashtra|महाराष्ट्र
Manipur|मणिपुर
Meghalaya|मेघालय
Mizoram|मिजोरम
Nagaland|नागालैंड
Odisha|ओडिशा
Punjab|पंजाब
Rajasthan|राजस्थान
Sikkim|सिक्किम
Tamil Nadu|तमिलनाडु
Telangana|तेलंगाना
Tripura|त्रिपुरा
Uttar Pradesh|उत्तर प्रदेश
Uttarakhand|उत्तराखंड
West Bengal|पश्चिम बंगाल
Andaman and Nicobar Islands|अंडमान और निकोबार
Chandigarh|चंडीगढ़
Dadra and Nagar Haveli and Daman and Diu|दादरा, नगर हवेली, दमन और दीव
Delhi|दिल्ली
Jammu and Kashmir|जम्मू और कश्मीर
Ladakh|लद्दाख
Lakshadweep|लक्षद्वीप
Puducherry|पुडुचेरी
Outside India|भारत से बाहर`);
export const DISTRICTS = pairs(`Agar Malwa|आगर मालवा
Alirajpur|अलीराजपुर
Anuppur|अनूपपुर
Ashoknagar|अशोकनगर
Balaghat|बालाघाट
Barwani|बड़वानी
Betul|बैतूल
Bhind|भिंड
Bhopal|भोपाल
Burhanpur|बुरहानपुर
Chhatarpur|छतरपुर
Chhindwara|छिंदवाड़ा
Damoh|दमोह
Datia|दतिया
Dewas|देवास
Dhar|धार
Dindori|डिंडोरी
Guna|गुना
Gwalior|ग्वालियर
Harda|हरदा
Indore|इंदौर
Jabalpur|जबलपुर
Jhabua|झाबुआ
Katni|कटनी
Khandwa|खंडवा
Khargone|खरगोन
Maihar|मैहर
Mandla|मंडला
Mandsaur|मंदसौर
Mauganj|मऊगंज
Morena|मुरैना
Narmadapuram|नर्मदापुरम
Narsinghpur|नरसिंहपुर
Neemuch|नीमच
Niwari|निवाड़ी
Pandhurna|पांढुर्ना
Panna|पन्ना
Raisen|रायसेन
Rajgarh|राजगढ़
Ratlam|रतलाम
Rewa|रीवा
Sagar|सागर
Satna|सतना
Sehore|सीहोर
Seoni|सिवनी
Shahdol|शहडोल
Shajapur|शाजापुर
Sheopur|श्योपुर
Shivpuri|शिवपुरी
Sidhi|सीधी
Singrauli|सिंगरौली
Tikamgarh|टीकमगढ़
Ujjain|उज्जैन
Umaria|उमरिया
Vidisha|विदिशा`);
export const areaName = (v: string, lang: "hi" | "en") => [...STATES, ...DISTRICTS].find((x) => x.value === v)?.label[lang] ?? v;
// City, district and state in one line. A city that shares its district's name is written once.
export const placeLine = (lang: "hi" | "en", city: string, district: string, state = "") => [...new Set([city, areaName(district, lang), areaName(state, lang)])].filter(Boolean).join(", ");
