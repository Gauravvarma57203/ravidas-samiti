import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchMask } from "@/components/Arch";
import { isLang } from "@/lib/content";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "hi" ? "हमारे महापुरुष" : "Our great souls" };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const people = [
    { slug: "sant-ravidas", photo: "ravidas", mul: true, name: t("संत रविदास जी महाराज", "Sant Ravidas Ji Maharaj"), text: t("वाराणसी के संत कवि, जिन्होंने बेगमपुरा का सपना दिया।", "The poet-saint of Varanasi who gave us the vision of Begampura.") },
    { slug: "dr-ambedkar", photo: "ambedkar-portrait", name: t("बाबा साहब डॉ. अम्बेडकर जी", "Babasaheb Dr. Ambedkar"), text: t("भारतीय संविधान की प्रारूप समिति के अध्यक्ष।", "Chairman of the Drafting Committee of the Constitution of India.") },
    { slug: "sants", photo: "ramanand", name: t("प्रमुख संत", "Revered sants"), text: t("डेरा सचखंड बल्लां की संत परंपरा और अन्य पूज्य संत।", "The sants of Dera Sachkhand Ballan and other revered sants.") },
  ];
  return (
    <div className="souls">
      <ArchMask />
      <h1>{t("हमारे महापुरुष", "Our great souls")}</h1>
      <ul>
        {people.map((p) => (
          <li key={p.slug}>
            <Link href={`/${lang}/mahapurush/${p.slug}`}>
              <div className={p.mul ? "arch mul" : "arch"}><div><Image src={`/photos/${p.photo}.jpg`} alt="" fill priority sizes="(max-width:800px) 80vw, 340px" style={{ objectPosition: "50% 0" }} /></div></div>
              <h2>{p.name}</h2><p>{p.text}</p>
            </Link>
          </li>
        ))}
      </ul>
      <p><Link href={`/${lang}/mahapurush/others`}>{t("अन्य महापुरुष", "Other great figures")}</Link></p>
    </div>
  );
}
