import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "../../../Bar";
import { editFamily } from "../../actions";
import FamilyForm from "@/components/FamilyForm";
import { guardStaff } from "@/lib/auth";
import { familyFor } from "@/lib/family";

export const dynamic = "force-dynamic";
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const who = await guardStaff(), { id } = await params, f = await familyFor(who, id);
  if (!f) notFound();
  return <><Bar who={who} now="families" /><main className="abody"><p><Link href={`/admin/families/${f.id}`}>वापस</Link></p><h1>जानकारी बदलें</h1><FamilyForm lang="hi" mode="officeEdit" initial={f} save={editFamily.bind(null, f.id)} /></main></>;
}
