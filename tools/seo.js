#!/usr/bin/env node
/* ===========================================================
   SEO: iz js/config.js naredi sitemap.xml in oznake v <head>
   (naslov, opis, canonical, og:*) za domačo stran in vsako igro.
   Poženi po vsaki novi zgodbi ali igri:   node tools/seo.js
   =========================================================== */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const ORIGIN = "https://www.akcijazavse.si";
const SITE_NAME = "Akcija za vse";
const HOME_TITLE = SITE_NAME + " – igre in stripi treh bratov";
const HOME_DESC = "Spletne igre in stripi, ki jih rišejo in si izmišljajo bratje Simon, Jakob in Andrej. Brezplačno, brez oglasov, v slovenščini in angleščini.";

const SITE = new Function(fs.readFileSync(path.join(root, "js/config.js"), "utf8") + "; return SITE;")();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function head(file, url, title, desc) {
  const p = path.join(root, file);
  let s = fs.readFileSync(p, "utf8");
  const block =
    "<!-- seo:start (ustvari tools/seo.js) -->\n" +
    `  <meta name="description" content="${esc(desc)}" />\n` +
    `  <link rel="canonical" href="${url}" />\n` +
    `  <meta property="og:type" content="website" />\n` +
    `  <meta property="og:site_name" content="${SITE_NAME}" />\n` +
    `  <meta property="og:url" content="${url}" />\n` +
    `  <meta property="og:title" content="${esc(title)}" />\n` +
    `  <meta property="og:description" content="${esc(desc)}" />\n` +
    `  <meta property="og:image" content="${ORIGIN}/assets/og.jpg" />\n` +
    `  <meta property="og:image:width" content="1200" />\n` +
    `  <meta property="og:image:height" content="630" />\n` +
    `  <meta name="twitter:card" content="summary_large_image" />\n` +
    `  <meta name="twitter:image" content="${ORIGIN}/assets/og.jpg" />\n` +
    "  <!-- seo:end -->";
  const marked = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;
  const legacy = /<meta name="description"[\s\S]*?<meta name="twitter:image"[^>]*\/>/;
  if (marked.test(s)) s = s.replace(marked, () => block);
  else if (legacy.test(s)) s = s.replace(legacy, () => block);
  else throw new Error(file + ": ne najdem oznak v <head>");
  s = s.replace(/(<title[^>]*>)[\s\S]*?(<\/title>)/, (m, a, b) => a + esc(title) + b);
  fs.writeFileSync(p, s);
}

const urls = [ORIGIN + "/"];
head("index.html", ORIGIN + "/", HOME_TITLE, HOME_DESC);
SITE.stories.forEach((st) => {
  if (!st.game) return;
  const url = ORIGIN + "/" + st.game;
  head(st.game, url, st.title.sl + " – igra – " + SITE_NAME, st.blurb.sl);
  urls.push(url);
});
Object.keys(SITE.comics).forEach((id) => urls.push(ORIGIN + "/strip.html?story=" + encodeURIComponent(id)));

fs.writeFileSync(path.join(root, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => "  <url><loc>" + esc(u) + "</loc></url>").join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(root, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: " + ORIGIN + "/sitemap.xml\n");
console.log("sitemap.xml: " + urls.length + " naslovov; <head> posodobljen za domačo stran in " + (urls.length - 1 - Object.keys(SITE.comics).length) + " iger");
