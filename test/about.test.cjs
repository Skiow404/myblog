const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('public/about/index.html');

function openAbout(t) {
  const {window} = new JSDOM(html, {
    url: 'https://local.invalid/about/', runScripts: 'outside-only', pretendToBeVisual: true
  });
  t.after(() => window.close());
  window.matchMedia = () => ({matches:true});
  // jsdom has no layout. Canvas drawing, hit areas and touch are tested in the browser.
  window.ResizeObserver = class { observe() {} };
  for (const file of ['about.js', 'cut.js']) window.eval(read('public/tide/' + file));
  return window;
}

test('About preserves the public contacts and keeps its artwork and scripts local', t => {
  const {document} = openAbout(t);
  const published = read('themes/butterfly/_config.yml');
  const contacts = Array.from(document.querySelectorAll('.contact a'), a => a.href);
  assert.equal(contacts.length, 2);
  assert.match(contacts[0], /^https:\/\/github\.com\/[^/]+$/);
  assert.match(contacts[1], /^mailto:[^@]+@.+$/);
  for (const address of contacts) assert.ok(published.includes(address));
  for (const asset of ['about.css','about.js','cut.js','beat.wav']) {
    assert.ok(html.includes('/tide/' + asset));
    assert.ok(!read('public/index.html').includes('/tide/' + asset));
  }
  for (const view of ['night', 'day']) {
    const file = 'study-' + view + '.webp';
    assert.ok(read('public/tide/about.css').includes(file));
    assert.equal(fs.readFileSync(path.join(root, 'public/tide', file)).toString('ascii', 8, 12), 'WEBP');
  }
  assert.equal(fs.readFileSync(path.join(root, 'public/tide/beat.wav')).toString('ascii', 8, 12),'WAVE');
  assert.ok(document.querySelector('.glider svg path'));
  assert.equal(document.querySelector('.desk-boat').pathname, '/projects/');
  assert.ok(document.querySelector('.desk-hull path'));
  assert.ok(document.querySelector('.draft-lines path'));
  const firstPost = document.querySelector('.first-post');
  assert.equal(firstPost.href, document.querySelector('[data-use=java] .note-link').href);
  assert.ok(read('public' + firstPost.pathname + 'index.html').includes('Hello, MyBlog!'));
});

test('The monitor, portrait, learning notes and all six technical examples work together', t => {
  const {document} = openAbout(t);
  const el = selector => document.querySelector(selector);
  const computer = el('.terminal');
  computer.click();
  assert.equal(el('.javaLine').hidden, false);
  assert.equal(el('.javaLine').textContent.replace(/\s/g,''), 'System.out.println("Hello,MyBlog!");');
  computer.click();
  assert.equal(el('.javaLine').hidden, true);
  const story = () => el('#skiow-portrait-story [aria-hidden=false]').textContent;
  const initial = story();
  el('.knot').click();
  assert.match(story(), /ChatGPT.*Codex/);
  el('.sceneCue[data-scenelet=breeze]').click();
  assert.equal(story(), initial);
  const buttons = document.querySelectorAll('[data-tech]');
  assert.equal(buttons.length, 6);
  for (const button of buttons) {
    button.click();
    assert.equal(document.querySelectorAll('[data-tech][aria-pressed=true]').length, 1);
    const note = el('[data-use][aria-hidden=false]');
    assert.equal(note.dataset.use, button.dataset.tech);
    assert.ok(note.querySelector('code').textContent && note.querySelector('p').textContent);
    assert.ok(note.querySelector('.note-link'));
  }
  const links = document.querySelectorAll('.journal a, .note-link');
  assert.equal(links.length, 9);
  for (const link of links) {
    assert.match(link.pathname, /^\/\d{4}\/\d\d\/\d\d\/[0-9a-f]+\/$/);
    const post = read('public' + link.pathname + 'index.html');
    if (link.closest('[data-use=java]')) {
      assert.ok(post.includes('Hello, MyBlog!'));
    } else {
      const id = decodeURIComponent(link.hash.slice(1));
      assert.ok(id && post.includes('id="' + id + '"'), link.href);
    }
  }
});

test('Cuts start muted, can be nudged either way and stop on page exit', t => {
  const w = openAbout(t);
  const el = selector => w.document.querySelector(selector);
  const cue = el('[data-scenelet=cut]');
  cue.click();
  assert.equal(el('.unmute').getAttribute('aria-pressed'),'false');
  assert.equal(el('.timing').textContent, '晚了 5 帧');
  for (const offset of [5, 0, -1]) {
    el('.trim').value = offset;
    el('.trim').dispatchEvent(new w.Event('input'));
    // Scrubbing freezes at the middle beat so an early cut already shows the boat.
    assert.equal(el('.monitor').classList.contains('boat-shot'), offset <= 0);
    assert.equal(el('#sk-cuts').classList.contains('lined'), offset === 0);
  }
  el('.align-beat').click();
  assert.equal(el('.timing').textContent,'正好踩点');
  assert.equal(el('.replay').getAttribute('aria-label'),'暂停预览');
  w.dispatchEvent(new w.Event('pagehide'));
  assert.equal(el('.replay').getAttribute('aria-label'),'播放预览');
  cue.click();
  assert.equal(el('#sk-cuts').hidden, true);
  assert.equal(el('.takes p').hidden, false);
});
