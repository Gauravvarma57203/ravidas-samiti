import type { Role } from "./auth";

// Who may do what. The client's rule: the district recommends first, then the state or national committee approves.
export type Step = "recommend" | "approve" | "return" | "seen";
export function may(role: Role, step: Step, f: { status: string; changed: boolean }) {
  const office = role !== "ward", senior = office && role !== "district";
  if (step === "recommend") return office && f.status === "pending";
  if (step === "approve") return senior && f.status === "recommended";
  if (step === "seen") return office && f.status === "approved" && f.changed;
  return f.status === "approved" ? senior : office && f.status !== "returned";
}
export const STEPS: Record<Step, { set: string; from: string; log: string }> = {
  recommend: { set: "status = 'recommended', note = ''", from: "status = 'pending'", log: "अनुशंसा की" },
  approve: { set: "status = 'approved', changed = false, note = ''", from: "status = 'recommended'", log: "सत्यापित किया" },
  return: { set: "status = 'returned', changed = false, note = $2", from: "status <> 'returned'", log: "सुधार के लिए लौटाया" },
  seen: { set: "changed = false", from: "status = 'approved' and changed", log: "बदलाव देखे" },
};
