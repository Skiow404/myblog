// Exercise publishing in an isolated Hexo site. Never edit the actual post directory.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { JSDOM } = require('jsdom');

test('A new post, a new featured post, and a withdrawn post keep the homepage usable', t => {
  const project = path.resolve(__dirname, '..');
  const scratch = fs.mkdtempSync(path.join(__dirname, '.tide-check-'));
  t.after(() => {
    const target = fs.realpathSync(scratch);
    assert.equal(path.dirname(target), fs.realpathSync(__dirname));
    assert.match(path.basename(target), /^\.tide-check-/);
    fs.rmSync(target, {recursive: true, force: true});
  });
  for (const file of ['package.json', '_config.yml', 'themes/tide-signal']) {
    fs.cpSync(path.join(project, file), path.join(scratch, file), {recursive: true});
  }
  const posts = path.join(scratch, 'source/_posts');
  fs.mkdirSync(posts, {recursive: true});
  const themeConfig = path.join(scratch, 'themes/tide-signal/_config.yml');
  function publish(id, day, status = '') {
    const data = ['---', 'use_abbrlink: true', 'title: Post ' + id, 'abbrlink: ' + id,
      'date: 2025-01-' + day + ' 12:00:00', status, '---', 'Fixture ' + id,
      '', '## Section ' + id, '', '```java', 'run_' + id + '();', '```'].join('\n');
    fs.writeFileSync(path.join(posts, id + '.md'), data);
  }
  function build(id) {
    fs.writeFileSync(themeConfig, 'featured: ' + id + '\n');
    const result = spawnSync(process.execPath, [path.join(project, 'node_modules/hexo/bin/hexo'), 'generate', '--force'],
      {cwd: scratch, encoding: 'utf8', windowsHide: true});
    const log = result.stdout + result.stderr;
    assert.equal(result.status, 0, log);
    const doc = new JSDOM(fs.readFileSync(path.join(scratch, 'public/index.html'), 'utf8')).window.document;
    const featured = doc.querySelector('.feature h2 a')?.textContent;
    const recent = [...doc.querySelectorAll('.latest li a span')].map(el => el.textContent);
    const index = fs.readFileSync(path.join(scratch, 'public/tide/search.json'), 'utf8');
    const directory = fs.readFileSync(path.join(scratch,'public/archives/index.html'),'utf8');
    assert.doesNotMatch(index + directory, /hidden001|draft002/);
    return {featured, recent, log, index, directory};
  }
  publish('a101', 11);
  publish('a102', 12);
  publish('hidden001', 14, 'published: false');
  fs.mkdirSync(path.join(scratch,'source/_drafts'));
  fs.writeFileSync(path.join(scratch,'source/_drafts/draft002.md'), '---\ntitle: draft002\n---\nDo not publish draft002');
  const first = build('a101');
  assert.doesNotMatch(first.index, /run_a103/);
  assert.equal(first.featured, 'Post a101', first.log);
  assert.deepEqual(first.recent, ['Post a102']);
  publish('a103', 13);
  const added = build('a101');
  assert.match(added.index, /run_a103\(\)/);
  assert.match(added.directory, /Post a103/);
  assert.equal(added.featured, 'Post a101');
  assert.deepEqual(added.recent, ['Post a103', 'Post a102']);
  const switched = build('a102');
  assert.equal(switched.featured, 'Post a102');
  assert.deepEqual(switched.recent, ['Post a103', 'Post a101']);
  fs.unlinkSync(path.join(posts, 'a102.md'));
  const removed = build('a102');
  assert.doesNotMatch(removed.index + removed.directory, /a102/);
  assert.equal(removed.featured, undefined);
  assert.deepEqual(removed.recent, ['Post a103', 'Post a101']);
  assert.match(removed.log, /未找到公开的首页代表作 a102/);
});
