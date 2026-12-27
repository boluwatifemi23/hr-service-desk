import { isHR } from "./personas";
import type { Viewer } from "./viewer";

type Req = { requesterId: string; stage: string; assigneeId: string | null; escalated: boolean };
type Person = { managerId: string | null } | undefined;

export function canSeeRequest(v: Viewer, r: Req, requester: Person) {
  if (isHR(v.role)) return true;
  if (r.requesterId === v.id) return true;
  return v.role === "manager" && requester?.managerId === v.id;
}

/** Who may approve or reject a request at its current step. */
export function canDecide(v: Viewer, r: Req) {
  if (r.stage === "done" || r.stage === "rejected" || r.stage === "submitted") return false;
  if (r.requesterId === v.id) return false; // nobody approves their own request (R-02)
  if (v.role === "head_hr") return r.escalated;
  if (v.role === "hr_admin") return r.stage === "hr" || r.stage === "payroll";
  if (v.role === "manager") return r.stage === "manager" && r.assigneeId === v.id;
  return false;
}
