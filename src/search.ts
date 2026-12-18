// Поиск на странице «Статьи»: по заголовку, вопросу и ответу карточки, description и полному тексту статьи.
// Всё считается в браузере; индекс (слова каждой статьи) строится один раз при первом вводе в поле.
//
// Как сравниваются слова:
//  - без учёта регистра, «ё» = «е», апострофы не учитываются;
//  - умлауты: ä = a = ae, ö = o = oe, ü = u = ue, ß = ss;
//  - по началу слова: у слов запроса длиннее 5 букв берутся первые 5 («письма» → «письм» находит «письмо», «письмами»);
//  - слов в запросе может быть несколько: статья подходит, если нашлось хотя бы одно; выше те, где нашлось больше слов;
//  - синонимы (src/search-synonyms.ts): слово из группы находит и остальные слова группы.
import { ARTICLES, blocksText, type Article } from "@/articles";
import { SYNONYMS } from "@/search-synonyms";
import type { TLang } from "@/i18n/lang";

/** Приводит текст к виду для сравнения. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/['’ʼʹ`]/g, "")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ß/g, "ss")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    .replace(/ue/g, "u");
}

const words = (s: string): string[] => norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Первые 5 букв, если слово длиннее 5 (отрезаем окончание). */
const stem = (w: string) => (w.length > 5 ? w.slice(0, 5) : w);

// Служебные слова запроса («как», «что», «для»…) не ищем: иначе под них подходит любая статья
const STOP = new Set(
  (
    "как что это для при про или где кто чем мне вам нам они его мой моя мои вот так уже еще нет все всё " +
    "як що це для при про чи де хто чим мені вам нам вони його мій моя мої ось так вже ще ні все " +
    "der die das und oder ich ein eine ist mit von fur"
  ).split(" "),
);

type Entry = { article: Article; all: string[]; head: string[] };
const cache: Partial<Record<TLang, Entry[]>> = {};

function indexFor(lang: TLang): Entry[] {
  return (cache[lang] ??= ARTICLES.filter((a) => a.lang === lang).map((a) => {
    const head = [...new Set(words(`${a.title} ${a.h1} ${a.cardQuestion} ${a.cardAnswer} ${a.description}`))];
    const all = [...new Set([...head, ...words(blocksText(a.blocks))])];
    return { article: a, all, head };
  }));
}

const has = (list: string[], st: string) => list.some((w) => w.startsWith(st));

/** Группы синонимов, которые срабатывают на слово запроса: слово (по началу) совпало с любым словом группы. */
function synonymAlts(word: string, lang: TLang): string[][] {
  const st = stem(word);
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const group of SYNONYMS[lang]) {
    if (!group.some((term) => words(term).some((t) => t.startsWith(st)))) continue;
    for (const term of group) {
      const alt = words(term).map(stem);
      const key = alt.join(" ");
      if (alt.length && !seen.has(key)) (seen.add(key), out.push(alt));
    }
  }
  return out;
}

/** Статьи (из списка `pool`), подходящие под запрос, лучшие первыми. Пустой запрос → null. */
export function searchArticles(lang: TLang, query: string, pool: Article[]): Article[] | null {
  const all = words(query);
  if (all.length === 0) return null;
  const meaningful = all.filter((w) => w.length >= 3 && !STOP.has(w));
  const q = meaningful.length > 0 ? meaningful : all;
  const prepared = q.map((w) => ({ st: stem(w), alts: synonymAlts(w, lang) }));
  const allowed = new Set(pool.map((a) => a.path));

  const scored = indexFor(lang)
    .filter((e) => allowed.has(e.article.path))
    .map((e, order) => {
      let hits = 0;
      let direct = 0;
      let head = 0;
      for (const p of prepared) {
        const d = has(e.all, p.st);
        const s = !d && p.alts.some((alt) => alt.every((t) => has(e.all, t)));
        if (d || s) hits++;
        if (d) direct++;
        if (has(e.head, p.st) || p.alts.some((alt) => alt.every((t) => has(e.head, t)))) head++;
      }
      return { article: e.article, hits, direct, head, order };
    })
    .filter((x) => x.hits > 0);
  scored.sort((a, b) => b.hits - a.hits || b.direct - a.direct || b.head - a.head || a.order - b.order);
  return scored.map((x) => x.article);
}
