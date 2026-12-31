'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const manifest = require('../themes/tide-signal/diagrams.json');

test('article diagrams retain stable PNG links, descriptive alternatives and two vector layouts', () => {
  const seen = [];
  for (const article of ['2026/11/26/ff2cf4f8', '2026/11/24/a1e3ffff', '2026/11/24/1c10a398']) {
    const page = new JSDOM(fs.readFileSync('public/' + article + '/index.html','utf8'));
    const pictures = page.window.document.querySelectorAll('.body-copy picture.tide-figure');
    for (const picture of pictures) {
      const img = picture.querySelector('img');
      const png = img.src.slice(5);
      assert.match(img.src, /^\/img\/[^/]+\.png$/);
      assert.ok(img.alt.length >= 12);
      assert.ok(fs.existsSync('public' + img.src));
      seen.push(png);
      const sources = [...picture.querySelectorAll('source')];
      assert.equal(sources.length, 2);
      assert.match(sources[0].media, /max-width/);
      for (const [i, item] of sources.entries()) {
        const spec = manifest[png];
        assert.equal(item.srcset,'/tide/figures/' + spec.slug + (i ? '' : '-small') + '.svg');
        const xml = fs.readFileSync('public' + item.srcset,'utf8');
        const art = new JSDOM(xml,{contentType:'image/svg+xml'});
        const svg = art.window.document.documentElement;
        const dims = spec[i ? 'wide' : 'small'];
        assert.equal(svg.getAttribute('viewBox'), '0 0 ' + dims.join(' '));
        assert.equal(item.getAttribute('width'), String(dims[0]));
        assert.equal(item.getAttribute('height'), String(dims[1]));
        assert.equal(svg.querySelector('script,foreignObject,image,[href]'),null);
        assert.match(xml,/prefers-color-scheme:\s*dark/);
        art.window.close();
      }
    }
    page.window.close();
  }
  for(const key of Object.keys(manifest)) assert.ok(seen.includes(key),key);
  assert.ok(seen.length >= 6);
});
