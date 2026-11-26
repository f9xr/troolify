/* Insert per-tool preview figures + social/schema images.
 * Reads assets/images/tool-previews/manifest.json (from capture-previews.js).
 * Usage: node troolify-gen/apply-tool-previews.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const MANIFEST = path.join(ROOT, "assets", "images", "tool-previews", "manifest.json");
const OLD = "https://f9xr.org/troolify/assets/images/og-image.jpg";

function loadTools() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets", "js", "tools-data-slim.js"), "utf8"), ctx);
  return ctx.window.TOOLS_SLIM;
}

const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function setMeta(html, key, value, attr) {
  attr = attr || "property";
  const re1 = new RegExp(`(<meta[^>]*${attr}="${escRe(key)}"[^>]*content=")[^"]*(")`, "i");
  if (re1.test(html)) return html.replace(re1, `$1${value}$2`);
  const re2 = new RegExp(`(<meta[^>]*content=")[^"]*("[^>]*${attr}="${escRe(key)}")`, "i");
  if (re2.test(html)) return html.replace(re2, `$1${value}$2`);
  return html;
}

function walkLd(node, url) {
  if (Array.isArray(node)) {
    node.forEach((n) => walkLd(n, url));
    return node;
  }
  if (!node || typeof node !== "object") return node;
  const types = [].concat(node["@type"] || []).map(String);
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (typeof v === "string" && v === OLD) node[k] = url;
  }
  if (node["@type"] === "ImageObject" && node.url === url) {
    node.width = 1200;
    node.height = 800;
  }
  if (types.includes("SoftwareApplication") && !node.screenshot) node.screenshot = url;
  if ((types.includes("Article") || types.includes("BlogPosting") || types.includes("NewsArticle")) && !node.image) node.image = url;
  for (const k of Object.keys(node)) {
    if (node[k] && typeof node[k] === "object") walkLd(node[k], url);
  }
  return node;
}

function updateLd(html, url) {
  return html.replace(
    /(<script[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (all, open, body, close) => {
      let out;
      try {
        const data = JSON.parse(body);
        walkLd(data, url);
        out = JSON.stringify(data).replace(/<\/script/gi, "<\\/script");
      } catch {
        out = body.split(OLD).join(url);
      }
      return open + out + close;
    }
  );
}

function insertFigure(html, figure) {
  if (html.includes("data-tool-preview")) return { html, inserted: false, reason: "already" };
  const artOpen = '<article class="seo-article">';
  const artStart = html.indexOf(artOpen);
  if (artStart < 0) return { html, inserted: false, reason: "no-article" };
  const artEnd = html.indexOf("</article>", artStart);
  if (artEnd < 0) return { html, inserted: false, reason: "no-article-end" };
  const art = html.slice(artStart, artEnd);

  const title = art.match(/<h2[^>]*id="article-title"[^>]*>[\s\S]*?<\/h2>/i);
  let insertAt;
  if (title) {
    const titleEnd = artStart + title.index + title[0].length;
    const nextH2 = html.indexOf("<h2", titleEnd);
    const limit = Math.min(nextH2 > -1 ? nextH2 : artEnd, artEnd);
    let pEnd = html.indexOf("</p>", titleEnd);
    if (pEnd > -1 && pEnd < limit) {
      const pStart = html.lastIndexOf("<p", pEnd);
      const chunk = html.slice(pStart, pEnd + 4);
      const isByline = /<em>[^<]*(By|Updated)|class="byline"|F9XR Team|Review Board/i.test(chunk);
      if (isByline) {
        const p2 = html.indexOf("</p>", pEnd + 4);
        if (p2 > -1 && p2 < limit) pEnd = p2;
      }
      insertAt = pEnd + 4;
    } else {
      insertAt = limit;
    }
  } else {
    insertAt = artStart + artOpen.length;
  }
  return { html: html.slice(0, insertAt) + figure + html.slice(insertAt), inserted: true, reason: "" };
}

function main() {
  const onlyArg = process.argv.slice(2).find((a) => a.startsWith("--only="));
  const only = onlyArg ? onlyArg.slice("--only=".length) : "";
  const tools = loadTools();
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  let inserted = 0, already = 0, missing = 0, noArt = 0, meta = 0;
  const problems = [];

  for (const t of tools) {
    if (only && t.href !== only) continue;
    const entry = manifest[t.href];
    if (!entry) { missing++; problems.push("no-manifest " + t.href); continue; }
    const file = path.join(ROOT, t.href);
    let html = fs.readFileSync(file, "utf8");
    const src = path.posix.relative(path.posix.dirname(t.href), entry.image);
    const alt = "Screenshot of the " + t.name + " tool on Troolify";
    const figure =
      `<figure class="tool-preview" data-tool-preview>` +
      `<img src="${src}" width="1200" height="800" loading="lazy" decoding="async" alt="${escAttr(alt)}">` +
      `<figcaption>${escHtml(entry.caption || t.name + " running entirely in your browser on Troolify.")}</figcaption>` +
      `</figure>`;

    const before = html;
    const r = insertFigure(html, figure);
    html = r.html;
    if (r.inserted) inserted++;
    else if (r.reason === "already") already++;
    else { noArt++; problems.push(r.reason + " " + t.href); }

    html = setMeta(html, "og:image", entry.url);
    html = setMeta(html, "og:image:type", "image/webp");
    html = setMeta(html, "og:image:width", "1200");
    html = setMeta(html, "og:image:height", "800");
    html = setMeta(html, "og:image:alt", alt);
    html = setMeta(html, "twitter:image", entry.url, "name");
    html = setMeta(html, "twitter:image:src", entry.url, "name");
    html = setMeta(html, "twitter:image:alt", alt, "name");
    html = updateLd(html, entry.url);

    if (html !== before) { fs.writeFileSync(file, html, "utf8"); meta++; }
  }

  console.log(`tools=${tools.length} inserted=${inserted} already=${already} noArticle=${noArt} missingManifest=${missing} filesChanged=${meta}`);
  if (problems.length) {
    console.log("problems:");
    problems.slice(0, 40).forEach((p) => console.log("  " + p));
  }
}

main();
