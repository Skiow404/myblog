// The wireframe book from the approved catalogue. Redraw just the moving leaf.
(window.tideMount || ((_, start) => start(new AbortController().signal)))('book', (signal,preview) => {
 const archive = preview || document.querySelector('.pocket');
 const shelf = selector => archive.querySelector(selector);
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const printNS='http://www.w3.org/2000/svg';
 const onBook=(tag,group,props)=>{
   const node=document.createElementNS(printNS,tag);
   for(const [name,value] of Object.entries(props))node.setAttribute(name,value);
   group.append(node);return node;
 };
 const pointMix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const pageLine=(front,d)=>{
   const f=front.map(([x,y])=>[x+(55-(x-158)*.12)*d,y-(71+(y-186)*.19)*d]);
   return f;
 };
 function pageEdge(s,t){
   const v=t*t,k=s>0?1:0;
   return [[158,191-7*t],[158+s*(23-11*v),174-t*28-18*v],[158+s*(77+3*t-12*v),159+9*t-v*(70+k*12)-s*7],[158+s*(149-28*v),173-s*17-13*t-v*(51+19*k)]];
 }
 const spreadPage=(a,h=1)=>{
   const b=pageLine(a,h);
   return 'M'+a[0]+' C'+a.slice(1).join(' ')+' L'+b[3]+' C'+b.slice(0,3).reverse().join(' ')+' Z';
 };
 const liftA=[[158,184],[164,128],[163,91],[193,50]];
 const liftB=[[158,184],[148,123],[107,95],[64,86]];
 const folioInk='var(--inkline)',folioHatch='var(--plot)';
 const folioStars=shelf('.page-specks');
 for(let i=1;i<92;i++){
   const x=175+Math.sin(i*59.52)*161,y=99+Math.cos(i*13.87)*93;
   if((x-180)**2+2*(y-93)**2>33200)continue;
   onBook('circle',folioStars,{cx:x,cy:y,r:i%12?.74:1.55,fill:i%9?folioInk:'var(--ribbon)',opacity:.2+i%6*.1});
 }
 for(const s of [-1,1]){
   const g=shelf('.printed');
   const outline=pageEdge(s,0).map(([x,y],i)=>[x+s*i*1.6,y+5]);
   onBook('path',g,{d:spreadPage(outline),stroke:folioInk,fill:'var(--paper-deep)','fill-opacity':'.25','stroke-width':1.25,opacity:.82});
   for(let i=0;i<=28;i++){
     const t=i/28,a=pageEdge(s,t);
     const heavy=i%7===0;
     onBook('path',g,{d:spreadPage(a),fill:'url(#sk-fiber)','fill-opacity':heavy?.13:.027,stroke:heavy?folioInk:folioHatch,'stroke-width':heavy?1.25:.77,opacity:heavy?.88:.79});
   }
   const a=pageEdge(s,1);
   onBook('path',g,{d:spreadPage(a),fill:'url(#sk-veil)',opacity:.68});
   for(let i=1;i<23;i++){
     const b=pageLine(a,i/23);
     onBook('path',g,{d:'M'+b[0]+' C'+b.slice(1).join(' '),stroke:folioInk,'stroke-width':.67,opacity:.14+.16*Math.sin(i/9)});
   }
 }
 for(const a of [liftB,liftA]){
   const g=shelf(a===liftA?'.leaf-turn':'.left-leaf');
   onBook('path',g,{d:spreadPage(a),fill:'url(#sk-veil)',stroke:folioInk,'stroke-width':1.35,opacity:.97});
   for(let i=1;i<17;i++){
     const b=pageLine(a,i/17);
     onBook('path',g,{d:'M'+b[0]+' C'+b.slice(1).join(' '),stroke:folioInk,'stroke-width':.6,opacity:.38});
   }
 }
 if (preview) return;
 // Each row on the current results page has a line on the right-hand sheet.
 const list=archive.closest('.library').querySelector('.results');
 const ink=shelf('.lines-of-type');
 const lengths=[68,77,61,73,75,66];
 function printResults(){
   const entries=list.querySelectorAll('.entry');
   ink.replaceChildren();
   entries.forEach((entry,i)=>{
     const depth=.88-.72*(i+.5)/entries.length;
     const curve=pageLine([[158,184],[170,128],[226,89],[279,73]],depth);
     const line=onBook('path',ink,{
       d:'M'+curve[0]+' C'+curve.slice(1).join(' '),pathLength:100,
       'stroke-dasharray':lengths[i%lengths.length]+' 110','stroke-dashoffset':-14
     });
     function mark(){
       ink.querySelector('.chosen')?.classList.remove('chosen');
       line.classList.add('chosen');
     }
     const clear=()=>line.classList.remove('chosen');
     entry.addEventListener('pointerenter',mark);
     entry.addEventListener('pointerleave',clear);
     entry.addEventListener('focusin',mark);
     entry.addEventListener('focusout',clear);
   });
 }
 list.addEventListener('catalog:render',printResults,{signal});
 printResults();
 let turning=0;
 function flipLeaf(reverse=false){
   const turn=shelf('.thin-leaf');
   cancelAnimationFrame(turning);turn.setAttribute('opacity',0);
   if(motion.matches||archive.hidden)return;
   const start=performance.now();
   function tick(time){
     const phase=Math.max(0,Math.min(1,(time-start)/435)),q=(1-Math.cos(phase*Math.PI))/2;
     const a=liftA.map((pt,i)=>{const v=pointMix(pt,liftB[i],reverse?1-q:q);v[1]-=Math.sin(q*Math.PI)*i*6;return v});
     turn.setAttribute('d',spreadPage(a));turn.setAttribute('opacity',Math.sin(phase*Math.PI)*.92);
     if(phase<1&&!archive.hidden)turning=requestAnimationFrame(tick);else turn.setAttribute('opacity',0);
   }
   turning=requestAnimationFrame(tick);
 }
 signal.addEventListener('abort', () => cancelAnimationFrame(turning));
 archive.addEventListener('turn', e => flipLeaf(e.detail));
});
