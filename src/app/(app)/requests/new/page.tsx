import { redirect } from "next/navigation";
import { RequestForm } from "@/components/RequestForm";
import { getNow } from "@/lib/automation";
import { getBalances } from "@/lib/leave";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "New request" };

export default async function NewRequest() {
  const viewer = await getViewer();
  if (viewer.role === "head_hr") redirect("/dashboard");
  const [now, balances] = await Promise.all([getNow(), getBalances(viewer.id)]);
  return <RequestForm now={now} balances={balances} firstName={viewer.name.split(" ")[0]} />;
}
