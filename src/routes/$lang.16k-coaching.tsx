import { createFileRoute } from "@tanstack/react-router";
import { i18nHead } from "@/i18n/head";
import { CONTENT } from "@/i18n";
import { langOf } from "@/i18n/route";
import { k16Head } from "@/seo-schema";
import { K16Page } from "@/i18n/pages/K16";

export const Route = createFileRoute("/$lang/16k-coaching")({
  head: ({ params }) => {
    const lang = langOf(params.lang);
    const k16 = CONTENT[lang].k16;
    return i18nHead(lang, "/16k-coaching", k16.meta, k16Head(lang, k16.faq.items.map((f) => [f.q, f.a])));
  },
  component: () => <K16Page lang={langOf(Route.useParams().lang)} />,
});
