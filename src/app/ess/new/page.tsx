import { RequestForm } from "@/components/RequestForm";
import { getNow } from "@/lib/automation";
import { getBalances } from "@/lib/leave";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "New request" };

export default async function NewRequest({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const viewer = await getViewer();
  const [now, balances] = await Promise.all([getNow(), getBalances(viewer.id)]);
  return <RequestForm key={type ?? "pick"} now={now} balances={balances} firstName={viewer.name.split(" ")[0]} preset={type} />;
}
