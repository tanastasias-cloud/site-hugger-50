import { Link } from "@tanstack/react-router";
import { articleByPath } from "@/articles";

/** Блок «Статьи автора» в профиле коуча: заголовки статей (H1) ссылками. Без статей ничего не выводит. */
export function AuthorArticles({ title, paths }: { title: string; paths?: string[] }) {
  const items = (paths ?? []).flatMap((p) => articleByPath(p) ?? []);
  if (items.length === 0) return null;
  return (
    <div className="coach-articles">
      <div className="exp-title">{title}</div>
      {items.map((a) => (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Link key={a.path} to={a.path as any} hrefLang={a.lang}>
          {a.h1}
        </Link>
      ))}
    </div>
  );
}
