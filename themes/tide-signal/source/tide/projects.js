(window.tideMount || ((_, start) => start(new AbortController().signal)))('projects', signal => {
  'use strict';
  const root = document.querySelector('.portfolio');
  const get = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const picks = all('[data-pick]');
  const original = get('[data-pick][aria-current]');
  const boat = get('.blueprint');
  const docks = get('.docks');
  const study = get('.study');
  const cases = picks.map(link => {
    const id = link.dataset.pick;
    const scene = get('[data-stage="' + id + '"]');
    const panel = get('[data-work="' + id + '"]');
    const overview = get('[data-overview="' + id + '"]');
    const tabs = [...panel.querySelectorAll('[data-topic]')];
    const sections = [...panel.querySelectorAll('[data-detail]')];
    const open = panel.querySelector('.enter-scene');
    const explore = scene?.querySelector('.explore');
    return {link, panel, overview, tabs, sections, scene, open, explore, caption:explore?.textContent};
  });

  function animate(node,frames,ms = 250) {
    if (reduced.matches || !node?.animate) return;
    node.getAnimations().filter(a => !a.animationName && !a.transitionProperty).forEach(a => a.cancel());
    node.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.72,.3,1)'});
  }
  function reveal(node,dy = 7) {
    animate(node, [{opacity:.5,transform:'translateY(' + dy + 'px)'},{opacity:1,transform:'none'}]);
  }
  function drawing(split) {
    boat.setAttribute('aria-pressed',String(split));
    boat.title = split ? '点击合起纸船' : '点击拆看纸船的折面';
  }

  // Cache the non-interactive grid once per palette. The original SVG is the fallback.
  const grid = boat.querySelector('g[mask]');
  if (grid && window.CanvasRenderingContext2D && window.Path2D) {
    const paperGrid = document.createElement('canvas');
    paperGrid.width = 1040;
    paperGrid.height = 720;
    paperGrid.className = 'graphpaper';
    paperGrid.setAttribute('aria-hidden','true');
    function renderGrid() {
      const paint=paperGrid.getContext('2d',{willReadFrequently:true});
      if (!paint) return;
      const line=getComputedStyle(root).getPropertyValue('--plot').trim();
      paint.save();paint.setTransform(2,0,0,2,0,0);paint.clearRect(0,0,520,360);
      paint.strokeStyle=line;paint.lineWidth=.72;paint.globalAlpha=.23;paint.beginPath();
      for(let x=-720;x<1248;x+=48){
        paint.moveTo(x,0);paint.lineTo(x+720,360);
        paint.moveTo(x,0);paint.lineTo(x-720,360);
      }
      paint.stroke();paint.lineWidth=1;paint.globalAlpha=.63;
      paint.stroke(new Path2D('m-8 351 560-280M0 2l525 262M-30 165l504 252M-20 288 520 18M41 213l400 200m-328-82L550 113M-20 212 430-13M107 0l445 223M-2 119l470 235'));
      paint.translate(260,180);paint.scale(260,180);
      const falloff=paint.createRadialGradient(0,0,.34,0,0,1);
      falloff.addColorStop(0,line);falloff.addColorStop(1,line+'00');
      paint.fillStyle=falloff;paint.globalAlpha=1;paint.globalCompositeOperation='destination-in';
      paint.fillRect(-1,-1,2,2);paint.restore();
      grid.style.display = 'none';
      if (!paperGrid.isConnected) boat.prepend(paperGrid);
    }
    const watchGrid = new MutationObserver(renderGrid);
    watchGrid.observe(document.documentElement,{attributes:true,attributeFilter:['data-tide']});
    signal.addEventListener('abort', () => watchGrid.disconnect());
    renderGrid();
  }

  boat.disabled = false;
  boat.addEventListener('click',() => drawing(boat.getAttribute('aria-pressed') !== 'true'));

  // The directory and the illustrated shop share one local simulation, including rapid toggles.
  let open = true;
  const receivers = all('.result strong');
  const levers = all('.try-shop,.lantern');
  const routes = all('.traffic');
  function setShop(next,send) {
    open = next;
    if (send) history.replaceState({...history.state,shopOpen:open},'');
    root.toggleAttribute('data-closed',!open);
    for (const intro of all('.shop .scene-intro')) {
      const [welcome,closed] = intro.querySelectorAll('.scene-brief');
      welcome.hidden = !open;
      closed.hidden = open;
    }
    for (const lever of levers) {
      lever.setAttribute('aria-checked',String(open));
      if (lever.matches('.lantern')) {
        lever.title = open ? '点灯笼，模拟打烊' : '点灯笼，模拟开店';
        lever.setAttribute('aria-label',lever.title);
      }
    }
    for (const label of receivers) {
      label.textContent = open ? '营业中' : '已打烊';
      if (send && label.getClientRects().length) reveal(label,3);
    }
    if (send && !reduced.matches) {
      for (const line of routes) {
        line.classList.remove('send');
        if (line.offsetWidth) line.classList.add('send');
      }
    }
  }
  levers.forEach(el => el.addEventListener('click',() => setShop(!open,true)));

  // Delegate to the site palette so the beacon, navigation button and other tabs stay in sync.
  const lights = all('.beacon,.watchlight');
  function syncTheme() {
    const caption = document.documentElement.dataset.tide === 'day' ? '切到夜海' : '切到晨潮';
    for (const light of lights) {
      if (light.matches('.watchlight')) light.textContent = caption;
      else {
        light.title = '点灯塔，' + caption;
        light.setAttribute('aria-label',light.title);
      }
    }
  }
  lights.forEach(button => button.addEventListener('click',() => document.getElementById('palette').click()));
  if (lights.length) {
    const watchTheme = new MutationObserver(syncTheme);
    watchTheme.observe(document.documentElement,{attributes:true,attributeFilter:['data-tide']});
    signal.addEventListener('abort', () => watchTheme.disconnect());
    syncTheme();
  }
  for (const water of all('.water')) {
    for (let n = 1; n <= 16; n++) {
      const glint = document.createElement('i');
      glint.style.cssText = 'left:' + n*37%91 + '%;top:' + n*53%96 + '%;width:' + (n%5 + 1.5) + '%;animation-delay:-' + n*.59 + 's';
      water.append(glint);
    }
  }
  for (const bay of all('.shop .illustration')) {
    const stars = document.createElement('div');
    stars.className = 'night-stars';
    stars.setAttribute('aria-hidden','true');
    for (let i = 1; i <= 68; i++) {
      const dot = document.createElement('i');
      dot.style.cssText = 'left:' + (i*37%97) + '%;top:' + (i*i*7%101) + '%;animation-delay:-' + i*.21 + 's';
      stars.append(dot);
    }
    bay.append(stars);
  }

  let active;
  function read() {
    const selected = cases.find(work => work.link.pathname === location.pathname) || cases.find(work => work.link === original);
    const parts = location.hash.slice(1).split('/');
    const scene = parts[0] === 'demo' && !!selected.scene;
    const detail = scene ? parts[1] : parts[0];
    const section = selected.sections.find(el => el.dataset.detail === detail) || selected.sections[0];
    return {selected,section,scene,expanded:scene && !!detail};
  }
  function show(transition) {
    const previous = active;
    active = read();
    const {selected,section,scene,expanded} = active;
    const {panel,overview,link,explore} = selected;
    const switched = previous && previous.selected !== selected;
    const entered = previous && previous.scene !== scene;
    if (previous?.expanded && (!expanded || switched)) study.append(previous.selected.panel);
    docks.hidden = scene;
    for (const work of cases) {
      const current = work === selected;
      work.panel.hidden = work.overview.hidden = !current;
      for (const el of work.sections) {
        if (current) el.id = el.dataset.detail;
        else el.removeAttribute('id');
      }
      if (work.scene) {
        work.scene.hidden = !(current && scene);
        if (current) work.scene.id = 'demo';
        else work.scene.removeAttribute('id');
      }
      if (current) work.link.setAttribute('aria-current','page');
      else work.link.removeAttribute('aria-current');
    }
    for (const el of selected.sections) el.hidden = el !== section;
    for (const tab of selected.tabs) {
      tab.hash = (scene ? 'demo/' : '') + tab.dataset.topic;
      if (tab.dataset.topic === section.dataset.detail) tab.setAttribute('aria-current','true');
      else tab.removeAttribute('aria-current');
    }
    if (scene) {
      const slot = selected.scene.querySelector('.scene-detail');
      if (expanded && panel.parentElement !== slot) slot.append(panel);
      slot.hidden = !expanded;
      selected.scene.querySelector('.scene-intro').hidden = expanded;
      explore.setAttribute('aria-expanded',String(expanded));
      explore.textContent = expanded ? '←　返回简介' : selected.caption;
      selected.scene.querySelector('.back-to-project').href = link.pathname + (expanded ? '#' + section.dataset.detail : '');
    }
    const name = document.querySelector('.identity').textContent.trim();
    const path = location.pathname.replace(/index\.html$/, '');
    const directory = path !== link.pathname;
    window.tideMeta?.({
      title: (directory ? '' : link.dataset.title + ' · ') + '项目 · ' + name,
      canonical: path,
      description: directory ? name + ' 的项目目录，记录苍穹外卖和这个博客的实现过程，附演示和相关文章。'
        : overview.querySelector('.contribution').textContent.trim()
    });
    if (!transition) return;
    if (entered) {
      reveal(scene ? selected.scene : docks,11);
    } else if (switched) {
      reveal(overview,10);
      reveal(panel);
      drawing(false);
      animate(get('.paper-skiff'),[{transform:'none'},{transform:'translateY(11px)',opacity:.62,offset:.37},{transform:'none'}],390);
      animate(get('.construction'),[{opacity:.16},{opacity:1},{opacity:.62}],430);
    } else reveal(expanded || !scene ? section : selected.scene.querySelector('.scene-intro'));
  }

  function save() {
    history.replaceState({...history.state,y:scrollY,shopOpen:open,split:boat.getAttribute('aria-pressed') === 'true'},'');
  }
  function navigate(href) {
    const url = new URL(href,location.href);
    if (url.href === location.href) return;
    save();
    const old = active;
    history.pushState({shopOpen:open},'',url);
    show(true);
    if (old.scene !== active.scene) {
      if (active.scene) {
        window.scrollTo(0,0);
        active.selected.scene.querySelector('.back-to-project').focus({preventScroll:true});
      } else {
        const target = active.selected.tabs.find(el => el.hasAttribute('aria-current')) || active.selected.link;
        target.focus({preventScroll:true});
        if (target.getBoundingClientRect().bottom > innerHeight) target.scrollIntoView({block:'center'});
        else window.scrollTo(0,0);
      }
    } else if (old.expanded !== active.expanded) {
      const target = active.expanded ? active.selected.tabs[0] || active.selected.explore : active.selected.explore;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    } else if (old.selected !== active.selected && scrollY > 0) {
      // Keep the selector in view on phones while revealing the updated introduction.
      const bottom = active.selected.link.getBoundingClientRect().bottom + scrollY;
      window.scrollTo(0,Math.max(0,bottom - innerHeight + 72));
    }
  }
  for (const el of all('.switchboard,.enter-scene,.subtopics')) el.hidden = false;
  for (const work of cases) {
    work.explore?.addEventListener('click',() => {
      navigate(work.link.pathname + '#demo' + (active.expanded ? '' : '/' + active.section.dataset.detail));
    });
  }
  root.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.matches('[data-pick],[data-topic],.enter-scene,.back-to-project')) {
      event.preventDefault();
      navigate(link.href);
    } else save();
  });
  document.addEventListener('keydown',event => {
    if (active.scene && event.key === 'Escape') {
      if (active.expanded) active.selected.explore.click();
      else active.selected.scene.querySelector('.back-to-project').click();
    }
  }, {signal});
  function restore() {
    // A new document restores the snapshot. History within the project shares the live shop.
    if (!active) setShop(history.state?.shopOpen ?? true,false);
    drawing(!!history.state?.split);
    show(false);
    if (Number.isFinite(history.state?.y)) window.scrollTo(0,history.state.y);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  addEventListener('popstate', restore, {signal});
  addEventListener('pageshow',e => { if (e.persisted) restore(); }, {signal});
  root.classList.add('enhanced');
  restore();
});
