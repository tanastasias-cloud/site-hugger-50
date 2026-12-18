import { createFileRoute, notFound } from "@tanstack/react-router";
import { articlesIndexHead } from "@/seo-schema";
import { KnowledgePage } from "@/i18n/pages/Knowledge";

// /ru/stati — страница «Статьи» (база знаний) на русском. /uk/stati -> 404 (украинский адрес: /uk/statti).
export const Route = createFileRoute("/$lang/stati/")({
  beforeLoad: ({ params }) => {
    if (params.lang !== "ru") throw notFound();
  },
  head: () => articlesIndexHead("ru"),
  component: () => <KnowledgePage lang="ru" />,
});
