import { NotificationsView } from "@/components/notify/NotificationsView";
import { getNow } from "@/lib/automation";
import { getNotifications, getOutbox } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Notifications" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "all" } = await searchParams;
  const v = await getViewer();
  const [{ items, unread }, now, messages] = await Promise.all([getNotifications(v.id, 200), getNow(), getOutbox({ toId: v.id })]);
  return <NotificationsView notes={items} unread={unread} now={now} tab={tab} base="/ess/notifications" messages={messages} />;
}
