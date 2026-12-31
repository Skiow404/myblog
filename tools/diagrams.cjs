'use strict';
// Editable source for all six illustrations. No network or browser needed by Hexo.
// Regenerate in the project root with node tools/diagrams.cjs --png (Playwright + EDGE_PATH).
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const output = path.join(root,'themes/tide-signal/source/tide/figures');
const pngRoot = path.join(root,'source/img');
const ink='var(--ink)', sub='var(--sub)', mint='var(--mint)', gold='var(--gold)',
  blue='var(--blue)', stroke='var(--line)', paper='var(--bg)', fill='var(--fill)';
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const tx=(x,y,str,size=18,color=ink,weight=400,anchor='middle',mono=false)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${color}"${mono?' class="mono"':''}>${esc(str)}</text>`;
const code=(x,y,str,size=18,color=mint,weight=600,anchor='middle')=>tx(x,y,str,size,color,weight,anchor,true);
const rect=(x,y,w,h,r=5,c=fill,edge='none',sw=1.4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}" stroke-width="${sw}"/>`;
const dot=(x,y,r=3,c=mint,edge='none',sw=1.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${edge}" stroke-width="${sw}"/>`;
const line=(d,c=stroke,w=1.5,f='none',dash='')=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const g=(x,y,body,k=1,opacity=1)=>`<g transform="translate(${x} ${y}) scale(${k})" opacity="${opacity}">${body}</g>`;
const arrow=(x,y,c=mint,d=0,k=1)=>g(x,y,`<g transform="rotate(${d})">${line('M-8 -4 0 0 -8 4Z',c,1,c)}</g>`,k);
const right=(x,y,end,c=mint)=>line(`M${x} ${y}H${end-2}`,c,1.6)+arrow(end,y,c);
const down=(x,y,end,c=mint)=>line(`M${x} ${y}V${end-2}`,c,1.6)+arrow(x,end,c,90);
const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const node=(x,y,c=mint)=>dot(x,y,5,paper,c,1.8)+dot(x,y,2,c);
const header=(w,small,title)=>{
  const pad=small?16:28;
  let art=run(7,i=>line(`M0 ${23+i*2} Q22 ${23+2*i} 36 ${15+3*i} T78 ${14+2*i} T128 ${18+2*i}`,mint,1));
  return tx(pad,small?28:40,title,small?18:24,ink,650,'start')+
    g(w-(small?90:162),small?9:11,art,small?.63:1.05,.32)+
    g(w-(small?42:82),small?15:18,line('M-15 0 16 -6 3 10 -1 4Z','none',0,mint)+line('M-1 4 16 -6 3 10Z','none',0,blue)+line('M-1 4 -2 9 3 10Z','none',0,sub),small?.62:.9);
};
function frame(w,h,title,body) {
  const small=w===344;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="caption">
<title id="caption">${esc(title)}</title>
<style>
:root{--bg:#eef7f6;--ink:#0c3041;--sub:#395968;--line:#a0c8ca;--mint:#006e5c;--gold:#955107;--blue:#146597;--fill:#dbedec;--hot:#f9e9ce;--glint:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#0a202d;--ink:#eef8fa;--sub:#afc9d3;--line:#355864;--mint:#78f7cf;--gold:#ffd08a;--blue:#82cfff;--fill:#103443;--hot:#3d3530;--glint:#194453}}
text{font-family:"Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Source Han Sans SC",system-ui,sans-serif;dominant-baseline:central}
.mono{font-family:Consolas,Menlo,"Liberation Mono",monospace;font-variant-ligatures:none}
path{stroke-linecap:round;stroke-linejoin:round}
</style>
<defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="4" r=".8" fill="var(--line)"/></pattern></defs>
${rect(0,0,w,h,0,paper)}
<rect width="100%" height="100%" fill="url(#dots)" opacity=".30"/>
${header(w,small,title)}
${body}
</svg>\n`;
}

function redis(m) {
  const w=m?344:720, pad=m?16:30, y0=m?90:111, dy=m?84:91, x=m?206:415;
  let b='';
  const rows=[['String','username','单个值'],['Hash','user:1','按字段读写'],['List','news','有序，可重复'],['Set','tags','去重，无序'],['ZSet','rank','按分数升序']];
  rows.forEach(([type,key,how],i)=>{
    const y=y0+dy*i, c=i===4?gold:mint;
    if(i)b+=line(`M${pad} ${y-dy/2}H${w-pad}`,stroke,1,'none','2 5');
    b+=code(pad,y-(m?12:13),type,m?18:23,c,650,'start')+code(pad,y+14,key,m?14:17,sub,400,'start');
    if(!m)b+=right(166,y,226,sub)+tx(w-pad,y,how,17,sub,500,'end');
    if(m)b+=tx(327,y-24,how,12.5,sub,400,'end');
    const yy=y+(m?7:0);
    switch(i){
      case 0:
        b+=code(x,yy,'"Skiow"',m?21:25,ink,500);
        break;
      case 1:
        b+=code(x-(m?58:84),yy,'name',m?16:20,blue)+right(x-(m?29:42),yy,x+(m?3:14),sub)+code(x+(m?44:75),yy,'"Skiow"',m?16:20,ink,500);break;
      case 2:{
        const u=m?60:84, h=m?29:36;
        b+=rect(x-u*1.5,yy-h/2,u*3,h,5,fill,stroke);
        ['头条 1','头条 2','头条 1'].forEach((t,j)=>{
          const at=x+(j-1)*u;
          if(j)b+=line(`M${at-u/2} ${yy-h/2}v${h}`,stroke,1.2);
          b+=tx(at,yy,t,m?14:18,j===1?ink:mint,550);
        });
        break;
      }
      case 3:
        b+=g(x,yy,line('M-99 -6 C-92 -28 -32 -14 -1 -20 S99 -24 102 1 S40 17 7 21 S-106 23 -99 -6Z',blue,1.4,'none','3 5')+code(-44,-2,'Java',19,ink,500)+dot(0,3,2,blue)+code(47,1,'Redis',19,ink,500),m?.86:1.15);break;
      case 4:
        ['player2','player1'].forEach((n,j)=>{
          const cy=yy+(j?1:-1)*(m?11:13), left=x+(m?-19:-30);
          b+=code(left-9,cy,n,m?13.5:17,ink,500,'end')+rect(left,cy-4,(m?70:108)*(j?1:.8),8,2,j?gold:blue)+code(x+(m?85:121),cy,j?'100':'80',m?14:17,j?gold:blue,600,'end');
        });
    }
  });
  return frame(w,y0+4*dy+(m?47:57),'五个键，五种存法',b);
}

// A cutaway view of runtime capabilities, independent of the on-disk packaging.
function kit(m) {
  const w=m?344:720, pad=m?16:32, start=m?58:83, step=m?59:76, end=start+step*3+(m?18:32);
  let b='';
  [['JDK','开发工具','javac · javadoc',mint],['JRE','运行环境','JVM 和运行库',blue],['JVM','虚拟机','执行字节码',gold]].forEach(([name,what,desc,c],i)=>{
    const y=start+i*step,x=pad+i*(m?10:18);
    b+=rect(x,y,w-pad-x-i*(m?10:18),end-y-i*(m?9:16),9,i===2?'var(--hot)':i===1?paper:fill,c,m?1.15:1.5);
    const ty=y+step/2-(i<2?3:0);
    b+=code(x+(m?12:25),ty,name,m?18:24,c,650,'start')+
       tx(x+(m?56:101),ty,what,m?14:19,ink,600,'start')+
       tx(w-pad-i*(m?10:18)-(m?14:24),ty,desc,m?13.5:18,sub,400,'end');
  });
  b+=tx(w/2,end+(m?26:36),'按用途理解，安装目录不一定这样分层。',m?13.5:17,sub);
  return frame(w,end+(m?50:73),'从开发工具到虚拟机',b);
}

function file(x,y,c,k,kind){
  let art=line('M-30 -40 H10 L30 -20 V40 H-30Z',c,2,fill)+line('M10 -39V-20H29',c,1.7,paper);
  if(kind==='binary')art+=code(0,-3,'CA FE',15,c,650)+code(0,18,'BA BE',15,c,650);
  else if(kind==='class')art+=run(3,i=>run(6,j=>rect(-19+j*6.7,-8+i*12,4.2,7,.8,(i*3+j)%4?c:stroke)));
  else art+=line('M-9 -5 -20 6 -9 17M9 -5 20 6 9 17M5 -11 -5 24',c,3);
  return g(x,y,art,k);
}
function wafer(x,y,k){
  const diamond='M-70 0 0 -23 70 0 0 23Z';
  let stack=g(0,20,line(diamond,blue,1.5,fill))+line('M-70 0V8L0 31 70 8V0',mint,1.3,fill)+line(diamond,mint,1.7,'var(--glint)')+
    line('M0 23V31 M-53 3 -12 16 M49 1 35 6',mint,1.3)+code(0,-2,'JVM',20,ink,700);
  return g(x,y,stack,k);
}
function platform(m) {
  const w=m?344:720,a=m?68:139,b=m?267:568,cy=m?95:142,midy=m?181:252,dx=m?111:217,fy=m?236:320;
  let art=file(a,cy,mint,m?.78:1.13,'source')+file(b,cy,gold,m?.78:1.13,'class');
  art+=right(a+(m?38:64),cy,b-(m?38:64),mint)+code((a+b)/2,cy-(m?16:21),'javac',m?16:21,ink);
  art+=code(a,cy+(m?48:67),'Hello.java',m?15:20,mint)+code(b,cy+(m?48:67),'Hello.class',m?15:20,gold);
  art+=line(`M${b} ${cy+(m?63:88)}V${midy}H${w/2}`,gold,1.7);
  ['Windows','macOS','Linux'].forEach((os,i)=>{
    const x=w/2+(i-1)*dx;
    art+=line(`M${w/2} ${midy}H${x}V${fy-(m?22:36)}`,mint,1.6)+arrow(x,fy-(m?22:36),mint,90,.87);
    art+=wafer(x,fy,m?.64:1.13)+code(x,fy+(m?47:76),os,m?15:21,ink,550);
  });
  art+=node(w/2,midy,gold)+tx(w/2,fy+(m?86:128),'各平台的 JVM 都要支持这个字节码版本。',m?13.5:18,sub);
  return frame(w,fy+(m?111:165),'一份字节码，三种平台',art);
}

function languages(m){
  const w=m?344:720,cx=w/2,dx=m?110:215,fy=m?81:118,by=m?210:283;
  let b='';
  [['.java','javac',mint],['.kt','kotlinc',blue],['.groovy','groovyc',gold]].forEach(([lang,compiler,c],i)=>{
    const x=cx+(i-1)*dx, top=fy+(m?94:128);
    b+=file(x,fy,c,m?.64:.93,'source')+code(x,fy+(m?44:60),lang,m?17:22,c,650);
    b+=down(x,fy+(m?60:80),fy+(m?74:99),sub)+code(x,top,compiler,m?15:20,ink);
    b+=line(`M${x} ${top+(m?15:19)}V${by}H${cx}`,c,1.45);
  });
  const ty=by+(m?65:85);
  b+=down(cx,by,by+(m?18:25),mint)+node(cx,by)+file(cx-(m?98:159),ty,mint,m?.83:1.12,'binary');
  b+=code(cx-(m?52:98),ty-(m?15:20),'.class',m?18:26,mint,650,'start')+
    tx(cx-(m?52:98),ty+(m?12:16),'开头四个字节都是这组数',m?14:20,ink,500,'start');
  return frame(w,ty+(m?58:79),'三种语言，同一种文件格式',b);
}
function jit(m){
  const w=m?344:720,x=m?37:62,k=m?1:1.26,sy=m?77:104,step=m?79:98;
  let b=line(`M${x} ${sy}V${sy+3*step}`,stroke,2);
  const rows=[
    ['先解释执行','解释器执行方法中的字节码。',mint],
    ['调用越来越频繁','虚拟机会收集运行信息。',blue],
    ['热点方法可能交给 JIT','即时编译器生成本机的机器码。',gold],
    ['再次调用','可以直接执行编译好的机器码。',mint]
  ];
  rows.forEach(([label,desc,c],i)=>{
    const y=sy+step*i,u=m?73:127;
    let mark='';
    if(i===0)mark=line('M-6 -9 9 0 -6 9Z',c,1.6,c);
    if(i===1)mark=run(5,j=>line(`M${-11+j*5.5} ${4-j*3}V9`,c,3));
    if(i===2)mark=line('M-7 -7H7V7H-7Z M-4 -11V-7 M4 -11V-7 M-4 11V7 M4 11V7 M-11 -4H-7 M-11 4H-7 M11 -4H7 M11 4H7',c,1.8)+dot(0,0,2.6,c);
    if(i===3)mark=line('M-10 -8 -1 0 -10 8 M1 -8 10 0 1 8',c,3);
    b+=g(x,y,dot(0,0,19,paper,c,1.4)+mark,k)+tx(u,y-(m?12:16),label,m?17:23,c,620,'start')+
       tx(u,y+(m?15:19),desc,m?14:18,ink,400,'start');
    if(i<3)b+=arrow(x,y+step*.5,sub,90,.8);

  });
  if(!m){
    // Tie the two execution paths to their inputs, without implying an invocation threshold.
    const x=581;
    b+=file(x,sy+10,blue,.95,'class')+tx(x,sy+69,'字节码',18,blue,550)+
       down(x,sy+94,sy+136,gold)+code(x,sy+163,'JIT',22,gold)+down(x,sy+188,sy+228,gold);
    b+=g(x,sy+274,rect(-41,-27,82,54,7,fill,mint,1.7)+rect(-31,-19,62,38,3,paper,stroke)+
      run(7,i=>line(`M${i*10-30} -34v7 M${i*10-30} 27v7`,mint,2))+
      run(5,i=>line(`M-48 ${i*10-20}h7 M41 ${i*10-20}h7`,mint,2))+
      run(3,i=>code(0,i*11-11,['01000101','00011010','10101000'][i],10,mint,500)));
    b+=tx(x,sy+331,'本机机器码',18,mint,550);
  }
  b+=tx(w/2,sy+step*3+(m?65:82),'有些方法会一直由解释器执行。',m?14:18,sub);
  return frame(w,sy+step*3+(m?93:120),'HotSpot 的一种执行过程',b);
}
function meals(m){
  const w=m?344:720,left=m?65:133,rightX=w-left,mid=w/2,ty=m?67:91,cy=m?210:277,dy=m?66:81;
  const radius=m?43:78;
  let b='';
  const col=(x,title,name,c)=>tx(x,ty,title,m?13:17,sub)+tx(x,ty+(m?25:32),name,m?17:22,c,650);
  b+=col(left,'套餐分类','午餐',blue)+col(rightX,'菜品分类','小吃',mint);
  // A crimped edge and steam, hand drawn over the shared dish.
  b+=g(mid,ty+(m?21:26),line('M-32 8 Q-31 -2 -20 -5 Q-17 -12 -9 -10 Q-4 -16 4 -12 Q12 -13 17 -6 Q27 -6 31 8 Q10 20 -19 14Z',gold,1.7,'var(--hot)')+
     line('M-26 8 Q-22 0 -12 1 T10 1 Q21 0 26 8 M-20 -5 L-16 1 M-9 -10 -7 0 M4 -12 3 0 M17 -6 14 1 M-37 12 C-31 23 31 23 37 12',gold,1.6)+
     line('M-10 -17 C-15 -23 -5 -23 -10 -30 M4 -19 C-2 -25 9 -27 4 -34 M16 -14 C11 -18 21 -20 17 -24',sub,1.4),m?.71:1.05);
  function food(x,y,label,id,c,active=false){
    const h=m?44:55;
    b+=rect(x-radius,y-h/2,2*radius,h,8,active?'var(--hot)':fill,active?gold:stroke,active?1.8:1.1)+
      tx(x-(m?11:16),y,label,m?16:21,c,580)+code(x+(m?27:49),y,id,m?13:17,c);
  }
  [-1,1].forEach(d=>{
    const y=cy+d*dy*.61,st=left+radius,j=rightX-radius;
    b+=line(`M${st} ${y-d*8} C${mid} ${y-d*8} ${mid} ${cy} ${j} ${cy}`,gold,m?2:2.5)+
       line(`M${st} ${y+d*8} C${mid} ${y+d*8} ${mid} ${cy+d*dy} ${j} ${cy+d*dy}`,sub,1.5);
    food(left,y,d===-1?'A 餐':'B 餐',d===-1?'21':'22',ink);
    food(rightX,cy+d*dy,d===-1?'春卷':'烧卖',d===-1?'3':'9',ink);
    b+=dot(st,y-d*8,3.5,gold);
  });
  food(rightX,cy,'煎饺','7',gold,true);
  b+=dot(rightX-radius,cy,4,gold);
  const by=cy+dy+(m?58:73);
  b+=code(mid,by,'setmeal_dish',m?17:22,mint)+tx(mid,by+(m?26:34),'只看煎饺，它对应两条关联记录',m?14:18,ink);
  [21,22].forEach((id,i)=>{
    const y=by+(m?69:88),x=mid+(i===1?1:-1)*(m?78:153);
    b+=code(x-(m?35:59),y,id,m?20:27,blue)+right(x-(m?14:27),y,x+(m?15:28),gold)+code(x+(m?35:59),y,'7',m?20:27,gold);
  });
  b+=tx(mid,by+(m?111:142),'左边是套餐 ID，右边是菜品 ID（示例）',m?13:17,sub);
  return frame(w,by+(m?137:174),'两份套餐里都有煎饺',b);
}

const illustrations=[
  ['Redis.png','redis',redis], ['JDK.png','jdk',kit], ['JVM.drawio.png','platform',platform],
  ['class.drawio.png','languages',languages], ['JieShiORBianYi.drawio.png','jit',jit],
  ['MoreToMoreAndOneToMore.drawio.png','setmeal',meals]
];
async function main() {
  fs.mkdirSync(output,{recursive:true});
  let browser, page;
  if(process.argv.includes('--png')){
    browser=await require('playwright').chromium.launch({executablePath:process.env.EDGE_PATH||undefined});
    page=await browser.newPage({deviceScaleFactor:2,colorScheme:'light',viewport:{width:720,height:780}});
  }
  try{
    const manifest={};
    for(const [png,slug,draw] of illustrations){
      const item=manifest[png]={slug};
      for(const mobile of [false,true]){
        const svg=draw(mobile), name=slug+(mobile?'-small':'')+'.svg';
        const [,width,height]=svg.match(/viewBox="0 0 (\d+) (\d+)"/);
        item[mobile?'small':'wide']=[Number(width),Number(height)];
        fs.writeFileSync(path.join(output,name),svg);
        if(!page)continue;
        await page.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>'+svg);
        const collisions=await page.evaluate(()=>{
          const svg=document.querySelector('svg').getBoundingClientRect();
          const boxes=Array.from(document.querySelectorAll('text'),e=>({label:e.textContent,...e.getBoundingClientRect().toJSON()}));
          const errors=[];
          boxes.forEach((a,i)=>{
            if(a.left<0||a.right>svg.right||a.top<0||a.bottom>svg.bottom)errors.push(a.label+' clipped');
            for(const b of boxes.slice(i+1))if(a.left<b.right-1 && a.right>b.left+1 && a.top<b.bottom-2 && a.bottom>b.top+2) errors.push(a.label+' / '+b.label);
          });
          return errors;
        });
        if(collisions.length)throw Error(name+' '+collisions.join(', '));
        if(!mobile)await page.locator('svg').screenshot({path:path.join(pngRoot,png)});
      }
    }
    fs.writeFileSync(path.join(root,'themes/tide-signal/diagrams.json'),JSON.stringify(manifest,null,2)+'\n');
  }finally{if(browser)await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
