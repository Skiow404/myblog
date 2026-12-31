'use strict';

const { url_for } = require('hexo-util');
const { JSDOM } = require('jsdom');

const capacity = 4;
const url = path => url_for.call(hexo, path);
const route = project => 'projects/' + project.id + '/';

function checkIds(rows, label) {
  const seen = new Set();
  for (const {id} of rows) {
    if (!/^[a-z][a-z0-9-]*$/.test(id || '') || seen.has(id) || ['demo','main','palette'].includes(id)) {
      throw new Error('[tide-signal] ' + label + ' 的标识无效或重复 ' + id);
    }
    seen.add(id);
  }
}

// A project points to a published post by its immutable short ID, not its position or category.
hexo.extend.generator.register('tide-projects', locals => {
  const projects = hexo.theme.config.projects || [];
  const posts = new Map(locals.posts.toArray().filter(p => p.published && !/^_drafts[\\/]/.test(p.source))
    .map(p => [String(p.abbrlink), p]));
  checkIds(projects, '项目');
  function link(item) {
    if (item.post != null) {
      const post = posts.get(String(item.post));
      if (!post) {
        hexo.log.warn('[tide-signal] 项目引用的文章未公开，已略过 ' + item.post);
        return null;
      }
      const target = url(post.path);
      let fragment = '';
      if (item.anchor) {
        if (JSDOM.fragment(post.content).getElementById(item.anchor)) fragment = '#' + encodeURIComponent(item.anchor);
        else hexo.log.warn('[tide-signal] 小节已改变，改为链接文章开头 ' + item.post + ' ' + item.anchor);
      }
      return {href: target + fragment, label: item.label || post.title, post: item.post};
    }
    if (item.path && !/^([a-z][a-z\d+.-]*:|[\\/])/i.test(item.path)) {
      return {href: url(item.path), label: item.label};
    }
    if (item.url && /^https:\/\//i.test(item.url)) return {href:item.url, label:item.label};
    throw new Error('[tide-signal] 请提供文章短码、站内路径或 HTTPS 地址');
  }
  const links = rows => (rows || []).map(link).filter(Boolean);
  const entries = projects.map(row => {
    const topics = row.topics?.length ? row.topics : [{id:'overview',label:'实现说明',text:row.detail}];
    checkIds(topics, row.name + ' 主题');
    return {
      ...row, url:url(route(row)), stack:row.stack || [], links:links(row.links),
      topics:topics.map(t => ({...t,links:links(t.links)}))
    };
  });

  function render(current, directory = false) {
    const start = Math.floor(current / capacity) * capacity;
    const selected = entries[current];
    return {
      path: (directory ? 'projects/' : route(selected)) + 'index.html',
      layout:'projects',
      data:{
        section:'projects', title:directory ? '项目' : selected.name + ' · 项目',
        description:selected?.contribution, chosen:selected?.id,
        batch:entries.slice(start,start + capacity),
        pageNumber:start / capacity + 1, pageCount:Math.ceil(entries.length / capacity),
        older:entries[start + capacity]?.url, newer:entries[start - capacity]?.url
      }
    };
  }
  return [render(0,true), ...entries.map((_,i) => render(i))];
});
