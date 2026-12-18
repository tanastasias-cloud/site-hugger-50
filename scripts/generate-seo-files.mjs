// Создаёт при каждой сборке (prebuild): public/sitemap.xml и public/llms.txt. Вручную эти файлы не правим, в git их нет.
//
// sitemap.xml: все страницы сайта в трёх языках с hreflang и <lastmod>:
//   - статьи: lastmod = dateModified (или updated) из frontmatter .md; пара RU ↔ UK, x-default = русская версия;
//   - /ru/stati и /uk/statti: самая свежая dateModified среди статей этого языка;
//   - остальные страницы: дата последнего коммита, который менял файлы страницы (git log); нет git — дата сборки.
// llms.txt: краткое описание компании, список опубликованных статей (вопрос и ответ из card_question / card_answer) и страницы услуг.
// Статья попадает в оба файла, если в frontmatter нет draft: true и datePublished не позже сегодняшней даты (как на странице «Статьи»).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://getgrow.academy";
const TODAY = new Date().toISOString().slice(0, 10);

// ---------- статьи ----------
function frontmatter(raw) {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---/);
  if (!m) throw new Error("seo-files: frontmatter не найден");
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(["'])(.*)\1$/s, "$2");
  }
  return meta;
}

const dir = `${ROOT}src/content/articles`;
const articles = readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const meta = frontmatter(readFileSync(`${dir}/${f}`, "utf8"));
    const published = meta.datePublished ?? meta.updated;
    const modified = meta.dateModified ?? meta.updated;
    if (!meta.slug || !meta.lang || !published || !modified) throw new Error(`seo-files: нет slug/lang/дат в ${f}`);
    return {
      lang: meta.lang,
      path: meta.slug,
      pair: meta.hreflang_pair ?? meta.alternate_uk ?? meta.alternate_ru,
      published,
      modified,
      direction: meta.direction === "social" ? "social" : "rabota",
      question: meta.card_question || meta.title,
      answer: meta.card_answer || meta.description,
      draft: meta.draft === "true",
    };
  })
  .filter((a) => !a.draft && a.published <= TODAY);
if (articles.length === 0) throw new Error("seo-files: нет опубликованных статей");
for (const a of articles) if (!a.pair) throw new Error(`seo-files: нет адреса пары у ${a.path}`);

const order = ["rabota", "social"];
const byPage = (a, b) => order.indexOf(a.direction) - order.indexOf(b.direction) || (a.published < b.published ? 1 : a.published > b.published ? -1 : 0);
const articlesOf = (lang) => articles.filter((a) => a.lang === lang).sort(byPage);
const newest = (list) => list.map((a) => a.modified).sort().at(-1);

// ---------- остальные страницы: lastmod из git ----------
const lastCommitDate = (files) => {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...files], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    return out || TODAY;
  } catch {
    return TODAY;
  }
};

const coachSlugs = [...readFileSync(`${ROOT}src/data/coaches.ts`, "utf8").matchAll(/^\s*slug:\s*"([^"]+)"/gm)].map((m) => m[1]);
if (coachSlugs.length === 0) throw new Error("seo-files: не найдены коучи в src/data/coaches.ts");

const MAIN_TEXTS = ["src/i18n/ru/main.ts", "src/i18n/uk/main.ts"];
const PROGRAM_TEXTS = ["src/i18n/ru/programs.ts", "src/i18n/uk/programs.ts"];
const COACH_FILES = ["src/data/coaches.ts", "src/i18n/ru/coaches.ts", "src/i18n/uk/coaches.ts"];
const route = (de, lang) => [`src/routes/${de}.tsx`, `src/routes/$lang.${lang ?? de}.tsx`];

// адрес (немецкий, без языка) -> файлы, от которых зависит страница
const pages = [
  ["/", [...route("index", "index"), "src/i18n/pages/Home.tsx", ...MAIN_TEXTS]],
  ["/privatpersonen", [...route("privatpersonen"), "src/i18n/pages/Privat.tsx", ...MAIN_TEXTS]],
  ["/unternehmen", [...route("unternehmen"), "src/i18n/pages/Unternehmen.tsx", ...MAIN_TEXTS]],
  ["/avgs-coaching", [...route("avgs-coaching"), "src/i18n/pages/Avgs.tsx", ...PROGRAM_TEXTS]],
  ["/16k-coaching", [...route("16k-coaching"), "src/i18n/pages/K16.tsx", ...PROGRAM_TEXTS]],
  ["/coaches", [...route("coaches.index", "coaches.index"), "src/i18n/pages/Coaches.tsx", ...COACH_FILES]],
  ...coachSlugs.map((s) => [`/coaches/${s}`, [...route("coaches.$slug"), "src/i18n/pages/CoachProfile.tsx", ...COACH_FILES]]),
  ["/referenzen", [...route("referenzen"), "src/i18n/pages/Referenzen.tsx", ...MAIN_TEXTS]],
  ["/kontakt", [...route("kontakt"), "src/i18n/pages/Kontakt.tsx", ...MAIN_TEXTS]],
];

// ---------- sitemap.xml ----------
const loc = (lang, base) => `${SITE}${lang === "de" ? base : base === "/" ? `/${lang}` : `/${lang}${base}`}`;
const link = (hreflang, href) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`;
const entry = (url, lastmod, links) => `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n${links.join("\n")}\n  </url>`;

const urls = [];
for (const [base, files] of pages) {
  const lastmod = lastCommitDate(files);
  const alternates = [link("de", loc("de", base)), link("ru", loc("ru", base)), link("uk", loc("uk", base)), link("x-default", loc("de", base))];
  for (const lang of ["de", "ru", "uk"]) urls.push(entry(loc(lang, base), lastmod, alternates));
}

// статьи: пары RU ↔ UK, x-default = русская версия
for (const a of articles.filter((x) => x.lang === "ru")) {
  const ukPair = articles.find((x) => x.path === a.pair);
  if (!ukPair) continue; // пара ещё не опубликована – страницу не показываем без пары
  const alternates = [link("ru", `${SITE}${a.path}`), link("uk", `${SITE}${ukPair.path}`), link("x-default", `${SITE}${a.path}`)];
  urls.push(entry(`${SITE}${a.path}`, a.modified, alternates));
  urls.push(entry(`${SITE}${ukPair.path}`, ukPair.modified, alternates));
}

// страницы «Статьи»
const INDEX = { ru: "/ru/stati", uk: "/uk/statti" };
const indexLinks = [link("ru", `${SITE}${INDEX.ru}`), link("uk", `${SITE}${INDEX.uk}`), link("x-default", `${SITE}${INDEX.ru}`)];
for (const lang of ["ru", "uk"]) urls.push(entry(`${SITE}${INDEX[lang]}`, newest(articlesOf(lang)), indexLinks));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
writeFileSync(`${ROOT}public/sitemap.xml`, sitemap);
console.log(`seo-files: sitemap.xml – ${urls.length} адресов`);

// ---------- llms.txt ----------
const bullets = (lang) => articlesOf(lang).map((a) => `- [${a.question}](${SITE}${a.path}): ${a.answer}`).join("\n");
const llms = `# GetGrow Academy

> GetGrow Academy GmbH: коучинговая компания в Берлине с сертификатом AZAV. Джоб-коучинг по ваучеру AVGS (§45 SGB III) и социальный коучинг по §16k SGB II на русском, украинском и немецком. Для участника бесплатно по ваучеру Jobcenter или Agentur für Arbeit, без гарантии трудоустройства.

## Статьи на русском
${bullets("ru")}

## Статті українською
${bullets("uk")}

## Основные страницы
- [Джоб-коучинг по AVGS](${SITE}/ru/avgs-coaching)
- [Социальный коучинг по §16k](${SITE}/ru/16k-coaching)
- [Первая встреча](${SITE}/ru/kontakt)
`;
writeFileSync(`${ROOT}public/llms.txt`, llms);
console.log(`seo-files: llms.txt – ${articles.length} статей`);
