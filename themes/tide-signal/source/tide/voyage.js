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
  function target(peer) {
    if (view === 'me' && peer === 'work') {
      const hull = document.querySelector('#main .desk-hull');
      if (hull && hull.getBoundingClientRect().bottom <= innerHeight) return hull;
    }
    return targets[view] && document.querySelector('#main ' + targets[view]);
  }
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
    const pose=makePose(node.classList.contains('desk-hull') ? 'work' : view,{x,y,w,h,cx:x+w/2,cy:y+h/2});
    if (view==='notes') {
      // Account for the animated leaf, not only the surrounding book.
      const matrix=node.getScreenCTM();
      if (matrix) {
        const sample=([u,v])=>[matrix.a*u+matrix.c*v+matrix.e-pose.x, matrix.b*u+matrix.d*v+matrix.f-pose.y];
        const L=liftA.map(sample),R=pageLine(liftA).map(sample);
        pose.pts=paper(L[3],R[3],R[0],L[0]);
        pose.curve=[L,R];
      }
    }
    return pose;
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
       const a=liftA.map(point),b=pageLine(liftA).map(point);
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
     return {pts,w:mix(a.w,b.w,t),sheet:(a.sheet||0)*(1-t)*(1-k),curve:a.curve||b.curve,leaf:mix(a.leaf,b.leaf,t)*(1-k),air:mix(a.air,b.air,t)*(1-k),boat:mix(a.boat,b.boat,t)*(1-k*.72),bookmark:mix(a.bookmark,b.bookmark,t)*(1-k)};
   }
   // Unfold the wing into a loose sheet before changing direction. The same
   // corners then become the page edge or the bow. No parked intermediate pose.
   function turn(a,b,t,size,angle) {
     const r=between(t,0,1), curl=Math.sin(Math.PI*r);
     const l=[-.56,-.16], n=[.52,-.48], o=[.38,.23], h=[-.24,.47];
     const loose=paper(l,n,o,h);
     const cs=Math.cos(angle)*size, sn=Math.sin(angle)*size;
     const pts=a.pts.map((v,i)=>{
       const [x,y]=loose[i], corner=[x*cs-y*sn,x*sn+y*cs];
       return pointMix(pointMix(v,b.pts[i],r),corner,curl*.94);
     });
     const start=1-between(t,.075,.49), end=between(t,.45,.97);
     return {pts, w:mix(a.w,b.w,r), sheet:1-start-end,
       air:a.air*start+b.air*end,boat:a.boat*start+b.boat*end,
       leaf:a.leaf*start+b.leaf*end,bookmark:0,curve:a.curve||b.curve};
   }
   function loosePage(l,n,o,h,amount) {
     const top=pointMix(l,n,.58),bottom=pointMix(h,o,.41);
     const height=Math.hypot(l[0]-h[0],l[1]-h[1]);
     const curled=(p,q,d)=>{const v=pointMix(p,q,.5); v[0]-=.14*height*amount; v[1]+=d*height*amount;return v;};
     const left=curled(l,h,.09),right=curled(n,o,-.09);
     c.beginPath();c.moveTo(...l);c.lineTo(...n);c.quadraticCurveTo(...right,...o);
     c.lineTo(...h);c.quadraticCurveTo(...left,...l);
     c.fillStyle=grad(l,o,foam,dusk);c.fill();c.strokeStyle=tint;c.lineWidth=.95;c.stroke();
     c.beginPath();c.moveTo(...top);c.lineTo(...n);c.quadraticCurveTo(...right,...o);c.lineTo(...bottom);
     c.fillStyle=grad(n,h,tint,aqua);c.fill();
     const ridge=pointMix(top,bottom,.69);
     path([h,ridge,n],grad(h,n,dusk,aqua),tint,.82);
     path([l,ridge,top],grad(l,ridge,foam,aqua),tint,.64);
     path([top,ridge,n],grad(top,ridge,foam,tint));
     path([l,ridge,o],null,tint,.78);
     c.globalAlpha*=.38;
     c.beginPath();
     for(let i=1;i<9;i++){
       const r=i/9;
       c.moveTo(...pointMix(l,n,r));c.quadraticCurveTo(...pointMix(left,right,r),...pointMix(h,o,r));
     }
     c.strokeStyle=foam;c.lineWidth=.7;c.stroke();
   }
   function paintPose(p,opacity){
     const [l,j,t,k,n,o,h,g,v,w]=p.pts;
     const leaf=p.leaf,air=p.air,boat=p.boat,book=p.bookmark;
     const creaseWeight=clamp(1-leaf-air-boat-book-(p.sheet||0));
     c.save();c.translate(p.x,p.y);
     c.globalAlpha=opacity;
     if(p.sheet>.001){
       c.globalAlpha=opacity*p.sheet;
       loosePage(l,n,o,h,p.sheet);
     }
     if(leaf>.005){
       const d=leaf*leaf*p.w;
       const curve=(a,b)=>[[a[0],a[1]],[mix(a[0],b[0],.333)-.066*d,mix(a[1],b[1],.333)-.1*d],[mix(a[0],b[0],.667)-.215*d,mix(a[1],b[1],.667)-.018*d],[b[0],b[1]]];
       const edge=(a,b,i)=>curve(a,b).map((pt,j)=>p.curve && (j===1||j===2)?pointMix(pt,p.curve[i][j],leaf**3):pt);
       const L=edge(h,l,0),R=edge(o,n,1);
       c.beginPath();c.moveTo(...h);c.bezierCurveTo(...L[1],...L[2],...l);
       for(const pt of [j,t,k,n])c.lineTo(...pt);
       c.bezierCurveTo(...R[2],...R[1],...o);c.closePath();
       c.globalAlpha=opacity*leaf*(.94-.43*leaf);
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
     const left=Math.max(0,x-W*.57),right=Math.min(W,x+W*.53);
     const line=c.createLinearGradient(left,0,right,0);
     line.addColorStop(0,tint+'00');line.addColorStop(.37,aqua+(W<636?'95':'2d'));line.addColorStop(.69,tint);line.addColorStop(1,aqua);
     c.save();c.lineWidth=.85;c.strokeStyle=line;c.fillStyle=line;
     const depth=Math.max(59,Math.min(124,W*.14)),step=Math.max(4,(right-left)/88),rows=W<=700?9:13;
     for(let i=0;i<=rows;i++){
       const z=i/rows;
       c.beginPath();c.globalAlpha=fade*(1-z)*.88;
       let col=0;
       for(let px=left;px<right+step;px+=step){
         const y=base+height(px,z)+depth*(.51*z+.49*z*z)+Math.sin(z*8+px*.014-progress*3.4)*z*10;
         c.lineTo(px,y);
         if(i%2===0&&col++%3===0)c.fillRect(px,y,1.37,1.37);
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
   // Work and About share an actual boat. Keep its folds intact as it
   // changes scale between the desktop and the drawing.
   function deskTrip(a,b,t) {
     const q=between(t,0,1), arch=4*q*(1-q);
     const width=mix(a.w,b.w,q), x=mix(a.x,b.x,q);
     const arriving=view==='work', port=arriving?b:a;
     const u=arriving?t:1-t;
     const wet=between(u,.17,.52)*(1-between(u,.61,.98));
     const [wave,slope]=swell(x,port.y+port.w*.22,width,u,wet);
     return {...b,w:width,x,y:mix(a.y,b.y,q)-Math.min(55,W*.076)*arch+wave*.52,
       pts:sail(width,arch*.065+.34*slope)};
   }
   function boatTrip(a,b,t) {
     const boarding=!!b.boat, port=boarding?b:a, other=boarding?a:b;
     const mobile=port.x<W*.61, air=!!other.air;
     const right=Math.max(0, W-other.x-.39*other.w-5);
     const run=Math.min(right,W*.108,150);
     const unit=Math.max(56,Math.min(150,W*.15));
     // Use separate takeoff and landing curves. Reversing the landing left
     // the plane flying tail first and the boat nearly still at the start.
     const u=boarding?t:1-t;
     const breadth=between(u,mobile?.43:.31,1);
     const width=mix(Math.min(port.w,unit*1.38),port.w,breadth);
     const water=port.y+port.w*.224;
     const lift=Math.min(air ? 41 : 63,Math.max(0,other.y-navH-27),W*.077);
     let x,y,fold,tilt;
     if(boarding) {
       const drift=between(t,mobile ? .36 : air ? .25 : .015,1);
       const ascent=air ? 5.8*t*(1-t)**2 : Math.sin(t*Math.PI);
       x=mix(other.x,port.x,drift)+run*ascent;
       // On narrow screens clear the project copy down its outside edge.
       const fall=between(t,air?.13:0,.69);
       y=mix(other.y,water-width*.224,fall)-lift*ascent;
       fold=clamp((t-.065)/.55);
       tilt=-.41+fold*.92;
     } else {
       const q=between(t,0,1), pull=4*q*(1-q);
       const liftOff=between(t,.035,.99);
       // The bow lifts first. The wake stays behind as the creases open.
       const bend=mobile ? (air ? .036 : .105)*W : air ? -W*.064 : 0;
       x=mix(port.x,other.x,q)+bend*pull;
       y=mix(water-width*.224,other.y,liftOff)-lift*Math.sin(Math.PI*t);
       fold=clamp((t-.09)/.82);
       tilt=.46-.85*fold;
     }
     const wet=boarding ? between(t,.36,.62)*(1-between(t,.72,.99)) :
       between(t,0,.12)*(1-between(t,.16,.5));
     const [wave,slope]=swell(x,water,width,u,wet);
     const roll=.35*slope+.075*Math.sin((u-.6)*8)*wet;
     const hull={...port,pts:sail(width,roll),w:width};
     const p=boarding ? turn(other,hull,fold,unit,tilt) : turn(hull,other,fold,unit,tilt);
     p.x=x;
     p.y=y+wave*(boarding?between(t,.52,.68):1-between(t,.06,.25));
     return p;
   }
   // A large screen puts the spine on the left. The mobile book sits above
   // the plane, and the desk is underneath it. Use the measured landmarks.
   function leafTrip(a,b,t) {
     const leaving=!!a.air, windowTrip=view==='me'||active.from==='me';
     const stacked=active.stacked;
     const reach=Math.min(W*.088,116);
     const headroom=Math.max(0,Math.min(a.y,b.y)-navH-24);
     const extent=Math.min(134,Math.max(51,W*.139));
     let x,y,fold,tilt;
     if(leaving) {
       const run=Math.min(reach,Math.max(0,W-a.x-.37*a.w-4));
       const across=between(t,stacked && b.x>a.x ? 0 : .205,1);
       const sweep=Math.sin(Math.PI*t);
       const lift=Math.min(stacked?46:78,headroom);
       // The nose gains ground while the wing opens; only the page drifts back.
       x=mix(a.x,b.x,across)+run*5*t*(1-t)**2;
       y=mix(a.y,b.y,between(t,0,1))-lift*sweep;
       if(stacked && b.y<a.y) y=mix(a.y,b.y,1-(1-t)**1.8)-lift*.46*sweep;
       fold=clamp(t/(stacked ? .93 : .84));
       tilt=-.48+.9*t;
     } else if(active.toWindow) {
       // On a phone the window is a full paragraph below the book. Drift
       // across during the descent, then fly the last stretch nose first.
       const reachRight=.048*W*Math.sin(Math.PI*between(t,0,.46));
       const curlLeft=.089*W*Math.sin(Math.PI*between(t,.46,1));
       x=mix(a.x,b.x,between(t,.14,.82))+reachRight-curlLeft;
       y=mix(a.y,b.y,between(t,0,.85))+.052*W*Math.sin(Math.PI*between(t,.48,1));
       fold=clamp((t-.19)/.72);
       tilt=.52*Math.sin(Math.PI*t);
     } else if(stacked && windowTrip && b.x<a.x && b.y>a.y) {
       // Fall as paper along the margin, curl under the window, then lift the nose.
       const q=between(t,.33,.73);
       x=mix(a.x,b.x,q)+.095*W*Math.sin(2*Math.PI*t);
       y=mix(a.y,b.y,between(t,0,.78))+.056*W*Math.sin(Math.PI*between(t,.42,1));
       fold=clamp((t-.35)/.65);
       tilt=.6*Math.sin(Math.PI*t);
     } else {
       const q=between(t,0,1), lift=Math.min(stacked?32:157,stacked?headroom:Math.max(0,(a.y+b.y)*.5-navH-66));
       x=mix(a.x,b.x,q);
       y=mix(a.y,b.y,q)-lift*Math.sin(Math.PI*t);
       if(stacked && b.y>a.y) {
         // Stay beside the large mobile headline, then rise into level flight.
         y=mix(a.y,b.y,between(t,0,.79))+Math.min(24,.046*W)*Math.sin(Math.PI*between(t,.31,1));
       }
       fold=clamp((t-.035)/.89);
       tilt=.48-.96*t;
     }
     return {...turn(a,b,fold,extent,tilt),x,y};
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
   function plainTrip(a,b,t){
     const q=1-(1-t)**2*(1+1.18*t);
     const r=between(t,0,1);
     const p=shape(a,b,r,.18*4*r*(1-r),Math.min(112,Math.max(63,W*.115)));
     p.x=mix(a.x,b.x,q);
     const lift=Math.max(0,Math.min(57,W*.115,Math.max(a.y,b.y)-navH-57));
     p.y=mix(a.y,b.y,q)-4*q*(1-q)*lift;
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


  function enter(previous,node,dest) {
    const {from,pose:start,interrupted} = previous;
    const boarding = view === 'work';
    const ferry = start.boat===1 && dest.boat===1;
    const stacked = matchMedia('(max-width: 800px)').matches;
    const leaving = from === 'work' && !interrupted;
    const flying = start.air > .999 && dest.air > .999;
    const quick = interrupted || start.bookmark > .5 || dest.bookmark > .5;
    const toWindow = !quick && from==='notes' && view==='me' &&
      dest.y>start.y && matchMedia('(max-width: 685px)').matches;
    const span = toWindow ? 630 : interrupted ? 310 : flying ? (view==='me' ? 500 : 390) :
      quick ? 345 : ferry ? 490 : boarding ? 610 : leaving ? 550 :
      Math.abs(start.x-dest.x)>root.clientWidth*.33 ? 525 : 440;
    const bar = document.querySelector('.mast [aria-current]');
    const old = document.querySelector('.mast [data-section="' + section[from] + '"]');
    if (bar && old) root.style.setProperty('--nav-from', (old.offsetLeft-bar.offsetLeft)+'px');
    prepare(start,dest);
    const trip = active = {node,from,stacked,toWindow,viewport:innerWidth,opacity:node.style.opacity,pose:start,motion:[]};
    const animate = (selector,frames,length,delay=0) => {
      const part = document.querySelector('#main ' + selector);
      if (part) trip.motion.push(part.animate(frames,{
        duration:length,delay,fill:'backwards',easing:toWindow?'ease-in-out':'cubic-bezier(.2,.75,.24,1)'
      }));
    };
    root.dataset.sailing = view;
    node.style.opacity = 0;
    // The old copy recedes first. Reveal the next title once, after the moving
    // leaf clears it. Apply this before the new DOM is ever painted.
    const intro = {home:'.sky .wrap', me:'.bio-intro', work:'.project-intro:not([hidden])',
      notes:'.foreword h1',read:'.article-head h1',plain:'.shelf h1'}[view];
    // Keep the landing corridor clear. A stacked boat crosses the featured
    // article; on a wide screen a loose leaf crosses the search field.
    const fromBook=from==='notes' && !quick;
    const lowBoat=(boarding ? dest : start).x<W*.61;
    const delay = interrupted ? 32 : flying ? 68 :
      fromBook && !stacked ? span*.46 : fromBook && view==='me' ? span*.44 :
      fromBook && view==='home' ? span*.39 :
      boarding && lowBoat && !ferry ? span*.39 : 105;
    if (toWindow) {
      // Reveal the introduction behind the falling page, leaving the
      // contact lines clear until the fold has passed their position.
      const fadeIn=[{opacity:0},{opacity:1}];
      animate(intro,fadeIn,195,span*.28);
      animate(intro+' > p',fadeIn,175,span*.43);
      animate(intro+' > p + p',fadeIn,175,span*.51);
      animate(intro+' .contacts',fadeIn,170,span*.64);
    } else if (boarding && lowBoat && !ferry && !quick) {
      // The heading is clear earlier than the copy below it on a phone.
      animate(intro,[{opacity:0},{opacity:1}],140,112);
      animate(intro+' .contribution',[{opacity:0},{opacity:1}],130,delay);
    } else if (intro) {
      animate(intro,[{opacity:0},{opacity:1}],flying?105:142,delay);
    }
    if (view==='home' && !quick && (!flying || stacked)) {
      animate('.feature',[{opacity:0},{opacity:1}],150,leaving && lowBoat ? span*.42 : 110);
    }
    if (view==='notes') {
      const longRise=stacked && (leaving || from==='me');
      const clear=stacked ? (longRise ? .53 : .26) : .66;
      animate('.catalog',[{opacity:0},{opacity:1}],130,quick?55:span*clear);
      animate('.foreword .topics',[{opacity:0},{opacity:1}],125,quick?50:span*(longRise ? .65 : .28));
    }
    // The page is already usable while its drawing resolves around the paper.
    if (boarding) {
      animate('.workshop',[{opacity:0},{opacity:1}],145,Math.min(delay,136));
      animate('.blueprint',[{opacity:0},{opacity:.1,offset:.28},{opacity:1}],span*.62,span*.38);
      animate('.blueprint .projection',[{transform:'translateY(17px)',opacity:0},{transform:'none',opacity:.76}],span*.44,span*.56);
      animate('.blueprint .construction',[{opacity:0},{opacity:.95},{opacity:.62}],span*.34,span*.66);
    } else if (view === 'notes') {
      animate('.pocket',[{opacity:0},{opacity:1}],185,50);
      animate('.pocket .thread',[{transform:'translate(6px,-10px)',opacity:.15},{transform:'none',opacity:1}],210,85);
    }
    const began = performance.now(), top = scrollY;
    let last = began, elapsed = 0;
    function frame(now) {
      try {
        // The first composite can miss several frames. Keep the crease and
        // handoff visible, but discard a stale trip after a long suspension.
        const gap = Math.max(0,now-last);
        elapsed += Math.min(gap,36) + Math.min(span*.08,Math.max(0,gap-36)*.2);
        last = now;
        const t = clamp(elapsed/span);
        if (reduced.matches || document.hidden || t >= 1 || now-began>span+850 || Math.abs(innerWidth-trip.viewport)>2 ||
            Math.abs(scrollY-top)>4) return finish();
        c.clearRect(0,0,W,H);
        if (flying) {
          trip.pose = flyForward(start,dest,t);
          if (t>.92) node.style.opacity = between(t,.92,1);
        } else {
          const pose = quick ? plainTrip(start,dest,t) :
            ferry ? deskTrip(start,dest,t) :
            boarding || leaving ? boatTrip(start,dest,t) :
            leafTrip(start,dest,t);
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
  function take(next) {
    view=root.dataset.vista;
    const deskBoat=view==='me' && document.querySelector('#main .desk-boat[data-departing]');
    const node=active?.node || (deskBoat ? deskBoat.querySelector('.desk-hull') : target(next));
    const pose=active?.pose || measure(node);
    const result={from:view,pose,interrupted:!!active};
    finish();
    if (node && pose) (deskBoat || node).style.opacity='0';
    return result;
  }
  function show(previous) {
    view=root.dataset.vista;
    const node=target(previous?.from), dest=measure(node);
    if (!previous?.pose || !dest || reduced.matches || document.hidden ||
        (previous.from===view && !previous.interrupted)) return;
    try { enter(previous,node,dest); }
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
