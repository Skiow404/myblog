'use strict';
// Run only in a separate Butterfly build, or a new copy of a known-good Butterfly public/ tree.
const fs = require('node:fs');
const path = require('node:path');
const {load} = require('js-yaml');
const {JSDOM} = require('jsdom');
const base = path.resolve('public');
const read = f => fs.readFileSync(f, 'utf8');
const settings = f => load(read(path.join(__dirname, '..', f)));
const {projects, profile} = settings('themes/tide-signal/_config.yml');
const {url, author} = settings('_config.yml');
if (!fs.existsSync(path.join(base, 'css/index.css')) || fs.existsSync(path.join(base,'tide/site.css'))) {
  throw new Error('Expected a clean Butterfly export in public/');
}
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const a = (href, text) => '<a href="'+escape(href)+'">'+escape(text)+'</a>';
const files = fs.readdirSync(base, {recursive:true}).map(s => s.replaceAll('\\','/'));
const posts = new Map();
const archives = new Map();
for (const file of files.sort().reverse()) {
  const parts = file.match(/^(\d{4})\/(\d\d)\/\d\d\/([^/]+)\/index\.html$/);
  if (!parts) continue;
  const [,year,month,id] = parts;
  const route = '/'+file.slice(0,-10);
  const doc = new JSDOM(read(path.join(base,file))).window.document;
  posts.set(id,{route,ids:new Set([...doc.querySelectorAll('[id]')].map(e=>e.id))});
  const link = a(route,doc.querySelector('h1')?.textContent || doc.title);
  doc.defaultView.close();
  for (const part of ['',year+'/',year+'/'+month+'/']) {
    if (!archives.has(part)) archives.set(part,[]);
    archives.get(part).push(link);
  }
}
if (!posts.size) throw new Error('No dated articles found');
const slug = id => {
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error('Unsafe slug');
  return id;
};
const list = rows => '<ul>'+rows.map(text=>'<li>'+text+'</li>').join('')+'</ul>';
const nav = [['/','首页'],['/archives/','文章'],['/projects/','项目'],['/about/','关于']].map(args=>a(...args)).join('　');
function write(route,title,body) {
  const file = path.join(base,route,'index.html');
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · ${escape(author)}</title><link rel="canonical" href="${escape(url+route)}">
<link rel="icon" href="/img/Favicon.png"><style>
:root{color-scheme:light dark}body{max-width:42rem;margin:3rem auto;padding:0 1.2rem;font:1.06rem/1.85 system-ui;overflow-wrap:anywhere}
a{color:#12679b}h2{margin-top:2em}small{display:block;margin-top:1em} @media(prefers-color-scheme:dark){a{color:#91d7ff}}</style>
<nav>${nav}</nav><main id="main"><h1>${escape(title)}</h1>
<small id="demo">当前为简版，互动演示和全文搜索暂时不可用。文章可以照常阅读。</small>${body}</main></html>`, {flag:'wx'});
  console.log('Compatibility',route);
}
const projectPath = p => '/projects/'+slug(p.id)+'/';
function links(rows=[]) {
  const result = [];
  for (const row of rows) {
    const post = posts.get(String(row.post));
    if (post) result.push(a(post.route + (row.anchor && post.ids.has(row.anchor) ? '#'+encodeURIComponent(row.anchor) : ''),row.label));
    else if (row.path === 'archives/') result.push(a('/archives/',row.label));
  }
  return result.length ? list(result) : '';
}
write('/about/','关于我',`<p>我是 ${escape(author)}。我在学 Java 后端，平时也喜欢二次元、剪视频和折腾这个博客。</p>
<p>${a('/projects/','看看我做过的项目')}　${a('https://github.com/'+profile.github,'GitHub')}　${a('mailto:'+profile.email,profile.email)}</p>`);
write('/projects/','项目',list(projects.map(p=>a(projectPath(p),p.name)+' · '+escape(p.kind))));
for (const p of projects) {
  const details = p.topics.map(t=>`<section id="demo/${slug(t.id)}"><h2 id="${t.id}">${escape(t.label)}</h2>
<p>${escape(t.text)}</p>${t.note?'<p>'+escape(t.note)+'</p>':''}${links(t.links)}</section>`).join('');
  write(projectPath(p),p.name,'<p>'+escape(p.contribution)+'</p>'+links(p.links)+details);
}
// Older snapshots show 10 posts per page. Fill only missing Tide routes, without rewriting old files.
for (const [part,rows] of archives) {
  for (let i=2; i<=Math.ceil(rows.length/7); i++) {
    const route = '/archives/'+part+'page/'+i+'/';
    if (!fs.existsSync(path.join(base,route,'index.html'))) {
      write(route,'文章 · 第 '+i+' 页',list(rows.slice((i-1)*7,i*7))+a('/archives/'+part,'回到归档'));
    }
  }
}


// Butterfly 5.7.2 does not handle a rejection when the optional Typed CDN is offline.
// Only patch the known loader in the compatibility copy. Keep the original export intact.
const subtitle = settings('_config.butterfly.yml').subtitle?.sub?.[0] || author;
const fallbackText = JSON.stringify(String(subtitle)).replaceAll('<','\\u003c');
for (const file of files.filter(f => /^(?:page\/\d+\/)?index\.html$/.test(f))) {
  const output = path.join(base,file);
  const before = read(output);
  const after = before.replace(/(btf\.getScript\('[^']*\/typed\.umd\.min\.js'\))\.then\(invoke\)/g,
    (_,loader) => loader + '.then(invoke, () => { const el = document.getElementById("subtitle"); if (el) el.textContent = '+fallbackText+' })');
  if (before !== after) fs.writeFileSync(output,after);
}
