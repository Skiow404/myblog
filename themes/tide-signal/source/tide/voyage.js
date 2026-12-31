(() => {
  'use strict';
  const root = document.documentElement;
  let view = root.dataset.vista;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = {
    home: '.sky .plane', notes: '.pocket .leaf-turn', read: '.reading .ribbon',
    work: '.blueprint .paper-skiff', me: '#skiow-about .paper-at-window', plain: '.shelf .index-ribbon'
  };
  const section = {home:'home', notes:'notes', read:'notes', plain:'notes', work:'projects', me:'about'};
  const target = () => targets[view] && document.querySelector(targets[view]);
  let active = null, raf = 0, layer, c, W, H, navH;
  let tint, foam, aqua, dusk, amber, skyInk, wind, crease, tip;
  const pointMix = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  // Match the raised leaf of the catalogue's 360 × 240 SVG.
  const liftA = [[158,184],[164,128],[163,91],[193,50]];
  const pageLine = points => points.map(([x,y]) => [x+55-(x-158)*.12, y-71-(y-186)*.19]);
  function measure(node) {
    if (!node) return null;
    const rect = (view === 'notes' ? node.closest('svg') : node).getBoundingClientRect();
    const {x,y,width:w,height:h} = rect;
    if (!w || !h || rect.bottom <= 0 || y > innerHeight) return null;
    return makePose(node.classList.contains('desk-hull') ? 'work' : view,{x,y,w,h,cx:x+w/2,cy:y+h/2});
  }
  function prepare(a,b) {
    W = document.documentElement.clientWidth;
    navH = document.querySelector('.mast').offsetHeight;
    H = Math.min(innerHeight, Math.ceil(Math.max(a.y+a.w*.49,b.y+b.w*.49)+145));
    const d = Math.min(devicePixelRatio || 1, 1.6, Math.max(1,1600/W));
    layer ||= document.createElement('canvas');
    layer.hidden=false;
    layer.className = 'voyage';
    layer.setAttribute('aria-hidden','true');
    if (layer.width!==Math.round(W*d)) layer.width = Math.round(W*d);
    if (layer.height!==Math.round(H*d)) layer.height = Math.round(H*d);
    layer.style.width = W+'px';
    layer.style.height = H+'px';
    // The folding faces change every frame. Rasterise these small gradients on the CPU
    // to avoid compiling a different shader for each face during a cold navigation.
    c = layer.getContext('2d',{willReadFrequently:true});
    c.setTransform(d,0,0,d,0,0);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const palette = getComputedStyle(root);
    const day = root.dataset.tide === 'day';
    [tint,foam,aqua,dusk,amber] = day
      ? ['#086963','#ccf9e8','#62d8be','#0d7374','#ad6227']
      : ['#9dfde2','#cbfff1','#48c8ad','#076165','#f6cb82'];
    [skyInk,wind,crease,tip] = ['--wing','--fold','--shade','--tip'].map(v=>palette.getPropertyValue(v).trim());
    if (!layer.isConnected) document.body.append(layer);
  }

   const mix=(x,y,t)=>x+(y-x)*t;
   const clamp=x=>Math.min(1,Math.max(0,x));
   const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
   const between=(t,a,b)=>ease((t-a)/(b-a));
   function path(points,fill,edge,weight=.85){
     c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
     if(fill){c.closePath();c.fillStyle=fill;c.fill()}
     if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
   }
   function grad(a,b,light,dark){
     const g=c.createLinearGradient(...a,...b);g.addColorStop(0,light);g.addColorStop(1,dark);return g;
   }
   const hull=[[77,111],[203,135],[251,52],[300,137],[430,81],[311,216],[178,237],[251,192],[264,185],[219,219]];
   const sail=(size,roll=0)=>{
     const sc=size/353,cs=Math.cos(roll)*sc,sn=Math.sin(roll)*sc;
     return hull.map(([x,y])=>[(x-253.5)*cs-(y-144.5)*sn,(x-253.5)*sn+(y-144.5)*cs]);
   };
   function paper(a,b,d,e){
     return [a,pointMix(a,b,.23),pointMix(a,b,.47),pointMix(a,b,.7),b,d,e,pointMix(e,b,.42),pointMix(e,b,.54),pointMix(e,b,.15)];
   }
   function plane(size){
     const a=[2,51],b=[177,3];
     return [a,pointMix(a,b,.34),pointMix(a,b,.53),pointMix(a,b,.71),b,[119,101],[71,95],[65,63],[82,65],[100,82]].map(([x,y])=>[(x-90)*size/180,(y-53)*size/180]);
   }
   function makePose(name,r){
     let x=r.cx,y=r.cy,pts,w=r.w,leaf=0,air=0,boat=0,bookmark=0;
     if(name==='notes'){
       x=r.x+199*r.w/360;y=r.y+95*r.h/240;
       const point=([u,v])=>[r.x+r.w*u/360-x,r.y+r.h*v/240-y];
       const a=liftA.map(point),b=pageLine(liftA,1).map(point);
       pts=paper(a[3],b[3],b[0],a[0]);w=r.w*.24;leaf=1;
     }else if(name==='read'||name==='plain'){
       const a=r.w*.5,b=r.h*.5;
       pts=paper([-a,-b],[a,-b],[a,b],[-a,b]);bookmark=1;
     }else if(name==='work'){pts=sail(w);boat=1}
     else{pts=plane(w);air=1}
     return {x,y,w,pts,leaf,air,boat,bookmark};
   }
   function shape(a,b,t,bend,spread){
     const cut=[[-.549,-.092],[-.27,-.204],[-.05,-.303],[.105,-.293],[.535,-.432],[.352,.138],[-.204,.416],[-.094,.082],[.024,.018],[-.103,.293]];
     const k=bend,pts=a.pts.map(([x,y],i)=>{
       const flat=cut[i];
       return [mix(mix(x,b.pts[i][0],t),flat[0]*spread,k),mix(mix(y,b.pts[i][1],t),flat[1]*spread,k)];
     });
     return {pts,w:mix(a.w,b.w,t),leaf:mix(a.leaf,b.leaf,t)*(1-k),air:mix(a.air,b.air,t)*(1-k),boat:mix(a.boat,b.boat,t)*(1-k*.72),bookmark:mix(a.bookmark,b.bookmark,t)*(1-k)};
   }
   function paintPose(p,opacity){
     const [l,j,t,k,n,o,h,g,v,w]=p.pts;
     const leaf=p.leaf,air=p.air,boat=p.boat,book=p.bookmark;
     const creaseWeight=clamp(1-leaf-air-boat-book);
     c.save();c.translate(p.x,p.y);
     c.globalAlpha=opacity;
     if(leaf>.005){
       const d=leaf*leaf*p.w;
       const curve=(a,b)=>[[a[0],a[1]],[mix(a[0],b[0],.333)-.066*d,mix(a[1],b[1],.333)-.1*d],[mix(a[0],b[0],.667)-.215*d,mix(a[1],b[1],.667)-.018*d],[b[0],b[1]]];
       const L=curve(h,l),R=curve(o,n);
       c.beginPath();c.moveTo(...h);c.bezierCurveTo(...L[1],...L[2],...l);
       for(const pt of [j,t,k,n])c.lineTo(...pt);
       c.bezierCurveTo(...R[2],...R[1],...o);c.closePath();
       c.globalAlpha=opacity*(.94-.43*leaf);
       c.fillStyle=grad(l,h,tint,dusk);c.fill();c.strokeStyle=tint;c.lineWidth=.89;c.stroke();
       c.globalAlpha=opacity*leaf*.39;
       c.beginPath();
       for(let i=1;i<17;i++){
         const edge=L.map((pt,q)=>pointMix(pt,R[q],i/17));
         c.moveTo(...edge[0]);c.bezierCurveTo(...edge[1],...edge[2],...edge[3]);
       }
       c.lineWidth=.58;c.stroke();
     }
     if(creaseWeight>.002||boat>.001){
       c.globalAlpha=opacity*clamp(creaseWeight+boat);
       path([l,j,t,k,n,o,h],grad(t,h,foam,dusk),tint,.9);
       path([j,t,g],grad(t,g,tint,aqua),tint,.7);
       path([t,k,v,g],grad(t,v,aqua,dusk));
       path([t,g,v],tint);
       path([l,g,o,h],grad(l,h,aqua,dusk),tint,.87);
       path([l,g],null,tint,1.12);
       path([h,n,o],grad(n,h,foam,aqua),tint,1.05);
       path([h,n,w],tint);
       c.globalAlpha*=.56;c.setLineDash([3,3]);path([v,t],null,dusk);path([l,g,n],null,dusk);c.setLineDash([]);
     }
     if(air>.001){
       c.globalAlpha=opacity*air;
       path([l,n,o,v],skyInk);
       path([l,n,g,h],wind);
       path([h,g,n,v],crease);
       path([h,v,w],tip);
       path([l,n,v],null,foam,1.1);
     }
     if(book>.001){
       c.globalAlpha=opacity*book;
       path([l,j,t,k,n,o,pointMix(pointMix(l,n,.5),pointMix(o,h,.5),.86),h],amber);
     }
     c.restore();
   }
   function swell(x,base,len,progress,fade){
     if(fade<.002)return [0,0];
     const unit=Math.max(97,W*.195),amp=Math.min(27,Math.max(15,.03*W));
     const crest=x+(progress-.67)*unit*3.58;
     function height(px,z){
       const n=(px-crest)/unit;
       return fade*amp*(.21*Math.cos(n*4+1.8*z+.73)-1.13*Math.exp(-n*n*2.46)+.1*Math.sin(n*5-z*2))*(1-z*.67);
     }
     const left=Math.max(0,x-W*.66),right=Math.min(W,x+W*.59);
     const line=c.createLinearGradient(left,0,right,0);
     line.addColorStop(0,tint+'00');line.addColorStop(.37,aqua+(W<636?'95':'2d'));line.addColorStop(.69,tint);line.addColorStop(1,aqua);
     c.save();c.lineWidth=.85;c.strokeStyle=line;c.fillStyle=line;
     const depth=Math.max(59,Math.min(124,W*.14)),step=Math.max(3.5,(right-left)/152);
     for(let i=0;i<=23;i++){
       const z=i/23;
       c.beginPath();c.globalAlpha=fade*(1-z)*.88;
       let col=0;
       for(let px=left;px<right+step;px+=step){
         const y=base+height(px,z)+depth*(.51*z+.49*z*z)+Math.sin(z*8+px*.014-progress*3.4)*z*10;
         c.lineTo(px,y);
         if(i%2===0&&col++%2===0)c.fillRect(px,y,1.37,1.37);
       }
       c.globalAlpha=fade*(1-z)*(.3+.32*((Math.cos(i*.43)+1)*.5)**3);c.stroke();
     }
     const water=height(x,0);
     c.translate(x,base+water);
     for(let i=1;i<14;i++){
       const a=i/14;c.globalAlpha=fade*(1-a)*.3;c.fillStyle=i%4?foam:tint;
       const rx=Math.sin(i*52.9-progress*7)*len*.145;
       c.fillRect(rx-len*(.24-.15*a),a*depth*.76,len*(.46-.28*a),1.35);
     }
     c.globalAlpha=fade*.74;
     for(let j=0;j<22;j++){
       const px=Math.sin(j*31.027)*len*.87,dy=Math.sin(j*17-progress*6)*12;
       c.fillRect(px,height(x+px,0)-water-Math.abs(dy)*1.65,1.5,1.5);
     }
     c.restore();
     return [water,Math.atan2(height(x+len*.18,0)-height(x-len*.18,0),len*.36)];
   }
   function boatTrip(other,port,t,short,leaving=false){
     const near=other.air>.5,phone=W<=635;
     const distance=port.x-other.x;
     const q=leaving?1-(1-t)**1.79*(1+.82*t):1-(1-t)**2.28*(1+.22*t);
     const fold=between(t,0,leaving?.665:short?.47:.53),landing=between(t,leaving?.57:.445,.997);
     const size=mix(Math.min(port.w,Math.max(W*.203,106)),port.w,landing);
     const base=port.y+port.w*.226+(phone?-6:9)*(1-landing);
     const x=mix(other.x,port.x,q)+Math.sin(Math.PI*t)*(phone&&other.x>port.x?.188*W:near&&Math.abs(distance)<.245*W?-.077*W:0);
     const wet=between(t,leaving?.438:.174,leaving?.711:.5)*(1-between(t,leaving?.77:.676,.977));
     const [wave,slope]=swell(x,base,size,t,wet);
     const roll=.42*slope+.069*Math.sin((t-.53)*7)*wet;
     const hullPose={...port,pts:sail(size,roll),w:size};
     // The small boat is already folded. Carry it to the water at its original scale.
     if (other.boat===1 && !leaving) {
       const progress=between(t,0,.58);
       const width=mix(other.w,size,progress);
       const y=mix(other.y,base-size*.226+wave,progress)-Math.min(32,W*.032)*Math.sin(Math.PI*progress);
       return {...port,x,y,w:width,pts:sail(width,roll)};
     }
     const bend=.735*4*fold*(1-fold),unfold=between(t,0,leaving?.635:.53);
     const pose=shape(other,hullPose,fold,bend,Math.max(78,W*.157));
     const loft=Math.min(67,W*(near?.023:.062));
     pose.x=x;
     pose.y=mix(other.y,base-size*.226+wave,unfold)-loft*Math.sin(Math.PI*unfold);
     return pose;
   }
   // The window is behind the home plane. Let the near plane pass the viewer,
   // then pick up the same heading in the distance. Never mirror the drawing.
   function flyForward(a,b,t) {
     if (b.x <= a.x) {
       const out = clamp(t/.57);
       const travel = (W-a.x+a.w*.82)*out*(.77+.23*out);
       const w = a.w*(1+out*.61);
       const near = {...a, x:a.x+travel, y:a.y-travel*.34, pts:plane(w), w};
       if (t<.57) paintPose(near,1-between(t,.35,.57));
       if (t<.47) return near;
       const u = 1-(1-clamp((t-.47)/.53))**2;
       const width = b.w*(.53+.47*u);
       const distance = Math.min(.077*W,b.w*1.65)*(1-u);
       const far = {...b, x:b.x-distance, y:b.y+distance*.34, pts:plane(width), w:width};
       paintPose(far,between(t,.47,.66)*(1-between(t,.92,1)));
       return far;
     }
     const u = 1-(1-t)**1.75, lift = Math.min(W*.022,26);
     const width = mix(a.w,b.w,u);
     const p = {...b,x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-lift*4*u*(1-u),w:width,pts:plane(width)};
     paintPose(p,1-between(t,.92,1));
     return p;
   }
   function plainTrip(a,b,t,quick){
     const q=1-(1-t)**2*(1+1.18*t);
     const sign=a.x>b.x?-1:1;
     const r=between(t,0,1);
     const p=shape(a,b,r,(quick?.18:.52)*4*r*(1-r),Math.min(112,Math.max(63,W*.115)));
     if(!quick&&(a.air>.5||b.air>.5))p.air+=clamp(1-p.air-p.leaf)*.65;
     p.x=mix(a.x,b.x,q);
     const lift=Math.max(0,Math.min(a.leaf && b.air ? 160 : 57,W*.115,Math.max(a.y,b.y)-navH-57));
     p.y=mix(a.y,b.y,q)-4*q*(1-q)*lift;
     if(a.air>.5&&sign<0&&!quick)p.x+=Math.sin(Math.PI*between(t,0,.54))*Math.min(55,W*.057);
     if(b.air>.5&&sign<0&&!quick)p.x-=Math.sin(Math.PI*between(t,.48,1))*Math.min(49,W*.05);
     return p;
   }

  function finish() {
    cancelAnimationFrame(raf);
    if (active) {
      active.motion.forEach(a => a.cancel());
      active.node.style.opacity = active.opacity;
    }
    active = null;
    if (layer) { layer.remove(); c?.clearRect(0,0,W,H); }
    delete root.dataset.sailing;
    root.style.removeProperty('--nav-from');
  }


  function enter(previous,node,dest,short) {
    const {from,pose:start,interrupted} = previous;
    const boarding = view === 'work';
    const leaving = from === 'work' && !interrupted;
    const flying = start.air > .999 && dest.air > .999;
    const quick = interrupted || start.bookmark > .5 || dest.bookmark > .5;
    const span = interrupted ? 310 : flying ? (view==='me' ? 500 : 390) :
      boarding ? (short ? 640 : 740) : leaving ? (short ? 500 : 585) :
      quick ? 345 : short ? 360 : 445;
    const bar = document.querySelector('.mast [aria-current]');
    const old = document.querySelector('.mast [data-section="' + section[from] + '"]');
    if (bar && old) root.style.setProperty('--nav-from', (old.offsetLeft-bar.offsetLeft)+'px');
    prepare(start,dest);
    const trip = active = {node, opacity:node.style.opacity, pose:start, motion:[]};
    const animate = (selector,frames,length,delay=0) => {
      const part = document.querySelector(selector);
      if (part) trip.motion.push(part.animate(frames,{
        duration:length,delay,fill:'backwards',easing:'cubic-bezier(.2,.75,.24,1)'
      }));
    };
    root.dataset.sailing = view;
    node.style.opacity = 0;
    // The old copy recedes first. Reveal the next title once, after the moving
    // leaf clears it. Apply this before the new DOM is ever painted.
    const intro = {home:'.sky .wrap', me:'.bio-intro', work:'.project-intro',
      notes:'.foreword h1',read:'.article-head h1',plain:'.shelf h1'}[view];
    if (intro) animate(intro,[{opacity:0},{opacity:1}],105,
      interrupted ? 32 : from==='notes' ? 113 : 68);
    if (view==='notes' && from==='work') {
      animate('.catalog .results',[{opacity:0},{opacity:1}],120,interrupted ? 45 : 145);
    }
    // The page is already usable while its drawing resolves around the paper.
    if (boarding) {
      animate('.blueprint',[{opacity:0},{opacity:.1,offset:.28},{opacity:1}],span*.62,span*.38);
      animate('.blueprint .projection',[{transform:'translateY(17px)',opacity:0},{transform:'none',opacity:.76}],span*.44,span*.56);
      animate('.blueprint .construction',[{opacity:0},{opacity:.95},{opacity:.62}],span*.34,span*.66);
    } else if (view === 'notes') {
      animate('.pocket .printed',[{transform:'translateY(7px)',opacity:.1},{transform:'none',opacity:1}],245);
      animate('.pocket .thread',[{transform:'translate(6px,-10px)',opacity:.15},{transform:'none',opacity:1}],210,85);
    }
    const began = performance.now(), top = scrollY;
    let last = began, elapsed = 0;
    function frame(now) {
      try {
        // Keep the folds visible after a slow first paint, without replaying a stalled animation.
        elapsed += Math.min(36,Math.max(0,now-last));
        last = now;
        const t = clamp(elapsed/span);
        if (reduced.matches || document.hidden || t >= 1 || now-began>span+420 || Math.abs(root.clientWidth-W)>2 ||
            Math.abs(scrollY-top)>4) return finish();
        c.clearRect(0,0,W,H);
        if (flying) {
          trip.pose = flyForward(start,dest,t);
          if (t>.92) node.style.opacity = between(t,.92,1);
        } else {
          const pose = boarding ? boatTrip(start,dest,t,short) :
            leaving ? boatTrip(dest,start,(1-t)**1.45,short,true) :
            plainTrip(start,dest,t,quick);
          const fade = between(t,boarding ? .905 : .92,1);
          if (fade) node.style.opacity=fade;
          trip.pose=pose;
          paintPose(pose,1-fade);
        }
        raf = requestAnimationFrame(frame);
      } catch { finish(); }
    }
    frame(began);
  }

  // Keep the mast, palette, event loop and canvas in the same document. Save a
  // pose only when the user actually moves to another prepared page.
  function take() {
    view=root.dataset.vista;
    const deskBoat=view==='me' && document.querySelector('#main .desk-boat[data-departing]');
    const node=deskBoat ? deskBoat.querySelector('.desk-hull') : target();
    const pose=active?.pose || measure(node);
    const result={from:view,pose,interrupted:!!active};
    finish();
    if (node && pose) (deskBoat || node).style.opacity='0';
    return result;
  }
  function show(previous,short) {
    view=root.dataset.vista;
    const node=target(), dest=measure(node);
    if (!previous?.pose || !dest || reduced.matches || document.hidden ||
        (previous.from===view && !previous.interrupted)) return;
    try { enter(previous,node,dest,short); }
    catch { finish(); }
  }
  function interrupt(event) {
    if (active && event.target.closest('main :is(button,input,a,.blueprint)')) finish();
  }
  document.addEventListener('pointerdown',interrupt,{passive:true});
  document.addEventListener('focusin',interrupt);
  document.addEventListener('visibilitychange',() => { if (document.hidden) finish(); });
  reduced.addEventListener('change',finish);
  addEventListener('pagehide',finish);
  window.tideVoyage = {take,show,finish};
})();
