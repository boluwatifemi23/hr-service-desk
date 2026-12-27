import { LeavePolicy, Signatory } from "@/components/admin/Controls";
import { Card, CardHead } from "@/components/ui";
import { getPolicy } from "@/lib/leave";
import { getSetting } from "@/lib/settings";

export const metadata = { title: "Settings · Leave and letters" };

export default async function Policies() {
  const [policy, sign] = await Promise.all([getPolicy(), getSetting("signatory")]);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="p-5 md:p-6">
        <CardHead title="Leave allowance" sub="Balances everywhere update straight away, and requests over the balance are stopped." />
        <div className="mt-4"><LeavePolicy policy={policy} /></div>
      </Card>
      <Card className="p-5 md:p-6">
        <CardHead title="Who signs letters" sub="Printed on every approved employment, bank and embassy letter." />
        <div className="mt-4"><Signatory name={sign.name} title={sign.title} /></div>
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-paper p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Preview</p>
          <p className="mt-3 font-display text-2xl italic text-pine-800">{sign.name.split(" ")[0]}</p>
          <p className="mt-1 font-semibold">{sign.name}</p>
          <p className="text-sm text-muted">{sign.title}, for Northwind Group</p>
        </div>
      </Card>
    </div>
  );
}
