// Enhance the generated links, keeping the same URLs and static HTML for direct visits.
(() => {
  'use strict';
  const pages = window.tidePages;
  if (!pages || !window.fetch || !window.AbortController || !Element.prototype.animate) return;
  const root = document.documentElement;
  const mast = document.querySelector('.mast');
  const nav = [...mast.querySelectorAll('[data-section]')];
  const base = new URL('.', document.currentScript.src);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const views = {
    home: {section:'home', scripts:['sea']},
    notes: {section:'notes', css:'catalog', scripts:['find','catalog','book']},
    read: {section:'notes', css:'reading', scripts:['find','reader']},
    work: {section:'projects', css:'projects', scripts:['projects']},
    me: {section:'about', css:'about', scripts:['about','cut']},
    plain: {section:'notes', scripts:[]}
  };
  const cache = new Map(), assets = new Map(), images = new Map();
  let path = location.pathname, ticket = 0, marked, outgoing;
  history.scrollRestoration = 'manual';

  function loadAsset(file) {
    if (assets.has(file)) return assets.get(file);
    const css = file.endsWith('.css');
    const src = new URL(file,base).href;
    const ready = new Promise((resolve,reject) => {
      if (css && [...document.styleSheets].some(style=>style.href===src)) return resolve();
      if (!css && (file==='find.js' ? window.TideFind : pages.has(file.slice(0,-3)))) return resolve();
      const node = document.createElement(css?'link':'script');
      node.dataset.prepare = '';
      node.onload = resolve;
      node.onerror = () => { assets.delete(file); node.remove(); reject(new Error(file)); };
      if (css) { node.rel = 'stylesheet'; node.href = src; }
      else node.src = src;
      document.head.append(node);
    });
    assets.set(file,ready);
    return ready;
  }

  // Keep decoded artwork in memory for the current theme. A slow image never blocks
  // the visible page or its links, and we don't fetch a second theme speculatively.
  function art(view) {
    if (view!=='home' && view!=='me') return;
    const day = root.dataset.tide==='day';
    const file = (view==='me'?'study-':'')+(day?'day':'night')+
      (view==='home' && innerWidth<=635?'-mobile':'')+'.webp';
    if (!images.has(file)) {
      const image = new Image();
      image.src = new URL(file,base).href;
      const decoded = image.decode().catch(()=>images.delete(file));
      images.set(file,{image,decoded});
    }
    return images.get(file).decoded;
  }
  async function prepare(url) {
    const response = await fetch(url.pathname,{credentials:'same-origin'});
    if (!response.ok || response.redirected) throw new Error('Use native navigation');
    const doc = new DOMParser().parseFromString(await response.text(),'text/html');
    const view = doc.documentElement.dataset.vista;
    const body = doc.querySelector('main#main');
    if (!body || !Object.hasOwn(views,view)) throw new Error('Unrecognised page');
    // Only run this theme's known modules, never scripts from a fetched article.
    body.querySelectorAll('script:not([type="application/json"])').forEach(el=>el.remove());
    const {scripts,css} = views[view];
    const needs = scripts.map(name=>loadAsset(name+'.js'));
    if (css) needs.push(loadAsset(css+'.css'));
    art(view);
    await Promise.all(needs);
    return {view,body,title:doc.title,classes:doc.body.className,
      canonical:doc.querySelector('link[rel=canonical]').getAttribute('href'),
      description:doc.querySelector('meta[name=description]').content};
  }
  function getPage(url) {
    if (!cache.has(url.pathname)) {
      if (cache.size>=10) cache.delete(cache.keys().next().value);
      const task = prepare(url).catch(error => { cache.delete(url.pathname); throw error; });
      cache.set(url.pathname,task);
    }
    return cache.get(url.pathname);
  }
  function clearMark() {
    marked?.removeAttribute('data-departing');
    marked = null;
  }
  function dropOld() {
    outgoing?.remove();
    outgoing = null;
  }
  function change(page,url,restore,keyboard) {
    const {view} = page;
    dropOld();
    document.querySelectorAll('.art-preparation').forEach(el=>el.remove());
    const before = root.dataset.vista;
    const body = document.importNode(page.body,true);
    const old = document.getElementById('main');
    const y = restore && Number.isFinite(history.state?.y) ? history.state.y : 0;
    const animate = !motion.matches && !document.hidden && scrollY<12 && !url.hash && y<12 && before!==view;
    const voyage = window.tideVoyage;
    const pose = animate ? voyage?.take(view) : null;
    if (!pose) voyage?.finish();

    if (!restore) {
      history.replaceState({...history.state,y:scrollY},'');
      history.pushState(null,'',url);
    }
    path = url.pathname;
    pages.leave();
    root.dataset.vista = view;
    document.body.className = page.classes;
    window.tideMeta(page);
    for (const link of nav) {
      if (link.dataset.section===views[view].section) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    old.replaceWith(body);
    window.scrollTo(0,0);
    for (const name of views[view].scripts) if (name!=='find') pages.start(name);
    if (y && !url.hash) window.scrollTo(0,y);
    if (keyboard) {
      const heading=body.querySelector('h1') || body;
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
    if (animate && !scrollY) {
      // Expose the new content once, under a fading copy of the *actual* old
      // surface. Do not animate new content from full brightness back to dark.
      old.removeAttribute('id');
      old.className='previous-view';
      // Bound the fading surface, especially the long illustrated About page.
      old.style.maxHeight='calc(100vh - var(--bar))';
      old.style.overflow='clip';
      old.setAttribute('aria-hidden','true');
      old.inert=true;
      outgoing=old;
      document.body.append(old);
      const cover=old.animate([{opacity:1},{opacity:0}],{
        duration:pose?.interrupted?95:155, easing:'cubic-bezier(.36,0,.34,1)', fill:'both'
      });
      cover.onfinish=()=>{ if (outgoing===old) dropOld(); };
      voyage?.show(pose);
    }
    clearMark();
    document.dispatchEvent(new CustomEvent('tide:ready',{detail:{view}}));
  }
  async function visit(url,{restore=false,keyboard=false}={}) {
    const id=++ticket;
    let timeout, artLimit;
    try {
      const page=await Promise.race([getPage(url),new Promise((_,reject)=>{
        timeout=setTimeout(()=>reject(new Error('Slow page')),1300);
      })]);
      if (ticket!==id) return;
      const decoded=art(page.view);
      if (decoded) await Promise.race([decoded,new Promise(resolve=>{artLimit=setTimeout(resolve,170);})]);
      if (ticket!==id) return;
      change(page,url,restore,keyboard);
    } catch {
      if (ticket!==id) return;
      clearMark();
      if (restore || location.href===url.href) location.reload();
      else location.assign(url.href);
    } finally { clearTimeout(timeout); clearTimeout(artLimit); }
  }

  function destination(link) {
    if (!link || link.hasAttribute('download') || link.target || link.relList.contains('external')) return;
    const url=new URL(link.href);
    if (url.origin!==location.origin || !url.pathname.endsWith('/')) return;
    if (url.pathname===location.pathname && url.hash) return;
    return url;
  }
  document.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    const link=event.target.closest('a[href]');
    const url=destination(link);
    if (!url) return;
    event.preventDefault();
    clearMark();
    if (url.href===location.href) {
      ++ticket;
      window.scrollTo(0,0);
      return;
    }
    marked=link;
    marked.setAttribute('data-departing','');
    visit(url,{keyboard:event.detail===0});
  });
  addEventListener('popstate',event=>{
    ++ticket;
    clearMark();
    const url=new URL(location.href);
    const view=root.dataset.vista;
    // An open catalogue or project already knows how to restore its own filters and tabs.
    if (url.pathname===path || (view==='work' && url.pathname.startsWith(nav[2].pathname)) ||
        (view==='notes' && (url.pathname===nav[1].pathname ||
        url.pathname.startsWith(nav[1].pathname+'page/')))) return;
    event.stopImmediatePropagation();
    visit(url,{restore:true});
  },true);
  addEventListener('pagehide',()=>{ ++ticket; dropOld(); clearMark(); });

  // Warm the expensive artwork once, off the interaction path. The temporary
  // layer has no scripts, focus targets, history, main landmark or scroll area.
  function warmArt(page) {
    if (motion.matches || root.dataset.vista===page.view || document.hidden || marked || outgoing || root.dataset.sailing) return;
    const layer = document.createElement('div');
    layer.className='art-preparation';
    layer.inert=true;
    layer.setAttribute('aria-hidden','true');
    const selector = {me:'#skiow-about',work:'.project-hero',notes:'.pocket'}[page.view];
    if (!selector || document.querySelector(selector)) return;
    const art = document.importNode(page.body.querySelector(selector),true);
    if (page.view==='work') layer.classList.add('portfolio');
    if (page.view==='notes') {
      art.style.cssText='width:min(32vw,430px);margin:0';
      pages.start('book',art);
    }
    layer.append(art);
    document.body.append(layer);
    requestAnimationFrame(()=>requestAnimationFrame(()=>layer.remove()));
  }

  if (!navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType||'')) {
    const warm = link => {
      const url=destination(link);
      if (url && url.pathname!==location.pathname) getPage(url).catch(()=>{});
    };
    // On the archive, prefer the article the reader is about to open to offscreen artwork.
    const hint = e => {
      const link = e.target.closest('.entry h2 a[href]');
      if (link) warm(link);
    };
    document.addEventListener('pointerover',hint);
    document.addEventListener('focusin',hint);
    mast.addEventListener('pointerover',e=>warm(e.target.closest('a[href]')));
    mast.addEventListener('focusin',e=>warm(e.target.closest('a[href]')));
    // Fetch and decode early, but never rasterise all three hidden scenes in
    // the same frame. Leave the first tap and any in-progress flight alone.
    const queue=[];
    let warming=false, lastVisit=performance.now();
    document.addEventListener('tide:ready',()=>{lastVisit=performance.now();});
    function paintNext() {
      if (!queue.length) { warming=false; return; }
      if (document.hidden) { warming=false; return; }
      if (marked || outgoing || root.dataset.sailing || performance.now()-lastVisit<1150) {
        setTimeout(()=>idle(paintNext),280);
        return;
      }
      warmArt(queue.shift());
      setTimeout(()=>idle(paintNext),360);
    }
    function scheduleArt(page) {
      if (motion.matches || !['work','me','notes'].includes(page.view)) return;
      // The study has the most expensive first paint.
      if (page.view==='me') queue.unshift(page);
      else queue.push(page);
      if (!warming) { warming=true; idle(paintNext); }
    }
    const prime=()=>{
      if (document.hidden) return;
      for(const link of nav) {
        if(link.pathname===location.pathname) continue;
        getPage(link).then(scheduleArt).catch(()=>{});
      }
      art('home'); art('me');
    };
    const idle = task => window.requestIdleCallback ? requestIdleCallback(task,{timeout:900}) : setTimeout(task,300);
    if (root.dataset.vista === 'notes') {
      idle(() => {
        if (!document.hidden && !location.search) warm(document.querySelector('#main .entry h2 a'));
      });
      setTimeout(()=>idle(prime),1500);
    } else idle(prime);
  }
})();
