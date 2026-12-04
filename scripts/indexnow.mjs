#!/usr/bin/env bun
// IndexNow: сообщает поисковикам (Bing, Yandex, Seznam, Naver и др.), какие страницы нового сайта появились или изменились.
// Google IndexNow не использует (там — Search Console).
//
//   bun scripts/indexnow.mjs            — отправить только новые/изменившиеся страницы из sitemap.xml
//                                          (сравнение с data/indexnow-state.json; при первом запуске — все)
//   bun scripts/indexnow.mjs --all      — отправить все адреса из sitemap.xml
//   bun scripts/indexnow.mjs <url|/path> ... — отправить перечисленные адреса
//   bun scripts/indexnow.mjs --dry-run  — только показать, что было бы отправлено
//
// Запускается на сервере после деплоя (страницы уже опубликованы): `sudo -u getgrow bun scripts/indexnow.mjs`.
// Ключ — файл public/<ключ>.txt (имя файла = содержимое); он открывается по https://getgrow.academy/<ключ>.txt.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const HOST = "getgrow.academy";
const SITE = `https://${HOST}`;
const ENDPOINT = "https://api.indexnow.org/indexnow";
const STATE_FILE = `${ROOT}data/indexnow-state.json`;

const args = process.argv.slice(2);
const ALL = args.includes("--all");
const DRY = args.includes("--dry-run");
const EXPLICIT = args.filter((a) => !a.startsWith("--")).map((a) => (a.startsWith("http") ? a : `${SITE}${a}`));

// --- ключ: файл public/<ключ>.txt, в котором лежит тот же ключ
const keyFile = readdirSync(`${ROOT}public`).find(
  (f) => /^[A-Za-z0-9-]{8,128}\.txt$/.test(f) && readFileSync(`${ROOT}public/${f}`, "utf8").trim() === f.slice(0, -4),
);
if (!keyFile) {
  console.error("IndexNow: файл ключа public/<ключ>.txt не найден");
  process.exit(1);
}
const KEY = keyFile.slice(0, -4);
const KEY_LOCATION = `${SITE}/${keyFile}`;

// --- адреса из sitemap.xml
const sitemapUrls = [...readFileSync(`${ROOT}public/sitemap.xml`, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

// --- отпечаток содержимого страницы (без хэшей файлов стилей): title, description, canonical, JSON-LD, <main>, <footer>
const strip = (h) => h.replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<!--[\s\S]*?-->/g, "");
const text = (h) => strip(h).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
function fingerprint(html) {
  const pick = (re) => (html.match(re) || [])[1] || "";
  const parts = [
    pick(/<title>([\s\S]*?)<\/title>/),
    pick(/<meta name="description" content="([^"]*)"/),
    pick(/<link rel="canonical" href="([^"]*)"/),
    [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("|"),
    text(pick(/<main[^>]*>([\s\S]*?)<\/main>/)),
    text(pick(/<footer[^>]*>([\s\S]*?)<\/footer>/)),
  ];
  return createHash("sha256").update(parts.join("\u0001")).digest("hex");
}

async function fetchPage(url) {
  const r = await fetch(url, { headers: { "User-Agent": "getgrow-indexnow/1.0" }, redirect: "follow" });
  if (!r.ok) return { url, status: r.status };
  return { url, status: 200, hash: fingerprint(await r.text()) };
}

async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

const state = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : {};
const candidates = EXPLICIT.length ? EXPLICIT : sitemapUrls;
const pages = await pool(candidates, 6, fetchPage);
const broken = pages.filter((p) => p.status !== 200);
for (const b of broken) console.warn(`IndexNow: пропускаю ${b.url} (HTTP ${b.status})`);
const ok = pages.filter((p) => p.status === 200);
const toSend = ok.filter((p) => EXPLICIT.length || ALL || state[p.url] !== p.hash);

console.log(`IndexNow: в sitemap/списке ${candidates.length}, доступно ${ok.length}, к отправке ${toSend.length}${DRY ? " (dry-run)" : ""}`);
if (toSend.length === 0) process.exit(0);
if (DRY) {
  for (const p of toSend) console.log("  ", p.url);
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: toSend.map((p) => p.url) }),
});
const body = (await res.text()).trim();
console.log(`IndexNow API: HTTP ${res.status} ${res.statusText}${body ? " — " + body.slice(0, 300) : ""}`);
console.log(`keyLocation: ${KEY_LOCATION}`);
if (res.status !== 200 && res.status !== 202) process.exit(1);

mkdirSync(`${ROOT}data`, { recursive: true });
for (const p of ok) if (EXPLICIT.length === 0 || toSend.includes(p)) state[p.url] = p.hash;
writeFileSync(STATE_FILE, JSON.stringify(state, null, 1));
console.log(`IndexNow: отправлено ${toSend.length} адресов, состояние сохранено`);
