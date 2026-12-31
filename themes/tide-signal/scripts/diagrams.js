'use strict';
const figures = require('../diagrams.json');

const fs = require('node:fs');
const path = require('node:path');

// New posts can carry their own two generated layouts beside a portable PNG.
function layouts(src) {
  if (Object.hasOwn(figures, src)) {
    const spec = figures[src];
    return {...spec, route: 'tide/figures/' + spec.slug};
  }
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\.png$/.test(src)) return;
  const route = 'img/' + src.slice(0, -4);
  const size = suffix => {
    const file = path.join(hexo.source_dir, route + suffix + '.svg');
    if (!fs.existsSync(file)) return;
    const vb = fs.readFileSync(file, 'utf8').match(/^<svg\b[^>]*\bviewBox="0 0 (\d+) (\d+)"/);
    if (vb) return vb.slice(1).map(Number);
  };
  const small = size('-small'), wide = size('');
  if (wide && small) return {route, small, wide};
}

// Supply a layout for each reading width while keeping existing article and image URLs.
hexo.extend.helper.register('tide_diagrams', function (content) {
  return content.replace(/<img\b[^>]*>/gi, tag => {
    const match = tag.match(/\ssrc=["']\/img\/([^"']+\.png)["']/i);
    const pair = match && layouts(match[1]);
    if (!pair) return tag;
    const { small, wide } = pair;
    const base = this.url_for(pair.route);
    const dims = ([w, h]) => ' width="' + w + '" height="' + h + '"';
    return '<picture class="tide-figure">' +
      '<source media="(max-width: 610px)" type="image/svg+xml" srcset="' + base + '-small.svg"' + dims(small) + '>' +
      '<source type="image/svg+xml" srcset="' + base + '.svg"' + dims(wide) + '>' +
      tag.replace(/^<img\b/i, '<img' + dims(wide)) + '</picture>';
  });
});
