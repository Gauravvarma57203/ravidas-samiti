import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "../../../Bar";
import IdCard, { PrintCards } from "@/components/IdCard";
import { guardStaff } from "@/lib/auth";
import { cardsFor } from "@/lib/cards";
import { familyFor } from "@/lib/family";

export const dynamic = "force-dynamic";
export default async function Cards({ params }: { params: Promise<{ id: string }> }) {
  const who = await guardStaff(), { id } = await params, f = await familyFor(who, id);
  if (!f) notFound();
  const cards = await cardsFor(f.id, "hi");
  return (
    <>
      <Bar who={who} now="families" />
      <main className="abody"><p className="noprint"><Link href={`/admin/families/${f.id}`}>वापस</Link></p><h1 className="noprint">सदस्यता कार्ड: {f.members[0]?.name}</h1>
        <div className="cards">
          {!cards.length ? <p>परिवार के सत्यापित होने के बाद 18 वर्ष या उससे बड़े सदस्यों के कार्ड यहां मिलेंगे।</p> : <>
            {cards[0].sample && <p className="noprint"><strong>ये केवल नमूने हैं।</strong> असली कार्ड वेबसाइट शुरू होने के बाद बनेंगे।</p>}
            <ul>{cards.map((c) => <IdCard key={c.id} card={c} lang="hi" />)}</ul><PrintCards lang="hi" /></>}
        </div>
      </main>
    </>
  );
}
