import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { LLink } from "@/components/site/LLink";
import { ARTICLES, RELATED, articleByPath, articleUrl, type Article, type Block } from "@/articles";
import type { TLang } from "../lang";
import { CONTENT } from "../index";
import { UI } from "../ui";

const INLINE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;

const KNOWN_ARTICLES = new Set(ARTICLES.map((a) => a.path));
/** Ссылка на ещё не опубликованную статью (/ru/stati/..., /uk/statti/...) — показываем как обычный текст, чтобы не вести на 404. */
const isMissingArticle = (href: string) => /^\/(ru|uk)\/(stati|statti)\//.test(href) && !KNOWN_ARTICLES.has(href);

/** **fett**, *kursiv*, [text](url) -> React. Interne Links (/...) per Router, externe in neuem Tab. */
function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**")) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
    if (part.startsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (m) {
      const [, label, href] = m;
      if (isMissingArticle(href)) return <Fragment key={i}>{label}</Fragment>;
      return href.startsWith("/") ? (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Link key={i} to={href as any}>{label}</Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const plainHead = (t: string | undefined) => (t ?? "").replace(/\*+/g, "");

function renderBlocks(blocks: Block[], card: ReactNode, related: ReactNode, share: (key: string) => ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  let cardPlaced = false;
  let shareTopPlaced = false;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    switch (b.t) {
      case "h1":
        break; // H1 steht im Hero
      case "h2":
        out.push(<h2 key={i}>{inline(b.text)}</h2>);
        break;
      case "h3":
        out.push(<h3 className="article-h3" key={i}>{inline(b.text)}</h3>);
        break;
      case "quote":
        out.push(<blockquote className="article-callout" key={i}>{inline(b.text)}</blockquote>);
        if (!shareTopPlaced) {
          out.push(share("share-top"));
          shareTopPlaced = true;
        }
        break;
      case "table":
        // Desktop: Tabelle; Mobil: jede Zeile als Karte (Spaltenname per data-label)
        out.push(
          <div className="article-table-wrap" key={i}>
            <table className="article-table">
              <thead>
                <tr>
                  {b.head.map((c, j) => (
                    <th scope="col" key={j}>{inline(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) =>
                      ci === 0 ? (
                        <th scope="row" key={ci}>{inline(c)}</th>
                      ) : (
                        <td data-label={plainHead(b.head[ci])} key={ci}>{inline(c)}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        break;
      case "hr":
        // Karte der Autorin steht vor dem Quellenhinweis
        if (!cardPlaced) {
          out.push(related, share("share-bottom"), card);
          cardPlaced = true;
        }
        out.push(<hr key={i} />);
        break;
      case "ul":
        out.push(<ul key={i} className="article-bullets">{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>);
        break;
      case "ol":
        out.push(<ol key={i} className="article-steps">{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ol>);
        break;
      case "qa": {
        // zusammenhängende Frage-Antwort-Blöcke bilden die FAQ-Liste
        const group: Extract<Block, { t: "qa" }>[] = [b];
        while (blocks[i + 1]?.t === "qa") group.push(blocks[++i] as Extract<Block, { t: "qa" }>);
        out.push(
          <div className="article-faq" key={i}>
            {group.map((g, j) => (
              <div className="article-qa" key={j}>
                <h3>{inline(g.q)}</h3>
                <p>{inline(g.a)}</p>
              </div>
            ))}
          </div>,
        );
        break;
      }
      case "p": {
        const isMeta = /^\*[^*]+\*$/.test(b.text); // Zeile «Обновлено … Автор …» — steht jetzt im Kopf der Seite
        if (isMeta) break;
        const isGo = /^\[[^\]]+\]\([^)]+\)$/.test(b.text); // Absatz nur aus einem Link -> Button
        // «Коротко:», «Совет:» — fette Beschriftung mit Doppelpunkt UND Text dahinter (reine Fettzeile vor einer Liste ist keine Box)
        const isCallout = !isGo && /^\*\*[^*]+:\*\*\s*\S/.test(b.text);
        const after = blocks[i - 1]?.t === "hr";
        const cls = isGo ? "article-go" : isCallout ? "article-callout" : after ? "article-source" : undefined;
        out.push(<p key={i} className={cls}>{inline(b.text)}</p>);
        // «Поделиться» — сразу под блоком «Коротко» (первая выноска)
        if (isCallout && !shareTopPlaced) {
          out.push(share("share-top"));
          shareTopPlaced = true;
        }
        break;
      }
    }
  }
  if (!cardPlaced) out.push(related, share("share-bottom"), card);
  return out;
}

/** Русский и украинский: 1 / 2–4 / 5+ */
const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};

const T: Record<
  TLang,
  {
    badge: (min: number) => string; articles: string; updated: string; cardRole: Record<string, string>; profile: string;
    crumb: Record<string, string>; share: string; copy: string; copied: string; related: string;
  }
> = {
  ru: {
    badge: (n) => `Статья · ${n} ${plural(n, "минута", "минуты", "минут")} чтения`,
    articles: "Статьи",
    updated: "Обновлено",
    // Для автора без записи здесь роль берётся из frontmatter
    cardRole: { "Юлия Заенчик": "Основательница GetGrow Academy, психолог, джоб-коуч" },
    profile: "Профиль коуча →",
    share: "Поделиться",
    copy: "Скопировать ссылку",
    copied: "Ссылка скопирована",
    related: "Читайте также",
    crumb: {
      "/ru/stati/kak-poluchit-vaucher-avgs": "Как получить ваучер AVGS",
      "/ru/stati/avgs-ili-bildungsgutschein": "AVGS или Bildungsgutschein",
    },
  },
  uk: {
    badge: (n) => `Стаття · ${n} ${plural(n, "хвилина", "хвилини", "хвилин")} читання`,
    articles: "Статті",
    updated: "Оновлено",
    cardRole: { "Юлія Заєнчик": "Засновниця GetGrow Academy, психологиня, джоб-коуч" },
    profile: "Профіль коуча →",
    share: "Поділитися",
    copy: "Скопіювати посилання",
    copied: "Посилання скопійовано",
    related: "Читайте також",
    crumb: {
      "/uk/statti/yak-otrymaty-vaucher-avgs": "Як отримати ваучер AVGS",
      "/uk/statti/avgs-chy-bildungsgutschein": "AVGS чи Bildungsgutschein",
    },
  },
};

/** Кнопки «Поделиться»: WhatsApp, Telegram (обычные ссылки, без скриптов и трекеров) и «Скопировать ссылку». */
function ShareRow({ lang, url, title }: { lang: TLang; url: string; title: string }) {
  const x = T[lang];
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const wa = `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
  const tg = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback für ältere Browser / ohne HTTPS
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* nichts */
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="article-share">
      <span className="article-share-label">{x.share}</span>
      <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a href={tg} target="_blank" rel="noopener noreferrer">Telegram</a>
      <button type="button" onClick={copy}>{x.copy}</button>
      <span className="article-share-note" role="status" aria-live="polite">{copied ? x.copied : ""}</span>
    </div>
  );
}

/** Профиль коуча на сайте по имени автора (как в frontmatter). Нет записи — карточка без ссылки. */
const AUTHOR_PROFILE: Record<string, string> = {
  "Юлия Заенчик": "/coaches/yuliia-zaienchyk",
  "Юлія Заєнчик": "/coaches/yuliia-zaienchyk",
  "Анастасия Лунина": "/coaches/anastasia-lunina",
  "Анастасія Луніна": "/coaches/anastasia-lunina",
};
const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** 2026-11-23 -> «23 ноября 2026» / «23 листопада 2026» (без «г.» / «р.») */
function formatDate(iso: string, lang: TLang): string {
  const parts = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatToParts(
    new Date(`${iso}T00:00:00Z`),
  );
  const pick = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${pick("day")} ${pick("month")} ${pick("year")}`;
}

/** H1 -> [обычная часть, акцент зелёным курсивом]: по тире («… в Берлине – пошаговая инструкция») или по двоеточию («AVGS или Bildungsgutschein: в чём разница»). Как splitH1 в scripts/generate-og.mjs */
function splitH1(h1: string): [string, string] {
  const i = Math.max(h1.lastIndexOf(" – "), h1.lastIndexOf(" — "));
  if (i >= 0) return [h1.slice(0, i + 1), h1.slice(i + 1)];
  const c = h1.indexOf(": ");
  return c >= 0 ? [h1.slice(0, c + 2), h1.slice(c + 2)] : [h1, ""];
}

export function ArticlePage({ article }: { article: Article }) {
  const lang = article.lang;
  const t = UI[lang].nav;
  const x = T[lang];
  const cta = CONTENT[lang].avgs.cta;
  const [h1a, h1b] = splitH1(article.h1);
  const profile = AUTHOR_PROFILE[article.authorName];
  const card = (
    <aside className="article-author" key="author-card">
      <div className="article-author-name">{article.authorName}</div>
      <div className="article-author-role">{x.cardRole[article.authorName] ?? capitalize(article.authorRole)}</div>
      {profile && (
        <LLink lang={lang} to={profile} className="article-author-link">
          {x.profile}
        </LLink>
      )}
    </aside>
  );
  const relatedArticles = (RELATED[article.path] ?? []).flatMap((p) => articleByPath(p) ?? []);
  const related =
    relatedArticles.length > 0 ? (
      <div className="article-related" key="related">
        <div className="article-share-label">{x.related}</div>
        {relatedArticles.map((r) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={r.path} to={r.path as any}>{r.h1}</Link>
        ))}
      </div>
    ) : null;
  return (
    <SiteShell active="avgs" lang={lang}>
      <div className="article-page">
        <section className="page-hero simple">
          <div className="breadcrumb">
            <LLink lang={lang} to="/">{t.home}</LLink>
            {" · "}
            {x.articles}
            {" · "}
            {x.crumb[article.path] ?? article.h1}
          </div>
          <div className="article-kicker-row">
            <span className="hero-kicker">{x.badge(article.readMinutes)}</span>
          </div>
          <h1>
            {h1a}
            {h1b && <em>{h1b}</em>}
          </h1>
          <p className="article-byline">
            <span className="article-byline-name">{article.authorName}</span>
            {" · "}
            {article.authorRole}
            {" · "}
            {x.updated} {formatDate(article.modified, lang)}
          </p>
        </section>

        <section className="section white">
          <article className="article-body">{renderBlocks(article.blocks, card, related, (key) => (
              <ShareRow key={key} lang={lang} url={articleUrl(article)} title={article.h1} />
            ))}</article>
        </section>

        <section className="cta-strip">
          <div>
            <div className="cta-strip-tag">{cta.tag}</div>
            <h2>{cta.h2}</h2>
          </div>
          <div className="cta-btns">
            <LLink lang={lang} to="/kontakt" className="btn-mint">
              {cta.primary}
            </LLink>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
