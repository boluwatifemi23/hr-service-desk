// Pure data, safe to import in client components.
export type Role = "head_hr" | "hr_admin" | "manager" | "staff";
export const PERSONAS = [
  { id: "e-amaka", name: "Amaka Eze", role: "hr_admin" as Role, label: "HR officer", blurb: "Works the HR queue, letters and onboarding", home: "/dashboard" },
  { id: "e-tunde", name: "Tunde Bakare", role: "manager" as Role, label: "Line manager", blurb: "Approves leave for the Sales team", home: "/approvals" },
  { id: "e-chidinma", name: "Chidinma Okafor", role: "staff" as Role, label: "Staff member", blurb: "Raises requests and tracks them", home: "/me" },
  { id: "e-folake", name: "Folake Adebayo", role: "head_hr" as Role, label: "Head of HR", blurb: "Sees everything, handles escalations", home: "/dashboard" },
];
export const DEFAULT_PERSONA = "e-amaka";
export const isHR = (r: Role) => r === "hr_admin" || r === "head_hr";
export const ROLE_LABEL: Record<Role, string> = { hr_admin: "HR officer", head_hr: "Head of HR", manager: "Line manager", staff: "Staff member" };
