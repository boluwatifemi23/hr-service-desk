import { NotificationsView } from "@/components/notify/NotificationsView";
import { getNow } from "@/lib/automation";
import { getNotifications } from "@/lib/data";
import { getViewer } from "@/lib/viewer";

export const metadata = { title: "Notifications" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "all" } = await searchParams;
  const v = await getViewer();
  const [{ items, unread }, now] = await Promise.all([getNotifications(v.id, 200), getNow()]);
  return <NotificationsView notes={items} unread={unread} now={now} tab={tab} base="/notifications" />;
}
