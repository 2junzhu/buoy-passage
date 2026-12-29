/* 浮标航道 | 全部美术由本项目的几何绘图函数生成。海图只绘制一次。 */
(() => {
'use strict';
const C=ChartData, pi=Math.PI, tau=pi*2;
let c;
function path(a,close=false){c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()}
function poly(a,k){path(a,true);c.fillStyle=k;c.fill()}
function line(a,k,w=1,d=[]){path(a);c.lineWidth=w;c.strokeStyle=k;c.setLineDash(d);c.stroke();c.setLineDash([])}
function circle(x,y,r,k,b,w=1){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=k;c.fill();if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}}
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(x,y,w,h)}
function text(t,x,y,k,n=16,align='center'){c.fillStyle=k;c.textAlign=align;c.textBaseline='middle';c.font='bold '+n+'px "Microsoft YaHei",sans-serif';c.fillText(t,x,y)}
function badge(t,x,y,k,w,fg='#fffceb',n=16){c.beginPath();c.roundRect(x-w/2,y-14,w,28,7);c.fillStyle=k;c.fill();text(t,x,y+1,fg,n)}
function local(x,y,a,draw){c.save();c.translate(x,y);c.rotate(a);draw();c.restore()}
function tree(x,y,h){
 poly([[x-6,y],[x+12,y+3],[x,y-7]],'#194c4866');
 rect(x-1.4,y-h*.5,3,h*.55,'#51483a');
 for(let j=2;j>=0;j--){let a=y-h+j*h*.2,w=h*(.16+.045*j);
 poly([[x,a],[x-w,a+.48*h],[x+w,a+.48*h]],'#164e48');
 poly([[x,a],[x-w,a+.48*h],[x,a+.4*h]],j===0?'#51825a':'#346f51')}
}
function house(x,y,w){
 rect(x-w/2,y-w*.46,w,w*.5,'#fff2cd');rect(x+w*.18,y-w*.46,w*.32,w*.5,'#c8a278');
 rect(x-w*.31,y-w*.29,w*.17,w*.33,'#365261');
 poly([[x-w*.62,y-w*.36],[x-w*.25,y-w*.76],[x+w*.31,y-w*.76],[x+w*.62,y-w*.36]],'#883d30');
 poly([[x-w*.62,y-w*.36],[x-w*.25,y-w*.76],[x+w*.31,y-w*.76],[x+w*.1,y-w*.36]],'#ee7142');
}
function light(x,y,scale){
 local(x,y,0,()=>{
  c.scale(scale,scale);
  poly([[-19,1],[21,2],[56,15],[2,9]],'#193f4340');
  rect(-24,-6,48,10,'#536057');
  poly([[-17,0],[17,0],[10,-74],[-10,-74]],'#fff8df');
  for(let i of [12,46]){let w=17-i*.092;poly([[-w,-i],[w,-i],[w-1.6,-i-16],[1.6-w,-i-16]],'#e85837')}
  poly([[7,0],[17,0],[10,-74],[4,-74]],'#4e2c354e');
  rect(-3,-10,6,10,'#19394a');rect(-2,-41,4,7,'#255068');
  rect(-16,-77,32,6,'#233d48');rect(-9,-95,18,18,'#203440');
  rect(-6,-92,12,12,'#ffdd71');rect(-4,-92,4,12,'#fffce3');
  poly([[-14,-95],[14,-95],[0,-106]],'#da4a30');
  rect(-1,-114,2,10,'#253f47');poly([[0,-114],[17,-110],[0,-106]],'#ec6747')
 })
}
function chart(ctx){
 c=ctx;c.lineJoin=c.lineCap='round';
 let seed=12437;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 let sea=c.createLinearGradient(80,0,1040,600);
 sea.addColorStop(0,'#3eaaa9');sea.addColorStop(.48,'#178f9b');sea.addColorStop(1,'#176b80');
 rect(0,0,C.width,C.height,sea);
 for(let j=0;j<60;j++){
  let pts=[];for(let x=-5;x<=1120;x+=16)pts.push([x,j*13-50+12*Math.sin(x/96+j*.13)+5*Math.cos(x/47-j*.12)])
  line(pts,j%3?'#0445540c':'#b4f0d11a',1.4)
 }
 for(let j=0;j<950;j++){
  let x=rnd()*1100,y=rnd()*620,w=2+13*rnd();
  line([[x,y],[x+w,y-1]],rnd()<.7?'#96eeee40':'#07405426',.6+rnd()*1.8)
 }
 for(let x=10;x<1100;x+=60)line([[x,0],[x,620]],'#eaffee1a');
 for(let y=10;y<620;y+=60)line([[0,y],[1100,y]],'#eaffee1a');
 function island(x,y,rx,ry,count=10){
  let contour=Array.from({length:49},(_,j)=>{let a=tau*j/49,r=.9+.08*rnd()+.056*Math.cos(5*a)+.07*Math.sin(3*a);return [rx*r*Math.cos(a),ry*r*Math.sin(a)]});
  function ring(k,scale,dy=0){poly(contour.map(([a,b])=>[x+a*scale,y+b*scale+dy]),k)}
  ring('#71e5cc40',1.38);ring('#71e5cc55',1.26);ring('#b5f9d98c',1.15);
  ring('#f5fbd9',1.045,4);ring('#364f49',1,5);ring('#c48353',1,2);ring('#edbd78',1,-3);ring('#ffdf9a',.96,-6);
  ring('#7c9c54',.84,-10);ring('#abc66d',.78,-13);
  for(let a=0;a<count*2;a++){
   let u=(rnd()-.5)*rx*1.4,v=(rnd()-.5)*ry*1.15;
   circle(x+u,y+v-10,rnd()*5+1,'#53693336')
  }
  for(let i=0;i<count;i++){
   let a=rnd()*tau,k=.34+.32*rnd();tree(x+rx*k*Math.cos(a),y+ry*k*Math.sin(a)-9,15+rnd()*26)
  }
 }
 island(86,-40,150,84,19);island(360,-46,122,75,11);island(680,-17,122,79,17);
 island(62,656,183,72,18);island(559,664,196,90,14);
 island(1078,-20,160,107,20);island(1096,638,198,103,24);
 island(741,319,114,82,23);island(595,341,28,23,3);island(887,260,31,19,3);
 house(778,337,28);house(738,353,24);house(689,337,19);light(725,312,.92);
 for(let [x,y] of [[592,300],[906,282],[620,364],[850,329],[818,398],[558,316],[881,297],[602,57],[263,38],[252,597]]){
  circle(x,y,8,'#e7ffdf85');poly([[x-7,y],[x-2,y-7],[x+5,y-3],[x+7,y+4],[x-3,y+5]],'#485f59');poly([[x-7,y],[x-2,y-7],[x+5,y-3],[x-1,y]],'#adb59b')
 }
 for(let side of [-1,1]){
  let y=310+162*side;
  for(let j of [-1,1]){
   let h=y+j*41;
   rect(997,h-7,108,17,'#3c5555');rect(997,h-10,108,14,'#deb270');
   for(let x=999;x<1100;x+=9)rect(x,h-10,2,14,'#b68752');
   for(let x=1002;x<1100;x+=38)circle(x,h-5,4,'#4f5046')
  }
  light(1012,y-49,.43);
  line([[1040,y-29],[1040,y+26]],'#ffffda',4,[5,6]);
  badge(side<0?'▲ 北港':'◆ 南港',931,y+47,side<0?'#173d87':'#a3431c',94,'#fffce8',18)
 }
 let routes=[[[30,310],[360,310]],[[360,310],[515,148],[1040,148]],[[360,310],[515,472],[1040,472]]];
 routes.forEach((p,i)=>{
  line(p,'#0f5e763d',48);line(p,['#e1f4d8','#a4dcff','#ffcb83'][i],3,[10,12]);
  for(let x of (i?[565,680,795]:[98,195])){
   let y=p[1][1];line([[x-7,y-6],[x,y],[x-7,y+6]],'#f0ffdaac',3)
  }
 });
 line([[478,68],[478,552]],'#eaffde60',1.4,[4,7]);
 text('引 航 区   ◀',469,88,'#e6fff4',14,'right');
 badge('望 潮 岛',734,399,'#105160b5',96,'#ebfff3',15);
 // 罗盘
 local(90,520,0,()=>{circle(0,0,27,'#113d5230','#e4f8da9f');for(let j=0;j<8;j++)local(0,0,j*pi/4,()=>line([[0,21],[0,28]],'#edffe9',1.5));poly([[0,-23],[-6,5],[0,0],[6,5]],'#fff4d2');poly([[0,22],[-6,5],[0,0],[6,5]],'#164f62'); text('N',0,-39,'#edffe9',14)});
}
function vessel(ctx,type){
 c=ctx;c.lineJoin='round';let pilot=type==='pilot',col=pilot?'#f8b943':type==='north'?'#3165c4':'#e07136';
 local(40,24,0,()=>{
  c.scale(pilot ? .76 : 1,pilot ? .83 : 1);
  const hull=[[-28,-12],[13,-12],[24,-8],[33,0],[24,8],[13,12],[-28,12],[-32,8],[-32,-8]];
  poly(hull,'#153e4a');c.scale(.93,.84);poly(hull,'#fff3cd');
  rect(-25,-9,36,18,'#826c52');rect(-22,-8,18,16,'#f3d392');
  if(!pilot)for(let j=0;j<3;j++){
    rect(j*9-9,-9,8,18,col);rect(j*9-9,5,8,4,'#132e503a');rect(j*9-9,-9,8,2,'#ffffff60')
  }
  if(pilot){rect(-12,-9,29,18,col);circle(-20,0,6,'#193948');circle(-20,0,3,'#efc474')}
  let x=pilot?-9:-25;
  rect(x,-10,15,20,'#143749');rect(x+1,-9,12,17,'#fbf7e4');rect(x+9,-8,4,16,'#2c5260');
  rect(x+2,-5,6,10,pilot?'#e85430':'#a7c6c5');circle(21,0,3,'#274a50')
 })
}
function overlay(ctx,s,t){
 c=ctx;c.lineJoin=c.lineCap='round';
 const ink='#113b4b',cream='#fff9dd',north='#174395',south='#b74817';
 const active=s.mode==='running'||s.mode==='paused';
 for(let j=0;j<46;j++){let x=(23+183*j+6*t)%1100,y=(j*77.35)%620;if(x>560&&x<870&&y>218&&y<410)continue;c.globalAlpha=.23*(1+Math.sin(3*t+j*17));line([[x,y],[x+5,y-2],[x+12,y]],'#d6fff7',1.7)}c.globalAlpha=1;
 for(let j=0;j<3;j++){
  let x=605+j*24+13*Math.sin(.4*t),y=228-15*Math.sin(j*2+.3*t);
  line([[x-8,y-3],[x-3,y-2],[x,y+2],[x+4,y-2],[x+8,y-3]],'#153f4a',2.3)
 }
 let chosen=s.boats[s.selected];
 let near=Math.hypot(chosen.x-360,chosen.y-310)<=C.deployRadius;
 c.setLineDash([7,6]);circle(360,310,92,near?'#ddff7c22':'#efffba17',near?'#e6ff86':'#fff7c7bd',2);c.setLineDash([]);
 circle(360,310,29+Math.sin(3*t)*3,'#fef9bc22','#fbffcab0',1.5);
 const atFork=s.ships.filter(ship=>['waiting','stranded'].includes(ship.status));
 if(!s.buoy){
  if(!atFork.length){circle(360,310,17,ink,cream,2);text('+',360,310,cream,26)}
 }else{
  let blue=s.buoy==='north';
  circle(360,310,20,blue?north:south,cream,3);text(blue?'▲':'◆',360,309,cream,19)
 }
 if(!active||s.frame<200)badge('布标区',360,191,ink,92,cream,18);
 for(let i=0;i<2;i++){
  let y=i?472:148,blocked=s.closed===(i?'south':'north');
  if(blocked){
   line([[518,y-21],[518,y+21]],'#7d2826',8);line([[518,y-21],[518,y+21]],'#fff3ce',6,[6,5])
  }
  badge((i?'◆ 南':'▲ 北')+(blocked?' · 封航':' · 通航'),562,y+47,blocked?'#89302d':ink,116,cream,17)
 }
 for(let [i,b] of s.boats.entries()){
  let d=Math.hypot(b.tx-b.x,b.ty-b.y);
  if(d>2){line([[b.x,b.y],[b.tx,b.ty]],cream,1.8,[4,5]);circle(b.tx,b.ty,5,'#16405099',cream,2)}
  if(i===s.selected)circle(b.x,b.y,32,'#ffea7926','#ffea82',3);
  const bx=b.x-18,by=b.y+(i?32:-32);
  circle(bx,by,15,i===s.selected?'#ffe381':ink,cream,1.5);
  text(i?'B':'A',bx,by+1,i===s.selected?ink:cream,19);
 }
 for(let ship of s.ships){
  if(['queued','safe'].includes(ship.status))continue;
  let stuck=ship.status==='stranded',wait=ship.status==='waiting',n=ship.target==='north';
  let tag=stuck?'救援 '+ship.id:wait?'等标 '+Math.max(0,Math.ceil((ship.waitUntil-s.frame)/30))+'s':(n?'▲ ':'◆ ')+'0'+ship.id;
  let tagY=ship.y-38,tagX=Math.max(47,ship.x);
  if(stuck||wait){
   // 给白圈内的两艘引航艇留出位置，两艘商船同时候标也能看清船号。
   tagX=520;
   tagY=stuck?ship.y+23:ship.y-23+atFork.filter(p=>p.status==='waiting'&&p.id<ship.id).length*43;
   if(wait)tag=ship.id+' 号 · '+Math.max(0,Math.ceil((ship.waitUntil-s.frame)/C.fps))+'s';
   line([[ship.x+35,ship.y],[tagX-47,tagY]],'#f9ffd9a8',2,[4,5])
  }
  badge(tag,tagX,tagY,stuck?'#ad3027':wait?ink:n?north:south,wait||stuck?96:66,cream,17);
  if(stuck)circle(ship.x,ship.y,35,'#eb5a3930','#ff9971',3)
 }
}
globalThis.ChartArt={chart,vessel,overlay};
})();
