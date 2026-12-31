import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "../../../Bar";
import { editTemple } from "../../actions";
import TempleForm from "@/components/TempleForm";
import { guardStaff } from "@/lib/auth";
import { withRows } from "@/lib/posts";
import { templeFor } from "@/lib/temple";

export const dynamic = "force-dynamic";
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const who = await guardStaff(), { id } = await params, f = await templeFor(who, id);
  if (!f) notFound();
  return <><Bar who={who} now="temples" /><main className="abody"><p><Link href={`/admin/temples/${f.id}`}>वापस</Link></p><h1>जानकारी बदलें</h1><TempleForm lang="hi" mode="officeEdit" initial={{ ...f, holders: withRows(f.holders) }} save={editTemple.bind(null, f.id)} /></main></>;
}
