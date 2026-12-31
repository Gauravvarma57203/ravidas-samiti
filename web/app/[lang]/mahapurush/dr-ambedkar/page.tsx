import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Bio from "@/components/Bio";
import { isLang } from "@/lib/content";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "hi" ? "बाबा साहब डॉ. अम्बेडकर जी" : "Babasaheb Dr. Ambedkar" };
}

const LIFE: [string, string, string, string, string][] = [
  ["1891", "जन्म", "14 अप्रैल को महू में, जो आज मध्य प्रदेश में है।", "Birth", "On 14 April in Mhow, in today's Madhya Pradesh."],
  ["1915", "कोलंबिया विश्वविद्यालय", "न्यूयॉर्क से एम.ए.। आगे चलकर यहीं से पीएच.डी.।", "Columbia University", "MA in New York, followed later by a PhD from the same university."],
  ["1923", "लंदन स्कूल ऑफ इकोनॉमिक्स", "डी.एससी. की उपाधि। लंदन के ग्रेज़ इन से कानून की पढ़ाई भी।", "London School of Economics", "Doctor of Science. He also trained in law at Gray's Inn, London."],
  ["1927", "महाड़ सत्याग्रह", "सार्वजनिक तालाब से पानी लेने के समान अधिकार के लिए।", "Mahad Satyagraha", "For the equal right to draw water from a public tank."],
  ["1932", "पूना पैक्ट", "24 सितंबर को दलित वर्गों के लिए आरक्षित सीटों पर समझौता।", "Poona Pact", "The 24 September agreement on reserved seats for the depressed classes."],
  ["1947", "पहले कानून मंत्री", "स्वतंत्र भारत के। 29 अगस्त को प्रारूप समिति के अध्यक्ष बने।", "First Law Minister", "Of independent India. On 29 August he became chairman of the Drafting Committee."],
  ["1950", "संविधान लागू", "26 नवंबर 1949 को अपनाया गया संविधान 26 जनवरी को लागू हुआ।", "The Constitution takes effect", "Adopted on 26 November 1949, it came into force on 26 January."],
  ["1956", "बौद्ध धर्म और महापरिनिर्वाण", "14 अक्टूबर को नागपुर में दीक्षा। 6 दिसंबर को दिल्ली में निधन।", "Buddhism, and his passing", "He embraced Buddhism in Nagpur on 14 October and died in Delhi on 6 December."],
  ["1990", "भारत रत्न", "देश का सर्वोच्च नागरिक सम्मान, मरणोपरांत।", "Bharat Ratna", "India's highest civilian award, given posthumously."],
];

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <Bio lang={lang} photo="/photos/ambedkar-portrait.jpg"
      name={t("बाबा साहब डॉ. अम्बेडकर जी", "Babasaheb Dr. Ambedkar")}
      lead={t("विद्वान, वकील और समाज सुधारक, जिनकी अध्यक्षता में भारत के संविधान का प्रारूप बना।", "Scholar, lawyer and reformer, who chaired the committee that drafted India's Constitution.")}
      sources={[
        { name: "London School of Economics", url: "https://blogs.lse.ac.uk/lsehistory/2016/04/26/educate-agitate-organise-a-short-biography-of-dr-b-r-ambedkar" },
        { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/B._R._Ambedkar" },
      ]}>
      <section className="prose">
        <h2>{t("शिक्षा से संविधान तक", "From the classroom to the Constitution")}</h2>
        <div>
          <p>{t("भीमराव रामजी अम्बेडकर का जन्म महार परिवार में हुआ। उनके पिता रामजी सकपाल सेना में सूबेदार थे और माता का नाम भीमाबाई था। बचपन से उन्होंने छुआछूत का अपमान सहा, पर पढ़ाई नहीं छोड़ी।", "Bhimrao Ramji Ambedkar was born into a Mahar family. His father, Ramji Sakpal, was a subedar in the army, and his mother was Bhimabai. He faced the humiliation of untouchability from childhood, yet never gave up his studies.")}</p>
          <p>{t("अमेरिका और इंग्लैंड में ऊंची शिक्षा पाकर वे भारत लौटे और अपना जीवन समानता के संघर्ष में लगा दिया। पानी, शिक्षा, प्रतिनिधित्व और सम्मान, हर अधिकार के लिए उन्होंने आवाज उठाई।", "After advanced study in America and England he returned to India and gave his life to the struggle for equality: for water, education, representation and dignity.")}</p>
        </div>
      </section>
      <section className="years">
        <h2>{t("जीवन के प्रमुख पड़ाव", "Milestones of his life")}</h2>
        <ol>{LIFE.map(([y, h, b, eh, eb]) => <li key={y}><time dateTime={y}>{y}</time><div><h3>{t(h, eh)}</h3><p>{t(b, eb)}</p></div></li>)}</ol>
      </section>
    </Bio>
  );
}
