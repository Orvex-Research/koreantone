import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CONTENT_GROUPS, LABEL_GROUPS } from "@/lib/content";
import { getSettingFresh } from "@/lib/settings";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
export default async function Page() {
  await requireAdmin("content.manage");
  const [c, l] = await Promise.all([getSettingFresh("content"), getSettingFresh("labels")]);
  const list = [...CONTENT_GROUPS.map((g) => ({ ...g, group: "content", value: c })), ...LABEL_GROUPS.map((g) => ({ ...g, group: "labels", value: l }))];
  return (
    <>
      <Head title="Pages & menus" about="Every menu, heading and button text outside the homepage. Bangla works everywhere."><Link href="/" target="_blank" className="btn btn-soft min-h-11">View store</Link></Head>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">{list.map((g) => <Card key={g.group + g.title} title={g.title}>{g.about && <p className="-mt-2 mb-5 text-sm text-smoke">{g.about}</p>}<SettingsForm group={g.group} fields={g.fields} value={g.value} /></Card>)}</div>
    </>
  );
}
