/* ============================================================================
   Troolify - Blogger Table of Contents Generator
   Run: node troolify-gen/gen-blogger-toc.js   (from the repo root)
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const { buildPage, registerTools, CATMAP, panel } = require('./tool-page-lib');

const ROOT = path.resolve(__dirname, '..');

function opt(id, label, checked) {
  return '<label class="btoc-opt"for="' + id + '"><input type="checkbox"id="' + id + '"' + (checked ? ' checked' : '') + '><span>' + label + '</span></label>';
}

const SAMPLE = [
  '<h2>Why page speed matters</h2>',
  '<p>Fast pages keep readers around.</p>',
  '<h2>Core Web Vitals</h2>',
  '<h3>Largest Contentful Paint</h3>',
  '<h3>Interaction to Next Paint</h3>',
  '<h2>Fixing slow pages</h2>',
  '<h3>Images</h3>',
  '<h4>Modern formats</h4>',
  '<h3>Caching</h3>'
].join('\n');

const CSS = [
  '.btoc-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}',
  '.btoc-opt{display:flex;align-items:center;gap:8px;background:#1B2028;border:1px solid var(--border);border-radius:10px;padding:10px 12px;font-size:13px;color:var(--ink);cursor:pointer}',
  '.btoc-opt input{accent-color:#3B82F6;width:16px;height:16px;margin:0}',
  '.btoc-preview{margin-top:10px}',
  '.btoc{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;margin:0;font-size:15px;line-height:1.5;color:#0f172a}',
  '.btoc-title{margin:0 0 10px;font-size:18px;font-weight:700}',
  '.btoc ul,.btoc ol{margin:0;padding-left:20px}',
  '.btoc li{margin:6px 0}',
  '.btoc a{color:#1d4ed8;text-decoration:none}',
  '.btoc a:hover{text-decoration:underline}',
  '.btoc details summary{cursor:pointer;font-size:18px;font-weight:700}',
  '.btoc-sticky{position:sticky;top:16px;z-index:20}',
  '.btoc-top{margin:10px 0 0;font-size:13px}',
  '.btoc-empty{color:var(--muted);font-size:13.5px;margin:0}',
  '@media(max-width:600px){.btoc{padding:14px}}'
].join('');

const TOOL = {
  file: 'blogger-toc-generator.html', folder: 'seo',
  name: 'Blogger Table of Contents Generator', tag: 'Blogger', icon: 'fa-solid fa-list-ol',
  title: 'Blogger Table of Contents Generator | Auto TOC',
  metaDesc: 'Paste Blogger post HTML and get a table of contents that builds itself from your headings. Copy one snippet. Free and runs in your browser.',
  desc: 'Paste a Blogger post and copy a self-building table of contents snippet with nested heading links, numbering and smooth scroll.',
  keywords: ['blogger table of contents', 'blogger toc', 'auto toc generator', 'table of contents generator', 'blogger widget', 'blog navigation', 'heading links', 'blogger seo', 'jump links', 'toc html'],
  featureList: ['Reads H2, H3 and H4 tags', 'Nested or flat lists', 'Numbering and collapse', 'Smooth scroll', '100% client-side'],
  css: CSS,
  panel: panel.wrap('btoc', 'fa-solid fa-list-ol', 'Blogger TOC generator',
    '<div class="io-grid two"style="margin-bottom:14px">' +
      '<div class="io-field"><label for="btocIn">Blogger post HTML</label><textarea id="btocIn"spellcheck="false"placeholder="Paste the HTML from your Blogger post here">' + SAMPLE + '</textarea></div>' +
      '<div>' +
        '<div class="field"><label for="btocTitle">TOC title</label><input id="btocTitle"type="text"value="Table of Contents"></div>' +
        '<div class="btoc-opts">' +
          opt('btocH2', 'H2 headings', true) +
          opt('btocH3', 'H3 headings', true) +
          opt('btocH4', 'H4 headings', false) +
          opt('btocNumbered', 'Numbered list', true) +
          opt('btocCollapse', 'Collapsible box', false) +
          opt('btocSticky', 'Sticky on scroll', false) +
          opt('btocSmooth', 'Smooth scroll', true) +
          opt('btocBack', 'Back to top link', false) +
        '</div>' +
        '<div class="btoc-preview"><div class="rt-label">Live preview</div><div id="btocPreview"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="io-field"style="margin-top:14px"><label for="btocOut">Blogger embed code</label><textarea id="btocOut"readonly style="min-height:240px"></textarea></div>' +
    '<div class="actions"><button class="btn btn-primary"type="button"id="btocGo"><i class="fa-solid fa-wand-magic-sparkles"></i>Generate snippet</button> ' +
    '<button class="rt-btn"type="button"id="btocCopy"><i class="fa-solid fa-copy"></i>Copy snippet</button></div>'),
  js: `
    var $=function(id){return document.getElementById(id);};
    var SAMPLE='<h2>Why page speed matters</h2>\\n<p>Fast pages keep readers around.</p>\\n<h2>Core Web Vitals</h2>\\n<h3>Largest Contentful Paint</h3>\\n<h3>Interaction to Next Paint</h3>\\n<h2>Fixing slow pages</h2>\\n<h3>Images</h3>\\n<h4>Modern formats</h4>\\n<h3>Caching</h3>';

    function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
    function clean(s){s=String(s);var out="",space=false;for(var i=0;i<s.length;i++){var c=s.charAt(i);if(c<=" "){if(!space&&out)out+=" ";space=true;}else{out+=c;space=false;}}if(out.charAt(out.length-1)===" ")out=out.slice(0,-1);return out;}
    function slugify(s){s=String(s).toLowerCase();var out="",prev=true;for(var i=0;i<s.length;i++){var c=s.charAt(i);if((c>="a"&&c<="z")||(c>="0"&&c<="9")){out+=c;prev=false;}else if(!prev){out+="-";prev=true;}}if(out.charAt(out.length-1)==="-")out=out.slice(0,-1);return out.slice(0,60);}
    function chosenLevels(){var a=[];if($("btocH2").checked)a.push(2);if($("btocH3").checked)a.push(3);if($("btocH4").checked)a.push(4);return a;}
    function config(){return {title:$("btocTitle").value||"Table of Contents",levels:chosenLevels(),numbered:$("btocNumbered").checked,collapse:$("btocCollapse").checked,sticky:$("btocSticky").checked,smooth:$("btocSmooth").checked,back:$("btocBack").checked};}

    function collect(html,levels){
      var doc=new DOMParser().parseFromString('<div id="btoc-root">'+html+'</div>',"text/html");
      var root=doc.getElementById("btoc-root");
      if(!root)return [];
      var els=root.querySelectorAll("h2,h3,h4"),used={},items=[];
      for(var i=0;i<els.length;i++){
        var el=els[i],lvl=+el.tagName.charAt(1);
        if(levels.indexOf(lvl)===-1)continue;
        var text=clean(el.textContent);
        if(!text)continue;
        var id=el.id||slugify(text)||("section-"+(i+1));
        var base=id,n=2;
        while(used[id]){id=base+"-"+n;n++;}
        used[id]=1;
        items.push({level:lvl,text:text,id:id});
      }
      return items;
    }

    function renderList(node,numbered){
      if(!node.children.length)return "";
      var tag=numbered?"ol":"ul",out="<"+tag+">";
      for(var i=0;i<node.children.length;i++){
        var child=node.children[i];
        out+='<li><a href="#'+esc(child.item.id)+'">'+esc(child.item.text)+'</a>'+renderList(child,numbered)+'</li>';
      }
      return out+"</"+tag+">";
    }

    function preview(items,cfg){
      if(!items.length)return '<p class="btoc-empty">No headings found. Add H2, H3 or H4 tags to the post HTML.</p>';
      var root={children:[]},stack=[{level:0,node:root}];
      for(var i=0;i<items.length;i++){
        var it=items[i];
        while(stack.length>1&&stack[stack.length-1].level>=it.level)stack.pop();
        var parent=stack[stack.length-1].node;
        var node={item:it,children:[]};
        parent.children.push(node);
        stack.push({level:it.level,node:node});
      }
      var list=renderList(root,cfg.numbered);
      var top=cfg.back?'<p class="btoc-top"><a href="#">Back to top</a></p>':"";
      var inner;
      if(cfg.collapse){inner="<details open><summary>"+esc(cfg.title)+"</summary>"+list+top+"</details>";}
      else{inner='<div class="btoc-title">'+esc(cfg.title)+"</div>"+list+top;}
      return '<nav class="btoc'+(cfg.sticky?" btoc-sticky":"")+'">'+inner+"</nav>";
    }

    function snippet(cfg){
      var css=[
        ".btoc{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px;margin:0 0 24px;font-size:15px;line-height:1.5;color:#0f172a}",
        ".btoc-title{margin:0 0 10px;font-size:18px;font-weight:700}",
        ".btoc ul,.btoc ol{margin:0;padding-left:20px}",
        ".btoc li{margin:6px 0}",
        ".btoc a{color:#1d4ed8;text-decoration:none}",
        ".btoc a:hover{text-decoration:underline}",
        ".btoc details summary{cursor:pointer;font-size:18px;font-weight:700}",
        ".btoc-sticky{position:sticky;top:16px;z-index:20}",
        ".btoc-top{margin:10px 0 0;font-size:13px}",
        "h2[id],h3[id],h4[id]{scroll-margin-top:80px}",
        "@media(max-width:600px){.btoc{padding:14px}}"
      ].join("\\n");
      var code=[
        "(function(){",
        "var cfg={title:"+JSON.stringify(cfg.title)+",levels:"+JSON.stringify(cfg.levels)+",numbered:"+cfg.numbered+",collapse:"+cfg.collapse+",sticky:"+cfg.sticky+",smooth:"+cfg.smooth+",back:"+cfg.back+"};",
        'var host=document.getElementById("btoc-embed");',
        "if(!host)return;",
        'var scope=host.closest?host.closest(".post-body"):null;',
        'if(!scope)scope=document.querySelector(".post-body")||host.parentNode;',
        "if(!scope)return;",
        'function clean(s){s=String(s);var out="",space=false;for(var i=0;i<s.length;i++){var c=s.charAt(i);if(c<=" "){if(!space&&out)out+=" ";space=true;}else{out+=c;space=false;}}if(out.charAt(out.length-1)===" ")out=out.slice(0,-1);return out;}',
        'function slugify(s){s=String(s).toLowerCase();var out="",prev=true;for(var i=0;i<s.length;i++){var c=s.charAt(i);if((c>="a"&&c<="z")||(c>="0"&&c<="9")){out+=c;prev=false;}else if(!prev){out+="-";prev=true;}}if(out.charAt(out.length-1)==="-")out=out.slice(0,-1);return out.slice(0,60);}',
        'var els=scope.querySelectorAll("h2,h3,h4"),used={},items=[];',
        "for(var i=0;i<els.length;i++){",
        "var h=els[i],lvl=+h.tagName.charAt(1);",
        "if(cfg.levels.indexOf(lvl)===-1)continue;",
        "var text=clean(h.textContent);",
        "if(!text)continue;",
        'var id=h.id||slugify(text)||("section-"+(i+1));',
        "var base=id,n=2;",
        'while(used[id]){id=base+"-"+n;n++;}',
        "used[id]=1;h.id=id;",
        "items.push({level:lvl,text:text,id:id});",
        "}",
        'if(!items.length){host.style.display="none";return;}',
        "var root={children:[]},stack=[{level:0,node:root}];",
        "for(var j=0;j<items.length;j++){",
        "var it=items[j];",
        "while(stack.length>1&&stack[stack.length-1].level>=it.level)stack.pop();",
        "var parent=stack[stack.length-1].node;",
        "var node={item:it,children:[]};",
        "parent.children.push(node);",
        "stack.push({level:it.level,node:node});",
        "}",
        "function render(node){",
        "if(!node.children.length)return null;",
        'var list=document.createElement(cfg.numbered?"ol":"ul");',
        "for(var k=0;k<node.children.length;k++){",
        "var child=node.children[k];",
        'var li=document.createElement("li");',
        'var a=document.createElement("a");',
        'a.setAttribute("href","#"+child.item.id);',
        "a.textContent=child.item.text;",
        "li.appendChild(a);",
        "var sub=render(child);",
        "if(sub)li.appendChild(sub);",
        "list.appendChild(li);",
        "}",
        "return list;",
        "}",
        "var list=render(root);",
        'if(!list){host.style.display="none";return;}',
        'if(cfg.smooth)document.documentElement.style.scrollBehavior="smooth";',
        'var nav=document.createElement("nav");',
        'nav.className="btoc"+(cfg.sticky?" btoc-sticky":"");',
        "var top=null;",
        "if(cfg.back){",
        'top=document.createElement("p");top.className="btoc-top";',
        'var ta=document.createElement("a");ta.setAttribute("href","#");ta.textContent="Back to top";top.appendChild(ta);',
        "}",
        "if(cfg.collapse){",
        'var d=document.createElement("details");d.open=true;',
        'var sum=document.createElement("summary");sum.textContent=cfg.title;d.appendChild(sum);',
        "d.appendChild(list);if(top)d.appendChild(top);nav.appendChild(d);",
        "}else{",
        'var t=document.createElement("div");t.className="btoc-title";t.textContent=cfg.title;nav.appendChild(t);',
        "nav.appendChild(list);if(top)nav.appendChild(top);",
        "}",
        "host.appendChild(nav);",
        "if(cfg.smooth){",
        'nav.addEventListener("click",function(e){',
        "var el=e.target;",
        'while(el&&el!==nav&&!(el.tagName&&el.tagName.toLowerCase()==="a"))el=el.parentNode;',
        "if(!el||el===nav)return;",
        'var href=el.getAttribute("href")||"";',
        'if(href.charAt(0)!=="#")return;',
        'var target=href==="#" ? document.body : document.getElementById(href.slice(1));',
        "if(!target)return;",
        "e.preventDefault();",
        'target.scrollIntoView({behavior:"smooth",block:"start"});',
        "});",
        "}",
        "})();"
      ].join("\\n");
      return "<!-- Blogger TOC start -->\\n"+
        '<div id="btoc-embed"></div>\\n'+
        "<style>\\n"+css+"\\n</style>\\n"+
        "<script>\\n"+code+"\\n<"+"/script>\\n"+
        "<!-- Blogger TOC end -->";
    }

    function generate(){
      var cfg=config();
      var items=collect($("btocIn").value,cfg.levels);
      $("btocPreview").innerHTML=preview(items,cfg);
      var links=$("btocPreview").querySelectorAll("a");
      for(var i=0;i<links.length;i++)links[i].addEventListener("click",function(e){e.preventDefault();});
      $("btocOut").value=snippet(cfg);
      var h2=0,h3=0,h4=0;
      for(var j=0;j<items.length;j++){if(items[j].level===2)h2++;else if(items[j].level===3)h3++;else h4++;}
      $("btocProc").textContent=items.length+" headings found ("+h2+" H2, "+h3+" H3, "+h4+" H4) - snippet ready, 0 bytes uploaded.";
    }

    ["btocIn","btocTitle","btocH2","btocH3","btocH4","btocNumbered","btocCollapse","btocSticky","btocSmooth","btocBack"].forEach(function(id){
      $(id).addEventListener("input",generate);
      $(id).addEventListener("change",generate);
    });
    $("btocGo").addEventListener("click",generate);
    $("btocSample").addEventListener("click",function(){$("btocIn").value=SAMPLE;generate();});
    $("btocClear").addEventListener("click",function(){$("btocIn").value="";generate();});
    $("btocCopy").addEventListener("click",function(){
      var text=$("btocOut").value;
      var done=function(){$("btocProc").textContent="Snippet copied to clipboard - paste it at the top of your Blogger post HTML.";};
      if(window.Troolify&&window.Troolify.copyToClipboard){window.Troolify.copyToClipboard(text,done);}
      else{$("btocOut").select();document.execCommand("copy");done();}
    });
    generate();`,
  article: {
    title: 'Blogger Table of Contents Generator: Jump Links That Build Themselves',
    lead: '<p>A table of contents turns a long Blogger post into a set of jump links. This <strong>Blogger table of contents generator</strong> reads your post HTML, finds the headings, and gives you one snippet that builds the TOC on the live page.</p>',
    sections: [
      { id: 'why', icon: 'fa-solid fa-users', heading: 'Why a Blogger TOC helps', html: '<p>Readers scan before they read. A short list of links near the top lets them jump to the part they need, and it gives search engines a clear view of the post structure. On a phone, where a 2,000 word post feels endless, the TOC is often the difference between a bounce and a read.</p><p>Google also shows jump links for pages with clear heading anchors. A TOC reinforces that structure without any extra markup in your theme.</p>' },
      { id: 'how-it-works', icon: 'fa-solid fa-gears', heading: 'How the snippet works', html: '<p>The snippet holds three parts: a container div, a small style block, and a script. When the post loads, the script looks inside the Blogger post body for H2, H3 and H4 tags. It gives each heading an id, builds a nested list, and inserts the list into the container.</p><p>Nothing is stored and nothing is fetched. The work happens in the reader browser after the post HTML is parsed, so the TOC always matches the headings that are actually on the page.</p>' },
      { id: 'install', icon: 'fa-solid fa-code', heading: 'Where to paste the code', html: '<p>Open the post in Blogger, switch the editor to HTML view, and paste the snippet at the very top of the post body. Publish or preview. The TOC appears above your first paragraph.</p><p>To give every post a TOC, paste the same block into your theme just above the <code>&lt;b:section id="main"&gt;</code> block or inside the post body wrapper. Test on one post first, because themes differ. Theme-wide placement suits single-post pages; on the home page it may pick up headings from several posts.</p>' },
      { id: 'headings', icon: 'fa-solid fa-heading', heading: 'Heading rules that keep the TOC clean', html: '<p>The script only sees real heading tags. Text that is bold and large is still a paragraph, so it will not appear in the list. Use H2 for main sections, H3 for subsections, and H4 for small breaks. Keep one H1 for the post title.</p><p>Short headings work best. A heading that runs to 15 words makes a clumsy link. If you need a long title, add a shorter version in the heading and explain the rest in the first paragraph.</p>' },
      { id: 'seo', icon: 'fa-solid fa-chart-line', heading: 'SEO and accessibility notes', html: '<p>Every TOC entry is a real anchor link with descriptive text. That helps keyboard users, screen readers and crawlers. The collapsible version uses the native details element, so it opens without JavaScript and keeps the closed state accessible.</p><p>Do not stuff keywords into the TOC. Use the same words as the heading. For the page title and description, run your draft through the <a href="meta-tag-generator.html">meta tag generator</a> and check the reading level with the <a href="readability-checker.html">readability checker</a>.</p>' },
      { id: 'limits', icon: 'fa-solid fa-triangle-exclamation', heading: 'Limits to know', html: '<p>Blogger Compose view can rewrite pasted HTML. If the snippet vanishes, switch back to HTML view and paste again. Some themes wrap the post body in a different container; the script falls back to the parent element, but a highly custom theme may need the selector changed.</p><p>Headings added by widgets, related-post blocks or comments are outside the post body, so they stay out of the list. That is usually what you want.</p>' }
    ],
    steps: [
      'Paste your post HTML into the input box.',
      'Pick the heading levels and TOC options.',
      'Check the live preview, then copy the snippet.',
      'Paste the snippet at the top of the post in Blogger HTML view.'
    ],
    facts: [
      ['Output', 'One copy-paste snippet'],
      ['Heading levels', 'H2, H3 and H4'],
      ['Numbering', 'On or off'],
      ['Collapse', 'Native details element'],
      ['Data handling', 'Runs in your browser']
    ],
    useCases: [
      ['Long guides', 'Give readers a map of a 2,000 word tutorial.'],
      ['Roundups', 'Link to each product or section.'],
      ['Documentation', 'Turn a changelog post into a linked index.']
    ],
    tips: [
      'Use at least three headings before adding a TOC.',
      'Keep heading text under 60 characters.',
      'Test the snippet on mobile, where sticky TOCs take more space.',
      'Update the TOC by editing headings, not the snippet.'
    ],
    takeaways: [
      'The snippet reads headings and builds the list on the live page.',
      'Real heading tags are required for entries to appear.',
      'Paste in HTML view to stop Blogger from rewriting the code.',
      'One snippet works on every post.'
    ],
    faq: [
      ['Does it work with any Blogger theme?', 'It looks for the post body container. Standard Blogger themes use the post-body class. If your theme uses a different class, paste the code inside the post and it falls back to the parent element.'],
      ['Will Blogger strip the code?', 'Paste it in HTML view. Compose view can rewrite markup. If the code disappears, switch to HTML view and paste again.'],
      ['Do I need to edit my theme?', 'No. Paste the snippet at the top of each post. You can add it to the theme if you want every post to have one.'],
      ['Can I change the colours and size?', 'Yes. The CSS sits inside the snippet. Edit the .btoc rules after pasting.'],
      ['Does it slow down my blog?', 'The script is small and runs after the post HTML is parsed. It only reads headings already on the page.'],
      ['Is my content uploaded?', 'No. The generator runs in your browser and the snippet runs on your blog.']
    ],
    conclusion: '<p>Build the TOC, then tighten the post itself. The <a href="readability-checker.html">readability checker</a> shows sentence and word length, and the <a href="multiline-slug-generator.html">slug generator</a> keeps post URLs short. Browse the full <a href="../../tools/">tools catalog</a> for the rest.</p>'
  }
};

const html = buildPage(TOOL);
const outPath = path.join(ROOT, 'tools', TOOL.folder, TOOL.file);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log('wrote', path.relative(ROOT, outPath), '(' + html.length + ' bytes)');

const res = registerTools([{
  name: TOOL.name, desc: TOOL.desc, icon: TOOL.icon, tag: TOOL.tag,
  category: (CATMAP[TOOL.folder] || {}).folder || TOOL.folder,
  href: 'tools/' + TOOL.folder + '/' + TOOL.file, keywords: TOOL.keywords,
  recent: true
}]);
console.log('registry: added', res.added, 'skipped', res.skipped);
