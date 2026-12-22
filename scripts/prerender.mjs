// Runs after `vite build`: writes every page as finished HTML, so Google and
// link previews see the real text, and /what-we-do/... no longer answers 404.
import { createServer } from "vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
const { default: App, metaFor, faqSchema } = await vite.ssrLoadModule("/src/emy-website.jsx");
const { SERVICES } = await vite.ssrLoadModule("/src/content.js");
const tpl = readFileSync("dist/index.html", "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

mkdirSync("dist/what-we-do", { recursive: true });
for (const s of [null, ...SERVICES]) {
  const m = metaFor(s), url = `https://ask-emy.com${m.path}`;
  const put = (html, re, v) => { if (!re.test(html)) throw new Error(`missing ${re}`); return html.replace(re, (_, a, b) => a + v + b); };
  let h = tpl;
  h = put(h, /(<title>).*?(<\/title>)/, esc(m.title));
  h = put(h, /(name="description" content=").*?(")/, esc(m.desc));
  h = put(h, /(rel="canonical" href=").*?(")/, url);
  h = put(h, /(property="og:url" content=").*?(")/, url);
  if (s) {
    h = put(h, /(property="og:title" content=").*?(")/, esc(m.title));
    h = put(h, /(property="og:description" content=").*?(")/, esc(m.desc));
  }
  if (s?.faqs?.length) h = h.replace("</head>", () => `<script type="application/ld+json">${JSON.stringify(faqSchema(s.faqs)).replace(/</g, "\\u003c")}</script></head>`);
  h = put(h, /(<div id="root">)(<\/div>)/, renderToString(createElement(App, { initialPath: m.path })));
  writeFileSync(s ? `dist/what-we-do/${s.slug}.html` : "dist/index.html", h);
}
await vite.close();
console.log(`prerendered ${SERVICES.length + 1} pages`);
