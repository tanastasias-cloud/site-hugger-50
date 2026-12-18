// Тексты страницы «Статьи» (база знаний): /ru/stati и /uk/statti. Карточки берутся из frontmatter статей (src/articles.ts).
import type { ArticleDirection } from "@/articles";
import type { TLang } from "./lang";

type Direction = { title: string; desc: string; more: string; moreTo: string };

type Knowledge = {
  meta: { title: string; description: string };
  crumbHome: string;
  crumbHere: string;
  eyebrow: string;
  h1: string;
  subtitle: string;
  searchLabel: string;
  placeholder: string;
  placeholderShort: string;
  searchButton: string;
  clear: string;
  popular: string;
  sources: { lead: string; links: Array<{ label: string; href: string }> };
  directions: Record<ArticleDirection, Direction>;
  updated: string;
  min: string;
  read: string;
  showAll: (n: number) => string;
  found: (n: number) => string;
  empty: { title: (q: string) => string; text: string; button: string; all: string };
  why: { h2: string; p1: string; p2: string; quote: string; by: string; points: [string, string, string] };
  final: { h2: string; text: string; button: string; note: string };
  bar: string;
  /** «Часто ищут»: плашка показывается, только если статья, на которую она ведёт, опубликована */
  chips: Array<{ label: string; path: string }>;
};

/** Источники под поиском: названия ссылками (на тёмном фоне, открываются в новой вкладке) */
const SOURCES = [
  { label: "gesetze-im-internet.de", href: "https://www.gesetze-im-internet.de/" },
  { label: "Bundesagentur für Arbeit", href: "https://www.arbeitsagentur.de/" },
  { label: "berlin.de", href: "https://www.berlin.de/" },
];

export const KNOWLEDGE: Record<TLang, Knowledge> = {
  ru: {
    meta: {
      title: "Статьи о коучинге от Jobcenter в Берлине | AVGS и §16k | GetGrow Academy",
      description:
        "Простые ответы о правах и возможностях: как получить ваучер AVGS, что делать при отказе, помощь при болезни и социальный коучинг по §16k. На русском, украинском и немецком.",
    },
    crumbHome: "Главная",
    crumbHere: "Статьи",
    eyebrow: "База знаний GetGrow Academy",
    h1: "Коучинг от Jobcenter: ваши права и возможности простыми словами",
    subtitle: "джоб-коучинг по AVGS и социальный коучинг по §16k в Берлине",
    searchLabel: "Поиск по статьям",
    placeholder: "Ваш вопрос: например, как получить AVGS",
    placeholderShort: "Ваш вопрос",
    searchButton: "Найти ответ",
    clear: "Очистить поиск",
    popular: "Часто ищут:",
    sources: { lead: "Каждая статья опирается на закон и сайты ведомств: ", links: SOURCES },
    directions: {
      rabota: {
        title: "Работа и профессиональное развитие",
        desc: "Поиск работы, профессиональная ориентация, признание дипломов и бесплатный джоб-коучинг по AVGS.",
        more: "Подробнее о джоб-коучинге",
        moreTo: "/avgs-coaching",
      },
      social: {
        title: "Социальная поддержка и помощь в сложных ситуациях",
        desc: "Здоровье, семья, жильё, долги, документы и социальный коучинг по §16k для тех, кому жизненные обстоятельства мешают выйти на работу.",
        more: "Подробнее о социальном коучинге",
        moreTo: "/16k-coaching",
      },
    },
    updated: "Обновлено:",
    min: "мин",
    read: "Читать статью",
    showAll: (n) => `Показать все статьи (${n})`,
    found: (n) => `Найдено статей: ${n}`,
    empty: {
      title: (q) => `По запросу «${q}» статей пока нет`,
      text: "Задайте вопрос на бесплатной первой встрече, и коуч разберёт вашу ситуацию.",
      button: "Задать вопрос на бесплатной встрече",
      all: "Все статьи",
    },
    why: {
      h2: "Зачем мы делимся нашими знаниями",
      p1: "В своей работе мы часто сталкиваемся с тем, что люди не получают нужную помощь просто потому, что не знают о своих правах и возможностях.",
      p2: "Мы создали эту базу знаний, чтобы каждый мог найти понятную информацию и разобраться, что делать дальше. Каждую статью мы сверяем с законом и сайтами ведомств и обновляем, когда меняются правила.",
      quote: "«Письма, законы на чужом языке и непонятно, где искать ответы. Я знаю, какой это стресс, поэтому мы рассказываем о ваших возможностях простым языком.»",
      by: "Анастасия Лунина, коуч и сооснователь GetGrow Academy",
      points: ["Реальный опыт работы с клиентами", "Официальные источники", "Сложное простыми словами"],
    },
    final: {
      h2: "Не знаете, с чего начать?",
      text: "Приходите на бесплатную первую встречу. Мы разберём вашу ситуацию, расскажем о возможностях поддержки и подскажем, как получить финансирование от Jobcenter.",
      button: "Записаться на бесплатную встречу",
      note: "Берлин · Русский, украинский и немецкий языки · Сертификация AZAV · без гарантии трудоустройства",
    },
    bar: "Записаться на бесплатную встречу",
    chips: [
      { label: "Бесплатный коучинг от Jobcenter", path: "/ru/stati/kak-poluchit-vaucher-avgs" },
      { label: "Jobcenter отказал", path: "/ru/stati/otkazali-v-avgs" },
      { label: "Коучинг или обучение?", path: "/ru/stati/avgs-ili-bildungsgutschein" },
      { label: "Помощь при болезни", path: "/ru/stati/16k-zdorovie" },
      { label: "Что такое социальный коучинг", path: "/ru/stati/kouching-16k" },
    ],
  },
  uk: {
    meta: {
      title: "Статті про коучинг від Jobcenter у Берліні | AVGS і §16k | GetGrow Academy",
      description:
        "Прості відповіді про права та можливості: як отримати ваучер AVGS, що робити при відмові, допомога при хворобі та соціальний коучинг за §16k. Українською, російською та німецькою.",
    },
    crumbHome: "Головна",
    crumbHere: "Статті",
    eyebrow: "База знань GetGrow Academy",
    h1: "Коучинг від Jobcenter: ваші права та можливості простими словами",
    subtitle: "джоб-коучинг за AVGS і соціальний коучинг за §16k у Берліні",
    searchLabel: "Пошук за статтями",
    placeholder: "Ваше запитання: наприклад, як отримати AVGS",
    placeholderShort: "Ваше запитання",
    searchButton: "Знайти відповідь",
    clear: "Очистити пошук",
    popular: "Часто шукають:",
    sources: { lead: "Кожна стаття спирається на закон і сайти відомств: ", links: SOURCES },
    directions: {
      rabota: {
        title: "Робота та професійний розвиток",
        desc: "Пошук роботи, професійна орієнтація, визнання дипломів і безкоштовний джоб-коучинг за AVGS.",
        more: "Детальніше про джоб-коучинг",
        moreTo: "/avgs-coaching",
      },
      social: {
        title: "Соціальна підтримка та допомога у складних ситуаціях",
        desc: "Здоровʼя, сімʼя, житло, борги, документи та соціальний коучинг за §16k для тих, кому життєві обставини заважають вийти на роботу.",
        more: "Детальніше про соціальний коучинг",
        moreTo: "/16k-coaching",
      },
    },
    updated: "Оновлено:",
    min: "хв",
    read: "Читати статтю",
    showAll: (n) => `Показати всі статті (${n})`,
    found: (n) => `Знайдено статей: ${n}`,
    empty: {
      title: (q) => `За запитом «${q}» статей поки немає`,
      text: "Поставте запитання на безкоштовній першій зустрічі, і коуч розбере вашу ситуацію.",
      button: "Поставити запитання на безкоштовній зустрічі",
      all: "Усі статті",
    },
    why: {
      h2: "Навіщо ми ділимося нашими знаннями",
      p1: "У своїй роботі ми часто бачимо, що люди не отримують потрібної допомоги просто тому, що не знають про свої права та можливості.",
      p2: "Ми створили цю базу знань, щоб кожен міг знайти зрозумілу інформацію і розібратися, що робити далі. Кожну статтю ми звіряємо із законом і сайтами відомств та оновлюємо, коли змінюються правила.",
      quote: "«Листи, закони чужою мовою і незрозуміло, де шукати відповіді. Я знаю, який це стрес, тому ми розповідаємо про ваші можливості простою мовою.»",
      by: "Анастасія Луніна, коуч і співзасновниця GetGrow Academy",
      points: ["Реальний досвід роботи з клієнтами", "Офіційні джерела", "Складне простими словами"],
    },
    final: {
      h2: "Не знаєте, з чого почати?",
      text: "Приходьте на безкоштовну першу зустріч. Ми розберемо вашу ситуацію, розповімо про можливості підтримки і підкажемо, як отримати фінансування від Jobcenter.",
      button: "Записатися на безкоштовну зустріч",
      note: "Берлін · Українська, російська та німецька мови · Сертифікація AZAV · без гарантії працевлаштування",
    },
    bar: "Записатися на безкоштовну зустріч",
    chips: [
      { label: "Безкоштовний коучинг від Jobcenter", path: "/uk/statti/yak-otrymaty-vaucher-avgs" },
      { label: "Jobcenter відмовив", path: "/uk/statti/vidmovyly-v-avgs" },
      { label: "Коучинг чи навчання?", path: "/uk/statti/avgs-chy-bildungsgutschein" },
      { label: "Допомога при хворобі", path: "/uk/statti/16k-zdorovya" },
      { label: "Що таке соціальний коучинг", path: "/uk/statti/kouching-16k" },
    ],
  },
};
