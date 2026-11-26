/* ============================================================================
   Troolify - Shared Layout Injector
   ----------------------------------------------------------------------------
   Auto-injects the site header, CTA and footer into every page so navigation
   and footer markup stay DRY (single source of truth).

   A single design is used everywhere (matching index.html):

     • Header - dark navbar + mobile menu (style.css / site-shell.css)
     • CTA - conversion band injected just above the footer
     • Footer - rich brand footer (Tailwind utilities in tailwind.css)

   The CTA is skipped on pages that already ship their own (e.g. index.html,
   which has a static  .final-cta  section).

   Include this script on every page with (adjust the path for subfolders):

       <script src="assets/js/layout.min.js" defer></script>

   Relative links (home / tools catalog / anchors) are resolved automatically
   from the current page's directory depth.
   ============================================================================ */

(function () {
    "use strict";

    /* ------------------------------------------------------------------------
       Small helpers
       ------------------------------------------------------------------------ */

    function onReady(fn) {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", fn);
        } else {
            fn();
        }
    }

    // Site base path. Troolify is deployed to GitHub Pages as a project site,
    // so every JS-computed link must be rooted at /troolify/ - a relative
    // "../" chain breaks there because the project folder counts as a level.
    var SITE_BASE = "/troolify/";

    function rootPrefix() {
        var path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
        if (path === "/troolify" || path.indexOf("/troolify/") === 0) return SITE_BASE;
        /* Local preview served from the repo root: fall back to relative paths. */
        var dirs = window.location.pathname.split("/").filter(Boolean);
        dirs.pop(); // drop the file name
        return dirs.map(function () { return "../"; }).join("");
    }

    // "Featured On" directory badges (ProductBurst, Pro Launch, Nick Launches,
    // PeerPush, LiftOff) shown in the header dropdown + mobile menu, moving as
    // a marquee. Each badge link is duplicated in the track to loop seamlessly.
    var featuredBadges =
        '<a class="badge-link" href="https://productburst.com/product/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://3188a5210b07f4ad511bbcdc967bc67b.cdn.bubble.io/f1747781918344x939992978866771600/pB-Badge.png" alt="Featured on ProductBurst" width="160" height="50" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://prolaunch.net" target="_blank" rel="noopener noreferrer" title="Pro Launch Featured Badge">' +
            '<img src="https://prolaunch.net/images/badges/featured-dark.svg" alt="Pro Launch Featured Badge" width="240" height="52" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://nicklaunches.com/products/troolify/?utm_source=f9xr.org&utm_medium=badge&utm_campaign=featured" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://nicklaunches.com/badges/featured-dark.png" alt="Troolify on Nick Launches" width="244" height="56" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://peerpush.com/p/troolify-ulpu" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://peerpush.com/p/troolify-ulpu/badge.png" alt="Troolify on PeerPush" width="230" height="56" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://lift-off.sh/p/troolify" target="_blank" rel="noopener noreferrer" title="LiftOff launch badge">' +
            '<img src="https://lift-off.sh/images/badges/badgeLaunchedDarkBAR.webp" alt="LiftOff launch badge" width="200" height="56" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://auraplusplus.com/projects/troolify-online-tools-hub" target="_blank" rel="noopener" title="View this project on Aura++">' +
            '<img src="https://auraplusplus.com/images/badges/featured-on-light.svg" alt="Featured on Aura++" width="265" height="58" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://launchpadly.co/startup/troolify?ref=badge" target="_blank" rel="noopener noreferrer" data-launchpadly-badge="troolify" data-launchpadly-badge-variant="minimal">' +
            '<img src="https://launchpadly.co/embed/badges/startup/troolify.svg?variant=minimal" alt="Launchpadly Startup Directory" width="220" height="28" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://submitaitools.org" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://submitaitools.org/static_submitaitools/images/submitaitools.png" alt="Submit AI Tools" width="200" height="60" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://code.market?code.market=verified" target="_blank" rel="noopener noreferrer" title="ai tools code.market">' +
            '<img src="https://code.market/assets/manage-product/featured-logo-dark.svg" alt="ai tools code.market" width="200" height="50" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://newtool.site/item/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://newtool.site/badges/newtool-dark.svg" alt="Featured on NewTool.site" width="210" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://navifyai.com/" target="_blank" rel="noopener">' +
            '<img src="https://navifyai.com/static/img/badge-dark.svg" alt="Featured on NavifyAI.com - AI Tools Directory" width="200" height="50" loading="lazy" decoding="async" />' +
        '</a>' +
        '<span class="badge-link">' +
            '<a href="https://www.stork.ai/" rel="nofollow" title="Stork Verified — stork.ai AI tools directory"><img src="https://www.stork.ai/badge/verified-dark.svg" alt="Stork Verified — stork.ai AI tools directory" width="216" height="44" loading="lazy" decoding="async" /></a>' +
        '</span>' +
        '<a class="badge-link" href="https://makerhunt.io/project/troolify" target="_blank" rel="noopener noreferrer" title="Featured on MakerHunt">' +
            '<img src="https://makerhunt.io/badges/makerhunt-badge-dark.svg" alt="Featured on MakerHunt" width="200" height="60" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://daniellaunches.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://daniellaunches.com/badge-dark.svg" alt="Featured on DanielLaunches" width="220" height="48" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://sidehunt.io/project/troolify" target="_blank" rel="noopener noreferrer" title="View project on Sidehunt">' +
            '<img src="https://sidehunt.io/badges/sidehunt-badge-dark.svg" alt="Featured on Sidehunt" width="200" height="60" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://www.launchit.site/launches/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://www.launchit.site/badges/launchit-dark.svg" alt="Troolify - Featured on Launchit" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://www.scrolllaunch.com/products/troolify?ref=badge" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://www.scrolllaunch.com/api/badge/troolify?variant=featured&theme=light" alt="Troolify - Featured on ScrollLaunch" width="220" height="48" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://similarlabs.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://similarlabs.com/similarlabs-embed-badge-light.svg" alt="Featured on SimilarLabs" width="127" height="43" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://saaspa.ge/product/cmtrcv79b000lkz04oe9z27o9" target="_blank" rel="nofollow">' +
            '<img src="https://saaspa.ge/api/embed/product/cmtrcv79b000lkz04oe9z27o9/badge.png?theme=black" alt="Featured on Saaspa.ge" width="200" height="60" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://viberank.dev/apps/Troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://viberank.dev/badge?app=Troolify&theme=dark" alt="Troolify on VibeRank" width="200" height="50" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://launchzone.co/p/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://launchzone.co/badge.svg?theme=dark" alt="Featured on LaunchZone" width="154" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://www.techtrendin.com/products/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://www.techtrendin.com/badges/featured-dark.png" alt="Featured on TechTrendin" width="173" height="52" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://buildlist.io/tool/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://buildlist.io/badge.svg" alt="Featured on Buildlist" width="80" height="40" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://web-review.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://web-review.com/badge.png" alt="Featured on Web Review" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://devtool.io" target="_blank" rel="noopener noreferrer" style="display:inline-flex;height:54px;line-height:normal;background-color:#a8d63a;color:#fff;text-decoration:none;text-transform:uppercase;justify-content:center;align-items:center;padding-right:13px;padding-left:13px;border-radius:5px">Listed on DevTool.io</a>' +
        '<a class="badge-link" href="https://aitoolzaar.com/tool/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://aitoolzaar.com/badge.svg" alt="Featured on AI Tool Zaar" width="220" height="64" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://tooldisk.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://tooldisk.com/badge/badge_dark.svg" alt="Featured on ToolDisk.com" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://aitoolhunt.co/item/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://aitoolhunt.co/badge-listed-dark.svg" alt="Listed on AIToolHunt" width="234" height="58" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://mydirs.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://mydirs.com/badges/dark.svg" alt="Featured on Mydirs" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://mossai.org" target="_blank" rel="noopener noreferrer" title="MossAI Tools">MossAI Tools</a>' +
        '<a class="badge-link" href="https://deeplaunch.io" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://deeplaunch.io/badge/badge_dark.svg" alt="Featured on DeepLaunch.io" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://superlaunchlist.com?ref=https%3A%2F%2Ff9xr.org%2Ftroolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://superlaunchlist.com/badge.svg" alt="Featured on SuperLaunch List" width="174" height="42" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://www.tinyshelf.co/?ref=f9xr.org" target="_blank" rel="noopener noreferrer" title="Featured on tinyshelf">' +
            '<img src="https://www.tinyshelf.co/badge/tinyshelf-badge-dark-f4d1216a.svg" alt="Featured on tinyshelf" width="216" height="64" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://lemonlaunch.dev/productivity/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://lemonlaunch.dev/badge/lemonlaunch-badge-dark.svg" alt="Featured on LemonLaunch" width="188" height="56" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://publishyoursaas.com" target="_blank" rel="noopener noreferrer" data-publishyoursaas-badge="manual-submission">' +
            '<img src="https://publishyoursaas.com/publishyoursaas-badge.svg" alt="Listed on PublishYourSaaS" width="240" height="60" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://navfolders.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://navfolders.com/badge/nav_dark.svg" alt="NavFolders" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://launchstag.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://launchstag.com/badge-light.svg" alt="Featured on Launchstag" width="198" height="62" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://creatorstoolbox.com" target="_blank" rel="noopener noreferrer" title="Featured on Creators Toolbox">' +
            '<img src="https://creatorstoolbox.com/badges/featured-on-creators-toolbox.svg" alt="Featured on Creators Toolbox" width="200" height="54" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://launch01.com/projects/troolify?utm_source=badge" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://r2.direasy-multi-tenant.focusapps.app/uploads/616d0b1a-3979-4b8c-94d1-b4f1fedd3ead/1782997259567/w4wbn1tx1uj/featured-on-dark.svg" alt="Featured on Launch01" width="198" height="44" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://smolstartup.com/projects/troolify?utm_source=badge" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://smolstartup.com/smolstartup/images/badges/featured-on-dark.svg" alt="Featured on Smol Startup" width="198" height="44" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://buildrship.xyz/products/troolify" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://buildrship.xyz/assets/featured-on-buildrship.png" alt="Featured on Buildrship" width="130" height="46" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://findyoursaas.com/tool/troolify" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none;display:inline-block;line-height:1;">' +
            '<span style="display:flex;align-items:center;background-color:#374151;border:1px solid #4B5563;border-radius:6px;padding:6px 10px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;box-shadow:0 2px 4px -1px rgba(0,0,0,.2);transition:transform .2s ease,box-shadow .2s ease;line-height:1;white-space:nowrap;">' +
                '<img src="https://findyoursaas.com/fys-logo.png" alt="FYS Logo" width="18" height="18" style="width:18px;height:18px;border-radius:50%;margin-right:6px;display:block;">' +
                '<span style="font-size:12px;font-weight:500;color:#F3F4F6;white-space:nowrap;">Featured on FYS</span>' +
            '</span>' +
        '</a>' +
        '<a class="badge-link" href="https://shipstry.com/" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://shipstry.com/badges/featured.svg" alt="Featured on Shipstry" width="220" height="52" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://curlship.com" target="_blank" rel="noopener noreferrer">' +
            '<img src="https://curlship.com/badge.svg" alt="Listed on CurlShip" width="120" height="20" loading="lazy" decoding="async" />' +
        '</a>' +
        '<a class="badge-link" href="https://nav-ai.net/" target="_blank" rel="noopener noreferrer" title="Nav - AI" style="display:inline-flex;height:44px;line-height:normal;align-items:center;background-color:#374151;border:1px solid #4B5563;border-radius:6px;padding:0 12px;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;text-decoration:none;color:#F3F4F6;font-size:12px;font-weight:500;white-space:nowrap;">Nav - AI</a>';

    /* ------------------------------------------------------------------------
       Dashboard right-sidebar builder
       Generates the right sidebar content per page type inside the dashboard.

         • Tool page  -> quick actions + tool details + related tools mini-list
         • Catalog    -> category info + related categories ("browse more")

       Depends on window.TOOLS / window.CATEGORIES (loaded lazily as needed).
       ------------------------------------------------------------------------ */

    function countCategoryTools(cats) {
        var tools = window.TOOLS || [];
        var count = {};
        cats.forEach(function (c) { count[c.folder] = 0; });
        tools.forEach(function (t) {
            var cat = t.category;
            if (cat && count[cat] !== undefined) count[cat]++;
        });
        return count;
    }

    function findCategory(folder) {
        var cats = window.CATEGORIES || [];
        for (var i = 0; i < cats.length; i++) {
            if ((cats[i].folder || "").toLowerCase() === (folder || "").toLowerCase()) return cats[i];
        }
        return null;
    }

    function currentToolName() {
        var path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
        var segs = path.split("/").filter(Boolean);
        var fname = segs[segs.length - 1] || "";
        return fname === "index.html" ? "" : fname;
    }

    function buildRightSidebar(sidebar, prefix) {
        var isToolPage = !!document.querySelector(".tool-head.hero");

        /* Load recent-tools.js for the Recently Used panel. */
        loadRecentToolsScript();

        /* Load tool data before building related lists. */
        loadToolsDataForSidebar(function () {
            var tools = window.TOOLS || [];
            var cats = window.CATEGORIES || [];

            var html = "";

            if (isToolPage) {
                // Category context from the current folder path.
                var path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
                var segs = path.split("/").filter(Boolean);
                var toolsIdx = -1;
                for (var i = 0; i < segs.length; i++) { if (segs[i] === "tools") { toolsIdx = i; break; } }
                var catSeg = toolsIdx > -1 ? segs[toolsIdx + 1] : "";
                var catFolder = catSeg ? catSeg.charAt(0).toUpperCase() + catSeg.slice(1) : "";
                var catInfo = findCategory(catFolder);

                // Current tool filename (e.g. "word-counter.html").
                var cname = currentToolName();

                // --- Recently Used tools ------------------------------------
                var recentTools = (window.TroolifyRecent ? window.TroolifyRecent.get() : [])
                    .filter(function (r) { return r.href && r.href.split("/").pop() !== cname; });
                if (recentTools.length) {
                    var rr = '<div class="dash-rs-panel">' +
                                '<div class="panel-title"><i class="fa-solid fa-clock-rotate-left"></i>Recently Used</div>' +
                                '<div class="dash-related-mini">';
                    recentTools.forEach(function (r) {
                        rr += '<a class="dash-related-mini-card" href="' + resultHrefForSidebar(r.href) + '">' +
                                    '<span class="rmm-icon"><i class="' + (r.icon || "fa-solid fa-wrench") + '"></i></span>' +
                                    '<span class="rmm-name">' + r.name + '</span>' +
                                    '<span class="rmm-arrow"><i class="fa-solid fa-arrow-right"></i></span>' +
                                '</a>';
                    });
                    rr += '</div></div>';
                    html += rr;
                }

                // --- Quick actions -----------------------------------------
                html += '<div class="dash-rs-panel">' +
                            '<div class="panel-title"><i class="fa-solid fa-bolt"></i>Quick Actions</div>' +
                            '<div class="dash-rs-actions">' +
                                '<button type="button" class="rt-btn" id="rsShare"><i class="fa-solid fa-share-nodes"></i>Share</button>' +
                                '<button type="button" class="rt-btn" id="rsEmbed"><i class="fa-solid fa-code"></i>Embed Tool</button>' +
                                '<a class="rt-btn" href="' + prefix + 'pages/feedback.html"><i class="fa-solid fa-comment"></i>Feedback</a>' +
                            '</div>' +
                        '</div>';

                // --- Translate This Page widget ---------------------------------
                // Self-hosted translator (translate-widget.js) - replaces the
                // deprecated Google TranslateElement widget (shutdown 2026-10-01).
                html += '<div class="dash-rs-panel dash-rs-translate" translate="no" aria-label="Translate this page">' +
                            '<div class="panel-title"><i class="fa-solid fa-language"></i>Translate This Page</div>' +
                            '<div class="ttl-hint">Choose a language to translate the page instantly.</div>' +
                            '<div class="ttl-select-wrap">' +
                                '<select id="ttlLang" class="ttl-select" aria-label="Choose language"></select>' +
                            '</div>' +
                            '<div class="ttl-actions">' +
                                '<button type="button" class="ttl-btn ttl-btn-reset" id="ttlReset" hidden><i class="fa-solid fa-rotate-left"></i>Back to English</button>' +
                            '</div>' +
                            '<div class="ttl-status" id="ttlStatus" hidden></div>' +
                        '</div>';

                // --- Category badge -----------------------------------------
                if (catFolder) {
                    html += '<div class="dash-rs-panel">' +
                                '<div class="panel-title"><i class="fa-solid fa-folder-open"></i>Browse ' + (catInfo ? (catInfo.name || catFolder) : catFolder + " Tools") + '</div>' +
                                '<a class="dash-rs-cat-badge" href="' + prefix + 'tools/' + catFolder.toLowerCase() + '/">' +
                                    '<i class="fa-solid fa-folder"></i>' + (catInfo ? (catInfo.name || catFolder) : catFolder + " Tools") +
                                '</a>' +
                            '</div>';
                }

                // --- Tool details (from hero-details if present) ------------
                var details = document.querySelector(".hero-details .tool-details");
                if (details) {
                    var rows = details.querySelectorAll(".detail-row");
                    if (rows.length) {
                        var det = '<div class="dash-rs-panel">' +
                                    '<div class="panel-title"><i class="fa-solid fa-circle-info"></i>Tool Details</div>';
                        rows.forEach(function (row) {
                            var lbl = row.querySelector(".detail-label") || null;
                            var val = row.querySelector(".detail-value") || null;
                            det += '<div class="dash-rs-detail-row">' +
                                        '<span class="dash-rs-detail-label">' + (lbl ? lbl.innerHTML : "") + '</span>' +
                                        '<span class="dash-rs-detail-value">' + (val ? val.innerHTML : "") + '</span>' +
                                    '</div>';
                        });
                        det += '</div>';
                        html += det;
                    }
                }

                // --- Related tools (same category) ---------------------------
                var related = tools.filter(function (t) {
                    return (t.category || "").toLowerCase() === (catFolder || "").toLowerCase() &&
                           (t.href || "").split("/").pop() !== cname;
                }).slice(0, 7);
                if (related.length) {
                    var rel = '<div class="dash-rs-panel">' +
                                '<div class="panel-title"><i class="fa-solid fa-shapes"></i>More ' + (catFolder || "Tools") + '</div>' +
                                '<div class="dash-related-mini">';
                    related.forEach(function (t) {
                        rel += '<a class="dash-related-mini-card" href="' + resultHrefForSidebar(t.href) + '">' +
                                    '<span class="rmm-icon"><i class="' + (t.icon || "fa-solid fa-wrench") + '"></i></span>' +
                                    '<span class="rmm-name">' + t.name + '</span>' +
                                    '<span class="rmm-arrow"><i class="fa-solid fa-arrow-right"></i></span>' +
                                '</a>';
                    });
                    rel += '</div></div>';
                    html += rel;
                }
            } else {
                // --- Catalog page: category info + browse categories ---------
                var count = countCategoryTools(cats);
                var folders = [];
                cats.forEach(function (c) {
                    if (count[c.folder] > 0) folders.push(c);
                });

                html += '<div class="dash-rs-panel">' +
                            '<div class="panel-title"><i class="fa-solid fa-compass"></i>Browse</div>' +
                            '<div class="dash-related-mini">';
                folders.slice(0, 9).forEach(function (c) {
                    html += '<a class="dash-related-mini-card" href="' + prefix + 'tools/' + c.folder.toLowerCase() + '/">' +
                                '<span class="rmm-icon"><i class="' + (c.icon || "fa-solid fa-wrench") + '"></i></span>' +
                                '<span class="rmm-name">' + (c.name || c.folder) + '</span>' +
                                '<span class="rmm-arrow"><i class="fa-solid fa-arrow-right"></i></span>' +
                            '</a>';
                });
                html += '</div></div>';
            }

            sidebar.innerHTML = html;

            // --- Translate widget init (tool pages only) --------------------
            if (isToolPage) {
                loadTranslateWidgetScript(function () {
                    if (window.TroolifyTranslate) window.TroolifyTranslate.init();
                });
            }

            var shareBtn = document.getElementById("rsShare");
            var embedBtn = document.getElementById("rsEmbed");
            var originalShare = document.getElementById("btnShare");
            var originalEmbed = document.getElementById("btnEmbed");
            if (shareBtn && originalShare) shareBtn.addEventListener("click", function () { originalShare.click(); });
            if (embedBtn && originalEmbed) embedBtn.addEventListener("click", function () { originalEmbed.click(); });
        });
    }

    function resultHrefForSidebar(href) {
        return href && href.indexOf("tools/") === 0 ? rootPrefix() + href : href;
    }

    function loadToolsDataForSidebar(cb) {
        if (window.TOOLS) {
            if (cb) cb();
            return;
        }
        /* Shared pending list (also used by tool-page.js and the search modal)
           prevents duplicate <script> injections while the catalog loads. */
        if (window.__TOOLS_PENDING) {
            if (cb) window.__TOOLS_PENDING.push(cb);
            return;
        }
        window.__TOOLS_PENDING = [cb];
        var s = document.createElement("script");
        s.src = rootPrefix() + "assets/js/tools-data.min.js?v=f09e047b";
        s.onload = s.onerror = function () {
            var list = window.__TOOLS_PENDING || [];
            window.__TOOLS_PENDING = null;
            list.forEach(function (fn) { if (fn) fn(); });
        };
        document.head.appendChild(s);
    }

    function loadRecentToolsScript() {
        if (window.TroolifyRecent) return;
        if (window.__RECENT_TOOLS_LOADED) return;
        window.__RECENT_TOOLS_LOADED = true;
        var s = document.createElement("script");
        s.src = rootPrefix() + "assets/js/recent-tools.min.js";
        document.head.appendChild(s);
    }

    function loadTranslateWidgetScript(cb) {
        if (window.TroolifyTranslate) {
            if (cb) cb();
            return;
        }
        if (window.__TRANSLATE_WIDGET_LOADED) {
            var t = window.setInterval(function () {
                if (window.TroolifyTranslate) {
                    window.clearInterval(t);
                    if (cb) cb();
                }
            }, 50);
            return;
        }
        window.__TRANSLATE_WIDGET_LOADED = true;
        var s = document.createElement("script");
        s.src = rootPrefix() + "assets/js/translate-widget.min.js";
        s.async = true;
        s.onload = s.onerror = function () { if (cb) cb(); };
        document.head.appendChild(s);
    }

    /* Grow.me "faves" widget - the floating bookmark button users can add
       Troolify to. Loaded async so it never blocks first paint, and skipped
       entirely if it has already run (layout.js is deferred, not duplicated).
       The site id is the one issued for this domain; the bootstrap mirrors
       vendor snippet <script data-grow-initializer> by queueing window.growMe
       before the remote main.js arrives. */
    var GROW_FAVES_SITE_ID = "U2l0ZTo1N2RjMWMzMi01N2NiLTRmNzUtYjkzOC0yOTM1NjdkOWU1MWQ=";

    function loadGrowFaves() {
        if (window.__GROW_FAVES_LOADED) return;
        window.__GROW_FAVES_LOADED = true;

        if (!window.growMe) {
            window.growMe = function (e) { window.growMe._.push(e); };
            window.growMe._ = [];
        }

        var s = document.createElement("script");
        s.type = "text/javascript";
        s.src = "https://faves.grow.me/main.js";
        s.defer = true;
        s.setAttribute("data-grow-faves-site-id", GROW_FAVES_SITE_ID);
        document.head.appendChild(s);
    }

    /* ------------------------------------------------------------------------
       Main injection routine
       ------------------------------------------------------------------------ */

    onReady(function () {
        var body = document.body;
        if (!body) return;

        // Avoid double injection if the script is loaded more than once
        // or a page already ships a static header/footer.
        if (document.querySelector(".navbar, .site-header")) return;

        /* --------------------------------------------------------------------
           Dashboard conversion (2-sidebar glasmorphism layout)
           Applied automatically to every body[data-layout="tool"] page (tool +
           catalog pages). Wraps the page <main> into a .dashboard grid with a
           sticky category-nav left sidebar and an auto-generated right sidebar,
           plus a mobile toggle + overlay. No per-page HTML edits are required.
           -------------------------------------------------------------------- */

        var mainEl = document.querySelector("main");
        if (mainEl && !mainEl.id) mainEl.id = "main";
        if (mainEl && document.body.getAttribute("data-layout") === "tool") {
            (function () {
                // Inject dashboard.css if not already present.
                if (!document.querySelector('link[href*="dashboard.css"]')) {
                    var dlink = document.createElement("link");
                    dlink.rel = "stylesheet";
                    dlink.href = rootPrefix() + "assets/css/dashboard.min.css";
                    document.head.appendChild(dlink);
                }

                mainEl.classList.add("dashboard");

                // Wrap all existing main content in the center column.
                var dashMain = document.createElement("div");
                dashMain.className = "dash-main";
                while (mainEl.firstChild) dashMain.appendChild(mainEl.firstChild);
                mainEl.appendChild(dashMain);

                // --- Left sidebar: category nav --------------------------------
                var leftAside = document.createElement("aside");
                leftAside.className = "dash-left";
                leftAside.setAttribute("aria-label", "Category navigation");
                leftAside.innerHTML =
                    '<div class="dash-sidebar-head"><i class="fa-solid fa-layer-group"></i><span>Categories</span></div>' +
                    '<div class="dash-cat-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Filter categories&hellip;" aria-label="Filter categories"></div>' +
                    '<ul class="dash-cat-nav"></ul>' +
                    '<div class="dash-sidebar-foot"><i class="fa-solid fa-shield-halved"></i>100% client-side &middot; private</div>';
                mainEl.insertBefore(leftAside, dashMain);

                // --- Right sidebar: auto-generated content ----------------------
                var rightAside = document.createElement("aside");
                rightAside.className = "dash-right";
                rightAside.setAttribute("aria-label", "Sidebar");
                mainEl.appendChild(rightAside);
                buildRightSidebar(rightAside, rootPrefix());

                // --- Mobile toggle + overlay -------------------------------------
                var toggle = document.createElement("button");
                toggle.type = "button";
                toggle.className = "dash-sidebar-toggle";
                toggle.setAttribute("aria-label", "Open categories");
                toggle.innerHTML = '<i class="fa-solid fa-bars-staggered"></i>';
                var overlay = document.createElement("div");
                overlay.className = "dash-sidebar-overlay";
                overlay.setAttribute("aria-hidden", "true");

                function closeSidebar() {
                    leftAside.classList.remove("open");
                    overlay.classList.remove("open");
                    overlay.setAttribute("aria-hidden", "true");
                    toggle.innerHTML = '<i class="fa-solid fa-bars-staggered"></i>';
                    document.body.style.overflow = "";
                }
                toggle.addEventListener("click", function () {
                    var open = leftAside.classList.toggle("open");
                    overlay.classList.toggle("open", open);
                    overlay.setAttribute("aria-hidden", String(!open));
                    toggle.innerHTML = open
                        ? '<i class="fa-solid fa-xmark"></i>'
                        : '<i class="fa-solid fa-bars-staggered"></i>';
                    document.body.style.overflow = open ? "hidden" : "";
                });
                overlay.addEventListener("click", closeSidebar);
                body.appendChild(toggle);
                body.appendChild(overlay);

                // Load the category nav builder (left sidebar).
                if (!window.dashboardNavLoaded) {
                    window.dashboardNavLoaded = true;
                    var dnav = document.createElement("script");
                    dnav.src = rootPrefix() + "assets/js/dashboard-nav.min.js";
                    dnav.defer = true;
                    document.body.appendChild(dnav);
                }
            })();
        }

        var dirs = window.location.pathname.split("/").filter(Boolean);
        var fileName = dirs[dirs.length - 1] || "";
        var pageDir = dirs.length > 1 ? dirs[dirs.length - 2] : "";
        var prefix = rootPrefix();

        // Absolute (from this page) links to the two key destinations.
        var homeHref = prefix || "./";
        var toolsHref = pageDir === "tools" ? "./" : prefix + "tools/";

        /* --------------------------------------------------------------------
           MAIN theme - dark navbar + mobile menu + footer (style.css)
           -------------------------------------------------------------------- */

        var isToolsActive = pageDir === "tools" || fileName === "tools.html" || fileName === "tools";
        var isAboutActive = fileName === "about.html";

        var headerMain =
            '<header class="navbar" id="navbar">' +
                '<div class="nav-container">' +
                    /* Left-side segmented capsule pill matching reference design */
                    '<div class="nav-capsule" role="navigation" aria-label="Main Navigation">' +
                        '<a href="' + homeHref + '" class="nav-capsule-item' + (!isToolsActive && !isAboutActive ? ' nav-capsule-active' : '') + '">Studio</a>' +
                        '<a href="' + prefix + 'tools/" class="nav-capsule-item' + (isToolsActive ? ' nav-capsule-active' : '') + '">Project <span class="nav-item-count">(198)</span></a>' +
                        '<a href="' + homeHref + '#categories" class="nav-capsule-item">Service</a>' +
                        '<a href="' + prefix + 'pages/about.html" class="nav-capsule-item' + (isAboutActive ? ' nav-capsule-active' : '') + '">Blog</a>' +
                    '</div>' +
                    /* Centered geometric crosshair & quadrant emblem matching reference design */
                    '<a href="' + homeHref + '" class="nav-center-brand" aria-label="Troolify - Home">' +
                        '<svg class="nav-emblem-icon" width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
                            '<path d="M16 2V30M2 16H30" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>' +
                            '<path d="M16 4C22.6274 4 28 9.37258 28 16H16V4Z" fill="#FFFFFF"/>' +
                            '<path d="M16 28C9.37258 28 4 22.6274 4 16H16V28Z" fill="#FFFFFF"/>' +
                        '</svg>' +
                    '</a>' +
                    /* Right-side actions: search + futuristic Menu pill with 4 cyan dots */
                    '<div class="nav-right-actions">' +
                        '<button type="button" class="nav-search-btn" aria-label="Search tools" aria-haspopup="dialog">' +
                            '<i class="fa-solid fa-magnifying-glass"></i>' +
                        '</button>' +
                        '<button type="button" class="nav-menu-pill mobile-menu-btn" aria-label="Toggle menu" aria-expanded="false">' +
                            '<span class="menu-label">Menu</span>' +
                            '<span class="menu-grid-dots" aria-hidden="true">' +
                                '<span class="m-dot"></span><span class="m-dot"></span>' +
                                '<span class="m-dot"></span><span class="m-dot"></span>' +
                            '</span>' +
                        '</button>' +
                    '</div>' +
                '</div>' +
            '</header>' +
            '<div class="mobile-menu" aria-hidden="true">' +
                '<a href="' + homeHref + '">Studio (Home)</a>' +
                '<a href="' + prefix + 'tools/">Project / Tools (198)</a>' +
                '<a href="' + homeHref + '#categories">Service / Categories</a>' +
                '<a href="' + prefix + 'pages/about.html">Blog / About</a>' +
                '<a href="' + prefix + 'pages/contact.html">Support</a>' +
                '<a href="' + toolsHref + '" class="btn btn-primary" style="margin-top: 1rem;">Explore All Tools</a>' +
            '</div>';

        var footerCategories = [
            ["Audio", "Audio Tools"], ["AI", "AI Tools"], ["Coding", "Developer Tools"],
            ["Converters", "Converters"], ["Cooking", "Cooking Tools"], ["Crypto", "Crypto Tools"],
            ["Finance", "Finance Tools"], ["Fun", "Fun & Games"], ["Health", "Health Tools"],
            ["Image", "Image Tools"], ["Math", "Math Tools"], ["Misc", "Misc Tools"], ["PDF", "PDF Tools"],
            ["Prompts", "Prompt Tools"], ["SEO", "SEO & Marketing"], ["Statistics", "Statistics"],
            ["Testing", "Testing Tools"], ["Text", "Text Tools"], ["Time", "Time Tools"], ["Video", "Video Tools"],
            ["YouTube", "YouTube Tools"], ["Construction", "Construction Tools"], ["Color", "Color Tools"], ["Files", "File Tools"], ["HVAC", "HVAC Tools"], ["Units", "Unit Converters"], ["Discord", "Discord Tools"]
        ];
        var footerCatsHtml = "";
        for (var fci = 0; fci < footerCategories.length; fci++) {
            footerCatsHtml += '<a href="' + prefix + 'tools/' + footerCategories[fci][0].toLowerCase() + '/" class="text-sm text-white/80 transition hover:text-[#79628c]">' + footerCategories[fci][1] + '</a>';
        }

        var footerMain =
            '<footer class="tx-footer">' +
                /* Cosmic background artwork layer from assets/images/hero-image-3.webp */
                '<div class="footer-cosmic-bg" style="background-image: url(\'' + prefix + 'assets/images/hero-image-3.webp\');" aria-hidden="true"></div>' +
                '<div class="footer-cosmic-overlay" aria-hidden="true"></div>' +
                /* Full-width canvas - transparent bg so the footer merges with the page content bg */
                '<div class="relative px-6 py-8 sm:px-10 sm:py-9 lg:px-14">' +

                        /* Ambient brand glow - radial accent-blue blobs (DESIGN.md §5) */
                        '<div class="pointer-events-none absolute -top-40 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-[#79628c]/15 blur-[120px]" aria-hidden="true"></div>' +
                        '<div class="pointer-events-none absolute -bottom-32 -right-24 h-72 w-72 rounded-full bg-[#79628c]/10 blur-[100px]" aria-hidden="true"></div>' +

                        /* Subtle grid overlay on the dark canvas (DESIGN.md §5) */
                        '<div class="pointer-events-none absolute inset-0" style="background-image:linear-gradient(rgba(248,249,250,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(248,249,250,0.04) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse 90% 60% at 50% 0%,#000 30%,transparent 75%);mask-image:radial-gradient(ellipse 90% 60% at 50% 0%,#000 30%,transparent 75%)" aria-hidden="true"></div>' +

                        /* --- Top content grid --- */
                        '<div class="relative grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1.15fr] lg:gap-10">' +

                            /* Left column - brand mission */
                            '<div>' +
                                '<a href="' + homeHref + '" class="inline-flex items-center gap-3">' +
                                    '<img src="' + prefix + 'assets/images/logo_nobg.webp" alt="Troolify" class="h-9 w-auto object-contain">' +
                                    '<span class="text-xl font-bold tracking-tight text-white">Troolify</span>' +
                                '</a>' +
                                '<p class="mt-4 max-w-md text-sm leading-[1.7] text-[#ffffff]/90 sm:text-[15px]">Troolify is a privacy-first workspace on the internet where your digital workflows run instantly, securely, and entirely inside your browser.</p>' +
                                '<div class="mt-5 flex flex-col gap-1.5 text-sm text-[#9CA3AF]">' +
                                    '<span>Made by <a href="https://f9xr.org" target="_blank" rel="noopener noreferrer" class="font-medium text-white/80 transition hover:text-[#79628c]">F9XR Team</a></span>' +
                                    '<a href="https://github.com/f9xr/troolify" target="_blank" rel="noopener noreferrer" class="font-medium text-white/80 transition hover:text-[#79628c]">This website is Open Source</a>' +
                                '</div>' +
                            '</div>' +

                            /* Middle column 1 - Company links */
                            '<nav aria-label="Company">' +
                                '<h3 class="text-xs font-semibold uppercase tracking-[0.22em] text-[rgba(255,255,255,.82)]">Company</h3>' +
                                '<ul class="mt-3.5 space-y-2">' +
                                    '<li><a href="' + prefix + 'pages/about.html" class="text-white/80 transition hover:text-[#79628c]">About</a></li>' +
                                    '<li><a href="' + prefix + 'pages/contact.html" class="text-white/80 transition hover:text-[#79628c]">Contact</a></li>' +
                                    '<li><a href="' + prefix + 'pages/feedback.html" class="text-white/80 transition hover:text-[#79628c]">Feedback</a></li>' +
                                    '<li><a href="' + prefix + 'pages/changelogs.html" class="text-white/80 transition hover:text-[#79628c]">Changelogs</a></li>' +
                                    '<li><a href="' + prefix + 'tools/" class="text-white/80 transition hover:text-[#79628c]">Utilities</a></li>' +
                                    '<li><a href="' + prefix + 'pages/sitemap.html" class="text-white/80 transition hover:text-[#79628c]">Sitemap</a></li>' +
                                    '<li><a href="' + prefix + 'pages/accessibility-statement.html" class="text-white/80 transition hover:text-[#79628c]">Accessibility</a></li>' +
                                    '<li><a href="' + prefix + 'press/editorial-policies.html" class="text-white/80 transition hover:text-[#79628c]">Editorial Policies</a></li>' +
'<li><a href="' + prefix + 'pages/privacy-policy.html" class="text-white/80 transition hover:text-[#79628c]">Privacy Policy</a></li>' +
                                    '<li><a href="' + prefix + 'pages/terms.html" class="text-white/80 transition hover:text-[#79628c]">Terms of Service</a></li>' +
                                '</ul>' +
                            '</nav>' +

                            /* Middle column 2 - F9XR network links */
                            '<nav aria-label="F9XR Network">' +
                                '<h3 class="text-xs font-semibold uppercase tracking-[0.22em] text-[rgba(255,255,255,.82)]">F9XR Network</h3>' +
                                '<ul class="mt-3.5 space-y-2">' +
                                    '<li><a href="https://f9xr.org/articles/" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">Articles</a></li>' +
                                    '<li><a href="https://f9xr.org/directories" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">Directories</a></li>' +
                                    '<li><a href="https://f9xr.org/seo-audit-report-skill" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">SEO Auditor SKILL</a></li>' +
                                    '<li><a href="https://f9xr.org/yoprompts" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">YoPrompts</a></li>' +
                                    '<li><a href="https://f9xr.org/boredpup" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">BoredPuP</a></li>' +
                                    '<li><a href="https://f9xr.org/dev9b" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">Dev9b</a></li>' +
                                    '<li><a href="https://f9xr.org/resumio" target="_blank" rel="noopener noreferrer" class="text-white/80 transition hover:text-[#79628c]">Resumio</a></li>' +
                                '</ul>' +
                            '</nav>' +

                            /* Middle column 3 - Follow us social icons */
                            '<nav aria-label="Follow us">' +
                                '<h3 class="text-xs font-semibold uppercase tracking-[0.22em] text-[rgba(255,255,255,.82)]">Follow us</h3>' +
                                '<div class="mt-4 flex flex-wrap gap-2.5">' +
                                    '<a href="https://github.com/f9xr" target="_blank" rel="noopener noreferrer" aria-label="GitHub" class="grid h-10 w-10 place-items-center rounded-xl border border-[#150f23] bg-[#1f1633] text-[#9CA3AF] transition hover:border-[#79628c] hover:text-[#79628c]"><i class="fa-brands fa-github"></i></a>' +
                                    '<a href="https://linkedin.com/company/f9xrteam" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" class="grid h-10 w-10 place-items-center rounded-xl border border-[#150f23] bg-[#1f1633] text-[#9CA3AF] transition hover:border-[#79628c] hover:text-[#79628c]"><i class="fa-brands fa-linkedin"></i></a>' +
                                    '<a href="https://instagram.com/f9xrteam" target="_blank" rel="noopener noreferrer" aria-label="Instagram" class="grid h-10 w-10 place-items-center rounded-xl border border-[#150f23] bg-[#1f1633] text-[#9CA3AF] transition hover:border-[#79628c] hover:text-[#79628c]"><i class="fa-brands fa-instagram"></i></a>' +
                                    '<a href="https://youtube.com/@QuarterlyLIV" target="_blank" rel="noopener noreferrer" aria-label="YouTube" class="grid h-10 w-10 place-items-center rounded-xl border border-[#150f23] bg-[#1f1633] text-[#9CA3AF] transition hover:border-[#79628c] hover:text-[#79628c]"><i class="fa-brands fa-youtube"></i></a>' +
                                    '<a href="https://www.threads.com/@f9xrteam" target="_blank" rel="noopener noreferrer" aria-label="Threads" class="grid h-10 w-10 place-items-center rounded-xl border border-[#150f23] bg-[#1f1633] text-[#9CA3AF] transition hover:border-[#79628c] hover:text-[#79628c]"><i class="fa-brands fa-threads"></i></a>' +
                                '</div>' +
                            '</nav>' +

                            /* Categories nav */
                            '<nav aria-label="Categories">' +
                                '<h3 class="text-xs font-semibold uppercase tracking-[0.22em] text-[rgba(255,255,255,.82)]">Categories</h3>' +
                                '<div class="mt-3.5 grid max-w-[17rem] grid-cols-2 gap-x-4 gap-y-2">' + footerCatsHtml + '</div>' +
                            '</nav>' +
                        '</div>' +

                        /* --- Compact brand wordmark --- */
                        '<div class="relative mt-6 select-none lg:mt-8">' +
                            '<div class="fw-wordmark text-center font-black tracking-tight text-[#79628c]">troolify</div>' +
                        '</div>' +

                        /* --- Bottom baseline metadata --- */
                        '<div class="relative mt-6 flex flex-col items-center justify-between gap-3 border-t border-[#150f23] pt-4 text-xs text-[#9CA3AF] md:flex-row">' +
                            '<p>&copy; 2026 Troolify. All rights reserved.</p>' +
                            '<div class="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">' +
                                '<a href="' + prefix + 'pages/terms.html" class="transition hover:text-[#79628c]">Terms</a>' +
                                '<a href="' + prefix + 'pages/privacy-policy.html" class="transition hover:text-[#79628c]">Privacy Policy</a>' +
                                '<a href="' + prefix + 'pages/contact.html" class="transition hover:text-[#79628c]">Contact</a>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
            '</footer>';

        /* --------------------------------------------------------------------
           CTA band - conversion section injected just above the footer
           (skipped on pages that already ship a static CTA, e.g. index.html)
           -------------------------------------------------------------------- */

        var ctaMain =
            '<section class="tx-cta" aria-label="Call to action">' +
                '<div class="cta-3d">' +
                    '<div class="cta-panel">' +
                        /* Cosmic background image from assets/images/hero-image-3.webp */
                        '<div class="cta-bg-image" style="background-image: url(\'' + prefix + 'assets/images/hero-image-3.webp\');" aria-hidden="true"></div>' +
                        '<div class="cta-overlay-gradient" aria-hidden="true"></div>' +

                        /* Glassmorphism shapes - frosted cyan/white blobs behind the copy */
                        '<div class="cta-blob cta-blob-1" aria-hidden="true"></div>' +
                        '<div class="cta-blob cta-blob-2" aria-hidden="true"></div>' +
                        '<div class="cta-blob cta-blob-3" aria-hidden="true"></div>' +
                        '<div class="cta-blob cta-blob-4" aria-hidden="true"></div>' +

                        '<div class="cta-inner">' +
                            '<h2 class="cta-h2">Simplify Tech Deployments, Optimize <i class="fa-solid fa-circle-nodes" aria-hidden="true"></i> Systems.</h2>' +
                            '<p class="cta-sub">No tech bloat, no manual bottlenecks, just a better way to scale your digital infrastructure.</p>' +
                            '<a href="' + prefix + 'pages/contact.html" class="cta-pill">GET A FREE TECH AUDIT</a>' +
                            '<p class="cta-foot"><i class="fa-solid fa-check" aria-hidden="true"></i>Zero commitment required.</p>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</section>';

        /* --------------------------------------------------------------------
           "Featured On" band - scrolling directory badges injected just above
           the CTA on every page (replaces the old nav dropdown placement).
           -------------------------------------------------------------------- */

        var featuredSection =
            '<section class="tx-featured" aria-label="Featured On">' +
                '<div class="tx-featured-inner">' +
                    '<span class="tx-featured-label">Featured On</span>' +
                    '<div class="featured-marquee">' +
                        '<div class="featured-marquee-track">' + featuredBadges + featuredBadges + '</div>' +
                    '</div>' +
                '</div>' +
            '</section>';

        /* --------------------------------------------------------------------
           Back-to-top button - small floating control, injected on every page
           -------------------------------------------------------------------- */

        var backToTopMarkup =
            '<button type="button" id="backToTop" aria-label="Back to top" class="fixed bottom-5 right-5 z-[1500] hidden h-8 w-8 place-items-center rounded-full bg-[#79628c] text-white shadow-[0_3px_14px_rgba(121,98,140,0.35)] transition hover:bg-[#422082]">' +
                '<svg class="btt-ring" viewBox="0 0 44 44" aria-hidden="true">' +
                    '<circle class="btt-track" cx="22" cy="22" r="20"></circle>' +
                    '<circle class="btt-progress" cx="22" cy="22" r="20"></circle>' +
                '</svg>' +
                '<i class="fa-solid fa-arrow-up btt-icon" aria-hidden="true"></i>' +
            '</button>';

        /* --------------------------------------------------------------------
           Global search modal markup (DESIGN.md §9 Search Modal)
           -------------------------------------------------------------------- */

        var searchModalMarkup =
            '<div class="search-modal" id="searchModal" role="dialog" aria-modal="true" aria-label="Search the tool catalog" aria-hidden="true">' +
                '<div class="search-modal-backdrop"></div>' +
                '<div class="search-modal-panel">' +
                    '<div class="search-modal-input-wrap">' +
                        '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>' +
                        '<input type="text" class="search-modal-input" placeholder="Search the tool catalog\u2026" autocomplete="off" aria-label="Search tools">' +
                        '<button type="button" class="search-modal-close" aria-label="Close search"><i class="fa-solid fa-xmark"></i></button>' +
                    '</div>' +
                    '<div class="search-modal-results"></div>' +
                    '<div class="search-modal-hint">Press <kbd>Ctrl</kbd>+<kbd>K</kbd> to search \u00b7 <kbd>Enter</kbd> to open tool \u00b7 <kbd>Esc</kbd> to close</div>' +
                '</div>' +
            '</div>';

        /* --------------------------------------------------------------------
           Custom styles for the injected CTA + footer wordmark.
           Tailwind utilities are pre-compiled (no build step in this repo), so
           anything new is shipped as plain CSS scoped under .cta-* / .footer-*.
           -------------------------------------------------------------------- */

        var shellStyles =
            '<style>' +
                '/* 2030 Futuristic Capsule Header */.nav-container{max-width:var(--container-max,1280px);margin:0 auto;padding:0 1.5rem;display:flex;justify-content:space-between;align-items:center;position:relative}.nav-capsule{display:inline-flex;align-items:center;gap:4px;padding:4px;border-radius:9999px;background:rgba(21,15,35,0.65);border:1px solid rgba(169,158,224,0.35);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 4px 20px -2px rgba(0,0,0,0.4),inset 0 0 12px rgba(169,158,224,0.08);transition:border-color .25s ease,box-shadow .25s ease}.nav-capsule:hover{border-color:rgba(169,158,224,0.55);box-shadow:0 4px 25px -2px rgba(169,158,224,0.18),inset 0 0 16px rgba(169,158,224,0.12)}.nav-capsule-item{padding:6px 16px;font-size:0.84rem;font-weight:500;color:rgba(255,255,255,0.78);text-decoration:none;border-radius:9999px;transition:all .22s ease;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}.nav-capsule-item:hover{color:#FFFFFF}.nav-capsule-item.nav-capsule-active{background:#FFFFFF;color:#000000;font-weight:700;box-shadow:0 2px 10px rgba(0,0,0,0.35)}.nav-item-count{font-size:0.75rem;opacity:0.65;font-weight:500}.nav-center-brand{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;text-decoration:none;transition:transform .25s ease,filter .25s ease}.nav-center-brand:hover{transform:translateX(-50%) scale(1.08);filter:drop-shadow(0 0 12px rgba(255,255,255,0.7))}.nav-emblem-icon{width:32px;height:32px;display:block}.nav-right-actions{display:flex;align-items:center;gap:0.75rem}.nav-search-btn{width:40px;height:40px;border-radius:9999px;background:rgba(21,15,35,0.65);border:1px solid rgba(169,158,224,0.3);color:#ffffff;display:grid;place-items:center;cursor:pointer;font-size:0.9rem;transition:all .22s ease;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.nav-search-btn:hover{background:rgba(169,158,224,0.15);border-color:rgba(169,158,224,0.6);color:#FFFFFF;transform:scale(1.05);box-shadow:0 0 16px rgba(169,158,224,0.3)}.nav-menu-pill{display:inline-flex;align-items:center;gap:10px;padding:8px 18px;border-radius:9999px;background:rgba(21,15,35,0.65);border:1px solid rgba(169,158,224,0.35);color:#FFFFFF;font-size:0.88rem;font-weight:500;cursor:pointer;transition:all .25s ease;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 4px 18px -2px rgba(0,0,0,0.35),inset 0 0 10px rgba(169,158,224,0.06)}.nav-menu-pill:hover{background:rgba(31,22,51,0.85);border-color:rgba(169,158,224,0.65);transform:translateY(-1px);box-shadow:0 6px 24px -2px rgba(169,158,224,0.25),inset 0 0 15px rgba(169,158,224,0.12)}.nav-menu-pill.is-active{background:rgba(169,158,224,0.2);border-color:#a99ee0;box-shadow:0 0 20px rgba(169,158,224,0.4)}.menu-grid-dots{display:grid;grid-template-columns:repeat(2,4px);gap:3px;align-items:center;justify-content:center}.m-dot{width:4px;height:4px;background:#a99ee0;border-radius:1px;box-shadow:0 0 6px #a99ee0;transition:transform .2s ease,background .2s ease}.nav-menu-pill:hover .m-dot,.nav-menu-pill.is-active .m-dot{background:#c2ef4e;box-shadow:0 0 8px #a99ee0,0 0 14px rgba(169,158,224,0.8);transform:scale(1.15)}.hero-agency-badge{display:inline-flex;align-items:center;gap:8px;padding:7px 18px;border-radius:9999px;background:rgba(21,15,35,0.7);border:1.5px solid rgba(169,158,224,0.45);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);color:#ffffff;font-size:0.84rem;font-weight:600;letter-spacing:0.04em;box-shadow:0 0 20px -2px rgba(169,158,224,0.25),inset 0 0 12px rgba(169,158,224,0.1);margin-bottom:1.5rem;transition:all .3s ease}.hero-agency-badge:hover{border-color:rgba(169,158,224,0.75);box-shadow:0 0 28px rgba(169,158,224,0.4),inset 0 0 18px rgba(169,158,224,0.2);transform:translateY(-2px)}.badge-sparkle{color:#a99ee0;font-size:0.95rem;text-shadow:0 0 8px #a99ee0}.hero-tech-meta{position:absolute;top:2rem;right:2.5rem;z-index:5;text-align:right;font-family:var(--font-primary,monospace);font-size:0.72rem;line-height:1.45;color:rgba(224,242,254,0.65);letter-spacing:0.04em;pointer-events:none}.hero-tech-meta .meta-line-1{display:block;font-weight:600;color:#a99ee0;text-shadow:0 0 10px rgba(169,158,224,0.5)}.hero-tech-meta .meta-line-2{color:rgba(255,255,255,0.6)}.cta-panel{position:relative;overflow:hidden;border-radius:30px;padding:clamp(2.25rem,5vw,3.75rem) clamp(1.5rem,4.5vw,3.5rem);background:#150f23;text-align:center;border:1px solid rgba(169,158,224,0.35);box-shadow:0 20px 60px -15px rgba(0,0,0,0.8),0 0 35px -5px rgba(169,158,224,0.2)}.cta-bg-image{position:absolute;inset:0;width:100%;height:100%;background-size:cover;background-position:center;background-repeat:no-repeat;opacity:0.45;mix-blend-mode:screen;pointer-events:none;filter:saturate(1.25) contrast(1.1)}.cta-overlay-gradient{position:absolute;inset:0;background:radial-gradient(circle at center,rgba(169,158,224,0.15) 0%,rgba(5,7,18,0.85) 85%),linear-gradient(140deg,rgba(169,158,224,0.35) 0%,rgba(66,32,130,0.4) 45%,rgba(31,22,51,0.95) 100%);pointer-events:none}.tx-footer{position:relative;z-index:1;background:#150f23;padding:0;border-top:1px solid rgba(169,158,224,0.18);overflow:hidden}.footer-cosmic-bg{position:absolute;inset:0;width:100%;height:100%;background-size:cover;background-position:center bottom;background-repeat:no-repeat;opacity:0.28;mix-blend-mode:screen;pointer-events:none;filter:saturate(1.3) brightness(0.95);transition:opacity .5s ease}.footer-cosmic-overlay{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 80% 50% at 50% 100%,rgba(102,81,193,0.28) 0%,transparent 70%),linear-gradient(to top,rgba(5,5,10,0.7) 0%,rgba(5,5,10,0.96) 60%,#150f23 100%)}@media(max-width:900px){.nav-capsule-item:nth-child(n+4){display:none}.hero-tech-meta{display:none}}@media(max-width:680px){.nav-capsule{gap:2px;padding:3px}.nav-capsule-item{padding:5px 10px;font-size:0.78rem}.nav-capsule-item .nav-item-count{display:none}.nav-emblem-icon{width:26px;height:26px}.nav-menu-pill{padding:7px 14px;font-size:0.82rem}}.skip-link{position:absolute;left:-9999px;top:0;z-index:9999;display:inline-block;padding:.85rem 1.4rem;background:#79628c;color:#fff;font-size:.9rem;font-weight:700;border-radius:0 0 10px 0;text-decoration:none}' +
                '.skip-link:focus{left:0;outline:3px solid #e3ddff;outline-offset:-3px}' +
                '.cta-panel{position:relative;overflow:hidden;border-radius:30px;padding:clamp(2.25rem,5vw,3.75rem) clamp(1.5rem,4.5vw,3.5rem);background:linear-gradient(140deg,#a99ee0 0%,#422082 42%,#1D4ED8 72%,#172554 100%);text-align:center}' +
                '.cta-blob{position:absolute;border-radius:50%;pointer-events:none}' +
                '.cta-blob-1{width:clamp(200px,30vw,340px);height:clamp(200px,30vw,340px);top:-30%;left:-12%;background:linear-gradient(135deg,rgba(224,242,254,.85),rgba(125,211,252,.2));backdrop-filter:blur(8px);filter:blur(2px)}' +
                '.cta-blob-2{width:clamp(220px,32vw,380px);height:clamp(220px,32vw,380px);bottom:-35%;right:-14%;background:radial-gradient(circle at 35% 35%,rgba(255,255,255,.75),rgba(147,197,253,.12));backdrop-filter:blur(10px);filter:blur(3px)}' +
                '.cta-blob-3{width:clamp(120px,18vw,200px);height:clamp(120px,18vw,200px);top:12%;right:10%;background:rgba(165,243,252,.5);backdrop-filter:blur(12px)}' +
                '.cta-blob-4{width:clamp(100px,14vw,160px);height:clamp(100px,14vw,160px);bottom:8%;left:10%;background:rgba(255,255,255,.28);backdrop-filter:blur(14px)}' +
                '.cta-inner{position:relative;z-index:2;margin:0 auto;max-width:840px;display:flex;flex-direction:column;align-items:center}' +
                '.cta-h2{margin:0;font-size:clamp(1.6rem,4vw,3.1rem);line-height:1.14;font-weight:800;letter-spacing:-.02em;color:#fff;text-wrap:balance}' +
                '.cta-h2 .fa-circle-nodes{display:inline-block;margin:0 .12em;font-size:1.06em;color:#fff;vertical-align:-.06em;text-shadow:0 0 26px rgba(255,255,255,.65)}' +
                '.cta-sub{margin:.95rem auto 0;max-width:560px;font-size:clamp(.95rem,1.9vw,1.12rem);line-height:1.7;color:#e3ddff}' +
                '.cta-pill{margin-top:1.6rem;display:inline-flex;align-items:center;justify-content:center;padding:.95rem 2.3rem;border-radius:999px;background:rgba(31,22,51,.55);border:1px solid rgba(255,255,255,.85);backdrop-filter:blur(8px);color:#fff;font-size:.78rem;font-weight:700;letter-spacing:.15em;text-transform:uppercase;box-shadow:0 18px 40px -16px rgba(21,15,35,.55);transition:transform .25s ease,background .25s ease,box-shadow .25s ease}' +
                '.cta-pill:hover{background:rgba(31,22,51,.78);transform:scale(1.045);box-shadow:0 24px 55px -16px rgba(21,15,35,.65)}' +
                '.cta-pill:focus-visible{outline:2px solid #fff;outline-offset:3px}' +
                '.cta-foot{margin:1.2rem 0 0;display:inline-flex;align-items:center;gap:.5rem;font-size:.8rem;color:#BAE6FD}' +
                '.cta-foot i{width:16px;height:16px;flex-shrink:0;display:inline-grid;place-items:center;border:1px solid rgba(255,255,255,.65);border-radius:999px;font-size:8px;color:#fff}' +

                '.tx-cta{perspective:1400px}' +
                '.cta-3d{position:relative;z-index:0;max-width:1280px;width:calc(100% - 2rem);margin:2.5rem auto 0;border-radius:30px;transition:transform .45s cubic-bezier(.16,1,.3,1),box-shadow .45s ease;box-shadow:0 26px 55px -10px rgba(0,0,0,.6),0 14px 28px -12px rgba(0,0,0,.55)}' +
                '.tx-cta:hover .cta-3d{transform:rotateX(3deg) translateY(-5px) scale(1.005);box-shadow:0 40px 80px -16px rgba(0,0,0,.65),0 20px 40px -16px rgba(0,0,0,.6)}' +

                '.tx-footer{position:relative;z-index:1;background:var(--bg-dark,#150f23);padding:0;border-top:1px solid rgba(255,255,255,.06);overflow-x:hidden;opacity:1;transform:none}' +
                '.tx-footer::-webkit-scrollbar{width:0;height:0;display:none}' +
                '.tx-footer.footer-revealed{opacity:1;transform:none}' +
                /* Footer-reveal shell: the outer .page-reveal layer carries NO background so its bottom
                   padding strip stays transparent, letting the pinned footer show through when the user
                   scrolls to the bottom. The opaque page background lives on the inner .reveal-inner so
                   it starts above the footer and slides up to uncover it. (Its color is applied inline
                   from the page body so it matches the page theme.) */
                '.page-reveal{position:relative;z-index:1;min-height:100vh;pointer-events:none}' +
                '.reveal-inner{min-height:inherit;pointer-events:auto}' +
                '.fw-wordmark{font-size:clamp(3.75rem,13vw,10.5rem);line-height:1;letter-spacing:-.04em;white-space:nowrap}' +
                '.tx-footer a{text-decoration:none}' +
                '.tx-footer a:not(.grid){position:relative}' +
                '.tx-footer a:not(.grid)::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:1px;background:linear-gradient(90deg,#a99ee0,#79628c);transform:scaleX(0);transform-origin:left;transition:transform .28s cubic-bezier(.16,1,.3,1)}' +
                '.tx-footer a:not(.grid):hover::after,.tx-footer a:not(.grid):focus-visible::after{transform:scaleX(1)}' +

                '.btt-ring{position:absolute;inset:0;width:100%;height:100%}' +
                '.btt-ring .btt-track,.btt-ring .btt-progress{fill:none;stroke-width:3}' +
                '.btt-ring .btt-track{stroke:rgba(255,255,255,.18)}' +
                '.btt-ring .btt-progress{stroke:#e3ddff;stroke-linecap:round;transform:rotate(-90deg);transform-origin:center;transition:stroke-dashoffset .15s linear}' +
                '.btt-icon{position:relative;z-index:1;font-size:.72rem}' +
                '#backToTop{position:fixed;bottom:1.25rem;right:1.25rem;z-index:1500;width:2rem;height:2rem;display:grid;place-items:center;border-radius:9999px;background:#79628c;color:#fff;box-shadow:0 3px 14px rgba(121,98,140,.35);cursor:pointer;border:none;padding:0;transition:background .18s ease,transform .18s ease,box-shadow .18s ease}' +
                '#backToTop:hover{background:#422082;transform:translateY(-1px);box-shadow:0 6px 20px rgba(121,98,140,.45)}' +
                '#backToTop:focus-visible{outline:2px solid #a99ee0;outline-offset:2px}' +
                '#backToTop.hidden,body #backToTop.hidden{display:none}' +

                '@media(max-width:640px){.cta-panel{padding:clamp(2rem,12vw,3rem) 1.25rem}.cta-blob-1{left:-35%;top:-18%}.cta-blob-2{right:-35%;bottom:-25%}.cta-h2{font-size:clamp(1.5rem,7vw,2.1rem)}}' +

                '.tx-featured{max-width:1280px;width:calc(100% - 2rem);margin:3rem auto 0;padding:1.5rem 2rem 1.65rem;border:1px solid rgba(255,255,255,.07);border-radius:22px;background:linear-gradient(180deg,rgba(21,15,35,.28),rgba(31,22,51,.12));backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}' +
                '.tx-featured-inner{display:flex;flex-direction:column;align-items:center;gap:1.1rem}' +
                '.tx-featured-label{font-size:.68rem;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:#6C757D}' +
                '.featured-marquee{overflow:hidden;white-space:nowrap;width:100%}' +
                '.featured-marquee:hover .featured-marquee-track,.featured-marquee:focus-within .featured-marquee-track{animation-play-state:paused}' +
                '.featured-marquee-track{display:inline-flex;align-items:center;width:max-content;animation:featured-scroll 32s linear infinite;will-change:transform}' +
                '.featured-marquee-track .badge-link{display:inline-flex;align-items:center;flex-shrink:0;padding-right:2.25rem;line-height:0}' +
                '.featured-marquee-track .badge-link img{display:block;max-height:44px;width:auto;height:auto;object-fit:contain;filter:grayscale(20%) brightness(.98);opacity:.92;transition:opacity .2s ease,filter .2s ease}' +
                '.featured-marquee-track .badge-link:hover img{opacity:1;filter:grayscale(0) brightness(1.05)}' +
                '.featured-marquee-track .badge-link:focus-visible{outline:2px solid #79628c;outline-offset:3px;border-radius:6px}' +
                '@keyframes featured-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}' +
                '@media(max-width:640px){.tx-featured{margin-top:2rem;padding:1.25rem 1rem 1.4rem}.featured-marquee-track .badge-link{padding-right:1.5rem}}' +
                '@media(prefers-reduced-motion:reduce){.featured-marquee-track{animation:none}.tx-footer{opacity:1!important;transform:none!important;transition:none}}' +
                '@media(max-width:768px){.nav-capsule,.nav-search-btn,.nav-menu-pill,.hero-agency-badge,.tx-featured,.cta-pill,.search-modal-panel,.search-modal-backdrop,.search-dropdown{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}.nav-search-btn,.nav-menu-pill{min-height:44px}.featured-marquee-track{animation:none!important}.featured-marquee{overflow-x:auto;-webkit-overflow-scrolling:touch}}' +
            '</style>';

        /* --------------------------------------------------------------------
           Inject into the page
           -------------------------------------------------------------------- */

        var skipLink = '<a class="skip-link" href="#main">Skip to main content</a>';
        body.insertAdjacentHTML("afterbegin", skipLink + headerMain);

        // "Featured On" band lives on the homepage, the catalog and category
        // index pages. Tool *leaf* pages skip it to save ~88 external image
        // requests and focus the page on the tool itself.
        var pageLeaf =
            body.getAttribute("data-layout") === "tool" &&
            !/index\.html$/i.test(window.location.pathname);

        if (pageLeaf) {
            /* Tool leaf page: CTA + nav + footer, but no "Featured On" marquee
               (~88 external badge images avoided on every tool page). */
            if (!document.querySelector(".final-cta, .tx-cta")) {
                body.insertAdjacentHTML("beforeend", ctaMain);
            }
        } else if (document.querySelector(".tx-featured")) {
            /* already present in served HTML - do not inject a duplicate */
        } else if (document.querySelector(".final-cta, .tx-cta")) {
            document.querySelector(".final-cta, .tx-cta").insertAdjacentHTML("beforebegin", featuredSection);
        } else {
            body.insertAdjacentHTML("beforeend", featuredSection);
            body.insertAdjacentHTML("beforeend", ctaMain);
        }
        body.insertAdjacentHTML("beforeend", shellStyles);
        body.insertAdjacentHTML("beforeend", footerMain);
        body.insertAdjacentHTML("beforeend", searchModalMarkup);
        body.insertAdjacentHTML("beforeend", backToTopMarkup);

        /* Grow.me "faves" bookmark button - deferred, third-party, opt-out. */
        loadGrowFaves();

        /* --------------------------------------------------------------------
           Footer-reveal shell
           Wrap all page content in a .page-reveal layer that sits on top of the
           pinned .tx-footer. The outer layer carries no background, so its bottom
           padding strip stays transparent and the fixed footer shows through it
           when the user reaches the bottom of the page. The opaque page background
           lives on the inner .reveal-inner, which slides up to uncover the footer.
           -------------------------------------------------------------------- */

        var revealWrap = document.createElement("div");
        revealWrap.className = "page-reveal";
        var revealInner = document.createElement("div");
        revealInner.className = "reveal-inner";
        revealWrap.appendChild(revealInner);
        var afterWrap = document.createDocumentFragment();
        var txFooter = null;
        var keepAtBodyLevel = function (el) {
            var id = el.id;
            var cls = typeof el.className === "string" ? el.className : "";
            return el.tagName === "STYLE" || el.tagName === "SCRIPT" || el.tagName === "NOSCRIPT" ||
                   cls.indexOf("tx-footer") !== -1 || id === "searchModal" || id === "backToTop";
        };
        Array.prototype.slice.call(body.children).forEach(function (el) {
            if (keepAtBodyLevel(el)) {
                if (typeof el.className === "string" && el.className.indexOf("tx-footer") !== -1) txFooter = el;
                afterWrap.appendChild(el);
            } else {
                revealInner.appendChild(el);
            }
        });
        body.innerHTML = "";
        body.appendChild(revealWrap);
        body.appendChild(afterWrap);

        if (txFooter) {
            var syncFooterSpace = function () {
                /* Match the opaque content layer to the page background so it hides the
                   pinned footer until the user scrolls to the very bottom. */
                var bodyBg = window.getComputedStyle(body).backgroundColor;
                revealInner.style.backgroundColor = bodyBg && bodyBg !== "rgba(0, 0, 0, 0)"
                    ? bodyBg
                    : "var(--bg-dark,#150f23)";
                var fh = txFooter.offsetHeight || 0;
                /* Footer is now rendered in normal document flow (always visible).
                   No reserved padding strip is needed, so the page ends exactly
                   where the footer ends - no empty dead space. */
                revealWrap.style.paddingBottom = "0px";
            };
            syncFooterSpace();
            window.addEventListener("resize", syncFooterSpace, { passive: true });
            /* Keep the reveal strip in sync when the footer reflows (fonts, images,
               landscape changes) so the pinned footer never overlaps content. */
            if (window.ResizeObserver) {
                new window.ResizeObserver(syncFooterSpace).observe(txFooter);
            }
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(syncFooterSpace);
            }
        }

        /* --------------------------------------------------------------------
           Entity schema - inject an Organization JSON-LD block on any page that
           ships no structured data yet (About, Feedback, Sitemap, Press, etc.).
           Pages with their own JSON-LD (home, tools, contact) are left untouched.
           -------------------------------------------------------------------- */

        if (document.head && !document.head.querySelector('script[type="application/ld+json"]')) {
            var orgScript = document.createElement("script");
            orgScript.type = "application/ld+json";
            orgScript.text = JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "Troolify",
                "url": "https://f9xr.org/troolify/",
                "logo": "https://f9xr.org/troolify/assets/images/logo_nobg.webp",
                "email": "hello@f9xr.org",
                "contactPoint": {
                    "@type": "ContactPoint",
                    "contactType": "customer support",
                    "email": "hello@f9xr.org",
                    "availableLanguage": "English"
                },
                "sameAs": [
                    "https://github.com/f9xr",
                    "https://linkedin.com/company/f9xrteam",
                    "https://instagram.com/f9xrteam",
                    "https://youtube.com/@QuarterlyLIV",
                    "https://www.threads.com/@f9xrteam"
                ]
            });
            document.head.appendChild(orgScript);
        }

        /* --------------------------------------------------------------------
           Header behaviour - scroll effect, mobile menu, active link
           -------------------------------------------------------------------- */

        var header = document.querySelector(".navbar, .site-header");

        /* Back-to-top button with circular scroll-progress ring */
        var backToTop = document.getElementById("backToTop");
        var backToTopRing = backToTop ? backToTop.querySelector(".btt-progress") : null;
        var backToTopRadius = backToTopRing ? backToTopRing.r.baseVal.value : 20;
        var backToTopCirc = 2 * Math.PI * backToTopRadius;
        if (backToTopRing) backToTopRing.style.strokeDasharray = String(backToTopCirc);

        /* Single rAF-batched scroll frame: reads first, then writes (no layout thrash) */
        var scrollScheduled = false;
        var lastNavScrollY = window.scrollY || 0;
        var NAV_HIDE_AFTER = 120; /* keep the header visible near the top of the page */
        var NAV_DIR_DELTA = 6;    /* ignore tiny scroll jitter */
        function onScrollFrame() {
            scrollScheduled = false;
            var y = window.scrollY;
            if (header) {
                header.classList.toggle("scrolled", y > 8);
                /* Smart header: hide while scrolling down, reveal on scroll up.
                   Never hide near the top or while the mobile menu is open. */
                var navDelta = y - lastNavScrollY;
                var navMenuOpen = !!document.querySelector(".mobile-menu.open");
                if (y <= NAV_HIDE_AFTER || navDelta < 0 || navMenuOpen) {
                    header.classList.remove("nav-hidden");
                } else if (navDelta > NAV_DIR_DELTA) {
                    header.classList.add("nav-hidden");
                }
                lastNavScrollY = y;
            }
            if (backToTop) {
                var max = document.documentElement.scrollHeight - window.innerHeight;
                var p = max > 0 ? Math.min(1, y / max) : 0;
                if (backToTopRing) backToTopRing.style.strokeDashoffset = String(backToTopCirc * (1 - p));
                backToTop.classList.toggle("hidden", y < 400);
            }
            if (txFooter) {
                /* Fade the pinned footer in as its transparent reveal strip enters
                   the bottom of the viewport. */
                var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
                var fh = txFooter.offsetHeight || 0;
                var reached = fh > 0 && y >= maxScroll - fh + 1;
                txFooter.classList.toggle("footer-revealed", reached);
            }
        }
        function scheduleScroll() {
            if (!scrollScheduled) {
                scrollScheduled = true;
                requestAnimationFrame(onScrollFrame);
            }
        }
        onScrollFrame();
        window.addEventListener("scroll", scheduleScroll, { passive: true });
        window.addEventListener("resize", scheduleScroll, { passive: true });
        if (backToTop) {
            backToTop.addEventListener("click", function () {
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        }

        var menuBtn = document.querySelector(".mobile-menu-btn");
        var mobileMenu = document.querySelector(".mobile-menu");
        var isMenuOpen = false;
        if (mobileMenu) mobileMenu.style.visibility = "hidden";

        function toggleMenu(force) {
            isMenuOpen = typeof force === "boolean" ? force : !isMenuOpen;
            if (isMenuOpen && header) header.classList.remove("nav-hidden");
            if (mobileMenu) {
                mobileMenu.classList.toggle("open", isMenuOpen);
                mobileMenu.style.visibility = isMenuOpen ? "visible" : "hidden";
                mobileMenu.setAttribute("aria-hidden", String(!isMenuOpen));
            }
            if (menuBtn) {
                var menuLabel = menuBtn.querySelector(".menu-label");
                if (menuLabel) {
                    menuLabel.textContent = isMenuOpen ? "Close" : "Menu";
                } else {
                    menuBtn.innerHTML = isMenuOpen ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
                }
                menuBtn.classList.toggle("is-active", isMenuOpen);
                menuBtn.setAttribute("aria-expanded", String(isMenuOpen));
            }
            document.body.style.overflow = isMenuOpen ? "hidden" : "";
            if (isMenuOpen) {
                var firstLink = mobileMenu ? mobileMenu.querySelector("a") : null;
                if (firstLink) setTimeout(function () { firstLink.focus(); }, 30);
            } else if (menuBtn && menuBtn.focus) {
                menuBtn.focus();
            }
        }

        if (menuBtn) menuBtn.addEventListener("click", function () { toggleMenu(); });
        if (mobileMenu) {
            mobileMenu.querySelectorAll("a").forEach(function (link) {
                link.addEventListener("click", function () { toggleMenu(false); });
            });
        }
        window.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && isMenuOpen) toggleMenu(false);
        });

        // Highlight the active nav link on the root home page only.
        var isHome = dirs.length === 1 && (fileName === "" || fileName === "index.html");
        if (isHome) {
            document.querySelectorAll(".nav-links a").forEach(function (link) {
                if (link.getAttribute("href") === homeHref) {
                    link.classList.add("active");
                }
            });
        }

        /* --------------------------------------------------------------------
           Global live search - navbar modal + inline search bars
           -------------------------------------------------------------------- */

        var modal = document.getElementById("searchModal");
        var modalInput = modal ? modal.querySelector(".search-modal-input") : null;
        var modalResults = modal ? modal.querySelector(".search-modal-results") : null;
        var modalOpen = false;
        var searchTrigger = null;

        function modalFocusables() {
            if (!modal) return [];
            var nodes = modal.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
            return Array.prototype.filter.call(nodes, function (el) {
                return el.offsetParent !== null && !el.disabled;
            });
        }

        function openSearchModal(trigger) {
            if (!modal) return;
            if (isMenuOpen) toggleMenu(false);
            searchTrigger = trigger && trigger.focus ? trigger : document.activeElement;
            modalOpen = true;
            modal.classList.add("open");
            modal.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
            setTimeout(function () { if (modalInput) modalInput.focus(); }, 30);
        }

        function closeSearchModal() {
            if (!modal) return;
            modalOpen = false;
            modal.classList.remove("open");
            modal.setAttribute("aria-hidden", "true");
            document.body.style.overflow = isMenuOpen ? "hidden" : "";
            if (modalInput) modalInput.value = "";
            if (modalResults) modalResults.innerHTML = "";
            if (searchTrigger && searchTrigger.focus) {
                searchTrigger.focus();
                searchTrigger = null;
            }
        }

        function loadToolsData(cb) {
            if (window.TOOLS) {
                if (cb) cb();
                return;
            }
            /* Shared pending list (also used by tool-page.js) prevents
               duplicate <script> injections when several consumers ask for
               the catalog while it is still loading. */
            if (window.__TOOLS_PENDING) {
                if (cb) window.__TOOLS_PENDING.push(cb);
                return;
            }
            window.__TOOLS_PENDING = [cb];
            var s = document.createElement("script");
            s.src = prefix + "assets/js/tools-data.min.js?v=f09e047b";
            s.onload = s.onerror = function () {
                var list = window.__TOOLS_PENDING || [];
                window.__TOOLS_PENDING = null;
                list.forEach(function (fn) { if (fn) fn(); });
            };
            document.head.appendChild(s);
        }

        function searchResults(query) {
            var tools = window.TOOLS || [];
            var q = query.trim().toLowerCase();
            if (!q) return [];
            var out = [];
            tools.forEach(function (t) {
                var name = (t.name || "").toLowerCase();
                var body = ((t.desc || "") + " " + (t.tag || "") + " " + (t.category || "")).toLowerCase();
                var kws = (t.keywords || []).map(function (k) { return k.toLowerCase(); });
                var kwJoined = kws.join(" ");
                if (name.indexOf(q) === -1 && body.indexOf(q) === -1 && kwJoined.indexOf(q) === -1) return;
                var score = 0;
                var kwMatch = "";
                if (name === q) score += 200;
                else if (name.indexOf(q) === 0) score += 120;
                else if (name.indexOf(q) !== -1) score += 60;
                /* Exact word hits beat compound-word prefixes: "JSON Formatter"
                   must outrank "JSONPath Tester" for the query "json". */
                var nameWords = name.split(/[^a-z0-9]+/);
                if (nameWords[0] === q) score += 70;
                else if (nameWords.indexOf(q) !== -1) score += 40;
                if ((t.tag || "").toLowerCase() === q) score += 50;
                if (body.indexOf(q) !== -1) score += 15;
                kws.forEach(function (k) {
                    if (k === q) { score += 30; kwMatch = kwMatch || k; }
                    else if (k.indexOf(q) !== -1) { score += 10; kwMatch = kwMatch || k; }
                });
                if (kwMatch) kwMatch = (t.keywords || [])[kws.indexOf(kwMatch)];
                out.push({ tool: t, score: score, kwMatch: kwMatch });
            });
            out.sort(function (a, b) { return b.score - a.score; });
            return out.slice(0, 8);
        }

        function resultHref(href) {
            return href && href.indexOf("tools/") === 0 ? prefix + href : href;
        }

        function buildResultItem(r) {
            var t = r.tool;
            var a = document.createElement("a");
            a.className = "search-dropdown-item";
            a.href = resultHref(t.href) || "#";
            a.innerHTML =
                '<span class="sd-icon"><i class="' + (t.icon || "fa-solid fa-wrench") + '"></i></span>' +
                '<span class="sd-meta"><span class="sd-name">' + t.name + '</span><br><span class="sd-cat">' + (t.category || "Tool") + '</span></span>' +
                (r.kwMatch
                    ? '<span class="sd-kw"><i class="fa-solid fa-bolt"></i>' + r.kwMatch + '</span>'
                    : '');
            return a;
        }

        function renderResults(list, container, query) {
            container.innerHTML = "";
            if (!list.length) {
                var empty = document.createElement("div");
                empty.className = "search-dropdown-empty";
                empty.textContent = query.trim()
                    ? "No tools match that search."
                    : "Start typing to search the catalog\u2026";
                container.appendChild(empty);
                return;
            }
            list.forEach(function (r) { container.appendChild(buildResultItem(r)); });
        }

        function initLiveSearch(input, container, isModal) {
            input.addEventListener("input", function () {
                if (!isModal && !input.value.trim()) {
                    container.classList.remove("open");
                    return;
                }
                loadToolsData(function () {
                    renderResults(searchResults(input.value), container, input.value);
                    if (!isModal) container.classList.add("open");
                });
            });
            input.addEventListener("focus", function () {
                if (!isModal && input.value.trim() && !container.classList.contains("open")) {
                    container.classList.add("open");
                }
            });
            input.addEventListener("keydown", function (e) {
                if (e.key === "Enter") {
                    var first = container.querySelector(".search-dropdown-item");
                    if (first) {
                        e.preventDefault();
                        if (isModal) closeSearchModal();
                        window.location.href = first.getAttribute("href");
                    }
                }
            });
        }

        document.querySelectorAll(".nav-search-btn").forEach(function (btn) {
            btn.addEventListener("click", function () { openSearchModal(this); });
        });

        if (modal) {
            var modalCloseBtn = modal.querySelector(".search-modal-close");
            var modalBackdrop = modal.querySelector(".search-modal-backdrop");
            if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeSearchModal);
            if (modalBackdrop) modalBackdrop.addEventListener("click", closeSearchModal);
        }

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && modalOpen) { closeSearchModal(); return; }
            if (e.key === "Tab" && modalOpen) {
                var f = modalFocusables();
                if (!f.length) { e.preventDefault(); return; }
                var first = f[0];
                var last = f[f.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
                return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                if (modalOpen) { if (modalInput) modalInput.focus(); return; }
                openSearchModal();
                return;
            }
            if (e.key === "/" && !modalOpen) {
                var tag = (e.target && e.target.tagName) || "";
                if (tag !== "INPUT" && tag !== "TEXTAREA") {
                    e.preventDefault();
                    openSearchModal();
                }
            }
        });

        document.addEventListener("click", function (e) {
            if (!e.target.closest(".hero-search") && !e.target.closest(".search-container")) {
                document.querySelectorAll(".search-dropdown.open").forEach(function (dd) {
                    dd.classList.remove("open");
                });
            }
        });

        if (modalInput && modalResults) initLiveSearch(modalInput, modalResults, true);

        var heroInput = document.getElementById("heroSearchInput");
        var heroDropdown = document.getElementById("heroSearchDropdown");
        var heroClear = document.getElementById("heroSearchClear");
        if (heroInput && heroDropdown) {
            initLiveSearch(heroInput, heroDropdown, false);
            heroInput.addEventListener("input", function () {
                if (heroClear) heroClear.classList.toggle("show", !!heroInput.value.trim());
            });
        }
        if (heroClear && heroInput) {
            heroClear.addEventListener("click", function () {
                heroInput.value = "";
                heroClear.classList.remove("show");
                heroDropdown.classList.remove("open");
                heroInput.focus();
            });
        }

        var discInput = document.querySelector(".search-input");
        var discWrap = document.querySelector(".search-container");
        if (discInput && discWrap) {
            var dd = document.createElement("div");
            dd.className = "search-dropdown";
            discWrap.appendChild(dd);
            initLiveSearch(discInput, dd, false);
        }
    });
})();
