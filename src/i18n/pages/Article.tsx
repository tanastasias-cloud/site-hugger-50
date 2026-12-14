import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { LLink } from "@/components/site/LLink";
import { ARTICLES, AUTHOR_PROFILE, RELATED, articleByPath, articleUrl, type Article, type Block } from "@/articles";
import type { TLang } from "../lang";
import { coaches } from "@/data/coaches";
import { ARTICLE_LAYOUTS, type ArticleLayout } from "./articleLayouts";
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
      // Ссылка на другую статью открывается в новой вкладке (читатель не теряет место в текущей)
      if (KNOWN_ARTICLES.has(href)) return <a key={i} href={href} target="_blank" rel="noopener">{label}</a>;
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

/** «Коротко»: аннотация в начале статьи — подпись мелкими заглавными, под ней текст курсивом. Без подписи (нет **Label**) — только текст. */
function leadBlock(text: string, key: number, Tag: "blockquote" | "div") {
  const m = text.match(/^\*\*([^*]+)\*\*\s*([\s\S]*)$/);
  const label = m ? m[1].replace(/[.:]\s*$/, "").trim() : "";
  const body = m ? m[2] : text;
  return (
    <Tag className="article-lead" key={key}>
      {label && <div className="article-lead-label">{label}</div>}
      <p>{inline(body)}</p>
    </Tag>
  );
}

/** Раздел историй клиентов: вступление + каждая история (H3 и абзацы под ним) в своей карточке. */
function storiesBlock(blocks: Block[], key: number) {
  const intro: ReactNode[] = [];
  const stories: ReactNode[][] = [];
  blocks.forEach((b, i) => {
    if (b.t === "h3") stories.push([<h3 className="article-h3" key={i}>{inline(b.text)}</h3>]);
    else if (b.t === "p") (stories.length ? stories[stories.length - 1] : intro).push(<p key={i}>{inline(b.text)}</p>);
    else if (b.t === "ul") (stories.length ? stories[stories.length - 1] : intro).push(<ul key={i} className="article-bullets">{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>);
  });
  return (
    <div className="article-stories" key={key}>
      {intro}
      {stories.map((s, i) => (
        <div className="article-story" key={i}>{s}</div>
      ))}
    </div>
  );
}

/** Параметры программы: «**Название.** значение» -> строки «название / значение». */
function paramsBlock(items: string[], key: number) {
  return (
    <dl className="article-params" key={key}>
      {items.map((it, i) => {
        const m = it.match(/^\*\*([^*]+)\*\*\s*([\s\S]*)$/);
        return (
          <div className="article-param" key={i}>
            <dt>{m ? m[1].replace(/[.:]\s*$/, "") : ""}</dt>
            <dd>{inline(m ? m[2] : it)}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Стрелка в правом нижнем углу: появляется, когда оглавление прокручено, и возвращает к нему. Над финальным блоком и подвалом скрыта. */
function BackToToc({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => {
      const toc = document.getElementById("article-toc");
      const end = document.querySelector(".article-page .cta-strip");
      setVisible(!!toc && toc.getBoundingClientRect().bottom < 0 && (!end || end.getBoundingClientRect().top > window.innerHeight));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      className="article-totop"
      aria-label={label}
      title={label}
      onClick={() => document.getElementById("article-toc")?.scrollIntoView({ behavior: "smooth", block: "start" })}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function renderBlocks(blocks: Block[], card: ReactNode, related: ReactNode, cta: ReactNode, share: (key: string) => ReactNode, subtitle?: string, layout: ArticleLayout = {}): ReactNode[] {
  const out: ReactNode[] = [];
  const headings = blocks.flatMap((b) => (b.t === "h2" ? [b.text] : []));
  let h2Count = 0;
  let paramsNext = false;
  const toc = layout.tocLabel ? (
    <nav className="article-toc" id="article-toc" aria-label={layout.tocLabel} key="toc">
      <div className="article-toc-label">{layout.tocLabel}</div>
      <ol>
        {headings.map((h, i) => (
          <li key={i}>
            <a href={`#section-${i + 1}`}>{inline(h)}</a>
          </li>
        ))}
      </ol>
    </nav>
  ) : null;
  let cardPlaced = false;
  let leadDone = false; // первая выноска («Коротко») — аннотация, следующие («Совет») — обычная выноска
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    switch (b.t) {
      case "h1":
        break; // H1 steht im Hero
      case "h2": {
        h2Count += 1;
        out.push(<h2 key={i} id={`section-${h2Count}`}>{inline(b.text)}</h2>);
        paramsNext = !!layout.paramsHeading && b.text.startsWith(layout.paramsHeading);
        if (layout.storiesHeading && b.text.startsWith(layout.storiesHeading)) {
          let j = i + 1;
          while (j < blocks.length && blocks[j].t !== "h2" && blocks[j].t !== "hr") j++;
          out.push(storiesBlock(blocks.slice(i + 1, j), i + 1));
          i = j - 1;
        }
        break;
      }
      case "h3":
        out.push(<h3 className="article-h3" key={i}>{inline(b.text)}</h3>);
        break;
      case "quote":
        if (!leadDone) {
          leadDone = true;
          out.push(leadBlock(b.text, i, "blockquote"), toc);
        } else {
          out.push(<blockquote className="article-callout" key={i}>{inline(b.text)}</blockquote>);
        }
        break;
      case "cta":
        // Абзац с пометкой <!-- cta --> в markdown: карточка с кнопкой «Записаться на первую встречу»
        out.push(
          <div className="article-cta-card" key={i}>
            <p>{inline(b.text)}</p>
            {cta}
          </div>,
        );
        break;
      case "table": {
        // Tabelle ohne Kopfzeile (| | |): kein <thead>, Zeilentitel links, Werte rechts (Klasse article-table--plain)
        const plain = b.head.every((c) => c === "");
        // Tabelle bleibt auch mobil eine Tabelle (CSS: Zeilenname über die ganze Breite, darunter zwei Spalten).
        // role-Attribute: Tabellen-Semantik bleibt trotz display:grid erhalten
        out.push(
          <div className="article-table-wrap" key={i}>
            <table className={plain ? "article-table article-table--plain" : "article-table"} role="table">
              {b.caption && <caption>{inline(b.caption)}</caption>}
              {!plain && (
                <thead role="rowgroup">
                  <tr role="row">
                    {b.head.map((c, j) =>
                      c === "" ? (
                        <td key={j} role="presentation" />
                      ) : (
                        <th scope="col" role="columnheader" key={j}>{inline(c)}</th>
                      ),
                    )}
                  </tr>
                </thead>
              )}
              <tbody role="rowgroup">
                {b.rows.map((r, ri) => (
                  <tr role="row" key={ri}>
                    {r.map((c, ci) =>
                      ci === 0 ? (
                        <th scope="row" role="rowheader" key={ci}>{inline(c)}</th>
                      ) : (
                        <td role="cell" key={ci}>{inline(c)}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        break;
      }
      case "hr":
        // «Читайте также», «Поделиться» и карточка автора стоят перед линией и строкой источников
        if (!cardPlaced) {
          out.push(related, share("share-bottom"), card);
          cardPlaced = true;
        }
        out.push(<hr key={i} />);
        break;
      case "ul":
      case "ol": {
        if (paramsNext) {
          out.push(paramsBlock(b.items, i));
          paramsNext = false;
          break;
        }
        const List = b.t;
        const keys = layout.keyLists && b.items.every((it) => it.startsWith("**")) ? " article-keys" : "";
        out.push(
          <List key={i} className={(b.t === "ul" ? "article-bullets" : "article-steps") + keys}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </List>,
        );
        break;
      }
      case "qa": {
        // zusammenhängende Frage-Antwort-Blöcke bilden die FAQ-Liste
        const group: Extract<Block, { t: "qa" }>[] = [b];
        while (blocks[i + 1]?.t === "qa") group.push(blocks[++i] as Extract<Block, { t: "qa" }>);
        out.push(
          <div className={layout.faqCollapsed ? "article-faq article-faq--fold" : "article-faq"} key={i}>
            {group.map((g, j) =>
              layout.faqCollapsed ? (
                // <details>: открывается без JavaScript, ответ остаётся в HTML страницы
                <details className="article-qa article-qa--fold" key={j}>
                  <summary>
                    <h3>{inline(g.q)}</h3>
                  </summary>
                  <p>{inline(g.a)}</p>
                </details>
              ) : (
                <div className="article-qa" key={j}>
                  <h3>{inline(g.q)}</h3>
                  <p>{inline(g.a)}</p>
                </div>
              ),
            )}
          </div>,
        );
        break;
      }
      case "p": {
        // Строка «*Обновлено/Автор…*» уже стоит в шапке статьи; остальные курсивные абзацы (оговорки) остаются в тексте
        const isMeta = /^\*(Обновлено|Оновлено|Автор|Авторка)[:\s][^*]*\*$/.test(b.text);
        if (isMeta) break;
        if (subtitle && b.text === `**${subtitle}**`) break; // подзаголовок выводится в шапке из frontmatter
        const after = blocks[i - 1]?.t === "hr";
        // Quellenzeile nach der Linie: «Источники: [a](…), [b](…)» -> Liste, jede Quelle in einer Zeile
        const links = [...b.text.matchAll(/\[[^\]]+\]\([^)]+\)/g)].map((m) => m[0]);
        const onlyLinks = b.text.replace(/\[[^\]]+\]\([^)]+\)/g, "").replace(/^[^:]*:/, "").replace(/[,\s]+/g, "") === "";
        if (after && links.length > 0 && onlyLinks) {
          out.push(
            <div className="article-sources" key={i}>
              <h2 className="article-sources-title">{b.text.split("[")[0].trim().replace(/:\s*$/, "")}</h2>
              <ol>
                {links.map((l, j) => (
                  <li key={j}>{inline(l)}</li>
                ))}
              </ol>
            </div>,
          );
          break;
        }
        const isGo = /^\[[^\]]+\]\([^)]+\)$/.test(b.text); // Absatz nur aus einem Link -> Button
        // «Коротко:», «Совет:» — fette Beschriftung mit Doppelpunkt UND Text dahinter (reine Fettzeile vor einer Liste ist keine Box)
        const isCallout = !isGo && /^\*\*[^*]+:\*\*\s*\S/.test(b.text);
        if (isCallout && !leadDone) {
          leadDone = true;
          out.push(leadBlock(b.text, i, "div"));
          break;
        }
        const cls = isGo ? "article-go" : isCallout ? "article-callout" : undefined;
        out.push(<p key={i} className={cls}>{inline(b.text)}</p>);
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
    crumb: Record<string, string>; published: string; share: string; copy: string; copied: string; related: string; ctaButton: string;
  }
> = {
  ru: {
    badge: (n) => `Статья · ${n} ${plural(n, "минута", "минуты", "минут")} чтения`,
    articles: "Статьи",
    updated: "Обновлено",
    published: "Опубликовано",
    // Для автора без записи здесь роль берётся из frontmatter
    cardRole: { "Юлия Заенчик": "Основательница GetGrow Academy, психолог, джоб-коуч" },
    profile: "Профиль коуча →",
    share: "Поделиться",
    copy: "Скопировать ссылку",
    copied: "Ссылка скопирована",
    related: "Читайте также",
    ctaButton: "Записаться на первую встречу",
    crumb: {
      "/ru/stati/kak-poluchit-vaucher-avgs": "Как получить ваучер AVGS",
      "/ru/stati/avgs-ili-bildungsgutschein": "AVGS или Bildungsgutschein",
      "/ru/stati/kouching-16k": "Коучинг по §16k",
      "/ru/stati/16k-zdorovie": "Помощь при болезни",
    },
  },
  uk: {
    badge: (n) => `Стаття · ${n} ${plural(n, "хвилина", "хвилини", "хвилин")} читання`,
    articles: "Статті",
    updated: "Оновлено",
    published: "Опубліковано",
    cardRole: { "Юлія Заєнчик": "Засновниця GetGrow Academy, психологиня, джоб-коуч" },
    profile: "Профіль коуча →",
    share: "Поділитися",
    copy: "Скопіювати посилання",
    copied: "Посилання скопійовано",
    related: "Читайте також",
    ctaButton: "Записатися на першу зустріч",
    crumb: {
      "/uk/statti/yak-otrymaty-vaucher-avgs": "Як отримати ваучер AVGS",
      "/uk/statti/avgs-chy-bildungsgutschein": "AVGS чи Bildungsgutschein",
      "/uk/statti/kouching-16k": "Коучинг за §16k",
      "/uk/statti/16k-zdorovya": "Допомога при хворобі",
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
  const layout = ARTICLE_LAYOUTS[article.path] ?? {};
  const photo = layout.authorPhoto ? coaches.find((c) => profile?.endsWith(`/${c.slug}`))?.photo : undefined;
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
  const ctaButton = (
    <LLink lang={lang} to="/kontakt" className="gg-cta article-cta-btn">
      {x.ctaButton}
    </LLink>
  );
  const relatedArticles = (RELATED[article.path] ?? []).flatMap((p) => articleByPath(p) ?? []);
  const related =
    relatedArticles.length > 0 ? (
      <div className="article-related" key="related">
        <div className="article-share-label">{x.related}</div>
        {relatedArticles.map((r) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={r.path} to={r.path as any} target="_blank" rel="noopener">{r.h1}</Link>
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
          {article.subtitle && <p className="article-subtitle">{article.subtitle}</p>}
          <div className={photo ? "article-author-head" : undefined}>
            {photo && profile && (
              <LLink lang={lang} to={profile} className="article-author-photo" aria-label={article.authorName}>
                <img src={photo} alt={article.authorName} width={64} height={64} />
              </LLink>
            )}
            <p className="article-byline">
              {photo && profile ? (
                <LLink lang={lang} to={profile} className="article-byline-name article-byline-link">
                  {article.authorName}
                </LLink>
              ) : (
                <span className="article-byline-name">{article.authorName}</span>
              )}
              {" · "}
              {article.authorRole}
              {" · "}
              {article.editor && (
                <>
                  {article.editor}
                  {" · "}
                </>
              )}
              {article.editor && article.published === article.modified ? x.published : x.updated} {formatDate(article.modified, lang)}
            </p>
          </div>
        </section>

        <section className="section white">
          <article className="article-body">{renderBlocks(article.blocks, card, related, ctaButton, (key) => (
              <ShareRow key={key} lang={lang} url={articleUrl(article)} title={article.h1} />
            ), article.subtitle, layout)}</article>
        </section>

        {layout.backToTocLabel && <BackToToc label={layout.backToTocLabel} />}

        <section className="cta-strip">
          {layout.cta ? (
            <div className="cta-strip-copy">
              <h2>{layout.cta.title}</h2>
              <p>{layout.cta.text}</p>
            </div>
          ) : (
            <div>
              <div className="cta-strip-tag">{cta.tag}</div>
              <h2>{cta.h2}</h2>
            </div>
          )}
          <div className="cta-btns">
            <LLink lang={lang} to="/kontakt" className="btn-mint">
              {layout.cta?.button ?? cta.primary}
            </LLink>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
