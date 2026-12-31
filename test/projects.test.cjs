// Build with ten more projects in an isolated site. The preview never serves the extra records.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {JSDOM} = require('jsdom');
const yaml = require('js-yaml');
const root = path.resolve(__dirname,'..');
const config = 'themes/tide-signal/_config.yml';
const read = (site, name) => fs.readFileSync(path.join(site,name),'utf8');
const html = (site, route) => read(site,'public/' + route + 'index.html');
const real = yaml.load(read(root,config));

function interactive(site,route) {
  const {window} = new JSDOM(html(site,route),{url:'https://local.invalid/' + route,runScripts:'outside-only'});
  window.matchMedia = () => ({matches:true});
  window.HTMLElement.prototype.scrollIntoView = () => {};
  window.scrollTo = () => {};
  window.eval(read(site,'public/tide/projects.js'));
  return window;
}

test('The directory, static project URLs and linked posts contain only the configured work', () => {
  const directory = JSDOM.fragment(html(root,'projects/'));
  assert.equal(directory.querySelectorAll('[data-pick]').length,Math.min(4,real.projects.length));
  assert.equal(directory.querySelectorAll('.manifest [aria-current]').length,1);
  assert.doesNotMatch(read(root,'public/tide/search.json'), /fixture-project-/);
  for (const work of real.projects) {
    const text = html(root,'projects/' + work.id + '/');
    assert.doesNotMatch(text,/fixture-project-/);
    const page = JSDOM.fragment(text);
    const details = page.querySelector('.implementation:not([hidden])');
    assert.equal(details.dataset.work,work.id);
    assert.equal(page.querySelector('.project-intro:not([hidden]) h1').textContent,work.name+'.');
    for (const topic of work.topics || []) {
      const part = page.getElementById(topic.id);
      assert.ok(part, topic.id);
      for (const link of topic.links || []) {
        if (!link.post) continue;
        const target = part.querySelector('[data-post="' + link.post + '"]');
        const href = new URL(target.getAttribute('href'),'https://local.invalid');
        assert.ok(href.pathname.endsWith('/'+link.post+'/'));
        if (link.anchor) assert.equal(decodeURIComponent(href.hash.slice(1)),link.anchor);
      }
    }
  }
  assert.match(directory.querySelector('#payment').textContent,/尚未联调.*验签/);
});

test('Local shop, technical topics, links and the lighthouse follow the selected project', () => {
  const win = interactive(root,'projects/');
  const get = s => win.document.querySelector(s);
  const active = () => get('.implementation:not([hidden]) .explanation:not([hidden])');
  get('.study .try-shop').click();
  assert.equal(get('.portfolio').hasAttribute('data-closed'),true);
  get('.enter-scene').click();
  assert.equal(get('.scene:not([hidden])').dataset.stage,'sky');
  assert.equal(get('.lantern').getAttribute('aria-checked'),'false');
  get('.lantern').click();
  assert.equal(get('.result strong').textContent,'营业中');
  get('.shop .explore').click();
  get('.scene-detail [data-topic="payment"]').click();
  assert.equal(active().querySelector('.work-link').dataset.post,'e4cccf4f');
  get('.shop .back-to-project').click();
  assert.equal(active().dataset.detail,'payment');
  get('[data-pick="blog"]').click();
  assert.equal(active().querySelector('.work-link').dataset.post,'dacfcd5f');
  assert.equal(win.document.querySelectorAll('.implementation:not([hidden])').length,1);
  active().querySelector('.enter-scene').click();
  let toggles = 0;
  get('#palette').addEventListener('click',() => toggles++);
  get('.beacon').click();
  assert.equal(toggles,1);
  assert.equal(get('.scene:not([hidden])').dataset.stage,'blog');
  win.close();
});

test('Ten extra records need no custom scene and produce three sets of four projects', t => {
  const scratch = fs.mkdtempSync(path.join(__dirname,'.tide-work-'));
  t.after(() => {
    const dir = fs.realpathSync(scratch);
    assert.equal(path.dirname(dir),fs.realpathSync(__dirname));
    assert.match(path.basename(dir),/^\.tide-work-/);
    fs.rmSync(dir,{recursive:true,force:true});
  });
  for (const name of ['package.json','_config.yml','themes/tide-signal','source/_posts']) {
    fs.cpSync(path.join(root,name),path.join(scratch,name),{recursive:true});
  }
  const extra = Array.from({length:10},(_,i) => ({
    id:'fixture-project-'+i, name:'分页样例 '+(i+1), type:'练习',
    stack:['Java'],contribution:'仅在隔离测试期间使用。',detail:'校验无插图的项目详情。'
  }));
  // Use two actual records as the base, even after more real work is added.
  const rows = [...real.projects.slice(0,2),...extra];
  fs.writeFileSync(path.join(scratch,config),yaml.dump({...real,projects:rows}));
  const build = spawnSync(process.execPath,[path.join(root,'node_modules/hexo/bin/hexo'),'generate','--force'],
    {cwd:scratch, encoding:'utf8',windowsHide:true});
  assert.equal(build.status,0,build.stdout+build.stderr);
  const featured = site => JSDOM.fragment(html(site,'')).querySelector('.feature h2 a').getAttribute('href');
  assert.equal(featured(scratch),featured(root));
  assert.doesNotMatch(read(scratch,'public/tide/search.json'),/fixture-project-|分页样例/);
  let route = 'projects/';
  const visited = [];
  for (let i=1;i<=3;i++) {
    const win = interactive(scratch,route);
    const doc = win.document;
    const picks = [...doc.querySelectorAll('[data-pick]')];
    assert.equal(picks.length,4);
    assert.equal(doc.querySelector('.project-pages span').textContent,i+' / 3');
    for (const pick of picks) {
      pick.click();
      visited.push(pick.dataset.pick);
      assert.equal(win.location.pathname,pick.pathname);
      assert.equal(doc.querySelectorAll('.implementation:not([hidden])').length,1);
      assert.equal(doc.querySelector('.project-intro:not([hidden]) h1').textContent,pick.dataset.title+'.');
      const panel = doc.querySelector('.implementation:not([hidden])');
      assert.equal(panel.dataset.work,pick.dataset.pick);
      if (pick.dataset.pick.startsWith('fixture-project-')) {
        assert.equal(panel.querySelector('.enter-scene'),null);
        assert.ok(panel.textContent.includes('无插图'));
      }
    }
    const next = doc.querySelector('[aria-label="下一页"]');
    const previous = doc.querySelector('[aria-label="上一页"]');
    assert.equal(!!next,i<3);
    assert.equal(!!previous,i>1);
    if (previous) assert.equal(previous.pathname,'/projects/'+rows[(i-2)*4].id+'/');
    if (next) route = next.pathname.slice(1);
    win.close();
  }
  assert.deepEqual(visited,rows.map(row => row.id));
});
