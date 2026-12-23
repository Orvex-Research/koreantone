import { requireAdmin } from "@/lib/auth";
import { getSettingFresh } from "@/lib/settings";
import { builtIn } from "@/lib/words";
import type { Field } from "@/lib/fields";
import { Card, Head } from "@/components/admin/kit";
import { SettingsForm } from "@/components/admin/client";
import { Words } from "@/components/admin/Control";
const langs: Field[] = [
  { key: "en", label: "English", kind: "bool" }, { key: "bn", label: "বাংলা (Bangla)", kind: "bool" }, { key: "ko", label: "한국어 (Korean)", kind: "bool" }, { key: "autoLang", label: "Choose by country", help: "Bangladesh sees Bangla, Korea sees Korean, others English", kind: "bool" },
  { key: "lang", label: "Main language", help: "Used when the country is unknown", kind: "select", required: true, options: [{ value: "en", label: "English" }, { value: "bn", label: "Bangla" }, { value: "ko", label: "Korean" }] },
];
const look: Field[] = [
  { key: "theme", label: "Opens in", kind: "select", required: true, options: [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "Same as the visitor's device" }] }, { key: "themeToggle", label: "Dark mode button", help: "Lets shoppers switch", kind: "bool" },
  { key: "view360", label: "360° view on products", help: "Off hides the 3D button on every product page. One product: Products, 3D model, Shape, No 3D", kind: "bool" },
  { key: "loader", label: "Opening screen", help: "A drop of water falls and the page turns clear. The photograph shows on the first page of a visit", kind: "select", required: true, options: [{ value: "logo", label: "Water, with your name" }, { value: "photo", label: "A photograph" }, { value: "off", label: "Water only" }] }, { key: "loaderImage", label: "Opening photograph", kind: "image" },
];
export default async function Page() {
  await requireAdmin("settings.manage"); const [d, w] = await Promise.all([getSettingFresh("display"), getSettingFresh("i18n")]);
  return <><Head title="Language & dark mode" about="What visitors see first, and every translated word." /><div className="space-y-5"><div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2"><Card title="Languages"><SettingsForm group="display" fields={langs} value={d} /></Card><Card title="Look"><SettingsForm group="display" fields={look} value={d} /></Card></div><Card title="Translations"><Words base={builtIn()} mine={w.words} /></Card></div></>;
}
