'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const yaml = require('js-yaml');
const read = file => fs.readFileSync(file, 'utf8');
const config = yaml.load(read('_config.yml'));

test('source build has no deploy target, git publisher or lifecycle deploy hook', () => {
  const pkg = require('../package.json');
  assert.equal(config.deploy, undefined);
  require('node:child_process').execFileSync(process.execPath, ['--check','tools/fallback.cjs']);
  assert.equal(config.theme, 'tide-signal');
  assert.equal(pkg.scripts.build, 'hexo generate');
  assert.doesNotMatch(JSON.stringify(pkg.scripts), /deploy|git\s+push|vercel/i);
  assert.doesNotMatch(read('package-lock.json'), /hexo-deployer-git/);
  assert.equal(yaml.load(read('_config.rollback.yml')).theme, 'butterfly');
  for (const f of ['themes/butterfly/layout/post.pug','tools/fallback.cjs','themes/tide-signal/source/tide/mark.svg']) assert.ok(fs.existsSync(f),f);
});

test('every built page has one canonical URL, social metadata and a sitemap entry', () => {
  const map = read('public/sitemap.xml');
  const files = fs.readdirSync('public',{recursive:true}).filter(f=>f.endsWith('index.html'));
  assert.equal((map.match(/<loc>/g)||[]).length,files.length);
  assert.ok(files.length >= 72);
  assert.match(read('public/robots.txt'),/https:\/\/www\.skiow\.com\/sitemap\.xml/);
  for (const file of files) {
    const url = new URL(file.replaceAll('\\','/').slice(0,-10),config.url).href;
    const dom = new JSDOM(read('public/'+file).split('</head>')[0]+'</head>');
    const d = dom.window.document;
    assert.equal(d.querySelectorAll('link[rel=canonical]').length,1);
    assert.equal(d.querySelector('link[rel=canonical]').href,url,file);
    assert.ok(map.includes('<loc>'+url+'</loc>'),file);
    assert.equal(d.querySelector('meta[property="og:url"]').content,url);
    const description = d.querySelector('meta[name=description]').content;
    assert.ok(description && d.title);
    for (const [key,value] of Object.entries({title:d.title,description,image:config.url+'/tide/share.jpg'})) {
      for (const selector of ['property="og:','name="twitter:']) assert.equal(d.querySelector('meta['+selector+key+'"]').content,value);
    }
    for (const rel of ['icon','apple-touch-icon']) assert.ok(fs.existsSync('public'+d.querySelector('link[rel='+rel+']').href));
    dom.window.close();
  }
  assert.ok(fs.statSync('public/tide/share.jpg').size > 1000);
});

test('search targets and short links survive a clean generate', () => {
  const index = JSON.parse(read('public/tide/search.json'));
  for (const route of require('./fixtures/butterfly-paths.json')) {
    assert.ok(fs.existsSync('public'+decodeURIComponent(route)+'index.html'),route);
    if (/^\/\d{4}\//.test(route)) assert.ok(index[route],route);
  }
  for (const [route,sections] of Object.entries(index)) {
    const dom = new JSDOM(read('public'+decodeURIComponent(route)+'index.html'));
    for (const part of sections) if (part.id) assert.ok(dom.window.document.getElementById(part.id),route+part.id);
    dom.window.close();
  }
});


test('Butterfly artwork stays in source and is excluded from the Tide export', () => {
  const legacy = ['Favicon.png', 'avatar.jpg', 'blog-banner.png', 'logo.png'];
  const published = fs.readdirSync('public', { recursive: true });
  const refs = published.filter(f => /\.(html|css|js|json|xml|svg)$/i.test(f));
  for (const name of legacy) {
    assert.ok(fs.statSync('source/img/' + name).size > 0, name);
    assert.ok(!published.some(f => f.replaceAll('\\', '/').toLowerCase() === 'img/' + name.toLowerCase()), name);
  }
  for (const file of refs) {
    const content = read('public/' + file).toLowerCase();
    for (const name of legacy) assert.ok(!content.includes('img/' + name.toLowerCase()), file + ' links to ' + name);
  }
});
