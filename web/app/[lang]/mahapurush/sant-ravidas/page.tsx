import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Bio from "@/components/Bio";
import { isLang } from "@/lib/content";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "hi" ? "संत रविदास जी महाराज" : "Sant Ravidas Ji Maharaj" };
}

// Checked against Guru Granth Sahib, Ang 345 (api.banidb.com).
const SHABAD: [string, string, string][] = [
  ["बेगम पुरा सहर को नाउ ॥\nदूखु अंदोहु नही तिहि ठाउ ॥", "उस नगर का नाम बेगमपुरा है। वहां न दुख है, न चिंता।", "The city is called Begampura. It holds no sorrow and no worry."],
  ["नां तसवीस खिराजु न मालु ॥\nखउफु न खता न तरसु जवालु ॥१॥", "वहां न कर की चिंता है, न भय, न भूल का डर, न पतन।", "No one there worries over taxes, or lives in fear, blame or decline."],
  ["अब मोहि खूब वतन गह पाई ॥\nऊहां खैरि सदा मेरे भाई ॥१॥ रहाउ ॥", "अब मुझे ऐसा सुंदर वतन मिल गया है, भाई, जहां सदा कुशल है।", "Now I have found a fine homeland, my brother, where all is always well."],
  ["काइमु दाइमु सदा पातिसाही ॥\nदोम न सेम एक सो आही ॥", "वहां का राज सदा अटल है। कोई दूसरे या तीसरे दर्जे का नहीं, सब एक समान हैं।", "Its rule is firm and lasting. No one is second or third; all are equal."],
  ["आबादानु सदा मसहूर ॥\nऊहां गनी बसहि मामूर ॥२॥", "वह नगर सदा आबाद और प्रसिद्ध है। वहां के लोग संपन्न और संतुष्ट हैं।", "It is always full of life and renown, and its people have enough and are content."],
  ["तिउ तिउ सैल करहि जिउ भावै ॥\nमहरम महल न को अटकावै ॥", "लोग जहां चाहें, घूमते हैं। किसी महल पर कोई उन्हें रोकता नहीं।", "They walk wherever they please, and no one bars them at any palace."],
  ["कहि रविदास खलास चमारा ॥\nजो हम सहरी सु मीतु हमारा ॥३॥२॥", "मुक्त हुआ रविदास चमार कहता है: जो इस नगर का वासी है, वही मेरा मित्र है।", "Ravidas the Chamar, now set free, says: whoever shares this city is my friend."],
];

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <Bio lang={lang} photo="/photos/ravidas.jpg" multiply
      name={t("संत रविदास जी महाराज", "Sant Ravidas Ji Maharaj")}
      lead={t("वाराणसी के संत, कवि और चर्मकार, जिनकी वाणी ने सिखाया कि ईश्वर के सामने कोई ऊंचा या नीचा नहीं।", "Saint, poet and leatherworker of Varanasi, whose words taught that no one is high or low before God.")}
      sources={[
        { name: t("गुरु ग्रंथ साहिब, अंग 345", "Guru Granth Sahib, Ang 345"), url: "https://www.searchgurbani.com/guru-granth-sahib/ang/345" },
        { name: "Encyclopaedia of Sikhism", url: "https://eos.learnpunjabi.org/RAVIDAS.html" },
        { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Ravidas" },
      ]}>
      <section className="prose">
        <h2>{t("श्रम और भक्ति का जीवन", "A life of work and devotion")}</h2>
        <div>
          <p>{t("गुरु रविदास जी का जन्म वाराणसी के पास सीर गोवर्धनपुर में माना जाता है। उनका परिवार चमड़े का काम करता था। उस समय के समाज में इस काम को नीचा समझा जाता था, पर उन्होंने अपनी पहचान कभी नहीं छिपाई। अपनी वाणी में वे स्वयं को खुलकर चमार कहते हैं।", "Guru Ravidas Ji is believed to have been born at Seer Goverdhanpur, near Varanasi. His family worked with leather, a trade the society of his time looked down on. He never hid who he was: in his own verses he openly calls himself a Chamar.")}</p>
          <p>{t("वे साधु-संतों की संगत में समय बिताते थे। परंपरा उन्हें स्वामी रामानंद का शिष्य और मीराबाई का गुरु मानती है।", "He spent his time in the company of sadhus and sants. Tradition holds that he was a disciple of Swami Ramananda and the guru of Mirabai.")}</p>
          <p className="aside">{t("उनके जन्म और निर्वाण के वर्ष पर विद्वान एकमत नहीं हैं। उनकी जयंती हर वर्ष माघ पूर्णिमा को मनाई जाती है।", "Scholars do not agree on the years of his birth and death. His Jayanti is celebrated every year on Magh Purnima.")}</p>
        </div>
      </section>
      <section className="shabad">
        <h2>{t("बेगमपुरा", "Begampura")}</h2>
        <p>{t("इस शबद में गुरु रविदास जी एक ऐसे नगर का चित्र खींचते हैं जहां कोई भेदभाव नहीं।", "In this shabad Guru Ravidas Ji describes a city where no one is set above another.")}</p>
        <dl>{SHABAD.map(([v, hi, en]) => <div key={v}><dt lang="hi">{v}</dt><dd>{t(hi, en)}</dd></div>)}</dl>
      </section>
      <section className="prose">
        <h2>{t("उनकी सीख", "What he taught")}</h2>
        <ul>
          <li><h3>{t("ईश्वर एक है और सबमें है", "God is one, and in everyone")}</h3><p>{t("इसलिए जाति या जन्म से कोई बड़ा या छोटा नहीं होता।", "So no one is greater or lesser by caste or birth.")}</p></li>
          <li><h3>{t("नाम आडंबर से बड़ा है", "Devotion matters more than ritual")}</h3><p>{t("केवल कर्मकांड और तीर्थ-स्नान से मन का भेद नहीं मिटता।", "Ceremony and sacred bathing alone do not remove division from the heart.")}</p></li>
          <li><h3>{t("वाणी आज भी जीवित है", "His words live on")}</h3><p>{t("गुरु ग्रंथ साहिब में उनके लगभग 40 शबद संकलित हैं।", "About 40 of his hymns are preserved in the Guru Granth Sahib.")}</p></li>
        </ul>
      </section>
    </Bio>
  );
}
