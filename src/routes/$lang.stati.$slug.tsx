import { createFileRoute, notFound } from "@tanstack/react-router";
import { articleByPath } from "@/articles";
import { articleHead } from "@/seo-schema";
import { ArticlePage } from "@/i18n/pages/Article";

// /ru/stati/<slug> — Russische Artikel. Text: src/content/articles/ru-<slug>.md. Unbekannter Slug oder /uk/stati/... -> 404.
const find = (lang: string, slug: string) => articleByPath(`/${lang}/stati/${slug}`);

export const Route = createFileRoute("/$lang/stati/$slug")({
  beforeLoad: ({ params }) => {
    if (params.lang !== "ru" || !find(params.lang, params.slug)) throw notFound();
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
