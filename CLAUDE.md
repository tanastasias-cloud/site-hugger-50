# CLAUDE.md — GetGrow Academy website

Read this first. Full history, repo map and open items: `PROJECT_NOTES.md`. Fonts/colours: `BRAND.md`.
Also see `AGENTS.md` (Lovable note: never rewrite published git history).

## Project

- Site of **GetGrow Academy GmbH** (coaching, Berlin): https://getgrow.academy. German-language site; legal pages in German.
- Stack: **TanStack Start (React) + Nitro**, `bun`. Self-hosted on **Hetzner** (Ubuntu): nginx → Node on `127.0.0.1:3000`,
  systemd service `getgrow.service`, code in `/var/www/getgrow` (owner: system user `getgrow`), HTTPS via certbot.
- No Supabase / Lovable Cloud. Contact form (`/kontakt`) → `src/routes/api/public/contact.ts` → SQLite (`data/app.db`, **not in git**)
  + notification e-mail through Gmail API. Secrets live only in `/var/www/getgrow/.env` on the server (see `.env.example`).
- Lovable is still connected to the GitHub repo and its bot can push to `main` and **re-add Supabase files**.
  `scripts/strip-lovable-supabase.sh` removes them and runs automatically as `prebuild`. Never push with `--force`.

## How to work with the owner (Anastasia)

- **Answer in Russian.** Short, step by step. Commands for her go in separate ```bash blocks, one command per block.
- Do **only what was asked**. For "colours and sizes only"-style requests do not touch texts or layout. Do not invent content:
  for coach bios use only the material she provides (CV etc.), omit anything under NDA.
- Always **verify before you say done**: build (`bun run build`), serve locally (`PORT=3015 bun .output/server/index.mjs`),
  look at it in the browser pane at **1440px and 390px**, measure instead of guessing. On live site check with `curl` / browser after deploy.
- Commits: English message, one logical change per commit, trailer `Co-Authored-By: Claude …`. Do not commit `.env`, DB files, secrets.
- **You have no GitHub credentials. Never run `git push`; the owner pushes** from her terminal
  (`git push origin main`, user `tanastasias-cloud` + access token). Check with `git fetch` that her push arrived.
- Never put passwords, tokens, API keys or private keys into chat, files or commits. Never read or print `.env` values.
- Ask before anything destructive or hard to undo (deleting data, server config changes outside the task).

## Deploy procedure (no auto-deploy; she declined it for now)

1. Make changes locally, verify, commit. Show her which files changed.
2. She runs `git push origin main`.
3. You generate a **one-time SSH key** locally (`ssh-keygen -t ed25519 -f ~/.ssh/hetzner_deploy_tempN -N "" -C claude-code-temp-deploy-N`),
   point the `Host hetzner-getgrow` entry in `~/.ssh/config` at it, and give her **one command** that adds the public key to the server
   through her own key (`~/.ssh/id_ed25519_hetzner`), ending with `echo KEY_ADDED`. The server IP is in DNS (`dig +short getgrow.academy`).
4. After she confirms, deploy:

```bash
ssh hetzner-getgrow "cd /var/www/getgrow \
 && sudo -u getgrow git pull --ff-only origin main \
 && sudo -u getgrow bun install \
 && sudo -u getgrow bun run build \
 && systemctl restart getgrow.service && systemctl is-active getgrow.service"
```

5. Verify the live site (status codes, content, browser), check `journalctl -u getgrow.service --since '1 minute ago'`.
5b. **IndexNow** (tell Bing/Yandex/etc. about new or changed pages; Google is not covered, that is Search Console):
   `ssh hetzner-getgrow "cd /var/www/getgrow && sudo -u getgrow bun scripts/indexnow.mjs"` — compares the live pages of `sitemap.xml` with `data/indexnow-state.json`
   and POSTs only new/changed URLs to https://api.indexnow.org/indexnow (expect HTTP 200 or 202). `--all` sends everything, `--dry-run` only lists. Key file: `public/<key>.txt`
   (public by design, served at https://getgrow.academy/<key>.txt). `public/sitemap.xml` is generated on every build (see "Sitemap and llms.txt" below), so new pages appear in it by themselves.
6. **Always remove your temporary key afterwards** (`sed -i '/claude-code-temp-deploy/d' /root/.ssh/authorized_keys`); only her key
   `anastasia-mac` must stay. Confirm the temp key is rejected.

## Gotchas

- On the server run git/bun as `sudo -u getgrow …` (root gets "dubious ownership"). The `bun` binary is a real copy in `/usr/local/bin`.
- If `git pull` complains about a modified `bun.lock` on the server: `sudo -u getgrow git checkout -- bun.lock`.
- Static files in `public/` win over app routes with the same path. `public/` is the only folder served as-is; `archive/` is not published.
- Images in `src/assets/` are hashed by Vite (cache-safe). For static files in `public/` use a **new file name** when replacing an image.
- `better-sqlite3` is a native module: needs `build-essential`, `python3`, `node-gyp` on the server (already installed).
- Fonts are self-hosted via `@fontsource`. **Allura has no Cyrillic** — don't use script-font accents on Russian text.
- Production build preset is `node-server` (set in `vite.config.ts`); Cloudflare preset would break SQLite.
- Pushes from the Lovable bot: `git fetch`, merge (`git merge origin/main`), run `bash scripts/strip-lovable-supabase.sh`, build, commit.

## Languages (DE / RU / UK)

- German pages live in `src/routes/*.tsx` (texts inline, as before). Russian and Ukrainian versions are under `/ru/...` and `/uk/...`:
  routes `src/routes/$lang.*.tsx` → page components `src/i18n/pages/*.tsx` → texts in `src/i18n/{ru,uk}/` (`main.ts`, `programs.ts`, `coaches.ts`).
- **When a German text or fact changes, change it in `src/i18n/ru` and `src/i18n/uk` too** (the three versions are separate copies). Coach texts:
  `src/data/coaches.ts` (German) + `coachTexts` in `src/i18n/{ru,uk}/coaches.ts` (same credentials order).
- Vocabulary for RU/UK: AVGS → «ваучер AVGS (Aktivierungs- und Vermittlungsgutschein)», Jobcenter → «джобцентр (Jobcenter)», Agentur für Arbeit →
  «Агентство по труду / з праці (Agentur für Arbeit)», Grundsicherungsgeld → «Grundsicherungsgeld (раньше/раніше Bürgergeld)», Erstgespräch → «бесплатная первая встреча» /
  «безкоштовна перша зустріч», UE → «академический час (45 минут)». German term in brackets at first mention on a page. Never promise a job.
- SEO: `pageHead(path, lang)` in `src/seo-schema.ts` gives canonical (self), hreflang de/ru/uk/x-default, og:url; every new page needs it.
  `public/sitemap.xml` (generated, not in git) lists all three versions of each page with hreflang. `<html lang>` is set in `__root.tsx` from the URL.
- Articles: hreflang x-default = the Russian version (also in `public/sitemap.xml`). BreadcrumbList JSON-LD: articles Home → Статьи (`/ru/stati`, `/uk/statti`) → article (short names in `ARTICLE_CRUMBS`, `src/articles.ts`; in the visible breadcrumb «Статьи» is a link), coach pages Home → Coaches → name (`coachBreadcrumbs` in `src/seo-schema.ts`).
- Meta description (+ og:description): page descriptions are listed in `src/seo-descriptions.ts` (key = full path like `/ru/coaches/yuliia-zaienchyk`) and applied in `pageHead()`; they override the description set in
  the page itself (`mergeHead` lets later meta override same name/property). Article descriptions live in the frontmatter of their `.md` files. Length 110-165 characters.
- Footer disclaimer: `UI[lang].footer.disclaimer`; on the §16k pages (`/16k-coaching` in all languages and the §16k articles, see `is16kPage` in `src/i18n/lang.ts`) the text is `disclaimer16k` ("§ 45 SGB III und/и § 16k SGB II").
- Allura has no Cyrillic: `html[lang=ru|uk]` CSS swaps accent words to Cormorant Garamond italic. Impressum/Datenschutz/Event stay German only.

## Articles (RU/UK)

- Text: `src/content/articles/<lang>-<last slug segment>.md` (frontmatter: `slug, lang, title, description, h1, author, dates` + the pair address as `hreflang_pair` / `alternate_ru` / `alternate_uk`;
  dates as `updated` or `datePublished` + `dateModified`; values may be in quotes). `src/articles.ts` parses them (h1/h2/h3, lists, `>` quote, table, bold/italic/links, `**Q**\nA` FAQ blocks, reading time);
  `src/i18n/pages/Article.tsx` renders; JSON-LD Article + FAQPage: `articleHead()` in `src/seo-schema.ts`.
- **New article = 4 steps:** (1) add both `.md` files and import them in `ARTICLES` (`src/articles.ts`); (2) add the RU/UK address pair to `ARTICLE_GROUPS` (`src/i18n/lang.ts`, drives the RU ↔ UA switcher);
  (3) sitemap.xml and llms.txt update themselves at build; (4) optional cross-links: frontmatter `related: [slug, slug]` («Читайте также» cards before the sources; without it the 2 newest articles of the same `direction` are shown) and the links at the bottom of `/ru|uk/avgs-coaching` (`articleLink*` in `src/i18n/*/programs.ts`).
  Routes are generic (`$lang.stati.$slug.tsx` for RU, `$lang.statti.$slug.tsx` for UK; wrong language or unknown slug → 404). Author card: profile map `AUTHOR_PROFILE` in `src/articles.ts`; "Статьи автора" block on coach profiles: `COACH_ARTICLES` there.
  Optional frontmatter `author_job` (job title of the author for JSON-LD, e.g. «Коуч и сооснователь GetGrow Academy»; then the author is a full Person with url/worksFor even without `editor`), `subtitle` (shown under H1; the same bold line in the text is hidden) and `editor` (shown in the byline; JSON-LD then gets author jobTitle/url/worksFor + publisher "GetGrow Academy"; no `editor` property, schema.org allows only a Person there).
  Only the italic byline line (`*Автор…*`, `*Обновлено…*`) is hidden from the text; other italic paragraphs stay.
- Article prose (p, li, td, FAQ answers, h3, sources) is set in **Literata** (variable font with opsz axis, self-hosted `@fontsource-variable/literata`, normal + italic), variable `--font-article`;
  article UI (breadcrumbs, badge, byline, share/CTA buttons, author card, labels) stays on **Golos Text** (`--font-body`; DM Sans has no Cyrillic). Both are defined on `.article-page` in `src/styles.css`; other pages still use DM Sans.
  Text column 660px. The first callout ("Коротко", a `>` quote or a `**Коротко:** …` paragraph) is rendered as a magazine annotation (`article-lead`); later callouts ("Совет") stay boxed.
- Markdown markers (own line, invisible on the page): `<!-- cta -->` before a paragraph renders it as a card with the "book a first meeting" button (`article-cta-card`); `<!-- caption: Таблица 1. … -->` before a table adds its caption. The comparison table stays a real `<table>` on mobile
  (sticky header under the fixed site header; `.gg-body:has(.article-page)` uses `overflow-x: clip` because `overflow-x: hidden` breaks `position: sticky`). The last paragraph after `---` that consists only of links ("Источники: [a](…), [b](…)") is rendered as a heading + numbered list. Table style: magazine (horizontal rules only), on phones still a table (row title full width, two columns below). A table with an empty header row (`| | |`) is rendered without `<thead>` as a 2-column "label / value" table (`article-table--plain`).
- Per-article extras (author photo, table of contents, highlighted lists, client-story cards, program parameters panel, own final CTA, back-to-contents arrow, collapsible FAQ) are configured by address in `src/i18n/pages/articleLayouts.ts`; sections are found by the start of their H2 heading. Currently only the Olesja health article uses them.
- A markdown link to an article that does not exist yet (`/ru/stati/...`) is rendered as plain text until the article is added (no 404 links). Long dashes (—) in article texts are replaced by short ones (–), the owner prefers that.
- **Страница «Статьи» (база знаний)** `/ru/stati`, `/uk/statti` (на DE нет; адреса в `ARTICLES_INDEX`, `src/i18n/lang.ts`): роуты `$lang.stati.index.tsx` / `$lang.statti.index.tsx` → `src/i18n/pages/Knowledge.tsx`, тексты `src/i18n/knowledge.ts`, разметка `articlesIndexHead()` (CollectionPage + ItemList + BreadcrumbList, без FAQ).
  Карточки собираются сами из статей (`publishedArticles()` в `src/articles.ts`: без `draft: true` и без будущей `datePublished`; порядок: направление, внутри новые первыми). Frontmatter статьи: `direction` (rabota | social), `card_question`, `card_answer`, `reading_time` (минуты, 180 слов/мин; он же в плашке «N минут чтения» на самой статье).
  Плашки «Часто ищут» (`chips` в `knowledge.ts`) показываются, только если статья опубликована; плашка «Jobcenter отказал» ведёт на статью «Отказали в AVGS» (RU `otkazali-v-avgs`, UK `vidmovyly-v-avgs`; опубликована 2026-12-18). Больше 6 статей в направлении – остальные в `<details>` (в HTML сразу). Поиск – на странице, без `?q=` в адресе: `src/search.ts` (заголовок, карточка, description и полный текст статьи; ё = е, умлауты ä = a = ae, по первым 5 буквам слова, несколько слов – лучше те, где нашлось больше) + синонимы в `src/search-synonyms.ts` (RU и UK, дополнять строками-группами). Если ничего не нашлось – блок «задайте вопрос» и под ним все статьи по направлениям. Плашка «Что такое социальный коучинг» временно вместо «Не справляюсь с письмами» (вернуть, когда появится статья про письма). Обложки соцсетей `public/og/og-stati-ru.png|uk.png` нарисованы вручную и лежат в git (исключение в `.gitignore`).
- No German version of articles; the header switcher shows RU ↔ UA only. To update an article, replace the `.md` file (keep the slug).
- Social covers (og:image 1200×630) are generated on every build by `scripts/generate-og.mjs` (`prebuild`; satori + @resvg/resvg-js, fonts from @fontsource) into `public/og/`
  (git-ignored): `default.png` (site-wide default, set in `__root.tsx`) and `<lang>-<slug>.png` per article (set in `articleHead()`). New article → just add the `.md`; the file name must be
  `<lang>-<last slug segment>.md`. Social networks cache images by URL — after changing the design they may show the old cover for a while.
- Article pages have "Share" buttons (WhatsApp / Telegram links + copy link, no external scripts): `ShareRow` in `src/i18n/pages/Article.tsx`.

## Coaches (frequent task)

Add photo to `src/assets/` (≈4:5, ~800px wide, ≤100KB) → import + entry in `src/data/coaches.ts`
(`slug`, `name`, `role`, `photo`, `languages`, `bio[]`, `credentials[]`, `expertise[]`, German text) →
the sitemap picks up the new coach by itself (it reads the slugs from `src/data/coaches.ts`).
RU/UK texts go to `coachTexts` in `src/i18n/{ru,uk}/coaches.ts`; optional `name` (Cyrillic spelling), `askName` (instrumental case for «встрече с …») and `metaTitle`; meta descriptions in `src/seo-descriptions.ts`.

## Sitemap and llms.txt (generated)

`scripts/generate-seo-files.mjs` runs in `prebuild` and writes `public/sitemap.xml` and `public/llms.txt` (both git-ignored, never edit by hand; a failure stops the build).
sitemap: every page in de/ru/uk with hreflang and `<lastmod>`: articles = `dateModified` (or `updated`) from frontmatter, `/ru/stati` and `/uk/statti` = newest article date, other pages = date of the last git commit that touched the page files (map `pages` in the script; no git = build date).
llms.txt: company summary, published articles (`card_question`: `card_answer`) in RU and UK, main service pages. Drafts (`draft: true`) and future `datePublished` are skipped in both.
If a visible change should bump an article's lastmod, change its `dateModified`/`updated`.

## Open items (details in `PROJECT_NOTES.md`, section 6)

Disconnect Lovable (GitHub app + Lovable project), close the Tally form of the past event, **DB backups** (none yet),
rotate Google OAuth credentials, VHV cyber-insurance questionnaire, Olesja Levitski (her name is written in Latin on all language versions) education/certificates (not yet provided).
