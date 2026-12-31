"use server";
import { redirect } from "next/navigation";
import type { Result } from "@/lib/census";
import { access } from "@/lib/directory";
import { candidatesOf, electionById, nominate, postName, postsOf, standers } from "@/lib/elections";
import { checkForm, NOMINATION, tidyForm, type Answers } from "@/lib/forms";
import { overLimit, tooMany } from "@/lib/limit";
import { castVote, type Choices } from "@/lib/voting";

const L = (v: unknown) => (v === "en" ? "en" : "hi");
export async function nominateAct(lang: string, id: string, raw: Answers): Promise<Result> {
  const l = L(lang), t = (hi: string, en: string) => (l === "en" ? en : hi), who = await access(), e = await electionById(String(id));
  if (typeof who === "string") return { failed: t("पहले सत्यापित सदस्य के रूप में लॉगिन करें।", "Log in as a verified member first.") };
  if (!e || e.stage !== "nomination") return { failed: t("नामांकन बंद हो चुके हैं।", "Nominations have closed.") };
  const [people, posts] = await Promise.all([standers(e, who.id), postsOf(e.id)]), parts = NOMINATION(people, posts.map((p) => ({ id: p.id, name: postName(p) }))), v = tidyForm(parts, raw), errors = checkForm(parts, v, l === "hi");
  if (Object.keys(errors).length) return { errors };
  if (overLimit(`nominate ${who.id}`, 15)) return { failed: t("बहुत बार कोशिश हुई। 10 मिनट बाद फिर कोशिश करें।", "Too many attempts. Try again in 10 minutes.") };
  const r = await nominate(e, who.id, people.find((p) => p.id === v.member)!, v);
  if ("id" in r) redirect(`/${l}/member/nominations/${r.id}?note=new`);
  const other = t("यह क्रमांक इसी क्षेत्र के किसी दूसरे सत्यापित परिवार का होना चाहिए।", "This must be the number of another verified family in this area.");
  if (r.bad === "proposer" || r.bad === "seconder") return { errors: { [r.bad]: other } };
  if (r.bad === "same") return { errors: { seconder: t("समर्थक किसी अलग परिवार से होना चाहिए।", "The seconder must be from a different family.") } };
  return { failed: r.bad === "twice" ? t("इस सदस्य का नामांकन पहले से है।", "This member is already nominated.") : t("नामांकन बंद हो चुके हैं।", "Nominations have closed.") };
}
export async function voteAct(f: FormData) {
  const l = L(f.get("lang")), id = String(f.get("election") ?? "").slice(0, 15), e = await electionById(id);
  if (!e) redirect(`/${l}/organization/elections`);
  const at = (note: string): never => redirect(`/${l}/organization/elections/${e.id}/vote?note=${note}`);
  if (await tooMany("vote", 10)) at("wait");
  // Every post needs an answer, even if it is "none of these". Posts without candidates are not on the paper.
  const people = await candidatesOf(e.id), choices: Choices = {};
  for (const p of await postsOf(e.id)) if (people.some((c) => c.post_id === p.id)) {
    const got = f.getAll(`p-${p.id}`).map(String);
    if (!got.length || (got.length > 1 && got.includes("none"))) at("wrong");
    choices[p.id] = got[0] === "none" ? [] : got;
  }
  at(await castVote(e, String(f.get("code") ?? "").slice(0, 40), choices));
}
