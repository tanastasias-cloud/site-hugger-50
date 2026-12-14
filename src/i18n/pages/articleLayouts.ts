// Дополнительное оформление отдельных статей (по адресу). Тексты .md не меняются; разделы находятся по заголовкам H2.
export type ArticleLayout = {
  /** Фото автора и ссылка на профиль под заголовком */
  authorPhoto?: boolean;
  /** Оглавление после «Коротко» (подпись) — якорные ссылки на все H2 */
  tocLabel?: string;
  /** Списки, где каждый пункт начинается с жирной мысли: мысль подсвечена, пункты разделены */
  keyLists?: boolean;
  /** Раздел с историями клиентов (начало заголовка H2): выделенный блок, каждая история — карточка */
  storiesHeading?: string;
  /** Раздел с параметрами программы (начало заголовка H2): список под ним — панель «название / значение» */
  paramsHeading?: string;
  /** Свой текст финального блока записи (фразы из самой статьи) */
  cta?: { tag: string; title: string; button: string };
};

export const ARTICLE_LAYOUTS: Record<string, ArticleLayout> = {
  "/ru/stati/16k-zdorovie": {
    authorPhoto: true,
    tocLabel: "Содержание",
    keyLists: true,
    storiesHeading: "Реальные истории клиентов",
    paramsHeading: "Как проходит коучинг",
    cta: { tag: "Узнали себя?", title: "Посмотрим, подходит ли вам §16k.", button: "Записаться на бесплатную первую встречу" },
  },
  "/uk/statti/16k-zdorovya": {
    authorPhoto: true,
    tocLabel: "Зміст",
    keyLists: true,
    storiesHeading: "Реальні історії клієнтів",
    paramsHeading: "Як проходить коучинг",
    cta: { tag: "Впізнали себе?", title: "Подивимося, чи підходить вам §16k.", button: "Записатися на безкоштовну першу зустріч" },
  },
};
