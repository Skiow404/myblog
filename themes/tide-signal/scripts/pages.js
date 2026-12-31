'use strict';

// Keep the new navigation routes inside this theme so Butterfly stays independent.
hexo.extend.generator.register('tide-sections', () => [
  { path: 'about/index.html', layout: 'about', data: { section: 'about', title: '关于我' } }
]);

hexo.extend.helper.register('tide_title', function () {
  const p = this.page;
  if (this.is_home_first_page()) return this.config.title;
  const archiveDate = p.year && p.year + ' 年' + (p.month ? ' ' + p.month + ' 月' : '');
  const label = p.title || p.category || p.tag || archiveDate || '文章';
  return label + (p.current > 1 ? ' · 第 ' + p.current + ' 页' : '');
});

const summaries = {
  a12ecd74: '读 ArrayList 和 HashMap 源码时，我记下了它们怎么存数据、什么时候扩容。',
  fa71571e: '不用除法，怎样算出数组中除自己以外所有数的乘积？',
  '32aefb93': '第一次用 Hexo 和 Butterfly 搭博客，以及把它部署到 Vercel 时遇到的配置问题。',
  dacfcd5f: '2026 年 11 月 21 日，博客在本地跑起来了。用 Java 打个招呼。'
};
hexo.extend.helper.register('tide_meta', function (vista) {
  const p = this.page;
  const name = this.config.author;
  const page = p.current > 1 ? ' · 第 ' + p.current + ' 页' : '';
  let label = this.tide_title();
  let description = p.description;
  if (vista === 'home') {
    label = this.config.title + ' · Java 后端学习笔记';
    description = '我是 ' + name + '。这里有我学 Java 后端时做的项目、没想通的问题，还有折腾这个博客的过程。';
  } else if (vista === 'me') {
    description = name + ' 的书桌、Java 后端学习经历，还有剪视频、二次元和折腾博客这些爱好。';
  } else if (vista === 'read') {
    description ||= summaries[p.abbrlink] || p.title;
  } else if (vista === 'work' && p.title === '项目') {
    description = name + ' 的项目目录，记录苍穹外卖和这个博客的实现过程，附演示和相关文章。';
  } else if (vista === 'plain' || vista === 'notes') {
    if (this.is_home()) label = '博客文章' + page;
    else if (p.tag || p.category) label = (p.tag ? '标签 · ' : '分类 · ') + label;
    description = label + '，浏览 ' + name + ' 的 Java 后端、项目实践、算法和博客笔记。';
  }
  return {
    title: label + (vista === 'home' ? '' : ' · ' + name),
    description: description || this.config.description,
    url: this.full_url_for(p.path).replace(/index\.html$/, ''),
    image: this.full_url_for('tide/share.jpg')
  };
});

// Only index static documents. Search terms, topic filters and in-page fragments share their base URL.
hexo.extend.filter.register('after_generate', () => {
  const urls = hexo.route.list().filter(p => /(^|\/)index\.html$/.test(p)).sort()
    .map(p => new URL(p.replace(/index\.html$/, ''), hexo.config.url + '/').href.replaceAll('&','&amp;'));
  hexo.route.set('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(url => '  <url><loc>'+url+'</loc></url>').join('\n') + '\n</urlset>\n');
  hexo.route.set('robots.txt', 'User-agent: *\nAllow: /\nSitemap: '+hexo.config.url+'/sitemap.xml\n');
});

// These files still ship with Butterfly. The Tide theme and current posts do not reference them.
// Before linking a legacy file from a new article, move it out of this exclusion list.
hexo.extend.filter.register('after_generate', () => {
  for (const file of ['img/Favicon.png','img/avatar.jpg','img/blog-banner.png','img/logo.png']) {
    hexo.route.remove(file);
  }
});
