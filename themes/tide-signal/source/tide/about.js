// The desktop painting becomes two overlapping crops on small screens. All hit targets use
// the same coordinates as the image, even after theme changes, zoom and resizing.
(window.tideMount || ((_, start) => start(new AbortController().signal)))('about', signal => {
 'use strict';
 const about = document.getElementById('skiow-about');
 const room = about.querySelector('.coast');
 const net = room.querySelector('.mesh');
 const port = about.querySelector('.cove');
 const wavesAtFoot = port.querySelector('.drift');
 const motion = matchMedia('(prefers-reduced-motion: reduce)');
 const day = () => document.documentElement.dataset.tide === 'day';
 const {sin,cos} = Math;
 const deskScreen = room.querySelector('.terminal');
 deskScreen.addEventListener('click', () => {
   const show = deskScreen.getAttribute('aria-pressed') !== 'true';
   deskScreen.setAttribute('aria-pressed',String(show));
   deskScreen.setAttribute('aria-label', show ? 'System.out.println("Hello, MyBlog!"); 点击查看运行结果' : '查看第一篇博客的 Java 代码');
   deskScreen.querySelector('.javaLine').hidden = !show;
 });
 const confirmation = about.querySelector('.copied');
 let clearCopy;
 for (const button of about.querySelectorAll('.copy-account')) {
   button.hidden = false;
   button.addEventListener('click', async () => {
     const link = button.previousElementSibling;
     const address = link.href.replace(/^mailto:/, '');
     clearTimeout(clearCopy);
     try {
       await navigator.clipboard.writeText(address);
       confirmation.textContent = link.protocol === 'mailto:' ? '邮箱已复制' : '主页地址已复制';
     } catch {
       const range = document.createRange();
       range.selectNodeContents(link.querySelector('span'));
       const selection = window.getSelection();
       selection.removeAllRanges();
       selection.addRange(range);
       confirmation.textContent = '已选中，请复制';
     }
     clearCopy = setTimeout(() => { confirmation.textContent = ''; }, 2100);
   });
 }

 // Both versions of each story share one grid cell. Reserve room for the longer one.
 const techButtons = [...about.querySelectorAll('[data-tech]')];
 function pickTech(key) {
   for (const b of techButtons) b.setAttribute('aria-pressed',String(b.dataset.tech === key));
   for (const note of about.querySelectorAll('[data-use]')) {
     note.hidden = false;
     note.setAttribute('aria-hidden',String(note.dataset.use !== key));
   }
 }
 pickTech('java');
 techButtons.forEach(button => button.addEventListener('click', () => pickTech(button.dataset.tech)));

 const hairpin=room.querySelector('.knot');
 const portraitCue=about.querySelector('.sceneCue[data-scenelet="breeze"]');
 const [hobbyText,codexText]=about.querySelector('#skiow-portrait-story').children;
 let pinLocked=false,pinHover=false,pinFocused=false,pinDismissed=false;
 function displayPortraitStory(){
   const visible=pinLocked||(!pinDismissed&&(pinHover||pinFocused));
   room.classList.toggle('show-story',visible);
   hobbyText.setAttribute('aria-hidden',String(visible));
   codexText.setAttribute('aria-hidden',String(!visible));
   for(const b of [hairpin,portraitCue]) b.setAttribute('aria-pressed',String(pinLocked));
   hairpin.setAttribute('aria-label',pinLocked?'发饰彩蛋，回到兴趣介绍':'发饰彩蛋，看看海边这位是谁');
   portraitCue.setAttribute('aria-label',pinLocked?'二次元，回到兴趣介绍':'二次元，看看为什么选了她');
 }
 hairpin.addEventListener('pointerenter',ev=>{
   if(ev.pointerType!=='mouse'&&ev.pointerType!=='pen')return;
   pinHover=true;pinDismissed=false;displayPortraitStory();
 });
 function leaveHairpin(){pinHover=false;displayPortraitStory()}
 hairpin.addEventListener('pointerleave',leaveHairpin);
 hairpin.addEventListener('pointercancel',leaveHairpin);
 document.addEventListener('mouseleave',()=>{if(pinHover)leaveHairpin()}, {signal});
 hairpin.addEventListener('focus',()=>{
   pinFocused=hairpin.matches(':focus-visible');
   if(pinFocused)pinDismissed=false;
   displayPortraitStory();
 });
 hairpin.addEventListener('blur',()=>{pinFocused=false;displayPortraitStory()});
 about.addEventListener('keydown',ev=>{
   if(ev.key==='Escape'&&room.classList.contains('show-story')){
     pinLocked=false;pinDismissed=true;displayPortraitStory();
   }
 });
 let breezeReset;
 for (const cue of [hairpin,portraitCue]) {
   cue.addEventListener('click', () => {
     pinLocked = !pinLocked;
     pinDismissed = !pinLocked;
     displayPortraitStory();
     clearTimeout(breezeReset);
     delete room.dataset.playing;
     if (!pinLocked || motion.matches) return;
     void room.offsetWidth;
     room.dataset.playing = 'breeze';
     breezeReset = setTimeout(() => { delete room.dataset.playing; },1850);
   });
 }

 // Draw the sparse wire waves on the desk and the boat just above the journal.
 function resizeCanvas(c,g,w,h){
   const q=Math.min(2,devicePixelRatio||1);
   c.width=Math.round(w*q);c.height=Math.round(h*q);g.setTransform(q,0,0,q,0,0);
 }
 function halo(g,x,y,rx,ry,tint){
   g.save();g.translate(x,y);g.scale(rx,ry);
   const col=g.createRadialGradient(0,0,0,0,0,1);
   col.addColorStop(0,tint);col.addColorStop(1,tint.slice(0,7)+'00');
   g.fillStyle=col;g.fillRect(-1,-1,2,2);g.restore();
 }
 function paper(g,x,y,a,s,t){
   const face=(fill,...p)=>{
     g.beginPath();g.moveTo(p[0],p[1]);
     for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
     g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=fill;g.lineWidth=.45;g.stroke();
   };
   const shade=(x,y,X,Y,start,end)=>{const col=g.createLinearGradient(x,y,X,Y);col.addColorStop(0,start);col.addColorStop(1,end);return col};
   g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
   face('#0d696a',-50,-30,-5,-23,49,-32,26,-2,-30,-1);
   face('#219c8b',-50,-30,-7,-27,49,-32,-5,-9);
   face(shade(-15,-19,1,-49,day()?'#158e91':'#6bcbbe',day()?'#68dbbf':'#f1fffb'),-28,-10,1,-49,3,-8);
   face(shade(1,-46,14,-11,day()?'#039688':'#66e9cd',day()?'#035160':'#169285'),1,-49,27,-10,1,-8);
   face('#0b565c',-31,-4,-50,-30,-4,-10,49,-32,31,0);
   face(shade(-49,-29,-4,-2,day()?'#0e978a':'#d4fff5',day()?'#03495a':'#47c8b1'),-50,-30,3,-9,30,0,-30,0);
   face(shade(-25,0,46,-29,day()?'#00887f':'#6ee2c9',day()?'#58d5b6':'#f1fff9'),-28,0,49,-32,30,0);
   face(day()?'#118c82':'#a4f5dd',-28,0,5,-2,30,0);
   g.lineWidth=.85;g.strokeStyle='#effff8';g.beginPath();g.moveTo(-50,-30);g.lineTo(-3,-11);g.moveTo(-22,-2);g.lineTo(49,-32);g.stroke();
   g.restore();
   halo(g,x,y+1,63*s,7*s,day()?'#077f8473':'#53f6d887');
   for(let k=1;k<22;k++){
     const v=k/22,dx=sin(1.6*k+t*2)*7*s*(.35+v),w=(52-v*24+18*cos(1.13*k-t*.4))*s;
     g.fillStyle=(day()?'rgba(8,105,124,':'rgba(118,244,228,')+(.38*(1-v)**2)+')';g.fillRect(x-w/2+dx,y+v*45*s,w,1.1*s);
   }
 }
 let portX=0,portY=0,bayFrame='',bowMoved=false;
 function drawBay(bob=0){

   const w=about.clientWidth,small=w<=685;
   if(!w)return;
   const key=[day(),w,net.clientHeight,wavesAtFoot.clientHeight,devicePixelRatio].join('/');
   const refresh=key!==bayFrame;
   if(!refresh&&!bob&&!bowMoved)return;
   bayFrame=key;bowMoved=!!bob;
   let seed=76;
   const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
   const paint=(c,work)=>{
     const g=c.getContext('2d',{alpha:true,willReadFrequently:true}),a=c.clientWidth,b=c.clientHeight;
     if(!a||!b)return;
     resizeCanvas(c,g,a,b);g.save();work(g,a,b);g.restore();
   };
   if(refresh){
     paint(net,(g,a,b)=>{
       const color=day()?'14,124,128':'111,242,217';
       const step=Math.max(2.7,a/142);
       for(let j=0;j<24;j++){
         const t=j/24;
         const weight=a>500?1:.83;
         g.beginPath();
         for(let i=0;i<a+step;i+=step){
           const u=i/a,x=i,y=b*(.43+.24*t+.075*sin(u*12-t*4)+.12*cos(u*8.4+t*2)-.19*Math.exp(-((u-.62)**2)*33)*cos(t*2));
           g.lineTo(x,y);
           const alpha=(1-t*.68)*(.18+.40*Math.pow(sin(u*3.1),2))*Math.min(1,(1-u)*4)*weight;
           if(j%2===0){g.fillStyle='rgba('+color+','+alpha*.8+')';g.fillRect(x,y,1,1)}
         }
         g.strokeStyle='rgba('+color+','+(.155*(1-t))+')';g.lineWidth=.6;g.stroke();
       }
     });
   }
   seed=719;
   paint(wavesAtFoot,(g,a,b)=>{
     const cold=day()?'3,117,130':'117,233,214',warm=day()?'181,110,42':'255,204,141';
     portX=a*(small?.718:.773);portY=b*(small?.56:.626);
     const s=Math.max(.47,Math.min(.94,a*(small?.00149:.00079)));
     halo(g,portX,portY,a*(small?.52:.29),b*.49,day()?'#19b3c020':'#117a7937');
     for(let j=0;j<246;j++){
       const u=random(),v=random(),x=a*(small?u:.365+u*.635);
       const type=(x<a*.652&&j%4===0)?warm:cold;
       const y=b*(.055+.47*u+.27*Math.sin(3.67*u)+.37*(v-.5));
       const amt=Math.pow(Math.sin(u*3.14159),.95)*(.08+random()**3*.37);
       g.fillStyle='rgba('+type+','+amt+')';g.fillRect(x,y,(2+random()**3*27)*s,.45+random()*.86);
     }
     for(let j=0;j<86;j++){
       let x=portX+s*(random()-.5)*200,y=portY+(random()-.5)*s*33;
       g.fillStyle='rgba('+cold+','+(.045+random()*.32)+')';g.fillRect(x,y,random()*s*24,1);
     }
     g.save();
     paper(g,portX,portY+bob*4*s,-.041+bob*.14,s,.58+bob);
     g.restore();
   });
 }
 const foldKey=about.querySelector('[data-scenelet=launch]'),fold=port.querySelector('.glider'),trail=port.querySelector('.flightpath'),track=trail.querySelector('path');
 let gliding = 0;
 function land() {
   cancelAnimationFrame(gliding);
   fold.style.visibility = 'hidden';
   trail.style.opacity = 0;
   foldKey.removeAttribute('data-moving');
   drawBay();
 }
 function callBoat(){
   cancelAnimationFrame(gliding);
   const b=port.getBoundingClientRect(),p=foldKey.querySelector('svg').getBoundingClientRect();
   const w=b.width,h=b.height,mini=w<=685;
   let x=(p.width?p.left+p.width*.5:foldKey.getBoundingClientRect().right)-b.left,y=(p.width?p.top+p.height*.5:foldKey.getBoundingClientRect().top)-b.top;
   const target=portX-12,alt=portY-h*.29;
   if(mini){
     track.setAttribute('d','M'+x+' '+y+' C'+w*.69+' '+(y-h*.23)+' '+w*.91+' '+(y-h*.35)+' '+w*.918+' '+(y+h*.16)+' C'+w*.947+' '+(portY-h*.18)+' '+w*.88+' '+(portY+h*.26)+' '+w*.53+' '+(portY+h*.12)+' C'+w*.08+' '+portY+' '+w*.26+' '+(alt-h*.32)+' '+target+' '+alt);
   }else{
     track.setAttribute('d','M'+x+' '+y+' C'+w*.86+' '+(y-h*.16)+' '+w*.955+' '+(y-h*.05)+' '+w*.948+' '+(y+h*.42)+' C'+w*.939+' '+(portY+h*.14)+' '+w*.69+' '+portY+' '+w*.60+' '+portY+' C'+w*.365+' '+portY+' '+w*.52+' '+(alt-h*.21)+' '+target+' '+alt);
   }
   const distance=track.getTotalLength(), planeWidth=fold.offsetWidth;
   const now=performance.now();
   function fly(t){
     const ms=t-now,prog=motion.matches?1:Math.min(1,ms/1680);
     if(document.hidden||ms>(motion.matches?1050:2530)){
       land();return;
     }
     const amount=prog*prog*(3-2*prog),dp=distance*amount;
     const here=track.getPointAtLength(dp),next=track.getPointAtLength(Math.min(distance,dp+.9));
     const before=track.getPointAtLength(Math.max(0,dp-1.5));
     const rad=Math.atan2(next.y-before.y,next.x-before.x)*180/Math.PI;
     const fade=motion.matches?1:Math.min(1,(2200-ms)/500);
     const size=planeWidth;
     fold.style.visibility='visible';fold.style.opacity=Math.max(0,fade);
     fold.style.transform='translate('+(here.x-size/2)+'px,'+(here.y-size*.293)+'px) rotate('+(rad+20)+'deg) scale('+(.39+.55*Math.sin(.94*amount*Math.PI))+')';
     trail.style.opacity=Math.min(.42,Math.max(0,fade*.42));track.style.strokeDashoffset=-dp%10;
     track.style.opacity=prog<.04?prog*25:1;
     if(!motion.matches&&ms>1440){const i=(ms-1440)/1090;drawBay(Math.sin(3*Math.PI*i)*(1-i))}
     gliding=requestAnimationFrame(fly);
   }
   foldKey.setAttribute('data-moving','true');fly(now);
 }
 foldKey.addEventListener('click', callBoat);
 addEventListener('pagehide',land, {signal});
 document.addEventListener('visibilitychange', () => { if (document.hidden) land(); }, {signal});
 const resize = new ResizeObserver(land);
 resize.observe(room);
 resize.observe(port);
 signal.addEventListener('abort', () => {
   resize.disconnect();
   cancelAnimationFrame(gliding);
   clearTimeout(clearCopy);
   clearTimeout(breezeReset);
 });
 const watchBay = new MutationObserver(() => drawBay());
 watchBay.observe(document.documentElement,{attributes:true,attributeFilter:['data-tide']});
 signal.addEventListener('abort', () => watchBay.disconnect());
 drawBay();
});
