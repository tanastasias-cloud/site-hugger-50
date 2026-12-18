import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { LLink } from "@/components/site/LLink";
import { publishedArticles, type Article, type ArticleDirection } from "@/articles";
import { ARTICLES_INDEX, type TLang } from "../lang";
import { KNOWLEDGE } from "../knowledge";
import { formatDate, formatDateShort } from "../format-date";

// Страница «Статьи» (база знаний): /ru/stati и /uk/statti. Карточки собираются из опубликованных статей,
// все ссылки (в том числе скрытые под «Показать все статьи») есть в HTML с сервера, поиск — фильтр на странице.

/** Сколько карточек направления показывать сразу; остальные лежат в <details> */
const VISIBLE = 6;

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е");

const ICONS: Record<ArticleDirection, ReactNode> = {
  rabota: (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </svg>
  ),
  social: (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  ),
};

const WHY_ICONS: ReactNode[] = [
  <svg key="a" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="9" cy="8" r="3.2" />
    <circle cx="17" cy="9" r="2.6" />
    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 1.8 6 5.5" />
  </svg>,
  <svg key="b" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" />
    <path d="M9 12l2.2 2.2L15.5 10" />
  </svg>,
  <svg key="c" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1V19c-2.5-1-6-1-9 1-3-2-6.5-2-9-1z" />
    <path d="M12 6.5V20" />
  </svg>,
];

function Card({ a, lang }: { a: Article; lang: TLang }) {
  const K = KNOWLEDGE[lang];
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={a.path as any} className="kb-card">
      <h3>{a.cardQuestion}</h3>
      <p>{a.cardAnswer}</p>
      <span className="kb-card-foot">
        <span className="kb-card-meta">
          <time dateTime={a.modified}>
            <span className="kb-d-long">
              {K.updated} {formatDate(a.modified, lang)}
            </span>
            <span className="kb-d-short">{formatDateShort(a.modified)}</span>
          </time>{" "}
          · {a.readMinutes} {K.min}
        </span>
        <span className="kb-card-read">
          {K.read} <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}

export function KnowledgePage({ lang }: { lang: TLang }) {
  const K = KNOWLEDGE[lang];
  const all = useMemo(() => publishedArticles(lang), [lang]);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const finalRef = useRef<HTMLElement>(null);
  const [barHidden, setBarHidden] = useState(false);

  // Кнопка записи внизу экрана на телефоне прячется, когда на экране финальный тёмный блок с такой же кнопкой
  useEffect(() => {
    const el = finalRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setBarHidden(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const query = q.trim();
  const matches = useMemo(() => {
    if (!query) return all;
    const needle = norm(query);
    return all.filter((a) => norm(`${a.cardQuestion} ${a.cardAnswer} ${a.title} ${a.h1}`).includes(needle));
  }, [all, query]);

  const searching = query !== "";
  const nothing = searching && matches.length === 0;
  const directions = (["rabota", "social"] as ArticleDirection[])
    .map((d) => ({ key: d, items: matches.filter((a) => a.direction === d), total: all.filter((a) => a.direction === d).length }))
    .filter((d) => d.items.length > 0);
  const chips = K.chips.filter((c) => all.some((a) => a.path === c.path));
  // «Возможно, вам поможет»: две самые новые статьи
  const newest = [...all].sort((x, y) => (x.published < y.published ? 1 : x.published > y.published ? -1 : 0)).slice(0, 2);

  const clear = () => {
    setQ("");
    inputRef.current?.focus();
  };

  return (
    <SiteShell active="articles" lang={lang}>
      <div className="kb-page">
        <section className="kb-hero">
          <div className="kb-wrap">
            <div className="kb-crumbs">
              <LLink lang={lang} to="/">
                {K.crumbHome}
              </LLink>
              {" · "}
              <span aria-current="page">{K.crumbHere}</span>
            </div>
            <div className="kb-eyebrow">{K.eyebrow}</div>
            <h1>{K.h1}</h1>
            <p className="kb-sub">{K.subtitle}</p>
            <form role="search" className="kb-search" onSubmit={(e) => e.preventDefault()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3D6B55" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <label htmlFor="kb-q" className="kb-sr">
                {K.searchLabel}
              </label>
              <div className="kb-input">
                <input
                  id="kb-q"
                  ref={inputRef}
                  type="text"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                {/* подсказка вместо placeholder: на телефоне короче, чтобы не обрезалась */}
                {q === "" && (
                  <span className="kb-ph" aria-hidden="true">
                    <span className="kb-ph-long">{K.placeholder}</span>
                    <span className="kb-ph-short">{K.placeholderShort}</span>
                  </span>
                )}
              </div>
              {q !== "" && (
                <button type="button" className="kb-clear" aria-label={K.clear} onClick={clear}>
                  <span aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1A2E26" strokeWidth="2" strokeLinecap="round" focusable="false">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </span>
                </button>
              )}
              <button type="submit" className="kb-find" onClick={() => inputRef.current?.blur()}>
                {K.searchButton}
              </button>
            </form>
            {chips.length > 0 && (
              <div className="kb-chips">
                <span className="kb-chips-label">{K.popular}</span>
                <ul>
                  {chips.map((c) => (
                    <li key={c.path}>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      <Link to={c.path as any}>{c.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="kb-sources">{K.sources}</p>
          </div>
        </section>

        <div className="kb-main kb-wrap">
          <p className="kb-status" role="status">
            {searching ? K.found(matches.length) : ""}
          </p>

          {nothing ? (
            <section className="kb-empty" aria-labelledby="kb-empty-h">
              <h2 id="kb-empty-h">{K.empty.title(query.length > 60 ? `${query.slice(0, 60)}…` : query)}</h2>
              <p className="kb-empty-text">{K.empty.text}</p>
              <LLink lang={lang} to="/kontakt" className="kb-btn-dark">
                {K.empty.button}
              </LLink>
              <h3>{K.empty.maybe}</h3>
              <div className="kb-empty-list">
                {newest.map((a) => (
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  <Link key={a.path} to={a.path as any} className="kb-mini">
                    <span className="kb-mini-q">{a.cardQuestion}</span>
                    <span className="kb-mini-go">
                      {K.read} <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                ))}
              </div>
              <a
                href={ARTICLES_INDEX[lang]}
                className="kb-all"
                onClick={(e) => {
                  e.preventDefault();
                  clear();
                }}
              >
                {K.empty.all}
              </a>
            </section>
          ) : (
            <div className="kb-dirs">
              {directions.map((d) => {
                const dir = K.directions[d.key];
                const first = searching ? d.items : d.items.slice(0, VISIBLE);
                const rest = searching ? [] : d.items.slice(VISIBLE);
                return (
                  <section key={d.key} className="kb-dir" aria-labelledby={`kb-h-${d.key}`}>
                    <div className="kb-dir-head">
                      <span className="kb-dir-icon" aria-hidden="true">
                        {ICONS[d.key]}
                      </span>
                      <h2 id={`kb-h-${d.key}`}>{dir.title}</h2>
                    </div>
                    <p className="kb-dir-desc">{dir.desc}</p>
                    <LLink lang={lang} to={dir.moreTo} className="kb-dir-more">
                      {dir.more} <span aria-hidden="true">→</span>
                    </LLink>
                    <div className="kb-grid">
                      {first.map((a) => (
                        <Card key={a.path} a={a} lang={lang} />
                      ))}
                    </div>
                    {rest.length > 0 && (
                      <details className="kb-more">
                        <summary>{K.showAll(d.total)}</summary>
                        <div className="kb-grid">
                          {rest.map((a) => (
                            <Card key={a.path} a={a} lang={lang} />
                          ))}
                        </div>
                      </details>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          <section className="kb-why" aria-labelledby="kb-why-h">
            <h2 id="kb-why-h">{K.why.h2}</h2>
            <p>{K.why.p1}</p>
            <p>{K.why.p2}</p>
            <figure>
              <blockquote>{K.why.quote}</blockquote>
              <figcaption>{K.why.by}</figcaption>
            </figure>
            <ul className="kb-why-points">
              {K.why.points.map((p, i) => (
                <li key={p}>
                  {WHY_ICONS[i]}
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="kb-final" ref={finalRef} aria-labelledby="kb-final-h">
            <h2 id="kb-final-h">{K.final.h2}</h2>
            <p>{K.final.text}</p>
            <LLink lang={lang} to="/kontakt" className="kb-btn-mint">
              {K.final.button}
            </LLink>
            <p className="kb-final-note">{K.final.note}</p>
          </section>
        </div>

        <div className={`kb-bar${barHidden ? " is-hidden" : ""}`}>
          <LLink lang={lang} to="/kontakt" className="kb-btn-dark">
            {K.bar}
          </LLink>
        </div>
      </div>
    </SiteShell>
  );
}
