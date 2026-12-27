import { AdminTabs } from "@/components/admin/AdminTabs";
import { PageTitle } from "@/components/ui";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow="Change how HR runs without a developer. Every change is in the audit log." title="Settings" />
      <AdminTabs />
      {children}
    </div>
  );
}
