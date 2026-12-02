import { createFileRoute, notFound } from "@tanstack/react-router";
import { articleByPath } from "@/articles";
import { articleHead } from "@/seo-schema";
import { ArticlePage } from "@/i18n/pages/Article";

// /uk/statti/<slug> — Ukrainische Artikel. Text: src/content/articles/uk-<slug>.md. Unbekannter Slug oder /ru/statti/... -> 404.
const find = (lang: string, slug: string) => articleByPath(`/${lang}/statti/${slug}`);

export const Route = createFileRoute("/$lang/statti/$slug")({
  beforeLoad: ({ params }) => {
    if (params.lang !== "uk" || !find(params.lang, params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const a = find(params.lang, params.slug);
    return a ? articleHead(a) : {};
  },
  component: () => {
    const { lang, slug } = Route.useParams();
    return <ArticlePage article={find(lang, slug)!} />;
  },
});
