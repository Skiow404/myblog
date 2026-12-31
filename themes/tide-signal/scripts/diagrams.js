'use strict';
const figures = require('../diagrams.json');

// Supply a layout for each reading width while keeping existing article and image URLs.
hexo.extend.helper.register('tide_diagrams', function (content) {
  return content.replace(/<img\b[^>]*>/gi, tag => {
    const match = tag.match(/\ssrc=["']\/img\/([^"'/]+\.png)["']/i);
    if (!match || !Object.hasOwn(figures, match[1])) return tag;
    const { slug, small, wide } = figures[match[1]];
    const base = this.url_for('tide/figures/' + slug);
    const dims = ([w, h]) => ' width="' + w + '" height="' + h + '"';
    return '<picture class="tide-figure">' +
      '<source media="(max-width: 610px)" type="image/svg+xml" srcset="' + base + '-small.svg"' + dims(small) + '>' +
      '<source type="image/svg+xml" srcset="' + base + '.svg"' + dims(wide) + '>' +
      tag.replace(/^<img\b/i, '<img' + dims(wide)) + '</picture>';
  });
});
