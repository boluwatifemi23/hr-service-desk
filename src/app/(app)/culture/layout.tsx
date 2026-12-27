import { CultureTabs } from "@/components/culture/CultureTabs";
import { PageTitle } from "@/components/ui";

export default function CultureLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6">
      <PageTitle eyebrow="Celebrate people, keep everyone informed, hear how they feel" title="People & Culture" />
      <CultureTabs />
      {children}
    </div>
  );
}
