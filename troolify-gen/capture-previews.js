/* Tool preview capture using Playwright Firefox (no Chrome).
 * Usage:
 *   node troolify-gen/capture-previews.js --start=0 --end=100 [--force]
 * Serves the repo over http://127.0.0.1:8123 with data-layout="tool" neutralised
 * so the dashboard sidebars stay out of the shot, then screenshots each tool's
 * .panel.clean and converts it to WebP.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { firefox } = require("playwright");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");
const PORT = 8123;
const OUT_DIR = path.join(ROOT, "assets", "images", "tool-previews");
const MANIFEST = path.join(OUT_DIR, "manifest.json");

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] === undefined ? true : m[2]] : [a, true];
  })
);
const START = Number(args.start || 0);
const END = Number(args.end || Infinity);
const FORCE = !!args.force;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function loadTools() {
  const src = fs.readFileSync(path.join(ROOT, "assets", "js", "tools-data-slim.js"), "utf8");
  const ctx = { window: {} };
  vm.runInNewContext(src, ctx);
  return ctx.window.TOOLS_SLIM;
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let urlPath;
      try {
        urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      } catch {
        res.writeHead(400);
        return res.end("bad request");
      }
      if (urlPath === "/") urlPath = "/index.html";
      const fp = path.join(ROOT, urlPath);
      if (!fp.startsWith(ROOT)) {
        res.writeHead(403);
        return res.end("forbidden");
      }
      fs.readFile(fp, (err, buf) => {
        if (err) {
          res.writeHead(404, { "Content-Type": "text/plain" });
          return res.end("not found");
        }
        const type = MIME[path.extname(fp).toLowerCase()] || "application/octet-stream";
        if (type.startsWith("text/html")) {
          let html = buf.toString("utf8");
          html = html.replace(/data-layout="tool"/g, 'data-layout="preview"');
          buf = Buffer.from(html, "utf8");
        }
        res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
        res.end(buf);
      });
    });
    server.listen(PORT, "127.0.0.1", () => resolve(server));
  });
}

function loadManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  } catch {
    return {};
  }
}

async function main() {
  const tools = loadTools();
  const slice = tools.slice(START, END);
  console.log(`capture range ${START}..${Math.min(END, tools.length)} of ${tools.length} (${slice.length} tools)`);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const manifest = loadManifest();
  const server = await startServer();
  const browser = await firefox.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 800 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  let page = await context.newPage();
  page.on("dialog", (d) => d.dismiss().catch(() => {}));

  let captured = 0;
  let skipped = 0;
  const failures = [];

  for (let i = 0; i < slice.length; i++) {
    const t = slice[i];
    const href = t.href;
    const relDir = path.posix.dirname(href).replace(/^tools\/?/, "");
    const slug = path.posix.basename(href, ".html");
    const outRel = path.posix.join("assets/images/tool-previews", relDir, slug + ".webp");
    const outAbs = path.join(ROOT, outRel.split("/").join(path.sep));
    const imgUrl = "https://f9xr.org/troolify/" + outRel;
    const alt = `${t.name} tool screenshot on Troolify`;
    const caption = `${t.name} running entirely in your browser on Troolify.`;

    const entry = {
      href,
      name: t.name,
      desc: t.desc || "",
      category: t.category || "",
      image: outRel,
      url: imgUrl,
      alt,
      caption,
    };

    if (fs.existsSync(outAbs) && !FORCE) {
      manifest[href] = entry;
      skipped++;
      continue;
    }

    try {
      fs.mkdirSync(path.dirname(outAbs), { recursive: true });
      let resp;
      try {
        resp = await page.goto(`http://127.0.0.1:${PORT}/${href}`, {
          waitUntil: "load",
          timeout: 25000,
        });
      } catch {
        resp = await page.goto(`http://127.0.0.1:${PORT}/${href}`, {
          waitUntil: "domcontentloaded",
          timeout: 20000,
        });
      }
      if (resp && resp.status() >= 400) throw new Error("http " + resp.status());
      await page.waitForTimeout(450);
      await page
        .addStyleTag({
          content:
            "html{scrollbar-width:none}::-webkit-scrollbar{display:none}" +
            ".navbar,.mobile-menu,.mobile-menu-btn,.nav-search-btn,.search-modal,.dash-sidebar-toggle,.dash-sidebar-overlay,.back-to-top{display:none!important}" +
            "body{padding-top:0!important}",
        })
        .catch(() => {});
      await page.waitForTimeout(150);
      let target = page.locator(".panel.clean").first();
      if ((await target.count()) === 0) target = page.locator(".panel").first();
      if ((await target.count()) === 0) target = page.locator("main").first();
      const png = await target.screenshot({ type: "png", animations: "disabled", timeout: 20000 });
      const meta = await sharp(png).metadata();
      if (args.debug) console.log(`  shot ${meta.width}x${meta.height} for ${href}`);
      entry.sw = meta.width;
      entry.sh = meta.height;
      let src = sharp(png);
      let cw = meta.width;
      let ch = meta.height;
      if (meta.height / meta.width > 1.4) {
        ch = Math.min(meta.height, Math.max(1, Math.round(meta.width / 1.5)));
        src = src.extract({ left: 0, top: 0, width: meta.width, height: ch });
      }
      const scale = Math.min(1120 / cw, 720 / ch, 1.2);
      const w = Math.max(1, Math.round(cw * scale));
      const h = Math.max(1, Math.round(ch * scale));
      const resized = await src.resize({ width: w, height: h, fit: "inside" }).png().toBuffer();
      await sharp({
        create: { width: 1200, height: 800, channels: 4, background: { r: 31, g: 22, b: 51, alpha: 1 } },
      })
        .composite([{ input: resized, gravity: "center" }])
        .webp({ quality: 82 })
        .toFile(outAbs);
      manifest[href] = entry;
      captured++;
      if (captured % 10 === 0) fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
      console.log(`ok ${captured + skipped}/${slice.length} ${href}`);
    } catch (e) {
      failures.push({ href, error: String(e && e.message ? e.message : e) });
      console.log(`FAIL ${href} :: ${e.message || e}`);
      try {
        await page.close();
      } catch {}
      page = await context.newPage();
      page.on("dialog", (d) => d.dismiss().catch(() => {}));
    }
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  await browser.close();
  server.close();
  console.log(`done captured=${captured} skipped=${skipped} failed=${failures.length}`);
  if (failures.length) {
    console.log("failures:");
    failures.forEach((f) => console.log("  " + f.href + " :: " + f.error));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
