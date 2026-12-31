// Run from the worktree after a clean Hexo build: node --test test/tide.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');
const { JSDOM } = require('jsdom');
const baseline = require('./fixtures/butterfly-paths.json');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'public');
const source = path.join(root, 'source/_posts');
const docs = new Map();
const origin = 'https://local.invalid';

function readPage(route) {
  if (!docs.has(route)) {
    const html = fs.readFileSync(path.join(output, route, 'index.html'), 'utf8');
    docs.set(route, new JSDOM(html, {url: origin + route}).window.document);
  }
  return docs.get(route);
}

test('All Butterfly URLs and both new navigation pages have usable HTML without JS', () => {
  for (const route of [...baseline, '/projects/', '/about/']) {
    const doc = readPage(route);
    assert.ok(doc.querySelector('main h1')?.textContent.trim(), route);
    assert.equal(doc.querySelectorAll('.mast nav a').length, 4, route);
    assert.equal(doc.documentElement.dataset.tide, 'night', route);
    assert.ok(doc.querySelector('link[href="/tide/site.css"]'), route);
    assert.equal(doc.querySelector('[src*="home-nav.js"], [href*="custom.css"]'), null, route);
  }
});

test('Each Markdown post preserves its own date, short ID, title and code blocks', () => {
  const paths = new Set();
  for (const file of fs.readdirSync(source).filter(name => name.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(source, file), 'utf8').replace(/\r/g, '');
    const [, header, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const meta = yaml.load(header, {schema: yaml.JSON_SCHEMA});
    if (meta.published === false) continue;
    const route = '/' + meta.date.slice(0, 10).replaceAll('-', '/') + '/' + meta.abbrlink + '/';
    assert.ok(!paths.has(route), 'Duplicate URL: ' + route);
    paths.add(route);
    const doc = readPage(route);
    assert.equal(doc.querySelector('.article-head h1').textContent.trim(), meta.title, file);
    const article = doc.querySelector('.body-copy');
    assert.ok(article.textContent.trim().length > 0, file);
    const fences = body.match(/^[ \t]*```[^\n]*/gm) || [];
    assert.equal(article.querySelectorAll('figure.highlight').length, fences.length / 2, file);
  }
  for (const route of baseline.filter(url => /^\/\d{4}\//.test(url))) assert.ok(paths.has(route), route);
});

test('Homepage uses real posts, including a reachable fragment for the case', () => {
  const home = readPage('/');
  const featured = home.querySelector('.feature h2 a');
  assert.ok(featured);
  const post = readPage(featured.pathname);
  assert.ok(post.querySelector('.body-copy'));
  assert.equal(home.querySelector('.latest a[href="' + featured.pathname + '"]'), null);
  const more = home.querySelector('.feature .read');
  assert.equal(more.pathname, featured.pathname);
  if (more.hash) assert.ok(post.getElementById(decodeURIComponent(more.hash.slice(1))));
});

test('Local navigation, section anchors, assets and post images all resolve', () => {
  for (const file of fs.readdirSync(output, {recursive: true})) {
    if (path.basename(file) !== 'index.html') continue;
    const route = '/' + file.replaceAll('\\\\', '/').slice(0, -10);
    const doc = readPage(route);
    for (const el of doc.querySelectorAll('a[href], link[href], img[src], script[src]')) {
      const url = new URL(el.href || el.src, doc.baseURI);
      if (url.origin !== origin) continue;
      const target = decodeURIComponent(url.pathname);
      const diskPath = path.join(output, target, target.endsWith('/') ? 'index.html' : '');
      assert.ok(fs.existsSync(diskPath), route + ' -> ' + target);
      if (url.hash && target.endsWith('/')) {
        const anchor = decodeURIComponent(url.hash.slice(1));
        assert.ok(readPage(target).getElementById(anchor), route + ' -> ' + target + '#' + anchor);
      }
    }
  }
});

test('Reader groups posts by h2, keeps anchors and highlights both verification lines', () => {
  const script = fs.readFileSync(path.join(output, 'tide/reader.js'), 'utf8');
  for (const route of baseline.filter(url => /^\/\d{4}\//.test(url))) {
    const html = fs.readFileSync(path.join(output, route, 'index.html'), 'utf8');
    const { window } = new JSDOM(html, {url: origin + route, runScripts: 'outside-only'});
    const doc = window.document;
    const heads = [...doc.querySelectorAll('.body-copy > h2[id]')];
    const ids = heads.map(h => h.id);
    const q = selector => doc.querySelector(selector);
    const count = selector => doc.querySelectorAll(selector).length;
    window.matchMedia = () => ({matches: false, addEventListener() {}});
    window.HTMLElement.prototype.scrollIntoView = () => {};
    window.scrollTo = () => {};
    window.eval(script);
    assert.equal(count('.part'), ids.length, route);
    assert.equal(count('.part:not([hidden])'), Math.min(1, ids.length), route);
    assert.equal(count('.highlight figcaption button'), count('figure.highlight'), route);
    if (!ids.length) {
      assert.equal(q('.mode'), null);
      assert.ok(q('.body-copy').textContent.trim());
    } else {
      for (const [i, link] of [...doc.querySelectorAll('.toc-link')].entries()) {
        link.click();
        assert.equal(decodeURIComponent(window.location.hash.slice(1)), ids[i], route);
        assert.equal(q('.part:not([hidden])').getAttribute('aria-labelledby'), ids[i], route);
        assert.equal(link.getAttribute('aria-current'), 'location');
      }
      q('.mode').click();
      assert.equal(count('.part[hidden]'), 0, route);
      if (route.endsWith('/e4cccf4f/')) {
        const marked = [...doc.querySelectorAll('.part:nth-child(3) .key-line')];
        assert.equal(marked.length, 2);
        for (const line of marked) assert.match(line.textContent, /verify\(.+never\(\)/);
      }
    }
    window.close();
  }
});
