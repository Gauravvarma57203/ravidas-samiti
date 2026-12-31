import Bar from "../../Bar";
import { addTemple } from "../actions";
import TempleForm from "@/components/TempleForm";
import { HOME_STATE } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { blankTemple } from "@/lib/posts";

export const dynamic = "force-dynamic";
export default async function New() {
  const who = await guardStaff();
  return <><Bar who={who} now="temples" /><main className="abody"><h1>कागजी फॉर्म से मंदिर या कार्यालय जोड़ें</h1><TempleForm lang="hi" mode="office" initial={{ ...blankTemple(), state: who.state || HOME_STATE, district: who.district }} save={addTemple} /></main></>;
}
