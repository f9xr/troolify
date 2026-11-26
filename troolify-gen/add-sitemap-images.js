/* Add <image:image> entries to sitemap.xml from the tool preview manifest. */
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const smPath = path.join(ROOT, "sitemap.xml");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "images", "tool-previews", "manifest.json"), "utf8"));

const byLoc = {};
for (const e of Object.values(manifest)) byLoc[e.url] = e;

let sm = fs.readFileSync(smPath, "utf8");
if (!/xmlns:image=/.test(sm)) {
  sm = sm.replace(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'
  );
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
let added = 0;
let found = 0;
sm = sm.replace(/<url>[\s\S]*?<\/url>/g, (block) => {
  const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1];
  const e = loc && byLoc[loc];
  if (!e) return block;
  found++;
  if (block.includes("<image:image>")) return block;
  const img =
    "\n    <image:image>\n" +
    "      <image:loc>" + esc(e.url) + "</image:loc>\n" +
    "      <image:title>" + esc(e.name + " - Troolify") + "</image:title>\n" +
    "      <image:caption>" + esc(e.caption) + "</image:caption>\n" +
    "    </image:image>";
  added++;
  return block.replace(/\s*<\/url>$/, img + "\n  </url>");
});

fs.writeFileSync(smPath, sm, "utf8");
console.log("sitemap image entries added=" + added + " tool urls matched=" + found + " manifest=" + Object.keys(byLoc).length);
