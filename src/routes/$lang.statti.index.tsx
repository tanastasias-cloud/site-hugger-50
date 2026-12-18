import { createFileRoute, notFound } from "@tanstack/react-router";
import { articlesIndexHead } from "@/seo-schema";
import { KnowledgePage } from "@/i18n/pages/Knowledge";

// /uk/statti — страница «Статті» (база знань) на украинском. /ru/statti -> 404 (русский адрес: /ru/stati).
export const Route = createFileRoute("/$lang/statti/")({
  beforeLoad: ({ params }) => {
    if (params.lang !== "uk") throw notFound();
  },
  head: () => articlesIndexHead("uk"),
  component: () => <KnowledgePage lang="uk" />,
});
