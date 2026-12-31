(window.tideMount || ((_, start) => start(new AbortController().signal)))('catalog', signal => {
  'use strict';
  const root = document.querySelector('.library');
  const get = selector => root.querySelector(selector);
  const data = JSON.parse(document.querySelector('#directory').textContent);
  const {topics, posts, base, size} = data;
  const search = window.TideFind;
  const input = get('.lookup input');
  const list = get('.results');
  const nav = get('.leaf-nav');
  const notice = get('.notice');
  const tagFilter = get('.tag-filter');
  const wipe = get('.wipe');
  const resume = get('.resume');
  const categories = [...root.querySelectorAll('.topics a')];
  const topicOf = key => topics.find(item => item.key === key);
  let state, index, loading, composing = false;
  let revision = 0;
  const element = (tag, className, label) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label != null) node.textContent = label;
    return node;
  };

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const segments = location.pathname.slice(base.length).split('/');
    return {
      q: (params.get('q') || '').slice(0, 100),
      topic: topicOf(params.get('topic'))?.key || '',
      tag: params.get('tag') || '',
      page: segments[0] === data.pagination ? Math.max(1, Number(segments[1]) || 1) : 1
    };
  }
  function urlFor(next) {
    const url = new URL(base, location.origin);
    if (next.page > 1) url.pathname += data.pagination + '/' + next.page + '/';
    for (const key of ['topic','tag','q']) if (next[key]) url.searchParams.set(key, next[key]);
    return url.pathname + url.search;
  }
  function articleUrl(post, hit) {
    const url = new URL(post.path, location.origin);
    if (state.q.trim()) url.searchParams.set('q', state.q.trim());
    if (hit?.id) url.hash = encodeURIComponent(hit.id);
    return url.pathname + url.search + url.hash;
  }

  // Keep a single bookmark independent of the active filters. Never trust a stored URL.
  function bookmark() {
    resume.hidden = true;
    try {
      const last = JSON.parse(localStorage.getItem('skiow.read'));
      const post = posts.find(p => p.path === last?.path);
      if (!post) return;
      resume.href = post.path + (last.id ? '#' + encodeURIComponent(last.id) : '');
      resume.querySelector('span').dataset.step = last.id ? '第 ' + last.number + ' 节 →' : '→';
      resume.title = post.short;
      resume.querySelector('b').textContent = post.short;
      resume.querySelector('small').textContent = last.id ? '第 ' + last.number + ' 节 · ' + last.label : '';
      resume.hidden = false;
    } catch { /* Storage is optional. */ }
  }
  function emphasize(container, text, terms) {
    let pos = 0;
    for (const [a,b] of search.ranges(text, terms)) {
      container.append(text.slice(pos,a), element('mark','',text.slice(a,b)));
      pos = b;
    }
    container.append(text.slice(pos));
  }
  function excerpt(post, hit, terms) {
    const link = element('a','passage');
    link.href = articleUrl(post, hit);
    const heading = element('span','chapter');
    if (hit.id) heading.append(element('span','part-no',String(hit.number).padStart(2,'0')));
    if (hit.title) emphasize(heading,hit.title,terms);
    else heading.append('全文');
    heading.append(element('span','go',' →'));
    const text = element(hit.code ? 'code' : 'span','quote');
    const first = search.ranges(hit.text, terms)[0]?.[0] || 0;
    const start = Math.max(0, first - 25);
    const end = start + Math.max(84, terms.phrase.length + 36);
    const slice = (start ? '…' : '') + hit.text.slice(start,end) + (end < hit.text.length ? '…' : '');
    link.append(heading);
    if (hit.text !== hit.title) {
      emphasize(text, slice, terms);
      link.append(text);
    }
    return link;
  }

  function filterLink(label, type, value) {
    const link = element('a', type, label);
    link.dataset[type] = value;
    const next = type === 'tech' ? {tag:value, page:1} : {...state, topic:value, page:1};
    link.href = urlFor(next);
    link.setAttribute('aria-label', (type === 'tech' ? '筛选标签 ' : '查看分类 ') + label);
    return link;
  }
  function entry({post, primary, hits}, terms) {
    const item = element('article','entry');
    const heading = element('h2');
    const link = element('a');
    link.href = articleUrl(post, primary);
    link.title = post.title;
    const title = terms.words.length && !search.ranges(post.short,terms).length &&
      search.ranges(post.title,terms).length ? post.title : post.short;
    emphasize(link, title, terms);
    heading.append(link);
    const date = element('time','',post.date.replaceAll('-', '.'));
    date.dateTime = post.date;
    const meta = element('div','entry-meta');
    const topic = topicOf(post.topic);
    if (post.topic && topic) meta.append(filterLink(topic.name, 'kind', topic.key));
    const tags = post.tags.filter(tag => tag === state.tag || search.ranges(tag, terms).length);
    for (const name of [...new Set([...tags, ...post.tags])].slice(0,2)) {
      meta.append(filterLink(name,'tech',name));
    }
    item.append(heading, date, meta);
    if (primary) {
      item.append(excerpt(post, primary, terms));
      if (hits.length > 1) {
        const more = element('details','matches');
        more.append(element('summary','', '另有 ' + (hits.length - 1) + ' 个小节'));
        for (const hit of hits) if (hit !== primary) more.append(excerpt(post, hit, terms));
        item.append(more);
      }
    }
    return item;
  }

  function paginate(total) {
    nav.replaceChildren();
    if (total < 2) return;
    function add(n, caption, label) {
      const active = caption == null && n === state.page;
      const link = element(active ? 'span' : 'a', '', caption || String(n));
      if (active) link.setAttribute('aria-current','page');
      else link.href = urlFor({...state, page:n});
      link.setAttribute('aria-label',label || '第 ' + n + ' 页');
      nav.append(link);
    }
    if (state.page > 1) add(state.page - 1,'←','上一页');
    let prev = 0;
    for (let n = 1; n <= total; n++) {
      if (n !== 1 && n !== total && Math.abs(n - state.page) > 1) continue;
      if (n - prev > 1) nav.append(element('span','','…'));
      add(n);
      prev = n;
    }
    if (state.page < total) add(state.page + 1,'→','下一页');
  }
  function loadIndex() {
    if (!loading) {
      loading = fetch(data.indexUrl, {cache:'no-cache',signal}).then(response => {
        if (!response.ok) throw Error('Missing search index');
        return response.json();
      }).catch(error => {
        loading = null;
        throw error;
      });
    }
    return loading;
  }

  async function render(restore, focusList = false) {
    const ticket = ++revision;
    const terms = search.query(state.q);
    const searching = !!terms.words.length;
    const status = get('.found');
    const hidden = !input.value;
    wipe.hidden = hidden;
    get('kbd').hidden = !hidden || !!state.tag;
    for (const link of categories) {
      const key = link.dataset.topic;
      if (state.topic === key) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
      link.href = urlFor({...state,topic:key,page:1});
    }
    tagFilter.hidden = !state.tag;
    tagFilter.textContent = state.tag + '　×';
    tagFilter.setAttribute('aria-label','取消标签 ' + state.tag);
    notice.hidden = true;
    notice.replaceChildren();
    let failed = false;
    if (searching && !index) {
      status.textContent = '查找中';
      try { index = await loadIndex(); } catch { failed = true; }
      if (signal.aborted || ticket !== revision) return;
    }
    const results = [];
    for (const post of posts) {
      if (state.topic && state.topic !== post.topic || state.tag && !post.tags.includes(state.tag)) continue;
      const result = searching ? search.match(post,index?.[post.path],terms) : {post,score:0};
      if (result) results.push(result);
    }
    results.sort((a,b) => b.score - a.score);
    const total = Math.ceil(results.length / size);
    if (!failed && state.page > Math.max(total,1)) {
      state.page = Math.max(total,1);
      history.replaceState(history.state,'',urlFor(state));
    }
    if (window.tideMeta) {
      const name = document.querySelector('.identity').textContent.trim();
      const label = '文章' + (state.page > 1 ? ' · 第 ' + state.page + ' 页' : '');
      window.tideMeta({title:label+' · '+name,canonical:urlFor({page:state.page}),
        description:label+'，浏览 '+name+' 的 Java 后端、项目实践、算法和博客笔记。'});
    }
    status.textContent = searching || state.tag ? results.length + ' 篇' : '';
    const offset = (state.page - 1) * size;
    list.replaceChildren(...results.slice(offset,offset + size).map(r => entry(r,terms)));
    list.dispatchEvent(new Event('catalog:render'));
    if (failed || !results.length) {
      notice.hidden = false;
      notice.append(element('p','',failed ? '没能加载全文，暂时只能查文章信息。' : '没有找到匹配的文章。'));
      const reset = element('button','',failed ? '重新加载全文' : '清空条件，查看全部文章');
      reset.type = 'button';
      reset.onclick = () => failed ? render() : change({q:'',topic:'',tag:'',page:1},true);
      notice.append(reset);
    }
    paginate(total);
    if (restore) {
      for (const i of restore.expanded || []) {
        const details = list.children[i]?.querySelector('details');
        if (details) details.open = true;
      }
      if (Number.isFinite(restore.y)) scrollTo(0,restore.y);
    }
    if (focusList) {
      const target = list.querySelector('h2 a') || notice.querySelector('button');
      target?.focus({preventScroll:true});
      if (scrollY > 0) get('.lookup').scrollIntoView({block:'start'});
    }
  }

  // Save the old entry before following a real article link, including non-BFCache navigations.
  function save() {
    const expanded = [...list.children].flatMap((row,i) => row.querySelector('details[open]') ? [i] : []);
    history.replaceState({y:scrollY, expanded},'');
  }
  function change(patch, push = false, focusList = false) {
    const before = state;
    const next = {...state, page:1, ...patch};
    const nextUrl = urlFor(next);
    if (push && nextUrl !== urlFor(state)) {
      save();
      history.pushState(null,'',nextUrl);
    } else history.replaceState(null,'',nextUrl);
    state = next;
    input.value = state.q;
    if (push) get('.pocket').dispatchEvent(new CustomEvent('turn',{detail:state.page < before.page}));
    render(null,focusList);
  }
  function restore() {
    state = readUrl();
    input.value = state.q;
    bookmark();
    render(history.state);
  }
  root.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.closest('.topics,.leaf-nav') || link.matches('.tech,.kind')) {
      event.preventDefault();
      if (link.matches('.tech')) change({tag:link.dataset.tech,topic:'',q:''},true,true);
      else if (link.matches('.kind')) change({topic:link.dataset.kind},true,true);
      else if (link.closest('.topics')) change({topic:link.dataset.topic},true);
      else {
        const target = new URL(link.href).pathname.slice(base.length).split('/');
        change({page:Number(target[1]) || 1},true,true);
      }
    } else save();
  });
  function type() {
    if (!composing && state.q !== input.value) change({q:input.value});
  }
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; type(); });
  input.addEventListener('input', type);
  wipe.onclick = () => { change({q:''}); input.focus(); };
  tagFilter.onclick = () => { change({tag:''},true); input.focus(); };
  document.addEventListener('keydown', async event => {
    if (event.isComposing || composing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/' && event.target !== input) {
      event.preventDefault();
      input.focus();
    } else if (event.target === input && event.key === 'Escape') {
      if (input.value) wipe.click();
      else input.blur();
    } else if (event.target === input && event.key === 'Enter' && state.q.trim()) {
      event.preventDefault();
      const ticket = revision;
      if (loading && !index) await loading.catch(() => {});
      if (!signal.aborted && ticket === revision) list.querySelector('h2 a')?.click();
    }
  }, {signal});
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('popstate',restore, {signal});
  addEventListener('pageshow', event => { if (event.persisted) restore(); }, {signal});
  addEventListener('storage', event => { if (event.key === 'skiow.read') bookmark(); }, {signal});
  get('.lookup').hidden = false;
  restore();
});
