import type { Text } from "./content";

// Page text. The samiti can replace any of these from the admin; until then a draft notice shows.
// Format: "## " starts a section, "- " a list line, blank line a new paragraph, [text](link) a link.
const p = (hi: string, en: string): Text => ({ hi: hi.trim(), en: en.trim() });
const CALL_HI = "फोन करें: [9170420634](tel:+919170420634)";
const CALL_EN = "Call [9170420634](tel:+919170420634).";

export const PAGES: Record<string, Text> = {
  about: p(`
## हम कौन हैं
श्री गुरु रविदास अखाड़ा समिति सागर, मध्य प्रदेश से काम करती है। हमारा कार्यालय गुरु रविदास धाम, मधुकर शाह वार्ड में है।

हम गुरु रविदास जी के उस संदेश पर चलते हैं जिसमें कोई ऊंचा या नीचा नहीं।
## हम क्या करना चाहते हैं
- समाज के हर परिवार को एक सूची में जोड़ना, चाहे वह किसी भी शहर या देश में रहता हो।
- बच्चों की पढ़ाई, कोचिंग और छात्रवृत्ति में मदद करना।
- युवाओं को प्रशिक्षण और रोजगार से जोड़ना।
- दहेज और फिजूलखर्ची के बिना विवाह को बढ़ावा देना।
- जन्म से अंतिम संस्कार तक हर परिवार के साथ खड़ा रहना।
`, `
## Who we are
Shri Guru Ravidas Akhada Samiti works from Sagar, Madhya Pradesh. Our office is at Guru Ravidas Dham in Madhukar Shah Ward.

We follow Guru Ravidas Ji's message that no one is higher or lower than anyone else.
## What we want to do
- Bring every family of the community into one register, whichever city or country they live in.
- Help children with schooling, coaching and scholarships.
- Connect young people with training and work.
- Encourage weddings without dowry or wasteful spending.
- Stand with every family from birth to last rites.
`),
  "about/history": p(`
## एक विचार से जुड़ा समाज
हमारे समाज की पहचान गुरु रविदास जी की वाणी से जुड़ी है। वे पंद्रहवीं और सोलहवीं शताब्दी के संत कवि माने जाते हैं। उन्होंने चमड़े का काम करते हुए भक्ति की और बताया कि मनुष्य जन्म से नहीं, कर्म से बड़ा होता है।
## वाणी से अधिकार तक
गुरु रविदास जी ने बेगमपुरा की बात की, जहां किसी के साथ भेदभाव नहीं। सदियों बाद बाबा साहब डॉ. अम्बेडकर की अध्यक्षता में बने संविधान ने समानता को हर नागरिक का अधिकार बनाया।
## सागर में हमारा समाज
सागर और आसपास के गांवों में समाज का इतिहास बड़े-बुजुर्गों की यादों में है। समिति इसे यहां दर्ज करना चाहती है। आपके पास कोई पुराना फोटो, दस्तावेज या जानकारी हो तो [हमें बताएं](/hi/contact)।
`, `
## A community joined by an idea
Our community's identity is tied to the words of Guru Ravidas Ji, a poet-saint generally placed in the fifteenth and sixteenth centuries. He worked with leather, lived a life of devotion, and taught that people are great by their deeds, not their birth.
## From verse to right
Guru Ravidas Ji spoke of Begampura, a city without discrimination. Centuries later, the Constitution drafted under Dr. Ambedkar's chairmanship made equality the right of every citizen.
## Our community in Sagar
The history of the community in Sagar and nearby villages lives in the memories of its elders. The samiti wants to record it here. If you have an old photo, a document or a story, please [tell us](/en/contact).
`),
  "about/gotra": p(`
## अपनी जड़ें जानें
गोत्र से परिवार की वंश परंपरा पता चलती है। विवाह के समय स्वयं का और मामा का गोत्र पूछा जाता है। परिवार जनगणना में भी हर परिवार का गोत्र लिखा जाएगा।
`, `
## Know your roots
A gotra shows a family's line of descent. At the time of marriage, a person's own gotra and their maternal uncle's gotra are asked for. The family census will record each family's gotra too.
`),
  "about/culture": p(`
## हमारे प्रमुख दिन
- गुरु रविदास जयंती: माघ पूर्णिमा
- डॉ. अम्बेडकर जयंती: 14 अप्रैल
- संविधान दिवस: 26 नवंबर
- महापरिनिर्वाण दिवस: 6 दिसंबर
## सत्संग और भंडारा
सत्संग में गुरु रविदास जी की वाणी का पाठ, भजन और सामूहिक प्रार्थना होती है। भंडारे में सब एक साथ बैठकर भोजन करते हैं।
## सादगी की परंपरा
समिति दहेज और फिजूलखर्ची से मुक्त विवाह को बढ़ावा देती है। संस्कार सादे और गरिमा से हों, यही हमारी कोशिश है।
`, `
## Our main days
- Guru Ravidas Jayanti: Magh Purnima, the full moon of the month of Magh
- Dr. Ambedkar Jayanti: 14 April
- Constitution Day: 26 November
- Mahaparinirvan Diwas: 6 December
## Satsang and bhandara
At a satsang we read Guru Ravidas Ji's words, sing bhajans and pray together. At a bhandara everyone sits and eats together.
## A tradition of simplicity
The samiti encourages weddings free of dowry and wasteful spending. We want every ceremony to be simple and dignified.
`),
  "about/bye-laws": p(`
## संविधान और नियम
समिति का संविधान, नियमावली और पंजीयन प्रमाण पत्र यहां PDF में मिलेंगे।
`, `
## Constitution and rules
The samiti's constitution, bye-laws and registration certificate will be available here as PDF files.
`),
  "mahapurush/others": p(`
## और महापुरुष
समाज के सुधारकों, स्वतंत्रता सेनानियों और संतों की जीवनियां यहां जुड़ेंगी। किसी महापुरुष का नाम या जानकारी भेजनी हो तो [हमें लिखें](/hi/contact)।
`, `
## More great figures
Biographies of the community's reformers, freedom fighters and sants will be added here. To suggest a name or send information, please [write to us](/en/contact).
`),
  "guru-ghar/temples": p(`
## जन्मस्थान मंदिर, सीर गोवर्धनपुर
वाराणसी के सीर गोवर्धनपुर को गुरु रविदास जी का जन्मस्थान माना जाता है। गुरु रविदास जयंती पर यहां बड़ी संख्या में श्रद्धालु आते हैं।
## गुरु रविदास मंदिर, राजघाट
वाराणसी में गंगा किनारे राजघाट पर भी गुरु रविदास जी का मंदिर है।
## अपना मंदिर जोड़ें
आपके गांव या शहर में गुरु रविदास जी का मंदिर या गुरु घर है तो [उसका पंजीयन करें](/hi/register/temple)। समिति की जांच के बाद वह इस पृष्ठ पर दिखेगा।
`, `
## Birthplace temple, Seer Goverdhanpur
Seer Goverdhanpur in Varanasi is believed to be the birthplace of Guru Ravidas Ji. Devotees come here in large numbers on Guru Ravidas Jayanti.
## Guru Ravidas Temple, Raj Ghat
There is also a temple to Guru Ravidas Ji at Raj Ghat, on the Ganga in Varanasi.
## Add your temple
If your village or town has a Guru Ravidas temple or Guru Ghar, [register it](/en/register/temple). It will appear on this page once the samiti has checked it.
`),
  "guru-ghar/offices": p(`
## मुख्य कार्यालय, सागर
गुरु रविदास धाम, मनोरमा कॉलोनी के पास, गुरु रविदास कॉलोनी, मधुकर शाह वार्ड क्र. 04, सागर, मध्य प्रदेश 470001

${CALL_HI}
## अन्य कार्यालय
सत्यापित कार्यालय इस पृष्ठ पर दिखते हैं। अपने कार्यालय का [पंजीयन करें](/hi/register/temple)।
`, `
## Main office, Sagar
Guru Ravidas Dham, near Manorama Colony, Guru Ravidas Colony, Madhukar Shah Ward No. 04, Sagar, Madhya Pradesh 470001

${CALL_EN}
## Other offices
Verified offices are shown on this page. [Register your office](/en/register/temple).
`),
  "guru-ghar/sanskar": p(`
## 1. जन्म
गोद भराई, छठी, नामकरण और कुण्डली। गुरु वाणी का पाठ, मंगल गीत और आशीर्वाद के साथ।
## 2. शिक्षा
कोचिंग, पुस्तकालय और छात्रवृत्ति में मदद। [और जानें](/hi/services/scholarships)
## 3. रोजगार
कंप्यूटर, सिलाई और तकनीकी प्रशिक्षण, और नौकरी से जुड़ने में मदद।
## 4. विवाह
वर-वधू परिचय, सगाई और विवाह। दहेज और फिजूलखर्ची से मुक्त, गुरु वाणी के वचनों के साथ।
## 5. परिवार
जन्मदिन, विवाह वर्षगांठ और गृह प्रवेश पर पाठ और भजन।
## 6. सत्संग
गुरु रविदास जयंती, सत्संग, दरबार, भजन संध्या और भंडारा।
## 7. तीर्थ
सीर गोवर्धनपुर, वाराणसी सहित प्रमुख तीर्थों की सामूहिक यात्रा।
## 8. अंतिम संस्कार
सम्मानजनक अंतिम यात्रा, स्वर्ग रथ, अस्थि विसर्जन और शांति सभा।
## सेवा कैसे लें
तारीख और संस्कार बताएं। समिति नजदीक के आचार्य तय करती है और उनका नंबर आपको देती है। आचार्य सामग्री की किट साथ लाते हैं। ${CALL_HI}
`, `
## 1. Birth
Godh bharai, chhathi, naming ceremony and kundli, with readings from Guru Ji's words, songs and blessings.
## 2. Education
Help with coaching, a library and scholarships. [Read more](/en/services/scholarships)
## 3. Work
Computer, tailoring and technical training, and help finding a job.
## 4. Marriage
Introductions, engagement and wedding, free of dowry and wasteful spending, with vows drawn from Guru Ji's words.
## 5. Family
Readings and bhajans for birthdays, anniversaries and house-warmings.
## 6. Satsang
Guru Ravidas Jayanti, satsang, darbar, evenings of bhajans and bhandara.
## 7. Pilgrimage
Group journeys to major places of pilgrimage, including Seer Goverdhanpur in Varanasi.
## 8. Last rites
A dignified last journey, funeral vehicle, immersion of ashes and prayer meeting.
## How to ask for a service
Tell us the date and the ceremony. The samiti chooses an acharya near you and gives you their number. The acharya brings the kit of materials. ${CALL_EN}
`),
  "guru-ghar/properties": p(`
## धर्मशाला और सामुदायिक भवन
विवाह, बैठक और सामूहिक कार्यक्रम के लिए। समिति जो भवन जोड़ती है, वे इसी पृष्ठ पर दिखते हैं।
## छात्रावास
हर छात्रावास के पृष्ठ पर उसके नियम, शुल्क और प्रवेश का फॉर्म होता है।
## शिक्षा संस्थान
समाज के विद्यालय, कोचिंग केंद्र और पुस्तकालयों की सूची यहां मिलेगी।
## अभी जानकारी चाहिए?
${CALL_HI}
`, `
## Dharamshala and community halls
For weddings, meetings and community events. Halls added by the samiti appear on this page.
## Hostels
Each hostel's page has its rules, fee and admission form.
## Educational institutions
The community's schools, coaching centres and libraries will be listed here.
## Need information now?
${CALL_EN}
`),
  "services/directory": p(`
## समाज के लोगों को खोजें
सत्यापित सदस्य नाम, शहर, जिला, पिनकोड या काम से समाज के दूसरे सदस्यों को खोज सकते हैं। जैसे अपने शहर का इलेक्ट्रीशियन, वकील या शिक्षक।

[सदस्य खोजें](/hi/member/directory)
## आपकी निजता
- सूची केवल सत्यापित सदस्य देख सकते हैं।
- मोबाइल नंबर तभी दिखता है जब परिवार ने अनुमति दी हो।
- 18 वर्ष से छोटे सदस्य, जन्मतिथि और घर का पता सूची में नहीं दिखते।
## अभी सदस्य नहीं हैं?
[परिवार का पंजीयन करें](/hi/register/family)
`, `
## Find people in the community
Verified members can look for others by name, city, district, PIN code or work: an electrician, an advocate or a teacher in your city, for example.

[Find members](/en/member/directory)
## Your privacy
- Only verified members can see the list.
- A mobile number is shown only if the family has allowed it.
- Members under 18, dates of birth and home addresses are never listed.
## Not a member yet?
[Register your family](/en/register/family)
`),
  "services/blood-donors": p(`
## रक्तदाता खोजें
सत्यापित सदस्य ब्लड ग्रुप और शहर से रक्तदाता खोज सकते हैं। सूची में वही 18 से 60 वर्ष के सदस्य हैं जिनके परिवार ने रक्तदान की सहमति दी है।

[रक्तदाता खोजें](/hi/member/donors)
## अभी रक्त चाहिए?
नजदीकी सरकारी अस्पताल या ब्लड बैंक से तुरंत संपर्क करें। आपात स्थिति में [112](tel:112) पर फोन करें।

समिति की मदद के लिए ${CALL_HI}
## रक्तदाता बनें
[परिवार के फॉर्म](/hi/register/family) में रक्तदान के लिए "हां" चुनें। पंजीयन हो चुका है तो [लॉगिन करके](/hi/member) जानकारी बदलें।
`, `
## Find a donor
Verified members can look for donors by blood group and city. The list holds only members aged 18 to 60 whose family has agreed to blood donation.

[Find blood donors](/en/member/donors)
## Need blood now?
Contact the nearest government hospital or blood bank straight away. In an emergency, call [112](tel:112).

For help from the samiti: ${CALL_EN}
## Become a donor
Choose Yes for blood donation in the [family form](/en/register/family). If you are already registered, [log in](/en/member) and edit your details.
`),
  "services/matrimonial": p(`
## कैसे काम करता है
- सत्यापित परिवार अपने पुत्र, पुत्री, भाई, बहन या स्वयं की प्रोफाइल बनाता है।
- समिति उम्र और पहचान का प्रमाण देखती है। जांच के बाद ही प्रोफाइल चालू होती है।
- आप उम्र, शिक्षा, काम, गोत्र, शहर और आय से वर या वधू खोजते हैं और रुचि भेजते हैं।
- दूसरा परिवार स्वीकार करे, तभी दोनों को एक-दूसरे का नंबर, पता और कुंडली दिखती है।
## आपकी निजता
- प्रोफाइल केवल वे परिवार देख सकते हैं जिनकी अपनी प्रोफाइल जांची जा चुकी है।
- आप चुन सकते हैं कि फोटो केवल सहमति के बाद दिखे।
- पहचान का प्रमाण जांच के बाद हटा दिया जाता है।
- प्रोफाइल कभी भी छिपाई या हटाई जा सकती है।
## ध्यान रखें
युवक की उम्र 21 और युवती की 18 वर्ष या अधिक होनी चाहिए, और वे स्वयं सहमत हों। दहेज मांगना अपराध है। किसी को पैसे न भेजें। मदद के लिए ${CALL_HI}
`, `
## How it works
- A verified family creates a profile for a son, daughter, brother, sister or for oneself.
- The samiti sees proof of age and identity. A profile goes live only after this check.
- You search by age, education, work, gotra, city and income, and send an interest.
- Only if the other family accepts do both see each other's number, address and kundli.
## Your privacy
- Profiles can be seen only by families with a checked profile of their own.
- You can choose to show photos only after both families agree.
- Proof of identity is deleted after the check.
- You can hide or remove a profile at any time.
## Please remember
A groom must be 21 or older and a bride 18 or older, and they must agree themselves. Asking for dowry is a crime. Do not send money to anyone. For help, ${CALL_EN[0].toLowerCase()}${CALL_EN.slice(1)}
`),
  "services/scholarships": p(`
## सरकारी छात्रवृत्ति
अनुसूचित जाति के विद्यार्थियों के लिए केंद्र और राज्य की कई छात्रवृत्तियां हैं। आवेदन का पोर्टल और तारीख हर साल बदल सकती है, इसलिए आधिकारिक वेबसाइट देखें या अपने स्कूल-कॉलेज से पूछें।
- [राष्ट्रीय छात्रवृत्ति पोर्टल](https://scholarships.gov.in)
- [myScheme: अपने लिए योजनाएं खोजें](https://www.myscheme.gov.in/hi)
## कागज तैयार रखें
- जाति प्रमाण पत्र
- आय प्रमाण पत्र
- निवास प्रमाण पत्र
- पिछली कक्षा की अंकसूची
- आधार और विद्यार्थी का बैंक खाता
## कोचिंग और मार्गदर्शन
समिति UPSC, PSC, SSC और बैंकिंग की तैयारी, विषय चुनने और करियर के लिए मार्गदर्शन देना चाहती है। रुचि हो तो [हमें बताएं](/hi/contact)।
`, `
## Government scholarships
The central and state governments run several scholarships for Scheduled Caste students. The portal and dates can change each year, so check the official website or ask your school or college.
- [National Scholarship Portal](https://scholarships.gov.in)
- [myScheme: find schemes for you](https://www.myscheme.gov.in)
## Keep these papers ready
- Caste certificate
- Income certificate
- Domicile certificate
- Last class mark sheet
- Aadhaar and the student's bank account
## Coaching and guidance
The samiti wants to offer guidance for UPSC, PSC, SSC and banking exams, and on choosing subjects and careers. If you are interested, [tell us](/en/contact).
`),
  "services/jobs": p(`
## कंप्यूटर ऑपरेटर चाहिए
पूरे देश में समिति के हर कार्यालय के लिए दो कंप्यूटर ऑपरेटर चाहिए। योग्यता, वेतन और कार्य का स्थान समिति बातचीत के समय बताएगी।
`, `
## Computer operators needed
The samiti needs two computer operators for each of its offices across India. It will explain the qualifications, pay and place of work when it speaks to you.
`),
  "services/welfare": p(`
## इलाज
आयुष्मान भारत योजना में पात्र परिवार को सूचीबद्ध अस्पतालों में साल में 5 लाख रुपये तक का कैशलेस इलाज मिलता है। पात्रता जानने के लिए [14555](tel:14555) पर फोन करें या [आधिकारिक वेबसाइट](https://pmjay.gov.in) देखें।
## मुफ्त कानूनी मदद
अनुसूचित जाति के सदस्य, महिलाएं और बच्चे मुफ्त कानूनी सेवा के पात्र हैं। [15100](tel:15100) पर फोन करें या जिला न्यायालय में जिला विधिक सेवा प्राधिकरण से मिलें। [NALSA की वेबसाइट](https://nalsa.gov.in)
## जरूरी हेल्पलाइन
- आपात सेवा: [112](tel:112)
- महिला हेल्पलाइन: [181](tel:181)
- बच्चों की मदद: [1098](tel:1098)
- मानसिक स्वास्थ्य, टेली मानस: [14416](tel:14416)
- नशा मुक्ति: [14446](tel:14446)
- साइबर ठगी: [1930](tel:1930)
## कागज और सरकारी योजनाएं
जाति, आय या निवास प्रमाण पत्र, राशन कार्ड, पेंशन या आवास योजना के लिए नजदीकी लोक सेवा केंद्र या कॉमन सर्विस सेंटर जाएं। समिति से मार्गदर्शन के लिए ${CALL_HI}
`, `
## Medical treatment
Under Ayushman Bharat, an eligible family gets cashless treatment of up to ₹5 lakh a year at listed hospitals. To check eligibility, call [14555](tel:14555) or see the [official website](https://pmjay.gov.in).
## Free legal help
Members of Scheduled Castes, women and children are entitled to free legal services. Call [15100](tel:15100), or visit the District Legal Services Authority at the district court. [NALSA website](https://nalsa.gov.in)
## Important helplines
- Emergency: [112](tel:112)
- Women's helpline: [181](tel:181)
- Child helpline: [1098](tel:1098)
- Mental health, Tele MANAS: [14416](tel:14416)
- De-addiction: [14446](tel:14446)
- Cyber fraud: [1930](tel:1930)
## Papers and government schemes
For caste, income or domicile certificates, ration cards, pensions or housing schemes, visit the nearest Lok Seva Kendra or Common Service Centre. For guidance from the samiti: ${CALL_EN}
`),
  register: p(`
## पंजीयन कैसे होता है
- पूरे परिवार का एक ही फॉर्म भरें। नीचे वह विकल्प चुनें जो मुखिया का काम बताता है।
- जिला समिति जानकारी जांचकर अनुशंसा करती है।
- प्रदेश या राष्ट्रीय समिति की स्वीकृति के बाद परिवार सत्यापित सदस्य बनता है।
## पहले तैयार रखें
- सभी सदस्यों के नाम, जन्मतिथि, शिक्षा, काम और ब्लड ग्रुप।
- दूसरे शहर या विदेश में रहने वाले सदस्यों की जानकारी भी।
- ऑनलाइन फॉर्म न भर सकें तो अपने वार्ड या ग्राम प्रभारी से कहें, या ${CALL_HI}
## सावधान रहें
पंजीयन के नाम पर किसी को OTP, बैंक की जानकारी या पासवर्ड न दें।
`, `
## How registration works
- Fill in one form for the whole family. Below, choose the option that describes the head's work.
- The district committee checks the details and recommends the family.
- Once the state or national committee approves, the family becomes a verified member.
## Keep these ready
- Every member's name, date of birth, education, work and blood group.
- Details of members living in other cities or abroad too.
- If you cannot fill in the form online, ask your ward or village in-charge, or ${CALL_EN}
## Stay safe
Never give anyone an OTP, bank details or a password in the name of registration.
`),
  donate: p(`
## आपका दान किस काम आता है
आपका सहयोग शिक्षा, इलाज, और गरीब परिवारों के विवाह और अंतिम संस्कार के काम आए, यही समिति का उद्देश्य है। हर दान की रसीद मिलती है।
## पैसा कहां गया
समिति की जांची हुई वार्षिक रिपोर्ट [आय-व्यय और ऑडिट रिपोर्ट](/hi/donate/audit) में मिलेगी।
## ठगी से बचें
समिति के नाम पर कोई QR कोड, UPI या बैंक खाता भेजे तो पैसे भेजने से पहले पुष्टि करें। ${CALL_HI}
`, `
## What your donation does
The samiti wants your support to go towards education, medical treatment, and the weddings and last rites of poor families. Every donation gets a receipt.
## Where the money goes
The samiti's audited yearly reports are published under [Accounts and audit reports](/en/donate/audit).
## Avoid fraud
If anyone sends you a QR code, UPI ID or bank account in the samiti's name, check before you send money. ${CALL_EN}
`),
  market: p(`
सहकारी बाजार समाज की दुकानों और सेवाओं को समाज के परिवारों से जोड़ता है। समिति कागज जांचती है और दरें मंजूर करती है।
## यह कैसे काम करता है?
- समिति दुकान के लाइसेंस और पंजीयन की जांच करती है और “सत्यापित पार्टनर” बैज देती है।
- दरें खुले बाजार से कम होती हैं और राष्ट्रीय समिति की मंजूरी के बिना नहीं बढ़तीं।
- सत्यापित परिवार ऑर्डर भेजते हैं। पार्टनर फोन करके समय पक्का करता है।
- पैसा सीधे पार्टनर को दिया जाता है। हमेशा पक्का बिल लें।
- काम के बाद आप रेटिंग दे सकते हैं या शिकायत कर सकते हैं।
`, `
The community market connects the community's shops and services with its families. The samiti checks the papers and approves the rates.
## How does it work?
- The samiti checks each shop's licence and registration and gives it the Verified Partner badge.
- Rates are below the open market and cannot rise without the national committee's approval.
- Verified families send an order. The partner calls to fix the time.
- You pay the partner directly. Always take a proper bill.
- After the work you can rate the partner or make a complaint.
`),
  "market/join": p(`
## कौन पार्टनर बन सकता है?
- आवेदक समाज के सदस्य हों, या समिति के नियम मानने को तैयार हों।
- किराना और कैटरिंग के लिए FSSAI लाइसेंस, और व्यापार के लिए GST या गुमास्ता जरूरी है।
- वाहन और यात्रा सेवा के लिए वैध परमिट और बीमा जरूरी है।
- समिति के साथ लिखित अनुबंध (MOU) पर हस्ताक्षर करने होंगे।
## दाम के नियम
- समाज के परिवारों के लिए दाम खुले बाजार से 15 से 25% कम रहें।
- पूरी दर सूची राष्ट्रीय समिति मंजूर करती है। बिना मंजूरी दाम नहीं बढ़ा सकते।
- हर बिक्री का पक्का बिल दें। भुगतान ग्राहक सीधे आपको करेगा।
- पूरे हुए काम का 2 से 5% समिति के कल्याण कोष में हर महीने जमा होता है और उसकी रसीद मिलती है।
## गुणवत्ता के नियम
- खाने का सामान AGMARK या FSSAI मानक का हो। बासी भोजन, हानिकारक रंग और मिलावट मना है।
- सही तौल और सही तारीख की जिम्मेदारी विक्रेता की है। कपड़े मंजूर नमूने जैसे हों।
- अंतिम संस्कार की सेवा में परिवार से संवेदनशील व्यवहार जरूरी है।
## जांच और कार्रवाई
- समिति बिना बताए कभी भी जांच कर सकती है।
- लगातार दो शिकायतें सही पाई गईं तो चेतावनी दी जाएगी।
- नकली सामान या ज्यादा वसूली पर साझेदारी रद्द होगी और आगे मौका नहीं मिलेगा।
`, `
## Who can become a partner?
- The applicant is a member of the community, or is ready to follow the samiti's rules.
- Groceries and catering need an FSSAI licence, and a trade needs GST or a shop registration (Gumasta).
- Vehicle and travel services need a valid permit and insurance.
- You sign a written agreement (MOU) with the samiti.
## Rules on prices
- Prices for the community's families stay 15 to 25% below the open market.
- The national committee approves the full rate card. You cannot raise a price without approval.
- Give a proper bill for every sale. The customer pays you directly.
- 2 to 5% of completed work goes to the samiti's welfare fund each month, against a receipt.
## Rules on quality
- Food must meet AGMARK or FSSAI standards. Stale food, harmful colours and adulteration are not allowed.
- The seller is responsible for correct weight and valid dates. Clothes must match the approved sample.
- Last-rites services need care and respect towards the family.
## Checks and action
- The samiti may inspect at any time without notice.
- Two upheld complaints in a row bring a warning.
- Fake goods or overcharging end the partnership for good.
`),
  "events/yatra": p(`
## समाज के साथ तीर्थ यात्रा
समिति गुरु रविदास जन्मस्थान, सीर गोवर्धनपुर (वाराणसी) और दूसरे तीर्थों की सामूहिक यात्रा कराती है। हर यात्रा के पृष्ठ पर तारीख, किराया, रुकने और भोजन की जानकारी मिलती है।
## पंजीयन कैसे करें?
- यात्रा चुनें और सभी यात्रियों के नाम और उम्र लिखें।
- समिति फोन करके जगह पक्की करेगी। उसके बाद ही किराया दें और रसीद लें।
- यात्रा के दिन पास और मूल पहचान पत्र साथ रखें।
`, `
## Travel with the community
The samiti arranges group journeys to Guru Ravidas Ji's birthplace at Seer Goverdhanpur (Varanasi) and other holy places. Each journey's page gives its dates, fare, stay and food.
## How do I register?
- Choose a journey and write the name and age of every traveller.
- The samiti calls to confirm the seats. Pay the fare only after that, and take a receipt.
- Carry your pass and original identity card on the day of travel.
`),
  "legal/privacy": p(`
## हम क्या जानकारी लेते हैं
संपर्क फॉर्म में आपका नाम, मोबाइल नंबर, शहर या गांव, संदेश और कार्यक्रम की तारीख। भर्ती फॉर्म में इनके साथ शिक्षा, कंप्यूटर कौशल और अनुभव।

परिवार पंजीयन में मुखिया का पता, गोत्र और मोबाइल नंबर, और हर सदस्य का नाम, जन्मतिथि, लिंग, वैवाहिक स्थिति, शिक्षा, काम और ब्लड ग्रुप। हम फॉर्म में आधार नंबर या बैंक की जानकारी नहीं मांगते।
## इसका उपयोग
संदेश या आवेदन का उत्तर देने के लिए, और परिवार की जानकारी समाज की जनगणना, सत्यापन, सदस्य सूची, वरिष्ठ नागरिकों के सम्मान, बाहर रहने वाले सदस्यों से संपर्क और रक्तदान में मदद के लिए। हम आपकी जानकारी बेचते नहीं हैं।
## इसे कौन देख सकता है
संदेश और आवेदन केवल वेबसाइट संभालने वाले लोग देखते हैं। परिवार की जानकारी आपके वार्ड, जिला, प्रदेश या राष्ट्रीय समिति के जिम्मेदार लोग अपने क्षेत्र के अनुसार देखते हैं। 

सत्यापित सदस्य एक-दूसरे का नाम, काम और शहर देख सकते हैं। मोबाइल नंबर तभी दिखता है जब परिवार ने अनुमति दी हो, और ब्लड ग्रुप तभी जब परिवार ने रक्तदान की सहमति दी हो। 18 वर्ष से छोटे सदस्य, जन्मतिथि और घर का पता नहीं दिखते।
## वैवाहिक प्रोफाइल
प्रोफाइल केवल वे सत्यापित परिवार देखते हैं जिनकी अपनी जांची हुई प्रोफाइल है। मोबाइल नंबर, पता, जन्म समय, स्वास्थ्य की जानकारी और कुंडली तभी दिखते हैं जब दोनों परिवार सहमत हों। उम्र, पहचान और शिक्षा के प्रमाण केवल समिति देखती है और जांच के बाद उन्हें हटा दिया जाता है।
## नौकरी, व्यापार और छात्रवृत्ति
नौकरी की सूचना और व्यापार की सूची सबको दिखती है। नौकरी के लिए आवेदन करने पर आपका नाम, उम्र, शिक्षा, शहर और नंबर उस नियोक्ता को दिखता है। छात्रवृत्ति के फॉर्म और कागज केवल समिति देखती है।
## कार्यक्रम के पास
पंजीयन की जानकारी केवल राष्ट्रीय समिति और वेबसाइट संभालने वाले देखते हैं। प्रवेश द्वार पर पास जांचने वाले को केवल नाम, लोगों की संख्या और पास की स्थिति दिखती है।
## भुगतान, दान और बुकिंग
भुगतान कंपनी के पृष्ठ पर भुगतान के लिए आपका नाम, मोबाइल नंबर, ईमेल और राशि भेजी जाती है। कार्ड नंबर, पिन या UPI की जानकारी केवल भुगतान कंपनी लेती है, हम उसे न देखते हैं न रखते हैं। रसीद और हिसाब राष्ट्रीय समिति देखती है। कानून के अनुसार हिसाब रखना जरूरी है, इसलिए रसीद का रिकॉर्ड परिवार की जानकारी हटाने के बाद भी रहता है।

संस्कार की बुकिंग उस क्षेत्र की समिति देखती है और आपका नाम, पता और नंबर तय हुए आचार्य को बताती है। भवन के कैलेंडर में केवल खाली और बुक दिन दिखते हैं, नाम नहीं। छात्रावास का आवेदन और निःशुल्क सेवा का कारण केवल समिति देखती है।
## बाजार और ऑर्डर
पार्टनर का नाम, पता, नंबर और दरें सबको दिखती हैं। FSSAI या परमिट का नंबर भी दुकान के पृष्ठ पर दिखता है। GST और गुमास्ता के नंबर और सभी कागज केवल समिति देखती है। ऑर्डर भेजने पर आपका नाम, पता और नंबर उस पार्टनर को दिखता है। आपकी रेटिंग के शब्द और शहर सबको दिखते हैं, नाम नहीं। शिकायत केवल समिति देखती है।
## तीर्थ यात्रा और चुनाव
यात्रियों के नाम, उम्र और स्वास्थ्य की जानकारी केवल राष्ट्रीय समिति देखती है। स्वीकार हुए उम्मीदवार का नाम, फोटो, शहर और संकल्प सबको दिखते हैं। मतदाता सूची केवल राष्ट्रीय समिति निकाल सकती है और हर बार उसका रिकॉर्ड बनता है।
## मंदिर और कार्यालय
सत्यापित मंदिर या कार्यालय का नाम, पता, समय और कार्यक्रम वेबसाइट पर सबको दिखते हैं। पदाधिकारियों के नाम और संपर्क नंबर तभी दिखते हैं जब मंदिर या कार्यालय ने अनुमति दी हो। पदाधिकारियों के अपने मोबाइल नंबर केवल समिति देखती है।
## सदस्यता कार्ड
कार्ड का QR कोड स्कैन करने वाले को केवल सदस्य का नाम, परिवार क्रमांक, जिला और कार्ड की स्थिति दिखती है।
## कुकी
यह वेबसाइट विज्ञापन या ट्रैकिंग कुकी नहीं लगाती। केवल लॉगिन के लिए एक जरूरी कुकी लगती है।
## सुरक्षा और बैकअप
जिला, प्रदेश और राष्ट्रीय समिति अपने क्षेत्र की सूची समिति के काम के लिए डाउनलोड कर सकती है। हर डाउनलोड का रिकॉर्ड रखा जाता है। डेटा का रोज बैकअप बनता है, जिसे केवल समिति की गुप्त चाबी से खोला जा सकता है। हटाई गई जानकारी 30 दिन में बैकअप से भी हट जाती है।
## आपका अधिकार
आप अपनी जानकारी देखने, सुधारने या हटाने के लिए कह सकते हैं। ${CALL_HI}
`, `
## What we collect
On the contact form: your name, mobile number, city or village, message and programme date. On the job form: these, plus your education, computer skills and experience.

On family registration: the head's address, gotra and mobile number, and each member's name, date of birth, gender, marital status, education, work and blood group. Our forms do not ask for an Aadhaar number or bank details.
## How we use it
To respond to your message or application, and to use family details for the community census, verification, the member directory, honouring senior citizens, keeping in touch with members living elsewhere, and help with blood donation. We do not sell your information.
## Who can see it
Messages and applications are seen only by the people who run the website. Family details are seen by the responsible people of your ward, district, state or national committee, each for their own area. 

Verified members can see one another's name, work and city. A mobile number is shown only if the family has allowed it, and a blood group only if the family has agreed to blood donation. Members under 18, dates of birth and home addresses are not shown.
## Matrimonial profiles
Profiles are seen only by verified families with a checked profile of their own. Mobile numbers, addresses, time of birth, health details and kundlis are shown only when both families agree. Proof of age, identity and education is seen only by the samiti and deleted after the check.
## Jobs, businesses and scholarships
Job posts and business listings are public. When you apply for a job, that employer sees your name, age, education, city and number. Scholarship forms and papers are seen only by the samiti.
## Event passes
Registration details are seen only by the national committee and the people who run the website. Someone checking passes at the entrance sees only the name, the number of people and whether the pass is valid.
## Payments, donations and bookings
When you pay online, your name, mobile number, email and the amount are sent to the payment company. Only that company takes your card number, PIN or UPI details. We never see or keep them. The national committee sees receipts and accounts. The law requires accounts to be kept, so the record of a receipt remains even after a family's details are deleted.

A ceremony booking is seen by the committee of that area, which gives your name, address and number to the chosen acharya. A hall's calendar shows only which days are free or booked, never names. Hostel applications and the reasons for asking for a free service are seen only by the samiti.
## Market and orders
A partner's name, address, number and rates are public. The FSSAI or permit number is also shown on the shop's page. Only the samiti sees the GST and Gumasta numbers and all the papers. When you send an order, that partner sees your name, address and number. The words and city of your rating are public, but not your name. Only the samiti sees a complaint.
## Pilgrimage and elections
Only the national committee sees travellers' names, ages and health details. An accepted candidate's name, photo, city and pledge are public. Only the national committee can download the voter roll, and every download is recorded.
## Temples and offices
The name, address, timings and programmes of a verified temple or office are public on this website. Office-bearers' names and the contact number are shown only if the temple or office allows it. Only the samiti sees office-bearers' own mobile numbers.
## Membership card
Anyone who scans the QR code on a card sees only the member's name, family number, district and whether the card is valid.
## Cookies
This website sets no advertising or tracking cookies. Logging in uses one necessary cookie.
## Safety and backups
District, state and national committees can download lists for their own area for the samiti's work. Every download is recorded. Data is backed up daily, and a backup can be opened only with the samiti's secret key. Deleted details also leave the backups within 30 days.
## Your rights
You can ask to see, correct or delete your information. ${CALL_EN}
`),
  "legal/terms": p(`
## वेबसाइट का उपयोग
यह वेबसाइट समाज को जानकारी और सेवाएं देने के लिए है। कृपया फॉर्म में सही जानकारी लिखें और किसी दूसरे के नाम से संदेश न भेजें।
## जानकारी की सटीकता
हम जानकारी सही रखने की कोशिश करते हैं। सरकारी योजनाओं के नियम बदल सकते हैं, इसलिए आवेदन से पहले आधिकारिक वेबसाइट जरूर देखें।
## चित्र और लेख
इस वेबसाइट के लेख और चित्र बिना अनुमति व्यावसायिक उपयोग में न लें। कुछ चित्र विकिमीडिया कॉमन्स से लिए गए हैं।
## सहकारी बाजार
समिति पार्टनर के कागज और दरें जांचती है, पर बिक्री पार्टनर और ग्राहक के बीच होती है। सामान, सेवा, बिल और वापसी की जिम्मेदारी पार्टनर की है। शिकायत आने पर समिति जांच करके कार्रवाई करती है।
## दूसरी वेबसाइटों के लिंक
दूसरी वेबसाइटों की सामग्री और सेवाओं के लिए समिति जिम्मेदार नहीं है।
`, `
## Using this website
This website gives the community information and services. Please enter correct details in the forms and do not send messages in someone else's name.
## Accuracy
We try to keep the information correct. The rules of government schemes can change, so always check the official website before applying.
## Pictures and text
Do not use this website's text or pictures commercially without permission. Some pictures are from Wikimedia Commons.
## Community market
The samiti checks a partner's papers and rates, but each sale is between the partner and the customer. The partner is responsible for the goods, the service, the bill and any return. The samiti looks into complaints and acts on them.
## Links to other websites
The samiti is not responsible for the content or services of other websites.
`),
  "legal/refunds": p(`
## दान
दान सामान्यतः वापस नहीं होता। गलती से दो बार या गलत राशि भेजी गई हो तो 7 दिन के भीतर रसीद क्रमांक के साथ बताएं। जांच के बाद राशि वापस की जाएगी।
## संस्कार की बुकिंग
- संस्कार के दिन से पहले रद्द करने पर दक्षिणा और यात्रा व्यय पूरा वापस होगा।
- सामग्री किट वापस करने पर उसकी राशि भी वापस होगी। खुली हुई किट वापस नहीं ली जाएगी।
- समिति की ओर से रद्द होने पर पूरी राशि वापस होगी।
## धर्मशाला और भवन की बुकिंग
- 15 दिन या उससे पहले रद्द करने पर पूरी राशि वापस।
- 7 से 14 दिन पहले रद्द करने पर आधी राशि वापस।
- 7 दिन से कम समय रह जाने पर राशि वापस नहीं होगी।
## सदस्यता और पंजीयन शुल्क
सदस्यता और वैवाहिक पंजीयन का शुल्क वापस नहीं होता। सामूहिक विवाह का आवेदन समिति स्वीकार न करे, तो उसका शुल्क पूरा वापस होगा।
सही तरीके से स्वीकार हुए नामांकन का शुल्क वापस नहीं होता। नामांकन अस्वीकार हो, तो पूरा शुल्क वापस होगा।
## तीर्थ यात्रा
- 15 दिन या उससे पहले रद्द करने पर पूरा किराया वापस।
- 7 से 14 दिन पहले रद्द करने पर आधा किराया वापस। उसके बाद किराया वापस नहीं होगा।
- समिति यात्रा रद्द करे तो पूरा किराया वापस होगा।
## बाजार का सामान और विवाह पैकेज
इनका पैसा आप सीधे पार्टनर को देते हैं, इसलिए वापसी भी वही करता है। बात न बने तो अपने ऑर्डर के पृष्ठ से शिकायत करें।
## पैसा कब मिलेगा
स्वीकृति के बाद राशि उसी तरीके से वापस भेजी जाती है जिससे भुगतान हुआ था। बैंक में आने में सामान्यतः 5 से 7 कार्य दिवस लगते हैं। हर रिफंड आपकी रसीद पर दिखता है।

${CALL_HI}
`, `
## Donations
Donations are not normally refunded. If you paid twice or sent the wrong amount by mistake, tell us within 7 days with the receipt number. The money is returned after a check.
## Ceremony bookings
- If you cancel before the day of the ceremony, the dakshina and travel cost are returned in full.
- The price of the kit is returned when you give the kit back. An opened kit cannot be returned.
- If the samiti cancels, the full amount is returned.
## Dharamshala and hall bookings
- Cancelled 15 or more days before: full refund.
- Cancelled 7 to 14 days before: half is refunded.
- Cancelled less than 7 days before: no refund.
## Membership and registration fees
Membership and matrimonial registration fees are not refunded. If the samiti does not accept a mass wedding application, its fee is returned in full.
The fee of an accepted nomination is not refunded. If a nomination is rejected, its fee is returned in full.
## Pilgrimage
- Cancelled 15 or more days before: full fare returned.
- Cancelled 7 to 14 days before: half the fare is returned. After that, no refund.
- If the samiti cancels the journey, the full fare is returned.
## Market goods and wedding packages
You pay the partner directly, so the partner also gives any refund. If you cannot agree, make a complaint from your order's page.
## When you get the money
Once approved, the money goes back the same way it was paid. It normally takes 5 to 7 working days to reach your bank. Every refund is shown on your receipt.

${CALL_EN}
`),
  "legal/faq": p(`
## परिवार का पंजीयन कैसे होगा?
[परिवार का फॉर्म](/hi/register/family) ऑनलाइन भरें, या अपने वार्ड या ग्राम प्रभारी से भरवाएं।
## क्या मेरा मोबाइल नंबर सबको दिखेगा?
नहीं। नंबर केवल सत्यापित सदस्यों को दिखता है, और वह भी आपकी अनुमति से।
## सत्संग या दरबार कैसे रखवाएं?
[संपर्क फॉर्म](/hi/contact/programme) में कार्यक्रम, शहर और तारीख लिखें। समिति आपको फोन करेगी।
## शिकायत कहां करें?
[शिकायत फॉर्म](/hi/contact/complaint) भरें। आपको एक संदेश क्रमांक मिलेगा।
## कंप्यूटर ऑपरेटर के लिए आवेदन कैसे करें?
[भर्ती पृष्ठ](/hi/services/jobs) पर फॉर्म भरें।
## दान कैसे दें और रसीद कैसे मिलेगी?
[सहयोग पृष्ठ](/hi/donate) देखें। हर भुगतान की रसीद तुरंत मिलती है। सदस्य अपनी सभी रसीदें [लॉगिन करके](/hi/member/payments) देख सकते हैं।
## संस्कार के लिए आचार्य कैसे बुलाएं?
[सेवा सूची](/hi/guru-ghar/sanskar) देखें या फोन करें। गरीब परिवारों के विवाह और अंतिम संस्कार निःशुल्क हैं।
## स्टोर से सामान कैसे मंगाएं?
[लॉगिन करें](/hi/member), [स्टोर](/hi/market/store) में सामान चुनें और ऑर्डर भेजें। पार्टनर आपको फोन करेगा और आप पैसा सीधे उसे देंगे।
## फोन पर ऐप कैसे लगाएं?
Android में Chrome का मेन्यू खोलकर “होम स्क्रीन में जोड़ें” चुनें। iPhone में Safari का शेयर बटन दबाकर “Add to Home Screen” चुनें।
`, `
## How do I register my family?
Fill in the [family form](/en/register/family) online, or ask your ward or village in-charge to do it for you.
## Will everyone see my mobile number?
No. Only verified members can see it, and only if you allow it.
## How do I arrange a satsang or darbar?
Give the programme, city and date in the [contact form](/en/contact/programme). The samiti will call you.
## Where do I make a complaint?
Fill in the [complaint form](/en/contact/complaint). You will get a message number.
## How do I apply to be a computer operator?
Fill in the form on the [recruitment page](/en/services/jobs).
## How do I donate and get a receipt?
See the [support page](/en/donate). Every payment gets a receipt straight away. Members can see all their receipts after [logging in](/en/member/payments).
## How do I book an acharya for a ceremony?
See the [list of services](/en/guru-ghar/sanskar) or call. Weddings and last rites are free for poor families.
## How do I order from the store?
[Log in](/en/member), choose goods in the [store](/en/market/store) and send an order. The partner will call you, and you pay the partner directly.
## How do I add the app to my phone?
On Android, open the Chrome menu and choose “Add to Home screen”. On an iPhone, press the share button in Safari and choose “Add to Home Screen”.
`),
};
