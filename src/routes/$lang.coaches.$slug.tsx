import { createFileRoute, notFound, redirect, useParams } from "@tanstack/react-router";
import { coachBreadcrumbs, pageHead } from "@/seo-schema";
import { mergeHead } from "@/lib/merge-head";
import { coaches, RENAMED_COACH_SLUGS, type Coach } from "@/data/coaches";
import { CONTENT } from "@/i18n";
import { langOf } from "@/i18n/route";
import { CoachProfilePage, CoachNotFound } from "@/i18n/pages/CoachProfile";

export const Route = createFileRoute("/$lang/coaches/$slug")({
  beforeLoad: ({ params }) => {
    const slug = RENAMED_COACH_SLUGS[params.slug];
    if (slug) throw redirect({ to: "/$lang/coaches/$slug", params: { lang: params.lang, slug }, statusCode: 301 });
  },
  head: ({ params }) => {
    const lang = langOf(params.lang);
    const c = coaches.find((x) => x.slug === params.slug);
    const ui = CONTENT[lang].coachProfileUi;
    const role = c ? CONTENT[lang].coachTexts[c.slug]?.role ?? c.role : "";
    const tx = c ? CONTENT[lang].coachTexts[c.slug] : undefined;
    const name = tx?.name ?? c?.name;
    const title = tx?.metaTitle ?? (c ? `${name} — ${ui.descCoachProfile} | GetGrow Academy Berlin` : `${ui.descCoachProfile} | GetGrow Academy`);
    const desc = c ? `${name} · ${role}` : ui.descCoachProfile;
    return mergeHead(
      {
        meta: [
          { title },
          { name: "description", content: desc },
          { property: "og:title", content: title },
          { property: "og:description", content: desc },
        ],
        scripts: c ? [coachBreadcrumbs(lang, c.slug, name ?? c.name)] : [],
      },
      c ? pageHead(`/coaches/${c.slug}`, lang) : {},
    );
  },
  loader: ({ params }) => {
    const coach = coaches.find((c) => c.slug === params.slug);
    if (!coach) throw notFound();
    return { coach };
  },
  notFoundComponent: () => {
    const { lang } = useParams({ strict: false }) as { lang?: string };
    return <CoachNotFound lang={langOf(lang ?? "ru")} />;
  },
  component: CoachRoute,
});

function CoachRoute() {
  const { coach } = Route.useLoaderData() as { coach: Coach };
  return <CoachProfilePage lang={langOf(Route.useParams().lang)} coach={coach} />;
}
