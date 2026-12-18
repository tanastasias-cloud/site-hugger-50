// Статьи сайта: markdown-файлы в src/content/articles/*.md (frontmatter + текст).
// Текст рендерится из markdown как есть; FAQ для JSON-LD берётся из тех же блоков, что и видимая страница.
import { isTLang, SITE, type TLang } from "@/i18n/lang";
import ruAvgsVoucher from "@/content/articles/ru-kak-poluchit-vaucher-avgs.md?raw";
import ukAvgsVoucher from "@/content/articles/uk-yak-otrymaty-vaucher-avgs.md?raw";
import ruAvgsBildung from "@/content/articles/ru-avgs-ili-bildungsgutschein.md?raw";
import ukAvgsBildung from "@/content/articles/uk-avgs-chy-bildungsgutschein.md?raw";
import ru16k from "@/content/articles/ru-kouching-16k.md?raw";
import uk16k from "@/content/articles/uk-kouching-16k.md?raw";
import ru16kHealth from "@/content/articles/ru-16k-zdorovie.md?raw";
import uk16kHealth from "@/content/articles/uk-16k-zdorovya.md?raw";
import ruRefused from "@/content/articles/ru-otkazali-v-avgs.md?raw";
import ukRefused from "@/content/articles/uk-vidmovyly-v-avgs.md?raw";

export type Block =
  | { t: "h1" | "h2" | "h3"; text: string }
  | { t: "p" | "quote" | "cta"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "hr" }
  | { t: "qa"; q: string; a: string }
  | { t: "table"; head: string[]; rows: string[][]; caption?: string };

export type Article = {
  lang: TLang;
  /** Путь страницы, например /ru/stati/kak-poluchit-vaucher-avgs */
  path: string;
  /** Путь версии на другом языке (hreflang) */
  pairPath: string;
  pairLang: TLang;
  title: string;
  description: string;
  h1: string;
  /** Как в frontmatter: «Имя, должность» */
  author: string;
  /** Только имя автора (до первой запятой) */
  authorName: string;
  /** Роль автора — вторая часть frontmatter-поля author (например «основательница GetGrow Academy») */
  authorRole: string;
  /** Подзаголовок под H1 (frontmatter subtitle) */
  subtitle?: string;
  /** Должность автора для разметки (frontmatter author_job, например «Коуч и сооснователь GetGrow Academy»); текст статьи не меняет */
  authorJob?: string;
  /** Редакция (frontmatter editor, например «Под редакцией GetGrow Academy») */
  editor?: string;
  /** Дата публикации, YYYY-MM-DD (frontmatter: datePublished, иначе updated) */
  published: string;
  /** Дата обновления, YYYY-MM-DD (frontmatter: dateModified, иначе updated) */
  modified: string;
  /** Время чтения в минутах (frontmatter reading_time, иначе по числу слов) */
  readMinutes: number;
  /** Направление на странице «Статьи» (frontmatter direction) */
  direction: ArticleDirection;
  /** Вопрос клиента для заголовка карточки (frontmatter card_question, иначе title) */
  cardQuestion: string;
  /** Ответ в 1–2 предложения для карточки (frontmatter card_answer, иначе description) */
  cardAnswer: string;
  /** Статьи для блока «Читайте также» (frontmatter related: [slug, slug]); пусто – берутся автоматически, см. relatedArticles() */
  related: string[];
  /** Черновик (frontmatter draft: true) — не показывается в списке статей */
  draft: boolean;
  blocks: Block[];
};

export type ArticleDirection = "rabota" | "social";

function unquote(v: string): string {
  const m = v.match(/^(["'])(.*)\1$/s);
  return m ? m[2] : v;
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error("article: frontmatter not found");
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = unquote(line.slice(i + 1).trim());
  }
  return { meta, body: m[2] };
}

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

/** Markdown (Teilmenge: #/##/###, Absätze, > Zitat, Listen, GFM-Tabelle, ---, «**Frage**\nAntwort») -> Blöcke. Zeile für Zeile. */
function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  const lines = body.split("\n");
  let para: string[] = [];
  let list: { t: "ul" | "ol"; items: string[] } | null = null;
  // Пометка <!-- cta --> перед абзацем: абзац выводится карточкой с кнопкой «Записаться» (текст абзаца не меняется)
  let ctaNext = false;
  // Пометка <!-- caption: Таблица 1. … --> перед таблицей: подпись над таблицей
  let captionNext: string | undefined;

  const flushPara = () => {
    if (para.length === 0) return;
    const q = para[0].match(/^\*\*([^*]+)\*\*$/);
    if (q && para.length > 1) blocks.push({ t: "qa", q: q[1].trim(), a: para.slice(1).join(" ").trim() });
    else blocks.push({ t: ctaNext ? "cta" : "p", text: para.join(" ").trim() });
    ctaNext = false;
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  const flush = () => {
    flushPara();
    flushList();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === "") {
      flush();
    } else if (/^<!--\s*cta\s*-->$/.test(trimmed)) {
      flush();
      ctaNext = true;
    } else if (/^<!--\s*caption:/.test(trimmed)) {
      flush();
      captionNext = trimmed.replace(/^<!--\s*caption:\s*/, "").replace(/\s*-->$/, "").trim();
    } else if (/^# /.test(line)) {
      flush();
      blocks.push({ t: "h1", text: line.slice(2).trim() });
    } else if (/^## /.test(line)) {
      flush();
      blocks.push({ t: "h2", text: line.slice(3).trim() });
    } else if (/^### /.test(line)) {
      flush();
      blocks.push({ t: "h3", text: line.slice(4).trim() });
    } else if (/^---+$/.test(trimmed)) {
      flush();
      blocks.push({ t: "hr" });
    } else if (/^>/.test(line)) {
      flush();
      const quote: string[] = [];
      while (i < lines.length && /^>/.test(lines[i])) quote.push(lines[i].replace(/^>\s?/, "").trim()), i++;
      i--;
      blocks.push({ t: "quote", text: quote.filter(Boolean).join(" ") });
    } else if (/^\|/.test(trimmed)) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i].trim())) rows.push(splitRow(lines[i])), i++;
      i--;
      const isSep = (r: string[]) => r.every((c) => /^:?-{3,}:?$/.test(c));
      const [head, ...rest] = rows;
      blocks.push({ t: "table", head, rows: rest.filter((r) => !isSep(r)), caption: captionNext });
      captionNext = undefined;
    } else if (/^- /.test(line) || /^\d+\. /.test(line)) {
      flushPara();
      const t = /^- /.test(line) ? "ul" : "ol";
      if (list && list.t !== t) flushList();
      if (!list) list = { t, items: [] };
      list.items.push(line.replace(/^(- |\d+\. )/, "").trim());
    } else if (list) {
      // Fortsetzungszeile eines Listenpunkts (ohne Leerzeile)
      list.items[list.items.length - 1] += " " + trimmed;
    } else {
      para.push(trimmed);
    }
  }
  flush();
  return blocks;
}

/** Reiner Text ohne Markdown-Zeichen. */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

const WORDS_PER_MINUTE = 160;

/** Весь видимый текст статьи одной строкой (без markdown-разметки): для времени чтения и поиска на странице «Статьи». */
export function blocksText(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.t) {
        case "h1":
        case "h2":
        case "h3":
        case "p":
        case "quote":
        case "cta":
          return plainText(b.text);
        case "ul":
        case "ol":
          return b.items.map(plainText).join(" ");
        case "qa":
          return plainText(b.q) + " " + plainText(b.a);
        case "table":
          return [b.caption ?? "", ...b.head, ...b.rows.flat()].join(" ");
        default:
          return "";
      }
    })
    .join(" ");
}

function readMinutes(blocks: Block[]): number {
  const words = blocksText(blocks).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

function build(raw: string): Article {
  const { meta, body } = parseFrontmatter(raw);
  if (!isTLang(meta.lang)) throw new Error(`article: bad lang ${meta.lang}`);
  // Gegenseite: hreflang_pair (alt) oder alternate_ru / alternate_uk
  const pairPath = meta.hreflang_pair ?? meta.alternate_uk ?? meta.alternate_ru;
  const pairLang = pairPath?.split("/")[1];
  if (!pairPath || !isTLang(pairLang)) throw new Error(`article: no pair address for ${meta.slug}`);
  const published = meta.datePublished ?? meta.updated;
  const modified = meta.dateModified ?? meta.updated;
  if (!published || !modified) throw new Error(`article: no dates for ${meta.slug}`);
  const blocks = parseBlocks(body);
  return {
    lang: meta.lang,
    path: meta.slug,
    pairPath,
    pairLang,
    title: meta.title,
    description: meta.description,
    h1: meta.h1,
    subtitle: meta.subtitle,
    editor: meta.editor,
    authorJob: meta.author_job,
    author: meta.author,
    authorName: meta.author.split(",")[0].trim(),
    authorRole: (meta.author.split(",")[1] ?? "").trim(),
    published,
    modified,
    readMinutes: Number(meta.reading_time) > 0 ? Number(meta.reading_time) : readMinutes(blocks),
    direction: meta.direction === "social" ? "social" : "rabota",
    cardQuestion: meta.card_question || meta.title,
    cardAnswer: meta.card_answer || meta.description,
    related: (meta.related ?? "").replace(/^\[|\]$/g, "").split(",").map((x) => x.trim()).filter(Boolean),
    draft: meta.draft === "true",
    blocks,
  };
}

export const ARTICLES: Article[] = [build(ruAvgsVoucher), build(ukAvgsVoucher), build(ruAvgsBildung), build(ukAvgsBildung), build(ru16k), build(uk16k), build(ru16kHealth), build(uk16kHealth), build(ruRefused), build(ukRefused)];

/**
 * Статьи для страницы «Статьи» на нужном языке: без черновиков и без статей с будущей датой публикации.
 * Порядок: направление (rabota, затем social), внутри направления новые (по datePublished) первыми.
 * Дата «сегодня» берётся по UTC на момент запроса (страница отрисовывается на сервере).
 */
export function publishedArticles(lang: TLang, today = new Date().toISOString().slice(0, 10)): Article[] {
  const order: ArticleDirection[] = ["rabota", "social"];
  return ARTICLES.filter((a) => a.lang === lang && isPublished(a, today)).sort(
    (x, y) => order.indexOf(x.direction) - order.indexOf(y.direction) || (x.published < y.published ? 1 : x.published > y.published ? -1 : 0),
  );
}

export function articleByPath(path: string): Article | undefined {
  return ARTICLES.find((x) => x.path === path);
}

/** Опубликована ли статья (не черновик, дата публикации не в будущем). */
const isPublished = (a: Article, today: string) => !a.draft && a.published <= today;

/**
 * «Читайте также» в конце статьи: статьи из frontmatter `related: [slug, slug]` (slug = последний сегмент адреса, тот же язык),
 * а если поля нет (или ни одна статья из него не опубликована) – 2 самые новые статьи того же направления, кроме текущей.
 */
export function relatedArticles(a: Article, today = new Date().toISOString().slice(0, 10)): Article[] {
  const base = a.path.split("/").slice(0, -1).join("/");
  const manual = a.related.flatMap((slug) => {
    const r = ARTICLES.find((x) => x.path === `${base}/${slug}`);
    return r && r.path !== a.path && isPublished(r, today) ? [r] : [];
  });
  if (manual.length > 0) return manual;
  return ARTICLES.filter((x) => x.lang === a.lang && x.direction === a.direction && x.path !== a.path && isPublished(x, today))
    .sort((x, y) => (x.published < y.published ? 1 : x.published > y.published ? -1 : 0))
    .slice(0, 2);
}

export const articleUrl = (a: Pick<Article, "path">) => `${SITE}${a.path}`;

/** Обложка статьи для соцсетей: создаётся при сборке scripts/generate-og.mjs (имя = <lang>-<последний сегмент slug>.png). */
export const ogImageUrl = (a: Pick<Article, "lang" | "path">) => `${SITE}/og/${a.lang}-${a.path.split("/").pop()}.png`;

/** Профиль коуча на сайте по имени автора (как в frontmatter). Нет записи — карточка автора без ссылки. */
export const AUTHOR_PROFILE: Record<string, string> = {
  "Юлия Заенчик": "/coaches/yuliia-zaienchyk",
  "Юлія Заєнчик": "/coaches/yuliia-zaienchyk",
  "Анастасия Лунина": "/coaches/anastasia-lunina",
  "Анастасія Луніна": "/coaches/anastasia-lunina",
  "Olesja Levitski": "/coaches/olesja-levitski",
};

/** Блок «Статьи автора» в профиле коуча: slug коуча -> адрес статьи по языку профиля (в немецком профиле — русская версия). */
export const COACH_ARTICLES: Record<string, Record<"de" | "ru" | "uk", string[]>> = {
  "olesja-levitski": {
    de: ["/ru/stati/16k-zdorovie"],
    ru: ["/ru/stati/16k-zdorovie"],
    uk: ["/uk/statti/16k-zdorovya"],
  },
};

/** Короткие названия статей в хлебных крошках (на странице и в разметке BreadcrumbList). */
export const ARTICLE_CRUMBS: Record<string, string> = {
  "/ru/stati/kak-poluchit-vaucher-avgs": "Как получить ваучер AVGS",
  "/ru/stati/avgs-ili-bildungsgutschein": "AVGS или Bildungsgutschein",
  "/ru/stati/kouching-16k": "Коучинг по §16k",
  "/ru/stati/16k-zdorovie": "Помощь при болезни",
  "/ru/stati/otkazali-v-avgs": "Отказали в AVGS",
  "/uk/statti/yak-otrymaty-vaucher-avgs": "Як отримати ваучер AVGS",
  "/uk/statti/avgs-chy-bildungsgutschein": "AVGS чи Bildungsgutschein",
  "/uk/statti/kouching-16k": "Коучинг за §16k",
  "/uk/statti/16k-zdorovya": "Допомога при хворобі",
  "/uk/statti/vidmovyly-v-avgs": "Відмовили в AVGS",
};
