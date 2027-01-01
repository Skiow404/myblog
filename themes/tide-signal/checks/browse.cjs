// Optional browser checks after Hexo build. Playwright and its browsers live outside the blog.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium,firefox} = require('playwright');
const url = process.env.TIDE_URL || 'http://127.0.0.1:4173/';
const dir = process.env.STAGE_DIR;
const pause = ms => new Promise(r => setTimeout(r,ms));
const routes = {home:'',notes:'archives/',projects:'projects/',about:'about/'};
const article = '2026/12/25/e4cccf4f/';
const engine = process.argv[2] || 'edge';
const mode = process.argv[3] || 'flow';
const errors = [];
const launch = () => engine==='firefox' ? firefox.launch() : chromium.launch(engine==='chrome'
  ? {executablePath:chromium.executablePath()} : {executablePath:process.env.EDGE_PATH,channel:process.env.EDGE_PATH?undefined:'msedge'});
const save = (name,result) => {
  if (dir) fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(result,null,2));
};
async function open(browser,w=1440,h=940,opts={}) {
  const t = await browser.newPage({viewport:{width:w,height:h},...opts});
  t.setDefaultTimeout(5000);
  t.on('pageerror',e => errors.push(e.message));
  t.on('response',r => { if (r.status()>=400) errors.push(r.url()); });
  await t.addInitScript(() => {
    // Start at the rAF immediately before input. Include DOM, decoding, the old
    // surface, the entire flight and two frames after the paper is handed back.
    let last=performance.now();
    addEventListener('click',e=>{
      if (!e.target.closest('a[href]') || e.defaultPrevented) return;
      window.trace={click:performance.now(),last,count:0,frames:[],max:0,tail:0};
    },true);
    function tick() {
      const stamp=performance.now();
      const trace=window.trace;
      if (trace && !trace.end) {
        const flying=document.documentElement.dataset.sailing;
        if (!trace.first && flying) {
          trace.first=stamp;
          trace.arrival=stamp-trace.click;
          trace.view=flying;
        }
        if (trace.feedback==null && (flying || document.querySelector('[data-departing]'))) trace.feedback=stamp-trace.click;
        const delta=stamp-trace.last;
        trace.max=Math.max(trace.max,delta);
        trace.frames.push(delta);
        if (flying) trace.count++;
        else if (trace.first && ++trace.tail>=2) trace.end=stamp;
        trace.last=stamp;
      }
      last=stamp;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  return t;
}
async function select(t,id,touch=false) {
  const link=t.locator('.mast [data-section='+id+']');
  await Promise.all([t.waitForURL(url+routes[id],{waitUntil:'commit'}),touch?link.tap():link.click()]);
  await t.locator('.mast [data-section='+id+'][aria-current]').waitFor({state:'attached'});
  assert.equal(new URL(t.url()).pathname,'/'+routes[id]);
  assert.equal(await t.locator('.mast [aria-current]').getAttribute('data-section'),id);
}
async function done(t) {
  await t.waitForFunction(()=>!document.querySelector('.voyage,.previous-view') && !document.documentElement.dataset.sailing);
  const ok = await t.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth);
  assert.ok(ok<=1, t.url()+' overflow '+ok);
}
async function trace(t) {
  await t.waitForFunction(()=>window.trace?.end);
  const r=await t.evaluate(()=>window.trace);
  assert.ok(r.count>1,JSON.stringify(r));
  return r;
}
async function flow(browser) {
  const rows=[];
  // Euler tour of all twelve directed routes. End via About for the back check.
  const tour=['home','projects','home','notes','projects','about','notes',
    'home','about','projects','notes','about','home'];
  assert.equal(new Set(tour.slice(1).map((to,i)=>tour[i]+'-'+to)).size,12);
  for(const width of [320,360,390,430,768,1440]){
    const touch=width<900;
    const t=await open(browser,width,touch?844:940,{hasTouch:touch,isMobile:touch&&engine!=='firefox'});
    await t.goto(url);
    await done(t);
    const frames=[];
    const epoch=await t.evaluate(()=>performance.timeOrigin);
    for (const id of tour.slice(1)) {
      await select(t,id,touch);
      const r=await trace(t);
      frames.push([r.view,r.count]);
      await done(t);
      assert.equal(await t.evaluate(()=>performance.timeOrigin),epoch,'navigation reloaded the page');
      const goal={home:'.plane',notes:'.leaf-turn',projects:'.paper-skiff',about:'.paper-at-window'}[id];
      for(const selector of id==='about'?[goal,'.desk-hull']:[goal]) {
        assert.equal(await t.locator('#main '+selector).evaluate(el=>getComputedStyle(el).opacity),'1',selector);
      }
    }
    await t.goBack();
    await done(t);
    assert.equal(t.url(),url+'about/');
    await t.waitForSelector('html[data-vista=me]');
    await t.locator('#palette').click();
    for (const id of ['notes','projects','about']) {
      await select(t,id,touch);
      await pause(42);
    }
    await done(t);
    assert.equal(await t.locator('html').getAttribute('data-tide'),'day');
    assert.equal(await t.locator('.mast [aria-current]').getAttribute('data-section'),'about');
    assert.equal(t.url(),url+'about/');
    assert(await t.locator('.knot').isVisible());
    // Project CSS is still installed after a visit. It must not shift the desk
    // away from the two interactive elements in its own coordinate system.
    const desk=await t.locator('.desk-scene').boundingBox();
    const hull=await t.locator('.desk-hull').boundingBox();
    const screen=await t.locator('.terminal').boundingBox();
    assert.ok(Math.abs(hull.y+hull.height-desk.y-desk.width*.319)<2,'keel missed its shadow');
    assert.ok(Math.abs(screen.y-desk.y-desk.width*.134)<2,'terminal missed the display');
    const boat=t.locator('.desk-boat');
    if (!touch) {
      await t.locator('.terminal').focus();
      await t.keyboard.press('Shift+Tab');
      assert.ok(await boat.evaluate(n=>n.matches(':focus-visible')));
      await t.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#main .draft-lines')).opacity)>.9);
    }
    await Promise.all([t.waitForURL(url+routes.projects),touch?boat.tap():t.keyboard.press('Enter')]);
    await done(t);
    await t.goBack();
    await t.waitForSelector('#main .desk-boat');
    await done(t);
    assert.equal(t.url(),url+'about/');
    if (touch) {
      await t.locator('.terminal').tap();
      assert(await t.locator('.terminal[aria-pressed=true]').count());
      await t.setViewportSize({width:844,height:width});
      await done(t);
      await t.locator('.knot').tap();
      assert(await t.locator('.coast.show-story').count());
    }
    rows.push({width,frames,rapid:true,back:true,landscape:touch});
    save(engine+'-flow',rows);
    console.log(engine,width,JSON.stringify(frames));
    await t.close();
  }
}

async function check(browser) {
  const t=await open(browser);
  const rows=[];
  await t.goto(url);await done(t);
  for (let i=0;i<4;i++) await t.keyboard.press('Tab');
  const focus=()=>t.evaluate(()=>{const a=document.activeElement;return [a.tagName,a.getAttribute('data-section')||a.id||a.className,getComputedStyle(a).outlineStyle]});
  assert.deepEqual(await focus(),['A','notes','solid']);
  await Promise.all([t.waitForURL(url+'archives/'),t.keyboard.press('Enter')]);
  await t.keyboard.press('/');
  assert.equal(await t.evaluate(()=>document.activeElement.matches('.lookup input:focus-visible')),true);
  await t.keyboard.type('never()');
  await t.keyboard.press('Enter');
  await t.waitForURL('**/e4cccf4f/**');
  await t.waitForSelector('.found-line');
  assert.match(decodeURIComponent(new URL(t.url()).hash),/三、/);
  async function byTab(selector, key='Tab') {
    for (let i=0;i<48;i++) {
      if(await t.evaluate(s=>document.activeElement.matches(s),selector))break;
      await t.keyboard.press(key);
    }
    assert(await t.evaluate(s=>document.activeElement.matches(s+':focus-visible'),selector),selector+' missed '+JSON.stringify(await focus()));
    assert.notEqual((await focus())[2],'none',selector);
    await t.keyboard.press('Enter');
  }
  // The mast precedes the article. Firefox doesn't wrap from the footer in headless mode.
  await byTab('#palette','Shift+Tab');
  assert.equal(await t.locator('html').getAttribute('data-tide'),'day');
  await byTab('.mode');assert.equal(await t.locator('.part[hidden]').count(),0);
  await t.keyboard.press('Enter');assert.equal(await t.locator('.part:visible').count(),1);
  await byTab('.toc-link');assert.equal((await focus())[0],'H2');
  assert.equal((await focus())[2],'solid');
  await t.goBack();await t.goBack();
  await t.waitForSelector('.lookup input');
  assert.equal(await t.locator('.lookup input').inputValue(),'never()');
  const ink=t.locator('#main .lines-of-type path');
  await t.waitForSelector('.entry .quote');
  assert.equal(await ink.count(),await t.locator('#main .entry').count());
  await t.goto(url+'archives/');
  const titles=t.locator('#main .entry h2 a');
  assert.equal(await ink.count(),await titles.count());
  await titles.first().hover();
  assert.equal(await ink.first().getAttribute('class'),'chosen');
  await titles.nth(1).focus();
  assert.equal(await ink.nth(1).getAttribute('class'),'chosen');
  assert.equal(await t.locator('.lines-of-type .chosen').count(),1);
  await titles.first().click();await t.waitForSelector('.reading');
  const first=await trace(t);
  assert.equal(first.view,'read');
  await t.goBack(); await done(t);
  console.log('keyboard, search, reader, article arrival and history passed');
  await t.goto(url+'archives/');
  await t.goto(url+'2026/11/21/dacfcd5f/');await t.waitForSelector('.ribbon');
  assert.equal(await t.locator('html').getAttribute('data-vista'),'read');
  assert.equal(await t.locator('.ribbon').textContent(),'');
  await t.goto(url+'projects/');
  const boat=t.locator('#main .blueprint');
  assert.equal(await boat.locator('.wake').count(),3);
  for (const opacity of ['0','1']) {
    await boat.click();
    await t.waitForFunction(value=>getComputedStyle(document.querySelector('#main .waterline')).opacity===value,opacity);
  }
  await t.close();
  const all=require(path.resolve('test/fixtures/butterfly-paths.json')).filter(s=>/^\/\d{4}\//.test(s));
  for (const width of [390,1440]) {
    const p=await open(browser,width,900,{reducedMotion:'reduce',hasTouch:width<500});
    for(const link of all) {
      await p.goto(new URL(link,url).href,{waitUntil:'domcontentloaded'});
      if (await p.locator('.mode:visible').count()) await p.locator('.mode').click();
      for (const theme of ["night","day"]) { await p.evaluate(v=>document.documentElement.dataset.tide=v,theme);const info=await p.evaluate(()=>{
        const article=document.querySelector('.reading');
        const tables=[...article.querySelectorAll('.table-wrap table')];
        const channel=c=>{const v=c/255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4};
        const lum=rgb=>rgb.match(/\d+/g).slice(0,3).map(channel).reduce((s,c,i)=>s+c*[.2126,.7152,.0722][i],0);
        let min=30;
        for (const el of document.querySelectorAll('.table-wrap :is(td,th,code,strong)')){
          let parent=el;
          while(parent && getComputedStyle(parent).backgroundColor==='rgba(0, 0, 0, 0)')parent=parent.parentElement;
          const fg=lum(getComputedStyle(el).color),bg=lum(getComputedStyle(parent||document.documentElement).backgroundColor);
          min=Math.min(min,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));
        }
        return {title:article.querySelector('h1').textContent.trim().slice(0,22),overflow:document.documentElement.scrollWidth-innerWidth,
         missing:article.querySelectorAll('.part[hidden]').length,tables:tables.length,min:tables.length?+min.toFixed(2):null,
         sections:article.querySelectorAll('.part').length};
      });
      assert(info.title);assert.equal(info.missing,0);assert.equal(info.overflow,0,link);
      rows.push({link,width,theme,...info});}
    }
    await p.close();
  }
  save('article-audit',rows);
  assert.ok(rows.every(row=>row.min===null || row.min>=4.5));
  console.log('articles',all.length,'tables',rows.reduce((a,b)=>a+b.tables,0)/4,'min contrast',Math.min(...rows.filter(r=>r.min).map(r=>r.min)));
}

async function grace(browser) {
  const list=[];
  for (const example of ['reduced','disabled','blocked','private','late']) {
    const t=await open(browser,1280,840,{reducedMotion:example==='reduced'?'reduce':'no-preference',javaScriptEnabled:example!=='disabled'});
    if(example==='blocked') await t.route('**/voyage.js',r=>r.abort());
    if(example==='private')await t.addInitScript(()=>{
      Object.defineProperty(window,'sessionStorage',{get(){throw new Error('storage denied')}});
    });
    const times=[];
    if(example==='late'){
      for(const file of ['study-night.webp','voyage.js','search.json'])await t.route('**/'+file,async r=>{
        const start=Date.now();
        await pause(1450);
        times.push([file,Date.now()-start]);
        await r.continue().catch(()=>{});
      });
    }
    await t.goto(url+'archives/',{waitUntil:'domcontentloaded'});
    if(example==='late'){
      await Promise.all([t.waitForRequest('**/search.json'),t.locator('.lookup input').fill('never()')]);
    }
    const start=Date.now();
    await select(t,'about');
    await t.locator('.bio-intro h1').waitFor({state:'visible'});
    const title=Date.now()-start;
    if(example!=='disabled'){
      await t.locator('.terminal').click();
      assert.equal(await t.locator('.terminal').getAttribute('aria-pressed'),'true');
      await pause(300);
      if (example==='private') await done(t);
      assert.equal(await t.locator('.voyage').count(),0);
      assert.equal(await t.locator('.paper-at-window').evaluate(e=>getComputedStyle(e).opacity),'1');
    }
    if(example==='late'){
      assert(title<1450);
      await t.waitForLoadState('load');
      assert.equal(await t.locator('.voyage').count(),0);
    }
    await t.goBack({waitUntil:'domcontentloaded'});
    assert.equal(new URL(t.url()).pathname,'/archives/');
    await t.locator('.entry h2 a').first().waitFor();
    if(example==='late')await t.waitForLoadState('load');
    list.push({example,title,times});await t.close();
    console.log(example,'ok',title);
  }
  save('grace',list);
}

async function real(browser) {
const t=await open(browser,1278,662,{deviceScaleFactor:2});await t.goto(url);await pause(900);
const history=await t.evaluate(()=>performance.timeOrigin);
let data=[];for(let i=0;i<3;i++) {
 const when=[];
 for(const id of ['notes','projects','about','projects','notes','home','about','home','about','home']){
  await select(t,id);const r=await trace(t);assert.equal(await t.evaluate(()=>performance.timeOrigin),history);
  when.push([id,Math.round(r.feedback),Math.round(r.arrival),Math.round(r.max),r.frames.filter(x=>x>45).map(Math.round)]);
  await pause(160);
 }
 data.push(when);console.log(i,JSON.stringify(when));save(engine+'-hi-res',data);
}
await t.close()
}
async function perf(browser){
  const rows=[];
  for(const width of [1440,390]){
    const h=width===390?844:940;
    const options={hasTouch:width===390,isMobile:width===390};
    for(let round=0;round<3;round++){
      // Isolated browser contexts have their own HTTP cache. Keep the same Edge process.
      const cold=[];
      for(const name of ['home','about']) {
        const t=await open(browser,width,h,options);
        await t.goto(url+routes[name]);
        await t.waitForFunction(()=>performance.getEntriesByType('paint').some(e=>e.name==='first-contentful-paint'));
        const fcp=await t.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0].startTime);
        await select(t,'notes',options.hasTouch);
        const r=await trace(t);
        cold.push({name,fcp,feedback:r.feedback,firstFrame:r.arrival,max:r.max});
        await t.close();
      }
      rows.push({width,round,cold});
    }
    const t=await open(browser,width,h,options);
    await t.goto(url);
    for(let round=-1;round<3;round++){
      const steps=[];
      for (const id of ['notes','projects','about','projects','notes','home','about','home']){
        await select(t,id,options.hasTouch);
        const r=await trace(t);
        steps.push({id,feedback:r.feedback,firstFrame:r.arrival,max:r.max,frames:r.count,duration:r.end-r.first});
      }
      if(round>=0){
        const result=rows.find(r=>r.width===width&&r.round===round);
        result.warm=steps;
        result.worst=Math.max(...steps.map(s=>s.max));
        result.longest=Math.max(...steps.map(s=>s.feedback));
        save(engine+'-performance',rows);
      }
    }
    await t.close();
    console.log(width,rows.filter(r=>r.width===width).map(r=>[...r.cold.flatMap(s=>[s.fcp,s.feedback,s.firstFrame,s.max]),r.worst,r.longest].map(Math.round)));
  }
}
(async()=>{
  const browser=await launch();
  try {
    console.log(engine,browser.version(),mode);
    await ({flow,check,grace,perf,real})[mode](browser);
  }finally{await browser.close()}
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
