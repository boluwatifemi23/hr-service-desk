export const OPEN = ["submitted", "manager", "hr", "payroll"] as const;
export const STAGE_LABEL: Record<string, string> = {
  submitted: "Submitted", manager: "With manager", hr: "With HR", payroll: "With payroll", done: "Done", rejected: "Rejected",
};
