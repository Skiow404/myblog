// After a Hexo build, exercise the same generated index and search functions as the browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const baseline = require('./fixtures/butterfly-paths.json');
const output = path.resolve(__dirname, '../public');
const source = name => fs.readFileSync(path.join(output, name), 'utf8');
const fragment = route => JSDOM.fragment(source(path.join(route,'index.html')));
const data = JSON.parse(fragment('archives/').querySelector('#directory').textContent);
const index = JSON.parse(source('tide/search.json'));
const search = require('../public/tide/find.js');
const results = q => data.posts.map(post => search.match(post,index[post.path],search.query(q)))
  .filter(Boolean).sort((a,b) => b.score - a.score);

test('Server-rendered pages enumerate the complete directory exactly once without scripts', () => {
  const paths = [];
  for (let i = 0; i < data.posts.length; i += data.size) {
    const route = i ? 'archives/page/' + (i / data.size + 1) + '/' : 'archives/';
    const entries = fragment(route).querySelectorAll('.entry h2 a');
    assert.equal(entries.length, Math.min(7,data.posts.length-i));
    paths.push(...Array.from(entries, link => link.getAttribute('href')));
  }
  assert.equal(data.size,7);
  assert.deepEqual(paths,data.posts.map(p => p.path));
  assert.equal(new Set(paths).size,paths.length);
  assert.deepEqual(paths,Object.keys(index));
  for (const route of baseline.filter(o => /^\/\d{4}\//.test(o))) assert.ok(paths.includes(route));
  for (const topic of data.topics.slice(1)) {
    assert.equal(topic.count, data.posts.filter(p => p.topic === topic.key).length);
  }
  const redis = data.posts.filter(p => p.tags.includes('Redis'));
  assert.ok(redis.some(p => p.topic === 'backend'));
  assert.ok(redis.some(p => p.topic === 'projects'));
});

test('Every indexed section and every non-empty code line comes from the corresponding public HTML', () => {
  for (const [route,parts] of Object.entries(index)) {
    const body = fragment(route).querySelector('.body-copy');
    const headings = [...body.children].filter(el => el.matches('h2[id]'));
    assert.deepEqual(parts.map(p => p.id),headings.length ? headings.map(el => el.id) : [''],route);
    const lines = [...body.querySelectorAll('.highlight td.code .line')].map(el => el.textContent.trim()).filter(Boolean);
    assert.deepEqual(parts.flatMap(p => p.lines.filter(Array.isArray).flat()),lines,route);
    for (const node of body.querySelectorAll('p,td:not(.highlight td),th,h3')) {
      const text = node.textContent.trim();
      if (text) assert.ok(parts.some(p => p.lines.some(l => String(l).includes(text))),route + ' ' + text.slice(0,40));
    }
  }
});

test('Title and keywords outrank body-only hits, dates and code punctuation are searchable', () => {
  const ids = q => results(q).map(r => r.post.path.split('/').at(-2));
  assert.ok(ids('2026-12-25').includes('e4cccf4f'));
  assert.ok(ids('2026年12月').includes('7b46a8e2'));
  assert.ok(ids('LeetCode 160').includes('be6ecfd8'));
  assert.ok(ids('订单归属校验').includes('e4cccf4f'));
  assert.equal(results('链表')[0].score,4);
  assert.equal(results('链表').find(r => r.post.path.endsWith('/a12ecd74/')).score,0);
  assert.equal(results('not-present[a-z].*').length,0);
  assert.equal(results('ＮＥＶＥＲ（）')[0].primary.number,3);
  assert.ok(results('RedisTemplate')[0].hits.length >= 2);
});

test('Search results open the matching section and preserve original highlighted code', () => {
  for (const [term,id,part,count,otherPart = 0] of [
    ['never()', 'e4cccf4f', 3, 2], ['getByNumberAndUserId','e4cccf4f',2,2,3], ['Hello, MyBlog!', 'dacfcd5f',0,1]
  ]) {
    const {post,primary} = results(term)[0];
    assert.ok(post.path.endsWith('/'+id+'/'));
    assert.ok(primary.code);
    const target = 'https://local.invalid' + post.path + '?q=' + encodeURIComponent(term) + '#' + encodeURIComponent(primary.id);
    const {window} = new JSDOM(source(path.join(post.path,'index.html')), {url:target, runScripts:'outside-only'});
    const {document:doc} = window;
    const before = [...doc.querySelectorAll('td.code .line')].map(el => el.textContent);
    window.matchMedia = () => ({matches:false,addEventListener(){}});
    window.HTMLElement.prototype.scrollIntoView = () => {};
    window.requestAnimationFrame = () => {};
    window.eval(source('tide/find.js'));
    window.eval(source('tide/reader.js'));
    assert.equal(Number(doc.querySelector('.ribbon')?.textContent || 0),part);
    assert.equal(JSON.parse(window.localStorage.getItem('skiow.read')).id,primary.id);
    const hidden = [...doc.querySelectorAll('.part[hidden] .found-line')];
    assert.equal(doc.querySelectorAll('.found-line').length - hidden.length, count);
    assert.equal(hidden.length, otherPart ? 1 : 0);
    // The Mapper appears twice in section 2 and once in section 3's Mockito setup.
    if (otherPart) {
      assert.equal(hidden[0].closest('.part'), doc.querySelectorAll('.part')[otherPart - 1]);
      assert.match(hidden[0].textContent, /when\(orderMapper\.getByNumberAndUserId/);
      doc.querySelector('.mode').click();
      assert.equal(doc.querySelectorAll('.part:not([hidden]) .found-line').length, count + 1);
    }
    assert.deepEqual([...doc.querySelectorAll('.highlight .line')].map(el=>el.textContent),before);
    window.close();
  }
});
