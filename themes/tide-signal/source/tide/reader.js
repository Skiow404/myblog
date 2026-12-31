// The generated HTML contains the full post and all native anchors, even without JavaScript.
(window.tideMount || ((_, start) => start(new AbortController().signal)))('reader', signal => {
  'use strict';
  const article = document.querySelector('.reading');
  const body = article.querySelector('.body-copy');
  const nav = article.querySelector('.chapters');
  const mobile = matchMedia('(max-width: 900px)');
  const labels = JSON.parse(article.dataset.labels);
  const highlights = JSON.parse(article.dataset.highlights);
  const number = n => String(n).padStart(2, '0');

  // Allow narrow screens to wrap at a call or member boundary without editing copied text.
  function wrapPoints(line) {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const node of texts) {
      const parts = node.data.split(/(?=\.[a-zA-Z_])|(?<=\()(?=\S)/);
      if (parts.length < 2) continue;
      const fragment = document.createDocumentFragment();
      parts.forEach((part, i) => {
        if (i) fragment.append(document.createElement('wbr'));
        fragment.append(part);
      });
      node.replaceWith(fragment);
    }
  }

  function enhanceCode(figure) {
    const lines = [...figure.querySelectorAll('td.code pre > .line')];
    if (!lines.length) return;
    const source = lines.map(line => line.textContent).join('\n');
    const language = [...figure.classList].find(name => name !== 'highlight') || 'text';
    const header = document.createElement('figcaption');
    header.textContent = ({java: 'Java', c: 'C', xml: 'XML', bash: 'Bash', yaml: 'YAML', text: 'Text'})[language] || language;
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '复制';
    copy.setAttribute('aria-label', '复制代码');
    copy.setAttribute('aria-live', 'polite');
    header.append(copy);
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    lines.forEach((line, i) => {
      line.dataset.line = i + 1;
      if (highlights.some(fragment => line.textContent.includes(fragment))) line.classList.add('key-line');
      wrapPoints(line);
      if (i) code.append('\n');
      code.append(line);
    });
    pre.append(code);
    figure.replaceChildren(header, pre);
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(source);
        copy.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = '已选中，请复制';
      }
      reset = setTimeout(() => { copy.textContent = '复制'; }, 1800);
    });
  }
  body.querySelectorAll('figure.highlight').forEach(enhanceCode);
  for (const table of body.querySelectorAll('table:not(.highlight table)')) {
    const fields = Array.from(table.tHead?.rows[0]?.cells || [], c => c.textContent);
    const scroll = document.createElement('div');
    scroll.className = 'table-wrap';
    table.before(scroll);
    scroll.append(table);
    // Keep the native table headings for assistive technology.
    if (fields.length && [...table.rows].every(row => row.cells.length === fields.length)) {
      table.classList.add('records');
      for (const row of table.tBodies[0]?.rows || []) {
        [...row.cells].forEach((cell, i) => {
          const value = document.createElement('div');
          value.append(...cell.childNodes);
          cell.dataset.field = fields[i];
          cell.append(value);
        });
      }
    }
  }

  const headings = [...body.querySelectorAll(':scope > h2[id]')];
  const links = [...nav.querySelectorAll('.toc-link')];
  const sections = [];
  const mode = nav.querySelector('.mode');
  const menu = nav.querySelector('.open-toc');
  const sizes = nav.querySelector('.sizes');
  let current = 0;
  let full = false;

  function keepPlace(change) {
    const top = mobile.matches ? 60 : 24;
    // The preceding section may still intersect the viewport at a section boundary.
    // Anchor to a block which will still be present when the other sections disappear.
    const blocks = (sections[current] || body).children;
    const anchor = [...blocks].find(el => el.getBoundingClientRect().bottom > top);
    const before = anchor?.getBoundingClientRect().top;
    change();
    if (anchor && anchor.getClientRects().length) {
      window.scrollBy(0, anchor.getBoundingClientRect().top - before);
    }
  }

  function remember(i) {
    try {
      localStorage.setItem('skiow.read', JSON.stringify({
        path: location.pathname.replace(/index\.html$/, ''),
        id: headings[i]?.id || '', number: i + 1, label: links[i]?.textContent.trim() || ''
      }));
    } catch { /* Private browsing can disable storage. */ }
  }

  // A match can span several syntax spans or a <wbr>. Keep their text and nesting intact.
  function markText(node, terms) {
    const spans = TideFind.ranges(node.textContent, terms);
    const texts = [];
    if (node.nodeType === 3) texts.push(node);
    else {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) texts.push(walker.currentNode);
    }
    let start = 0, first;
    for (const text of texts) {
      const end = start + text.length;
      const fragment = document.createDocumentFragment();
      let cursor = start;
      for (const [a,b] of spans) {
        if (a >= end || b <= start) continue;
        const left = Math.max(start,a), right = Math.min(end,b);
        const mark = document.createElement('mark');
        mark.className = 'found-text';
        mark.textContent = text.data.slice(left - start,right - start);
        fragment.append(text.data.slice(cursor - start,left - start),mark);
        first ||= mark;
        cursor = right;
      }
      if (cursor > start) {
        fragment.append(text.data.slice(cursor - start));
        text.replaceWith(fragment);
      }
      start = end;
    }
    return first;
  }
  function revealSearch() {
    const query = new URLSearchParams(location.search).get('q');
    if (!query?.trim() || !window.TideFind) return;
    const terms = TideFind.query(query);
    let best = 0, destination;
    const selected = sections[current] || body;
    for (const {node,text,code} of TideFind.passages(body)) {
      const score = TideFind.relevance(text,code,terms);
      if (!score) continue;
      const here = selected.contains(node);
      const first = markText(node,terms);
      if (code) node.classList.add('found-line');
      if (first && here && score > best) {
        best = score;
        destination = first;
      }
    }
    if (!destination) return;
    // Wait for native fragment scrolling. Keep the section heading visible when the hit fits.
    const position = () => requestAnimationFrame(() => {
      if (signal.aborted || !destination.getClientRects().length) return;
      const box = destination.getBoundingClientRect();
      const top = mobile.matches ? 78 : 30;
      if (box.top < top || box.bottom > innerHeight - 50) {
        destination.scrollIntoView({block:'center',inline:'nearest'});
      } else if (destination.closest('pre')) {
        destination.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    });
    if (document.readyState === 'complete') position();
    else addEventListener('load',position,{once:true,signal});
  }

  let step = 0;
  try { step = Math.max(-2, Math.min(3, parseInt(localStorage.getItem('skiow.font'), 10) || 0)); } catch {}
  function setSize() {
    article.style.setProperty('--zoom', step * 2 + 'px');
    sizes.querySelector('[data-step="-1"]').disabled = step <= -2;
    sizes.querySelector('[data-step="1"]').disabled = step >= 3;
  }
  for (const button of sizes.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      step += Number(button.dataset.step);
      keepPlace(setSize);
      try { localStorage.setItem('skiow.font', String(step)); } catch {}
    });
  }
  setSize();
  sizes.hidden = false;
  if (!headings.length || headings.length !== links.length) {
    remember(0);
    revealSearch();
    return;
  }

  // Move existing nodes, including the introductory paragraphs, without cloning article text.
  const nodes = [...body.childNodes];
  headings.forEach((h, i) => {
    const group = document.createElement('section');
    group.setAttribute('aria-labelledby', h.id);
    group.className = 'part';
    h.dataset.number = number(i + 1);
    h.tabIndex = -1;
    const firstText = [...h.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (firstText) firstText.textContent = firstText.textContent.replace(/^[一二三四五六七八九十]+、\s*/, '');
    const title = links[i].querySelector('.toc-text') || links[i];
    title.textContent = labels[i] || h.textContent.trim();
    sections.push(group);
  });
  let index = 0;
  for (const node of nodes) {
    if (node === headings[index + 1]) index++;
    sections[index].append(node);
  }
  body.append(...sections);
  const previous = article.querySelector('.previous');
  const next = article.querySelector('.next');
  const ribbon = article.querySelector('.ribbon');
  const count = nav.querySelector('.count');
  const archive = previous.getAttribute('href');
  const last = sections.length - 1;
  const hashFor = i => '#' + encodeURIComponent(headings[i].id);

  function menuOpen(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => menuOpen(!nav.classList.contains('open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      menuOpen(false);
      menu.focus({preventScroll:true});
    }
  }, {signal});
  document.addEventListener('click', event => {
    if (!nav.contains(event.target)) menuOpen(false);
  }, {signal});
  mobile.addEventListener('change', () => menuOpen(false), {signal});

  function mark(i) {
    current = i;
    remember(i);
    links.forEach((link, n) => {
      if (n === i) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    ribbon.textContent = number(i + 1);
    count.textContent = number(i + 1) + ' / ' + number(sections.length);
  }
  function show(i) {
    mark(i);
    sections.forEach((s, n) => { s.hidden = !full && n !== i; });
    mode.textContent = full ? '分节阅读' : '展开全文';
    mode.setAttribute('aria-pressed', String(full));
    previous.textContent = full || !i ? '← 全部文章' : '← 上一节';
    previous.href = full || !i ? archive : hashFor(i - 1);
    next.textContent = full || i === last ? '回到开头 ↑' : '下一节 →';
    next.href = full || i === last ? '#main' : hashFor(i + 1);
  }

  function syncScroll() {
    if (!full) return;
    let i = 0;
    for (let n = 1; n <= last; n++) {
      if (headings[n].getBoundingClientRect().top > (mobile.matches ? 112 : 76)) break;
      i = n;
    }
    if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) i = last;
    if (i !== current) mark(i);
  }
  document.addEventListener('scroll', syncScroll, {passive:true,signal});
  mode.addEventListener('click', () => {
    menuOpen(false);
    syncScroll();
    keepPlace(() => {
      full = !full;
      show(current);
    });
    if (!full) {
      const target = current ? hashFor(current) : location.pathname + location.search;
      history.replaceState(history.state, '', target);
    }
  });

  function fragment() {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return null; }
  }
  function follow(target, focus) {
    menuOpen(false);
    const i = sections.findIndex(s => target && s.contains(target));
    show(Math.max(0,i));
    if (i !== -1) {
      if (focus) headings[i].focus({preventScroll:true});
      const destination = i === 0 && target === headings[0] ? sections[0] : target;
      destination.scrollIntoView({block:'start'});
    } else if (target?.id === 'main' || focus) {
      window.scrollTo(0, 0);
    }
  }
  article.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = link.getAttribute('href');
    if (hash.length < 2) return;
    event.preventDefault();
    if (hash !== location.hash) history.pushState(null, '', hash);
    follow(fragment(), true);
  });
  window.addEventListener('hashchange', () => follow(fragment(), false), {signal});

  article.classList.add('segmented');
  mode.hidden = menu.hidden = ribbon.hidden = false;
  const target = fragment();
  if (target) follow(target, false);
  else show(0);
  revealSearch();
});
