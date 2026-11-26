/* ============================================================================
   Troolify - SEO + mobile upgrade codemod
   ----------------------------------------------------------------------------
   Run:  node troolify-gen/upgrade-seo-mobile.js
   Then: npm run minify   (re-minifies the touched pages and shared assets)

   What it does (idempotent):
   1. Adds the social/preview metas that were missing across page types:
      og:locale, og:image:type, og:image:alt, twitter:site, twitter:creator,
      twitter:image:alt, color-scheme, format-detection, referrer.
   2. Fills in robots and theme-color on pages that lacked them.
   3. Upgrades the viewport meta with viewport-fit=cover for notched phones.
   4. Tool leaf pages:
      - wraps the visible "Last updated" value in <time datetime="...">
      - inserts a prominent "Last updated" line under the hero description
      - syncs SoftwareApplication/Article dateModified to that date
      - enriches SoftwareApplication (isAccessibleForFree, inLanguage,
        browserRequirements, applicationSuite) and Article (inLanguage,
        isAccessibleForFree)
      - adds a WebPage node wired to the WebSite + BreadcrumbList
   5. Static pages: adds a WebPage (+ ContactPage/AboutPage where apt),
      Organization and BreadcrumbList JSON-LD so structured data is present
      in the served HTML, not only injected by layout.js at runtime.
   ============================================================================ */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const BASE = "https://f9xr.org/troolify";
const ORG_ID = BASE + "/#organization";
const SITE_ID = BASE + "/#website";
const OG_IMAGE = BASE + "/assets/images/og-image.jpg";
const ORG = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Troolify",
  url: BASE + "/",
  logo: { "@type": "ImageObject", url: BASE + "/assets/images/logo_nobg.webp", width: 1407, height: 768 },
  email: "hello@f9xr.org",
  sameAs: [
    "https://github.com/f9xr",
    "https://linkedin.com/company/f9xrteam",
    "https://instagram.com/f9xrteam",
    "https://youtube.com/@QuarterlyLIV",
    "https://www.threads.com/@f9xrteam"
  ]
};
const WEBSITE = {
  "@type": "WebSite",
  "@id": SITE_ID,
  name: "Troolify",
  url: BASE + "/",
  description: "Free online tools that run 100% in your browser.",
  publisher: { "@id": ORG_ID }
};

const MONTHS = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12"
};

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === "node_modules" || ent.name === ".git") continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.name.endsWith(".html")) out.push(full);
  }
  return out;
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function decodeEntities(s) {
  return String(s)
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function isoFromDisplay(display) {
  const s = String(display || "").trim();
  let m = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (m) return m[3] + "-" + (MONTHS[m[2].toLowerCase()] || "01") + "-" + m[1].padStart(2, "0");
  m = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m) return m[2] + "-" + (MONTHS[m[1].toLowerCase()] || "01") + "-01";
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return s;
  return null;
}

function hasMeta(html, attr, key) {
  const re = new RegExp("<meta\\s+" + attr + "=\"" + escapeRe(key) + "\"", "i");
  return re.test(html);
}

function addMeta(html, attr, key, value) {
  if (hasMeta(html, attr, key)) return html;
  const tag = "<meta " + attr + "=\"" + key + "\"content=\"" + value + "\">";
  return html.replace(/<\/head>/i, tag + "</head>");
}

function headUpgrade(html) {
  const social = [
    ["property", "og:locale", "en_US"],
    ["property", "og:image:type", "image/jpeg"],
    ["property", "og:image:alt", "Troolify - free online tools that run in your browser"],
    ["name", "twitter:site", "@f9xrteam"],
    ["name", "twitter:creator", "@f9xrteam"],
    ["name", "twitter:image:alt", "Troolify - free online tools that run in your browser"],
    ["name", "color-scheme", "dark light"],
    ["name", "format-detection", "telephone=no"],
    ["name", "referrer", "strict-origin-when-cross-origin"]
  ];
  let out = html;
  for (const [attr, key, val] of social) out = addMeta(out, attr, key, val);
  if (!hasMeta(out, "name", "theme-color")) out = addMeta(out, "name", "theme-color", "#1f1633");
  if (!hasMeta(out, "name", "robots")) {
    out = addMeta(out, "name", "robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
  }
  out = out.replace(
    /<meta name="viewport" ?content="width=device-width,\s*initial-scale=1" ?>/i,
    '<meta name="viewport"content="width=device-width,initial-scale=1,viewport-fit=cover">'
  );
  return out;
}

function getCanonical(html) {
  const m = html.match(/<link rel="canonical" ?href="([^"]+)"/i);
  return m ? m[1] : null;
}

function getTitle(html) {
  const m = html.match(/<title>([\s\S]*?)<\/title>/i);
  return m ? decodeEntities(m[1]).trim() : "Troolify";
}

function getDescription(html) {
  const m = html.match(/<meta name="description" ?content="([^"]*)"/i);
  return m ? decodeEntities(m[1]).trim() : "Free online tools that run 100% in your browser.";
}

const LD_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;

function eachNode(o, fn) {
  if (!o || typeof o !== "object") return;
  if (Array.isArray(o)) { o.forEach(function (x) { eachNode(x, fn); }); return; }
  fn(o);
  if (Array.isArray(o["@graph"])) o["@graph"].forEach(function (x) { eachNode(x, fn); });
}

function stripNestedContext(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return;
  if (Array.isArray(o["@graph"])) {
    o["@graph"].forEach(function (node) {
      if (node && typeof node === "object" && !Array.isArray(node)) delete node["@context"];
      stripNestedContext(node);
    });
  }
}

function mapLd(html, fn) {
  return html.replace(LD_RE, function (whole, body) {
    let data;
    try { data = JSON.parse(body); } catch (e) { return whole; }
    eachNode(data, fn);
    stripNestedContext(data);
    return '<script type="application/ld+json">' + JSON.stringify(data) + "</script>";
  });
}

function hasLdType(html, type) {
  let found = false;
  mapLd(html, function (o) { if (o && o["@type"] === type) found = true; });
  return found;
}

/* a page can accumulate duplicate WebSite @graph blocks; keep only the last (newest) */
function dedupeSiteGraphs(html) {
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi;
  const blocks = [];
  let m;
  while ((m = re.exec(html))) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { continue; }
    const graph = data && data["@graph"];
    if (Array.isArray(graph) && graph.some(function (n) { return n && n["@type"] === "WebSite"; })) {
      blocks.push({ start: m.index, end: m.index + m[0].length });
    }
  }
  if (blocks.length < 2) return html;
  let out = html;
  for (let i = blocks.length - 2; i >= 0; i--) {
    out = out.slice(0, blocks[i].start) + out.slice(blocks[i].end);
  }
  return out;
}

function findToolDate(html) {
  const m = html.match(/Last updated<\/span><span class="detail-value">(?:<time[^>]*>([^<]+)<\/time>|([^<]+))<\/span>/i);
  if (!m) return null;
  const display = (m[1] || m[2] || "").trim();
  return { display: display, iso: isoFromDisplay(display) };
}

function laterDate(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a >= b ? a : b;
}

function existingModified(html) {
  let latest = null;
  mapLd(html, function (o) {
    if (!o || typeof o.dateModified !== "string") return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(o.dateModified)) latest = laterDate(latest, o.dateModified);
  });
  return latest;
}

function upgradeToolPage(html) {
  const url = getCanonical(html);
  const title = getTitle(html);
  const description = getDescription(html);
  const dateInfo = findToolDate(html);
  const priorModified = existingModified(html);
  const candidate = dateInfo && dateInfo.iso ? dateInfo.iso : null;
  const iso = laterDate(priorModified, candidate);

  let out = dedupeSiteGraphs(html);

  /* wrap the visible date in <time> */
  if (dateInfo) {
    out = out.replace(
      /Last updated<\/span><span class="detail-value">(?:<time[^>]*>([^<]+)<\/time>|([^<]+))<\/span>/i,
      'Last updated</span><span class="detail-value"><time datetime="' + (dateInfo.iso || "") + '">' + dateInfo.display + "</time></span>"
    );
  }

  /* visible line under the hero description */
  if (dateInfo && out.indexOf('class="tool-updated"') === -1) {
    const line =
      '<p class="tool-updated"><i class="fa-solid fa-clock-rotate-left"aria-hidden="true"></i>Last updated <time datetime="' +
      (dateInfo.iso || "") + '">' + dateInfo.display + "</time></p>";
    out = out.replace(
      /(<div class="hero-main">[\s\S]*?<h1>[\s\S]*?<\/h1>\s*<p[^>]*>[\s\S]*?<\/p>)(\s*)<\/div>/,
      function (m, head, ws) { return head + line + "</div>"; }
    );
  }

  /* enrich existing JSON-LD and sync the modified date (never move it backwards) */
  out = mapLd(out, function (o) {
    if (!o || typeof o !== "object") return;
    const t = o["@type"];
    if (t === "BreadcrumbList") {
      o["@id"] = url + "#breadcrumb";
    } else if (t === "SoftwareApplication") {
      if (!o["@id"]) o["@id"] = url + "#software";
      o.isAccessibleForFree = true;
      o.inLanguage = "en";
      o.browserRequirements = "Requires JavaScript. Requires HTML5.";
      o.applicationSuite = "Troolify";
      if (iso) o.dateModified = laterDate(o.dateModified, iso);
      if (o.publisher && typeof o.publisher === "object") o.publisher["@id"] = ORG_ID;
    } else if (t === "Article") {
      if (!o["@id"]) o["@id"] = url + "#article";
      o.inLanguage = "en";
      o.isAccessibleForFree = true;
      if (iso) o.dateModified = laterDate(o.dateModified, iso);
      if (o.author && typeof o.author === "object" && o.author.name) {
        o.author = Object.assign({ "@type": "Organization" }, o.author);
      }
      if (o.publisher && typeof o.publisher === "object") o.publisher["@id"] = ORG_ID;
    } else if (t === "HowTo") {
      o.inLanguage = "en";
      if (!o["@id"]) o["@id"] = url + "#howto";
    } else if (t === "FAQPage") {
      o.inLanguage = "en";
      if (!o["@id"]) o["@id"] = url + "#faq";
    }
  });

  /* add the WebPage node once */
  if (!hasLdType(out, "WebPage")) {
    const page = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": url + "#webpage",
      url: url,
      name: title,
      description: description,
      isPartOf: { "@id": SITE_ID },
      about: { "@id": url + "#software" },
      breadcrumb: { "@id": url + "#breadcrumb" },
      primaryImageOfPage: { "@type": "ImageObject", url: OG_IMAGE, width: 1200, height: 630 },
      inLanguage: "en",
      isAccessibleForFree: true
    };
    if (iso) page.dateModified = iso;
    out = out.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(page) + "</script></head>");
  }

  return out;
}

function pageTypeFor(file) {
  const base = path.basename(file, ".html").toLowerCase();
  if (base === "contact") return "ContactPage";
  if (base === "about") return "AboutPage";
  return "WebPage";
}

function upgradeStaticPage(html, file) {
  const url = getCanonical(html) || BASE + "/";
  const title = getTitle(html);
  const description = getDescription(html);
  const isRedirect = /http-equiv="refresh"/i.test(html);
  if (isRedirect) return html;

  let out = dedupeSiteGraphs(html);

  /* enrich an existing WebSite node with the shared @id + publisher */
  out = mapLd(out, function (o) {
    if (o && o["@type"] === "WebSite") {
      if (!o["@id"]) o["@id"] = SITE_ID;
      if (!o.publisher) o.publisher = { "@id": ORG_ID };
    }
  });

  const hasSite = hasLdType(out, "WebSite");
  const hasPage = hasLdType(out, "WebPage") || hasLdType(out, "ContactPage") || hasLdType(out, "AboutPage");
  if (hasPage) return out;

  const type = pageTypeFor(file);
  const label = title.replace(/\s*[-|].*$/, "").trim() || title;
  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": url + "#breadcrumb",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: BASE + "/" },
      { "@type": "ListItem", position: 2, name: label, item: url }
    ]
  };
  const page = {
    "@type": type,
    "@id": url + "#webpage",
    url: url,
    name: title,
    description: description,
    isPartOf: { "@id": SITE_ID },
    breadcrumb: { "@id": url + "#breadcrumb" },
    primaryImageOfPage: { "@type": "ImageObject", url: OG_IMAGE, width: 1200, height: 630 },
    inLanguage: "en",
    isAccessibleForFree: true,
    publisher: { "@id": ORG_ID }
  };
  const nodes = hasSite ? [ORG, page, breadcrumb] : [WEBSITE, ORG, page, breadcrumb];
  const graph = {
    "@context": "https://schema.org",
    "@graph": nodes.map(function (node) {
      const copy = Object.assign({}, node);
      delete copy["@context"];
      return copy;
    })
  };
  return out.replace(/<\/head>/i, '<script type="application/ld+json">' + JSON.stringify(graph) + "</script></head>");
}

function main() {
  const files = walk(ROOT);
  let headChanged = 0, toolChanged = 0, staticChanged = 0;
  for (const file of files) {
    const before = fs.readFileSync(file, "utf8");
    let out = headUpgrade(before);
    if (out !== before) headChanged++;

    const rel = path.relative(ROOT, file).split(path.sep).join("/");
    const isToolLeaf = /^tools\/[^/]+\/[^/]+\.html$/i.test(rel) && !/\/index\.html$/i.test(rel);

    if (isToolLeaf) {
      const next = upgradeToolPage(out);
      if (next !== out) { out = next; toolChanged++; }
    } else {
      const next = upgradeStaticPage(out, file);
      if (next !== out) { out = next; staticChanged++; }
    }

    if (out !== before) {
      // drop the marker so the minify pipeline re-minifies the touched page
      out = out.replace(/\n?<!-- data-minimized -->\s*$/, "");
      fs.writeFileSync(file, out, "utf8");
    }
  }
  console.log("head/metas updated: " + headChanged);
  console.log("tool pages upgraded: " + toolChanged);
  console.log("static pages upgraded: " + staticChanged);
}

main();
