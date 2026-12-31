import Bar from "../../Bar";
import { addFamily } from "../actions";
import FamilyForm from "@/components/FamilyForm";
import { HOME_STATE } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { blankFamily } from "@/lib/census";

export const dynamic = "force-dynamic";
export default async function New() {
  const who = await guardStaff();
  return <><Bar who={who} now="families" /><main className="abody"><h1>कागजी फॉर्म से परिवार जोड़ें</h1><FamilyForm lang="hi" mode="office" initial={{ ...blankFamily(), state: who.state || HOME_STATE, district: who.district }} save={addFamily} /></main></>;
}
