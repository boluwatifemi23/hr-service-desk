import { ComingSoon } from "@/components/ComingSoon";
export const metadata = { title: "Onboarding" };
export default function Page() {
  return <ComingSoon title="Onboarding" stage="4" points={["Checklists that start on offer acceptance","Tasks assigned to IT, Facilities and the manager","Day-1, day-3 and day-30 check-ins sent automatically","Progress bar for every new hire"]} />;
}
