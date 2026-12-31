'use strict';

const { JSDOM } = require('jsdom');
const { url_for } = require('hexo-util');
const { passages } = require('../source/tide/find.js');
const url = path => url_for.call(hexo, path);
const size = 7;
let directory;

// Configure only the active theme's archive generator, leaving /page/N/ and the old theme alone.
hexo.extend.filter.register('before_generate', () => {
  hexo.config.archive_generator.per_page = size;
});

function extract(post) {
  const dom = JSDOM.fragment(post.content);
  const headings = [...dom.children].filter(el => el.matches('h2[id]'));
  const parts = headings.map(el => ({
    id: el.id,
    title: el.textContent.trim().replace(/^[一二三四五六七八九十]+、\s*/, ''),
    lines: []
  }));
  if (!parts.length) parts.push({id: '', title: '', lines: []});
  let part = parts[0];
  for (const {node, text, code} of passages(dom)) {
    const position = headings.indexOf(node);
    if (position >= 0) part = parts[position];
    else part.lines.push(code ? [text] : text);
  }
  return parts;
}

hexo.extend.generator.register('tide-search', locals => {
  const theme = hexo.theme.config;
  const base = url(hexo.config.archive_dir + '/');
  const topics = (theme.topics || []).map(topic => ({...topic, count: 0}));
  const tags = Object.create(null);
  const index = Object.create(null);
  const posts = [];
  for (const post of locals.posts.sort('-date').toArray()) {
    if (!post.published || /^_drafts[\\/]/.test(post.source)) continue;
    const path = url(post.path);
    const categories = post.categories.toArray();
    const topic = topics.find(item => categories.some(c => c.name === item.source || c.name === item.name));
    if (topic) {
      topic.count++;
      topic.url = url(categories.find(c => c.name === topic.source || c.name === topic.name).path);
    }
    const names = post.tags.toArray().map(t => {
      tags[t.name] = url(t.path);
      return t.name;
    });
    const preferred = theme.promote_tags?.[post.abbrlink] || [];
    const sorted = [...new Set([...preferred.filter(name => names.includes(name)), ...names])];
    const date = post.date.format('YYYY-MM-DD');
    const meta = [date, post.date.format('YYYY.MM.DD'), post.date.format('YYYY年MM月DD日'),
      post.date.format('YYYY年M月D日'), ...categories.map(c => c.name), topic?.name].join(' ');
    posts.push({
      path, date, title: post.title, short: theme.short_titles?.[post.abbrlink] || post.title,
      topic: topic?.key || '', tags: sorted,
      keys: [post.keywords, post.description].flat().filter(Boolean).join(' '), meta
    });
    index[path] = extract(post);
  }
  topics.unshift({key: '', name: '全部文章', short: '全部', count: posts.length, url: base});
  directory = {base, size, topics, posts, tags, pagination: hexo.config.pagination_dir, indexUrl: url('tide/search.json')};
  return {path: 'tide/search.json', data: JSON.stringify(index)};
});

hexo.extend.helper.register('tide_directory', () => directory);
hexo.extend.helper.register('tide_catalogue', function () {
  const p = this.page;
  return !!p.archive && !p.year && !p.category && !p.tag;
});
