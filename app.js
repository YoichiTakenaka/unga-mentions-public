'use strict';
const $=id=>document.getElementById(id);
const years=d3.range(1946,2027), first=years[0], last=years.at(-1);
const nameOf=k=>COUNTRIES[k][english?1:0], point=k=>COUNTRIES[k][2];
const fmt=n=>n.toLocaleString(lang());
const flag=k=>FLAGS[k]?'<img class="flag" alt="" src="'+FLAGS[k]+'">':'<span class="flag old">'+k+'</span>';
const sum=counts=>d3.sum(Object.values(counts));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const modes=['out','in','diff'];
let mode=modes.includes(params.get('mode'))?params.get('mode'):'diff';
const requestedYear=Number(params.get('year'));
let year=years.includes(requestedYear)?requestedYear:2000;
let aggregate=!years.includes(requestedYear),timer=null,speed=1;
let counts={},edges=[],focus=null;
// src always identifies the selected country. Only the speaker -> target
// matrix is stored on disk. Its reverse index includes years before a
// country's first speech, and only uses years covered by the collection.

const coverage={},received={};
for(const [speaker,history] of Object.entries(COUNTS)){
 for(const [y,row] of Object.entries(history)){
  coverage[y]=(coverage[y]||0)+1;
  for(const [target,n] of Object.entries(row)){
   received[target]??={};
   received[target][y]??={};
   received[target][y][speaker]=n;
  }
 }
}
// Preserve each direction through aggregation. Net direction and color are
// computed after summing the period, never by summing annual absolute gaps.
function combine(...rows){
 const totals={};
 for(const row of rows)if(row){
  for(const [k,n] of Object.entries(row))totals[k]=(totals[k]||0)+n;
 }
 return totals;
}
function yearData(y=year){
 if(mode==='out')return COUNTS[src]?.[y];
 if(!coverage[y])return undefined;
 const inbound=received[src]?.[y]||{};
 return mode==='diff'?combine(COUNTS[src]?.[y],inbound):inbound;
}
function series(){
 if(mode==='diff')return years.filter(y=>COUNTS[src]?.[y]||received[src]?.[y]);
 return Object.keys((mode==='in'?received:COUNTS)[src]||{}).map(Number);
}
function periodCounts(matrix){
 const rows=matrix[src]||{};
 return aggregate?combine(...Object.values(rows)):rows[year]||{};
}
let sent={},got={},largestGap=1;
function measure(){
 sent=periodCounts(COUNTS);got=periodCounts(received);
 counts=mode==='diff'?combine(sent,got):mode==='in'?got:sent;
 largestGap=mode==='diff'?Math.max(1,...Object.keys(counts).map(k=>Math.abs(delta(k)))):1;
}
function delta(k){return (sent[k]||0)-(got[k]||0)}
function signed(n){return (n>0?'+':n<0?'−':'')+fmt(Math.abs(n))}
const warm=d3.interpolateRgb('#ff9457','#b92812');
const cool=d3.interpolateRgb('#42a5e2','#123f9c');
function strokeFor(k){
 if(mode!=='diff')return mode==='out'?'#d7461a':'#1667b5';
 const gap=delta(k);
 if(!gap)return '#697785';
 const intensity=Math.log1p(Math.abs(gap))/Math.log1p(largestGap);
 return (gap>0?warm:cool)(intensity);
}
function direction(k){
 if(mode!=='diff')return mode;
 const gap=delta(k);
 return gap>0?'out':gap<0?'in':'tie';
}
function detail(k,y){
 const out=y?COUNTS[src]?.[y]||{}:sent;
 const into=y?received[src]?.[y]||{}:got;
 const a=k?(out[k]||0):sum(out),b=k?(into[k]||0):sum(into);
 return tr('言及 ','Out ')+fmt(a)+'  ·  '+tr('被言及 ','In ')+fmt(b)+'  ·  '+tr('差 ','Net ')+signed(a-b);
}
function pairsFor(k){
 if(mode==='diff')return [[src,k],[k,src]];
 return mode==='in'?[[k,src]]:[[src,k]];
}
const note=(s,y)=>!COUNTS[s]?.[y]?'missing':y<2026?'UNGDC':TRANSCRIPTS.includes(s)?'UN_auto_transcript':'UN_statement';
const countryIds=Object.keys(COUNTRIES).sort((a,b)=>nameOf(a).localeCompare(nameOf(b),lang()));
const byId=new Map(Object.entries(COUNTRIES).filter(([,r])=>r[3]).map(([k,r])=>[r[3],k]));
const geo=topojson.feature(WORLD,WORLD.objects.countries).features;
const globe={type:'Sphere'};
const svg=d3.select('#atlas'),root=svg.append('g'),land=root.append('g');
const routes=root.append('g'),dots=root.append('g'),labels=root.append('g');
// The selected speech and the center of the viewport are independent.
const atlas=$('atlas'),draft=$('draft'),menu=$('centerChoice');
const coarse=topojson.feature(COARSE,COARSE.objects.countries).features;
const grid=d3.geoGraticule().step([20,15])();
const oceans={atlantic:[-20,0],pacific:[160,0]};
const hasCapital=code=>Object.hasOwn(CAPITALS,code);
const capitalName=code=>CAPITALS[code][english?1:0];
function estimateZone(){
 try{return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone]}catch{return null}
}
// Accept both modern ISO codes and the corpus codes for historical states.
const countryCodes=new Map();
for(const k of countryIds){
 countryCodes.set(k,k);
 const code=COUNTRIES[k][4];
 if(code)countryCodes.set(code,k);
}
const requestedCountry=countryCodes.get((params.get('country')||'').trim().toUpperCase());
let autoCode=estimateZone();
let src=requestedCountry||countryCodes.get(autoCode)||'TUV';
let ipChecked=false,pendingLocation=null;
function initialCenter(){
 const v=(params.get('center')||'').trim();
 if(hasCapital(v.toUpperCase()))return v.toUpperCase();
 if(['atlantic','pacific','selected','auto'].includes(v.toLowerCase()))return v.toLowerCase();
 if(requestedCountry)return COUNTRIES[requestedCountry][4]||'selected';
 return 'auto';
}
let centerMode=initialCenter(),isGlobe=params.get('view')==='globe';
let width=0,height=0,scale=1,magnification=1,proj,path;
const resolveMode=mode=>mode==='auto'?(autoCode||'atlantic'):mode;
function coordinates(mode){
 const key=resolveMode(mode);
 if(key==='selected')return [...point(src)];
 if(hasCapital(key))return CAPITALS[key].slice(2);
 return [...oceans[key]];
}
let center=coordinates(centerMode);
function centerText(mode){
 if(hasCapital(mode))return capitalName(mode);
 if(mode==='selected')return nameOf(src);
 if(mode==='custom')return tr('自由回転','Rotated');
 if(mode==='pacific')return tr('太平洋','Pacific');
 if(mode==='atlantic')return tr('大西洋','Atlantic');
 return centerText(resolveMode('auto'));
}
function refreshCenter(){
 const title=tr('地図の中心','Map center');
 const automatic=tr('自動','Auto')+' · '+centerText('auto');
 menu.setAttribute('aria-label',title);
 menu.replaceChildren(new Option(automatic,'auto'));
 for(const mode of ['atlantic','pacific','selected']){
  menu.add(new Option((mode==='selected'?tr('選択国','Selection')+' · ':'')+centerText(mode),mode));
 }
 const group=document.createElement('optgroup');
 group.label=tr('各国の首都・行政中心地','Capitals and administrative centers');
 for(const k of countryIds){
  const code=COUNTRIES[k][4];
  if(hasCapital(code))group.append(new Option(nameOf(k)+' · '+capitalName(code),code));
 }
 menu.append(group);
 const custom=new Option(centerText('custom'),'custom');
 custom.disabled=true;custom.hidden=true;menu.add(custom);
 showCenter();
}
function showCenter(){
 menu.value=centerMode;
 $('locName').textContent=centerText(centerMode);
 menu.title=tr('地図の中心を変更','Change map center')+' · '+(centerMode==='auto'?tr('自動','Auto')+' · ':'')+centerText(centerMode);
}
function setCenter(mode){
 centerMode=mode;
 center=coordinates(mode);
 magnification=1;
 showCenter();newMap();
 if(mode==='auto')locate();
}
// A late lookup must not replace what the visitor is already exploring.
let interacted=false;
function recordInteraction(){interacted=true}
for(const event of ['pointerdown','keydown','wheel','click','change']){
 document.addEventListener(event,recordInteraction,{once:true,capture:true,passive:true});
}
async function locate(initial=false){
 // Local copies and private previews work offline. Never send a country,
 // query string or selected speech to the country lookup service.
 if(ipChecked||!location.hostname.endsWith('.github.io')||centerMode!=='auto')return;
 if(initial&&requestedCountry)return;
 ipChecked=true;
 try{
  const r=await fetch('https://api.country.is/',{
   credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(2500)
  });
  if(!r.ok)return;
  const {country}=await r.json();
  if(!hasCapital(country)||!countryCodes.has(country)||country===autoCode)return;
  pendingLocation={country,initial};
  applyLocation();
 }catch{/* Use the local time zone or the Atlantic. */}
}
function applyLocation(){
 if(!pendingLocation||pointers.size)return;
 const {country,initial}=pendingLocation;
 pendingLocation=null;
 const preserve=initial&&interacted;
 if(centerMode==='auto'&&preserve)centerMode=autoCode||'atlantic';
 if(centerMode==='auto'&&magnification!==1)centerMode='custom';
 autoCode=country;
 if(initial&&!preserve){
  src=countryCodes.get(country);
  renderChart();render(false);
 }
 refreshCenter();
 if(centerMode==='auto'){center=coordinates('auto');newMap()}
}
menu.onchange=()=>setCenter(menu.value);
$('bringBack').onclick=()=>setCenter('selected');
$('resetZoom').onclick=()=>setCenter(initialCenter());
function updateMapLabel(){
 atlas.setAttribute('aria-label',(isGlobe?tr('地球儀','Globe'):tr('平面図','Map'))+' · '+$('rankTitle').textContent+tr('。矢印キーで回転',' · Arrow keys rotate'));
}
function setProjection(round,resize=true){
 isGlobe=round;
 updateMapLabel();
 document.querySelector('.stage').classList.toggle('round',round);
 $('flat').setAttribute('aria-pressed',String(!round));
 $('ball').setAttribute('aria-pressed',String(round));
 if(resize)newMap();
}
$('flat').onclick=()=>setProjection(false);
$('ball').onclick=()=>setProjection(true);
const loc=k=>proj(point(k));
const front=k=>!isGlobe||d3.geoDistance(point(k),center)<=Math.PI/2;
const onScreen=([x,y])=>x>=0&&x<=width&&y>=0&&y<=height;
function endpoints(k){
 const a=front(src),b=front(k);
 if(!a&&!b)return null;
 if(a&&b)return [loc(src),loc(k)];
 // Clip the far endpoint to the horizon along the great circle. Never
 // reflect a hidden country's dot or label onto the visible hemisphere.
 const at=d3.geoInterpolate(point(a?src:k),point(a?k:src));
 let lo=0,hi=1;
 for(let i=0;i<15;i++){
  const mid=(lo+hi)/2;
  if(d3.geoDistance(at(mid),center)<Math.PI/2)lo=mid;else hi=mid;
 }
 const horizon=proj(at(lo));
 return a?[loc(src),horizon]:[horizon,loc(k)];
}
for(const g of [...geo,...coarse])g.key=byId.get(g.id)||(g.properties.name==='Kosovo'?'XKX':null);
const water=land.append('path').attr('fill','#e0eef7').attr('stroke','#c7dae8');
const graticule=land.append('path').attr('fill','none').attr('stroke','#c2d9e9').attr('stroke-width',.62);
const shapes=land.selectAll('.shape').data(geo).join('path')
 .attr('class',g=>g.key?'shape country':'shape').attr('data-uid',g=>g.key||null)
 .attr('stroke','#f2f7fa').attr('stroke-width',.65).attr('stroke-linejoin','round');
function project(){
 const span=Math.min(width/(isGlobe?1:2),height)-6;
 const unit=Math.max(1,span)/(isGlobe?2:2*Math.SQRT2);
 proj=(isGlobe?d3.geoOrthographic().clipAngle(90):d3.geoMollweide())
   .rotate([-center[0],-center[1],0]).precision(.32).translate([width/2,height/2]).scale(unit*magnification);
 path=d3.geoPath(proj);
 $('minusZoom').disabled=magnification<=1;
 $('plusZoom').disabled=magnification>=11;
}
let frame=0,settle;
function newMap(){
 clearTimeout(settle);cancelAnimationFrame(frame);frame=0;
 const r=$('map').getBoundingClientRect();
 if(r.width<1||r.height<1)return;
 width=r.width;height=r.height;scale=clamp(width/920,.68,1.22);
 hideTooltip();project();
 svg.attr('viewBox',[0,0,width,height].join(' '));
 water.attr('d',path(globe));graticule.attr('d',path(grid));
 shapes.attr('d',path);
 root.attr('visibility',null);draft.hidden=true;
 colorLand();paint(false);
}
// A lightweight coastline and canvas keep pointer movement responsive.
// Restore the detailed, interactive SVG at the end of each gesture.
function sketch(){
 frame=0;project();
 const ratio=Math.min(2,devicePixelRatio||1);
 draft.width=Math.round(width*ratio);draft.height=Math.round(height*ratio);
 const ctx=draft.getContext('2d'),trace=d3.geoPath(proj,ctx);
 ctx.scale(ratio,ratio);
 function draw(shape,fill,stroke){
  ctx.beginPath();trace(shape);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  ctx.strokeStyle=stroke;ctx.lineWidth=.6;ctx.stroke();
 }
 draw(globe,'#e0eef7','#c7dae8');draw(grid,null,'#c2d9e9');
 for(const g of coarse)draw(g,landColor(g),'#f2f7fa');
 ctx.globalAlpha=.75;
 edges.forEach(([k,n],i)=>{
  const pair=endpoints(k);
  if(!pair)return;
  const [s,t]=pair,top=edges[0][1];
  const line=routeFor(k,s,t,n,top,i);
  ctx.strokeStyle=ctx.fillStyle=strokeFor(k);
  ctx.lineWidth=line.thick;
  ctx.stroke(new Path2D(line.d));if(line.tri)ctx.fill(new Path2D(line.tri));
 });
 // Keep island markers visible on the coarse map while dragging.
 ctx.globalAlpha=1;
 ctx.strokeStyle='#fff';ctx.lineWidth=scale*1.45;
 for(const [k,fill] of shades){
  if(!front(k))continue;
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(...loc(k),markerRadius(),0,Math.PI*2);
  ctx.fill();ctx.stroke();
 }
 if(front(src)){
  ctx.fillStyle='#f1522d';ctx.beginPath();ctx.arc(...loc(src),7*scale,0,Math.PI*2);
  ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();
 }
 draft.hidden=false;root.attr('visibility','hidden');
 $('bringBack').hidden=true;
}
function previewRotation(){
 if(!frame)frame=requestAnimationFrame(sketch);
}
function rotateBy(lon,lat){
 center=[((center[0]+lon+180)%360+360)%360-180,clamp(center[1]+lat,-89.999,89.999)];
 if(centerMode!=='custom'){centerMode='custom';showCenter()}
}
function zoomBy(factor,slow=false){
 hideTooltip();
 magnification=clamp(magnification*factor,1,11);
 if(!slow)return newMap();
 previewRotation();clearTimeout(settle);settle=setTimeout(newMap,130);
}
$('plusZoom').onclick=()=>zoomBy(1.65);
$('minusZoom').onclick=()=>zoomBy(1/1.65);
atlas.addEventListener('wheel',e=>{
 e.preventDefault();
 zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-300,300)*.002),true);
},{passive:false});
const pointers=new Map();
let dragging=false,blockClick=false;
function gesture(){
 const [u,v]=[...pointers.values()];
 if(!v)return [u[0],u[1],0];
 return [(u[0]+v[0])/2,(u[1]+v[1])/2,Math.hypot(u[0]-v[0],u[1]-v[1])];
}
atlas.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 if(!pointers.size){blockClick=false;hideTooltip()}
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
});
window.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return;
 const [x,y,r]=gesture();
 if(!dragging&&!r&&Math.hypot(e.clientX-x,e.clientY-y)<4)return;
 if(!dragging){
  dragging=true;blockClick=true;clearTimeout(settle);
  atlas.classList.add('dragging');
  for(const id of pointers.keys()){
   try{atlas.setPointerCapture(id)}catch{}
  }
 }
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 const [u,v,t]=gesture();
 const deg=(isGlobe?180/Math.PI:180/(2*Math.SQRT2))/proj.scale();
 rotateBy((x-u)*deg,(v-y)*deg);
 if(r&&t)magnification=clamp(magnification*t/r,1,11);
 previewRotation();
});
function release(e){
 if(e&&!pointers.delete(e.pointerId))return;
 if(!e)pointers.clear();
 applyLocation();
 if(pointers.size||!dragging)return;
 dragging=false;atlas.classList.remove('dragging');newMap();
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
window.addEventListener('blur',()=>release());
atlas.addEventListener('keydown',e=>{
 const keys={ArrowRight:[12,0],ArrowLeft:[-12,0],ArrowUp:[0,12],ArrowDown:[0,-12]};
 if(!Object.hasOwn(keys,e.key))return;
 e.preventDefault();e.stopPropagation();
 rotateBy(...keys[e.key].map(d=>d/magnification));newMap();
});
// Country shading measures volume. In Difference the arrow's color
// measures imbalance, so a dark country can have a pale or neutral line.
const ramps={
 out:d3.interpolateLab('#ffdbb5','#ac360b'),
 in:d3.interpolateLab('#b6dffc','#10579d'),
 tie:d3.interpolateLab('#adb0b4','#4d5056')
};
const shades=new Map();
function updateShades(){
 shades.clear();
 const maximum=Math.log1p(edges[0]?.[1]||1);
 for(const [k,n] of edges){
  shades.set(k,ramps[direction(k)](Math.log1p(n)/maximum));
 }
}
function landColor(g){
 if(g.key===src)return '#193751';
 return shades.get(g.key)||(g.id==='010'?'#cbd9e2':'#c4d1dc');
}
function colorLand(){
 land.selectAll('.shape').attr('fill',landColor).classed('source',g=>g.key===src);
}
const small=Object.keys(COUNTRIES).filter(k=>{
 const f=geo.find(g=>g.id&&g.id===COUNTRIES[k][3]);
 return COUNTRIES[k].length>3&&(!f||d3.geoArea(f)<.00045);
});
function routeFor(k,s,t,n,top,index){
 const dir=direction(k);
 if(dir==='in')[s,t]=[t,s];
 const dx=t[0]-s[0],dy=t[1]-s[1],dist=Math.max(Math.hypot(dx,dy),.1);
 const size=Math.min(7.2*scale,Math.max(3.8*scale,top*1.75*scale));
 const thick=n*size/top;
 // Use the same bend above a chord in either direction. Control points stay in the map.
 const bend=clamp(dist*.24,Math.min(dist*.42,14),145*scale)*(dx<0?-1:1);
 let c=[(s[0]+t[0])/2+dy/dist*bend,(s[1]+t[1])/2-dx/dist*bend];
 const mid=[width/2,height/2],rx=(isGlobe?1:2*Math.SQRT2)*proj.scale();
 const overshoot=Math.hypot((c[0]-mid[0])/rx,(isGlobe?1:2)*(c[1]-mid[1])/rx);
 if(overshoot>1)c=c.map((v,i)=>mid[i]+(v-mid[i])/overshoot);
 const len=Math.max(.01,Math.hypot(t[0]-c[0],t[1]-c[1]));
 const u=[(t[0]-c[0])/len,(t[1]-c[1])/len];
 // Stagger arrowheads on busy inbound maps to keep directions legible.
 const tipGap=dir==='in'?Math.min(dist*.33,(11+(edges.length>12?index%5*2:0))*scale):Math.min(dist*.12,5*scale);
 const arrowL=Math.min(dist*.30,(8*scale+thick*.98))*(edges.length>38?.76:1);
 const h=Math.min(arrowL*.49,scale*3.7+thick*.57);
 const at=(l,w=0)=>[t[0]-u[0]*(tipGap+l)-u[1]*w,t[1]-u[1]*(tipGap+l)+u[0]*w];
 const basePoint=dir==='tie'?t:at(arrowL*.78);
 const d='M'+s+' Q'+c+' '+basePoint;
 // Move the arrowhead along the same quadratic curve as the growing line.
 const angle=Math.atan2(u[1],u[0]);
 function progress(f,line,end){
  if(f>=1){line.attr('d',d);end.attr('transform',null);return}
  const a=[s[0]+(c[0]-s[0])*f,s[1]+(c[1]-s[1])*f];
  const vx=c[0]+(basePoint[0]-c[0])*f-a[0],vy=c[1]+(basePoint[1]-c[1])*f-a[1];
  const q=[a[0]+vx*f,a[1]+vy*f];
  line.attr('d','M'+s+' Q'+a+' '+q);
  const rotation=(Math.atan2(vy,vx)-angle)*180/Math.PI;
  end.attr('transform','translate('+q+') rotate('+rotation+') scale('+Math.min(1,f*6)+') translate('+(-basePoint[0])+','+(-basePoint[1])+')');
 }
 const tri=dir==='tie'?null:'M'+at(0)+' L'+at(arrowL,h)+' '+at(arrowL*.82)+' '+at(arrowL,-h)+' Z';
 return {d,tri,thick,dist,progress,dir};
}
const markerRadius=()=>scale*(edges.length>36?2.85:3.6);
function paint(animate){
 if(!width||dragging)return;
 routes.selectAll('*').interrupt().remove();dots.selectAll('*').remove();labels.selectAll('*').remove();
 const s=loc(src),top=edges[0]?.[1]||1;
 // Only small modern countries need an additional point for selecting them.
 for(const k of small){
  if(k===src||counts[k]||!front(k))continue;
  const [x,y]=loc(k);
  dots.append('circle').attr('cx',x).attr('cy',y).attr('r',Math.max(1.7,2.35*scale)).attr('fill','#87a5ba')
    .attr('stroke','#f8fcff').attr('stroke-width',.7).attr('class','small-circle').attr('data-uid',k);
 }
 const fly=animate&&!motion.matches;
 edges.slice().reverse().forEach(([k,n],index)=>{
  const pair=endpoints(k);
  if(!pair)return;
  const [s,t]=pair;
  const {d,tri,thick,dist,progress,dir}=routeFor(k,s,t,n,top,index);
  const color=strokeFor(k);
  const group=routes.append('g').attr('class','connection').attr('data-uid',k).attr('data-count',n)
   .attr('data-direction',dir).attr('data-delta',mode==='diff'?delta(k):null)
   .attr('data-from',dir==='tie'?null:dir==='in'?k:src).attr('data-to',dir==='tie'?null:dir==='in'?src:k);
  group.style('--route-color',color);
  group.append('path').attr('class','route-hit').attr('d',d).attr('stroke-width',Math.max(thick+5,10));
  const line=group.append('path').attr('class','route').attr('d',d).attr('stroke-width',thick)
   .style('stroke',color).attr('opacity',mode==='diff' ? .95 : edges.length>35 ? .69 : .91);
  const end=tri&&group.append('path').attr('class','arr').attr('d',tri).style('fill',color);
  if(fly&&end){
   const duration=Math.min(timer?520/speed:650,355+dist*.65);
   progress(0,line,end);
   group.transition().ease(d3.easeCubicInOut).duration(duration)
    .tween('arrow',()=>f=>progress(f,line,end));
  }
  if(!front(k))return;
  dots.append('circle').attr('cx',t[0]).attr('cy',t[1]).attr('r',markerRadius()).attr('fill',shades.get(k))
    .attr('stroke','white').attr('stroke-width',scale*1.45).attr('data-uid',k).attr('class','small-circle target');
 });
 const pin=labels.append('g').attr('class','origin').attr('data-uid',src).attr('transform','translate('+s+')');
 pin.append('circle').attr('r',14*scale).attr('fill','#f85a34').attr('opacity',.2);
 pin.append('circle').attr('r',7.3*scale).attr('fill','#f1522d').attr('stroke','#fff').attr('stroke-width',2.6*scale);
 const label=pin.append('text').attr('text-anchor','middle').attr('fill','white').attr('font-weight',650)
  .attr('font-size',width<590?11:13).text(nameOf(src));
 const lw=label.node().getComputedTextLength()+21,lh=width<590?22:27;
 // The label is a persistent click target. Keep it in the same place in all modes.
 const beside=(s[0]<lw/2+8||s[0]>width-lw/2-8)&&s[1]>lh/2+8&&s[1]<height-lh/2;
 const right=s[0]+lw+16<width;
 const shift=beside?(right?1:-1)*(lw/2+16):clamp(s[0],lw/2+1,width-lw/2-1)-s[0];
 const by=beside?-lh/2:(s[1]+lh+19<height?14:-14-lh);
 pin.insert('rect','text').attr('x',shift-lw/2).attr('y',by).attr('width',lw).attr('height',lh).attr('rx',lh*.5).attr('fill','#193751');
 label.attr('x',shift).attr('y',by+lh/2+4.3);
 const visible=front(src)&&onScreen(s);
 if(!visible)pin.attr('display','none');
 $('bringBack').hidden=visible;
 $('bringBack').textContent=tr(nameOf(src)+'を中央に表示','Center on '+nameOf(src));
 const occupied=[[s[0]-14,s[1]-14,s[0]+14,s[1]+14],
  [s[0]+shift-lw/2,s[1]+by,s[0]+shift+lw/2,s[1]+by+lh]];
 const limit=width<600?2:5;
 if(!visible)occupied.length=0;
 for(const [k,n] of edges.filter(([k])=>front(k)&&onScreen(loc(k))).slice(0,limit)){
  const [x,y]=loc(k);
  const title=labels.append('text') .attr('class','maptext').attr('data-uid',k).attr('text-anchor','middle')
   .style('font-size',width<600?'10px':'12px').text(nameOf(k)+' '+fmt(n));
  const w=title.node().getComputedTextLength()+6;
  const options=[[x,y-15],[x-(w/2+5),y],[x+(w/2+5),y],[x,y+16],[x-10-w/2,y-16],[x+10+w/2,y+16]];
  if(direction(k)==='in'){
   // Keep labels outside the fan of approach paths.
   const dx=x-s[0],dy=y-s[1];
   options.sort((a,b)=>((b[0]-a[0])*dx/(w/2+5)+(b[1]-a[1])*dy/15));
   options.push([x-9-w/2,y+17],[x+9+w/2,y-17]);
  }
  const pos=options.find(([a,b])=>a-w/2>1&&a+w/2<width&&b>9&&b<height-8&&
    !occupied.some(([l,t,r,v])=>a+w/2>l&&a-w/2<r&&b+9>t&&b-9<v)&&
    !edges.some(([d])=>{if(!front(d))return false;const p=loc(d);return Math.abs(a-p[0])<w/2+4&&Math.abs(b-p[1])<12}));
  if(!pos){title.remove();continue}
  title.attr('x',pos[0]).attr('y',pos[1]+4);
  occupied.push([pos[0]-w/2,pos[1]-9,pos[0]+w/2,pos[1]+9]);
 }
 if(focus)emphasize(focus,true);
}
function emphasize(k,force=false){
 if(focus===k&&!force)return;
 focus=k;
 const filter=k&&counts[k];
 routes.selectAll('.connection').attr('opacity',function(){return !filter||this.dataset.uid===k?1:.12});
 routes.selectAll('.connection').classed('highlighted',function(){return this.dataset.uid===k});
 if(filter)d3.select(routes.node().querySelector('[data-uid="'+k+'"]')).raise();
 land.selectAll('.country').classed('on',g=>g.key===k);
 dots.selectAll('.target').attr('opacity',function(){return !filter||this.dataset.uid===k?1:.25});
 document.querySelectorAll('.row').forEach(r=>r.classList.toggle('lit',r.dataset.k===k));
}
function speechInfo(y,a){
 if(y===2026){
  const transcript=TRANSCRIPTS.includes(a);
  return {url:LINKS[a],label:transcript?tr('演説ページ','Speech'):tr('英文原稿','Statement'),kind:transcript?tr('自動文字起こし','Auto transcript'):tr('原稿 PDF','PDF')};
 }
 const code=({SUN:'RUS',SCG:'YUG'})[a]||a,session=String(y-1945).padStart(2,'0');
 const dir='https://github.com/sayedjm/INFOMTALC_Transformers_Research/blob/4a809d525b1a51e627db498fa74325e0ca97dc06/data/speaker-data/UNGDC_1946-2025/TXT/';
 return {url:dir+'Session%20'+session+'%20-%20'+y+'/'+code+'_'+session+'_'+y+'.txt',label:tr('資料','Source file'),kind:'UNGDC'};
}
function node(tag,cls,text){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text!==undefined)el.textContent=text;
 return el;
}
let tipKey='',tipAnchor;
function hideTooltip(){
 tipKey='';
 $('tooltip').hidden=true;emphasize(null);
}
function placeTip(){
 const tip=$('tooltip'),[x,y]=tipAnchor,w=tip.offsetWidth,h=tip.offsetHeight;
 const [sx,sy]=loc(src);
 // Prefer an empty side of the curve, away from the selected pin.
 const placements=[
  [x-w/2,y-h-23],[x-w/2,y+23],[x+20,y-h/2],[x-w-20,y-h/2]
 ].map(([l,t])=>[clamp(l,1,width-w-1),clamp(t,1,height-h-1)]);
 const [left,top]=placements.find(([l,t])=>
   (x<l-6||x>l+w+6||y<t-6||y>t+h+6)&&
   (sx<l-75||sx>l+w+75||sy<t-34||sy>t+h+34)) || placements.find(([l,t])=>
   x<l-6||x>l+w+6||y<t-6||y>t+h+6)||placements[0];
 tip.style.left=clamp(left,1,width-w-1)+'px';
 tip.style.top=clamp(top,1,height-h-1)+'px';
}
function showTip(k,x,py,read=false){
 const tip=$('tooltip'),key=[src,year,aggregate,mode,k,read].join('-');
 tipAnchor=[x,py];
 if(key===tipKey){placeTip();return}
 tipKey=key;
 emphasize(k);
 tip.classList.toggle('summary',read);
 tip.hidden=false;
 if(!read){
  tip.innerHTML=k===src?nameOf(src)+'<b>'+tr('表示を切り替え','Change mode')+'</b>':counts[k]?
    mode==='diff'?nameOf(k)+'<b>'+detail(k)+'</b>':
    pairsFor(k)[0].map(nameOf).join(' → ')+'<b>'+mentions(counts[k])+'</b>':nameOf(k);
  placeTip();return;
 }
 const [a,b]=pairsFor(k)[0],diff=mode==='diff';
 const title=node('div','tipTitle');
 title.innerHTML=flag(a)+nameOf(a)+'<span class="arrow">'+(diff?'↔':'→')+'</span>'+flag(b)+nameOf(b);
 title.append(node('b','',diff?tr('計 ','Total ')+fmt(counts[k]):mentions(counts[k])));
 const meta=node('div','tipMeta');
 meta.append(node('span','',aggregate?yearLabel('1946–2026'):yearLabel(year)),node('span','',tr('内訳と出典を見る','View counts and sources')+' →'));
 tip.replaceChildren(title);
 if(diff)tip.append(node('div','tipBreakdown',detail(k)));
 tip.append(meta);
 placeTip();
}

// Prefer an actual visible curve over the transparent, wider hit areas of
// adjacent arrows. The selected country's pin remains a direction toggle.
function hitTest(e){
 const el=e.target.closest('[data-uid]');
 if(!el)return null;
 if(!el.classList.contains('connection'))return {k:el.dataset.uid,read:false};
 if(e.target.classList.contains('route-hit')){
  const stack=document.elementsFromPoint(e.clientX,e.clientY);
  const ink=stack.find(p=>p.matches('.route,.arr'));
  if(ink)return {k:ink.closest('.connection').dataset.uid,read:true};
  const country=stack.find(p=>p.matches('.country'));
  if(country)return {k:country.dataset.uid,read:false};
 }
 return {k:el.dataset.uid,read:true};
}
svg.on('pointermove',e=>{
 if(dragging||e.buttons||e.pointerType==='touch')return;
 const hit=hitTest(e);
 if(!hit)return hideTooltip();
 showTip(hit.k,...d3.pointer(e,$('atlas')),hit.read);
}).on('pointerleave',hideTooltip).on('click',e=>{
 if(blockClick)return;
 const hit=hitTest(e);
 if(!hit)return;
 let k=hit.k;
 if(hit.read){openCounts(k);return}
 if(k===src){nextView();return}
 if(mode==='out'&&!aggregate&&k==='RUS'&&year<=1991)k='SUN';
 if(mode==='out'&&!aggregate&&['SRB','MNE'].includes(k)&&year<2006)k=year<2003?'YUG':'SCG';
 if(mode==='out'&&!aggregate&&['CZE','SVK'].includes(k)&&year<1993)k='CSK';
 chooseCountry(k);
});

const pageSize=20;
let countRows=[],pageNo=0;
function openCounts(k=''){
 pause();hideTooltip();
 $('directionFilter').hidden=mode!=='diff';
 $('filterDirection').value='both';
 $('peerType').textContent=mode==='diff'?tr('相手国','Country'):mode==='in'?tr('演説国','Speaker'):tr('言及先','Mentioned');
 const peer=$('peer');
 peer.replaceChildren(new Option(mode==='diff'?tr('すべての相手国','All counterparts'):mode==='in'?tr('すべての演説国','All speakers'):tr('すべての言及先','All countries mentioned'),''));
 for(const [id,n] of edges)peer.add(new Option(nameOf(id)+tr('（'+fmt(n)+'回）',' ('+fmt(n)+')'),id));
 peer.value=k;
 $('yearFilter').hidden=!aggregate;
 updateFilter();
 if(!$('countDialog').open)$('countDialog').showModal();
}
function updateFilter(){
 const k=$('peer').value;
 const title=$('countTitle');
 if(k){
  const [a,b]=pairsFor(k)[0];
  title.innerHTML=flag(a)+nameOf(a)+'<span class="arrow">'+(mode==='diff'?'↔':'→')+'</span>'+flag(b)+nameOf(b);
 }else title.textContent=$('rankTitle').textContent;
 title.append(node('small',''));
 const select=$('filterYear');
 select.replaceChildren(new Option(tr('全期間','All years'),''));
 if(aggregate){
  for(const y of [...years].reverse()){
   const row=yearData(y);
   const n=k?row?.[k]:sum(row||{});
   if(n)select.add(new Option(y+tr('年（'+fmt(n)+'回）',' ('+fmt(n)+')'),y));
  }
 }
 listRows();
}
function listRows(){
 countRows=[];
 const filter=$('peer').value,chosen=Number($('filterYear').value);
 const dir=$('filterDirection').value;
 const period=yearLabel(aggregate?(chosen||'1946–2026'):year);
 $('countTitle').querySelector('small').textContent=period+(mode==='diff'?' · '+detail(filter,chosen):tr('　言及回数',' · Mentions'));
 const periods=!aggregate?[year]:chosen?[chosen]:[...years].reverse();
 for(const y of periods){
  const values=yearData(y);
  if(!values)continue;
  for(const [k] of edges){
   if((filter&&k!==filter)||!values[k])continue;
   for(const [a,b] of pairsFor(k)){
    if(dir!=='both'&&dir!==(a===src?'out':'in'))continue;
    const n=COUNTS[a]?.[y]?.[b]||0;
    if(n)countRows.push({a,b,y,n});
   }
  }
 }
 const total=d3.sum(countRows,r=>r.n);
 $('matchCount').replaceChildren(tr('合計 ','Total '),node('b','',mentions(total)));
 pageNo=0;drawPage();
}
function drawPage(){
 const from=pageSize*pageNo,rows=countRows.slice(from,from+pageSize);
 const pages=Math.max(1,Math.ceil(countRows.length/pageSize));
 $('pager').hidden=pages<=1;
 $('pageCounter').textContent=(pageNo+1)+' / '+pages;
 $('prevPage').disabled=pageNo===0;
 $('nextPage').disabled=pageNo+1>=pages;
 $('countBody').replaceChildren();
 $('tableWrap').scrollTop=0;
 $('countBody').setAttribute('aria-busy','true');
 const frag=document.createDocumentFragment();
 for(const {a,b,y,n} of rows){
  const info=speechInfo(y,a),row=node('tr'),linkcol=node('td');
  const pair=node('td','pairNames');
  for(const code of [a,b]){
   if(code===b)pair.append(node('span','arrow','→'));
   const label=node('span','countryLabel');
   label.innerHTML=flag(code)+nameOf(code);
   pair.append(label);
  }
  const total=node('td','countCell',mentions(n));
  total.classList.add(a===src?'out':'in');
  const link=node('a','sourceLink',info.label+' ↗');
  link.href=info.url;link.target='_blank';link.rel='noopener noreferrer';
  link.setAttribute('aria-label',yearLabel(y)+' '+nameOf(a)+' '+info.label+tr('（外部サイト）',' (external link)'));
  linkcol.append(link,node('div','sourceKind',info.kind));
  row.append(node('td','yearCell',yearLabel(y)),pair,total,linkcol);
  frag.append(row);
 }
 if(!rows.length){
  const row=node('tr'),cell=node('td','empty',tr('この向きの言及はありません。','No recorded mentions in this direction.'));
  cell.colSpan=4;row.append(cell);frag.append(row);
 }
 $('countBody').replaceChildren(frag);
 $('countBody').setAttribute('aria-busy','false');
}
$('prevPage').onclick=()=>{pageNo--;drawPage()};
$('nextPage').onclick=()=>{pageNo++;drawPage()};
$('peer').onchange=updateFilter;
$('filterDirection').onchange=listRows;
$('filterYear').onchange=listRows;
$('showCounts').onclick=()=>openCounts();
$('countDialog').onclose=hideTooltip;
const pos=y=>'calc(7px + (100% - 14px) * '+((y-first)/(last-first))+')';
function renderChart(){
 const max=Math.max(1,...series().map(y=>sum(yearData(y))));
 $('columns').replaceChildren();
 for(const y of years){
  const c=yearData(y),v=c?sum(c):null;
  const div=document.createElement('div');
  div.className='col'+(!c?' na':!v?' zero':'');
  if(v)div.style.height=Math.max(8,v/max*100)+'%';
  $('columns').append(div);
 }
 $('ticks').innerHTML=[first,1960,1970,1980,1990,2000,2010,2020,last].map(y=>'<span style="left:'+100*(y-first)/(last-first)+'%">'+y+'</span>').join('');
}
function render(animate=true){
 hideTooltip();
 const incoming=mode==='in',diff=mode==='diff';
 const missing=mode==='out'&&!(aggregate?COUNTS[src]:COUNTS[src]?.[year]);
 measure();
 edges=Object.entries(counts).sort((a,b)=>b[1]-a[1]||nameOf(a[0]).localeCompare(nameOf(b[0]),lang()));
 updateShades();
 $('speaker').innerHTML=flag(src)+'<span>'+nameOf(src)+'</span>';
 $('speaker').classList.toggle('long',nameOf(src).length>9);
 const selected=nameOf(src);
 $('choose').setAttribute('aria-label',tr('国・地域を選択　','Choose country or territory, ')+selected);
 for(const key of modes)$(key).setAttribute('aria-pressed',String(mode===key));
 document.body.classList.toggle('difference',diff);
 document.body.dataset.mode=mode;
 $('selectedRole').textContent=diff?tr('選択した国・地域','Selected country or territory'):incoming?tr('言及された国・地域','Country or territory mentioned'):tr('演説国','Speaking country');
 $('originKey').textContent=incoming?tr('言及された国','Mentioned'):tr('演説国','Speaker');
 $('otherKey').textContent=incoming?tr('演説国','Speaker'):tr('言及された国','Mentioned');
 $('countLabel').textContent=diff?tr('双方向の合計','Both ways'):tr(incoming?'言及された回数':'言及回数','Mentions');
 $('peerLabel').textContent=diff?tr('相手国','Counterparts'):incoming?tr('言及した国','Speakers'):tr('言及先','Countries named');
 $('rankTitle').textContent=diff?tr('相手国別の内訳','By counterpart'):tr(selected+(incoming?'に言及した国・地域':'が言及した国・地域'),incoming?'Who mentioned '+selected+'?':'Named by '+selected);
 $('rank').setAttribute('aria-label',$('rankTitle').textContent);
 updateMapLabel();

 $('chartTitle').textContent=diff?tr('年ごとの言及・被言及の合計','Total mentions in both directions by year'):tr(incoming?'年ごとに言及された回数':'年ごとの言及回数',incoming?'Mentions received by year':'Mentions made by year');
 document.querySelector('.missing-label').hidden=mode!=='out'&&years.every(y=>coverage[y]);
 $('yearTag').textContent=aggregate?tr('全期間','All years'):yearLabel(year);
 $('total').textContent=missing?'—':fmt(sum(counts));
 $('unique').textContent=missing?'—':edges.length;
 $('date').classList.toggle('range',aggregate);
 $('date').innerHTML=aggregate?'1946–2026':year+tr('<small>年</small>','');
 $('all').setAttribute('aria-pressed',String(aggregate));
 $('all').textContent=aggregate?tr('年別表示','By year'):tr('全期間','All years');
 $('all').title=aggregate?tr(year+'年を表示','Show '+year):tr('収録年すべてを合計','Sum all years');
 $('back').disabled=!aggregate&&year===first;
 $('forward').disabled=!aggregate&&year===last;
 $('pointer').hidden=aggregate;
 $('pointer').style.left=pos(year);
 $('scrub').value=year;
 $('scrub').setAttribute('aria-valuetext',aggregate?tr('全期間','All years'):yearLabel(year));
 [...$('columns').children].forEach((d,i)=>d.classList.toggle('current',!aggregate&&i+first===year));
 const context=$('context');
 if(diff){
  context.textContent=detail('')+(!aggregate&&!COUNTS[src]?.[year]?tr('（選択国の演説未収録）',' (selected speech unavailable)'):'');
 }else if(incoming){
  const num=aggregate?sum(coverage):coverage[year];
  context.textContent=yearLabel(aggregate?'1946–2026':year)+' · '+fmt(num)+tr('件の演説を集計',' speeches')+
   (aggregate||year===last?tr('（暫定値を含む）',' · Includes provisional data'):'');
 }else if(missing)context.textContent=tr('この年の演説は未収録です','Speech unavailable');
 else if(aggregate)context.textContent='1946–2026 · '+tr('収録した演説 '+series().length+'件',series().length+' speeches');
 else context.textContent=tr('第'+(year-1945)+'会期','Session '+(year-1945))+' · '+
  (year===last?(TRANSCRIPTS.includes(src)?tr('英語の自動文字起こし（暫定）','Auto transcript (provisional)'):tr('英文原稿（暫定）','Statement (provisional)')):tr('一般討論演説（UNGDC）','General Debate (UNGDC)'));
 if(mode==='out'&&!aggregate&&!missing){
  const link=document.createElement('a');
  link.href=year===last?LINKS[src]:'https://doi.org/10.7910/DVN/0TJX8Y';
  link.target='_blank';link.rel='noopener';
  link.textContent=(year===last&&!TRANSCRIPTS.includes(src)?tr('原稿','Statement'):tr('出典','Source'))+' ↗';
  $('context').append(link);
 }
 $('showCounts').hidden=!edges.length;
 const rank=$('rank');
 rank.replaceChildren();
 if(missing&&!COUNTS[src]){
  $('context').textContent=tr('演説データなし','No speeches available');
  rank.innerHTML='<div class="empty">'+tr('この国・地域の演説は収録されていません。','No recorded speeches for this country or territory.')+'<br><button>'+tr('言及された回数を見る','See incoming mentions')+' →</button></div>';
  rank.querySelector('button').onclick=()=>switchView('in');
 }else if(missing){
  const nearest=series().sort((a,b)=>Math.abs(a-year)-Math.abs(b-year))[0];
  rank.innerHTML='<div class="empty">'+tr(year+'年の演説データがありません。','No speech available for '+year+'.')+'<br><button>'+tr(nearest+'年の演説を見る','View the '+nearest+' speech')+' →</button></div>';
  rank.querySelector('button').onclick=()=>showYear(nearest);
 }else if(!edges.length){
  rank.innerHTML='<div class="empty">'+(diff?tr('双方向とも、収録された言及はありません。','No recorded mentions in either direction.'):incoming?tr('収録された演説に'+selected+'への言及はありませんでした。','No mentions of '+selected+' in the recorded speeches.'):tr('演説に他国・地域の名前は見つかりませんでした。','No other countries or territories were named.'))+'</div>';
 }
 edges.forEach(([k,n],i)=>{
  const b=document.createElement('button');
  b.className='row';b.dataset.k=k;
  b.setAttribute('aria-label',nameOf(k)+' '+mentions(n)+(diff?' '+detail(k):'')+tr('、言及の一覧を開く',', open counts'));
  b.innerHTML='<span class="no">'+(i+1)+'</span>'+flag(k)+'<span>'+nameOf(k)+'</span><span class="val">'+fmt(n)+'</span><span class="track"><span class="fill" style="width:'+n/edges[0][1]*100+'%"></span></span>';
  if(diff){
   const breakdown=node('span','breakdown');
   breakdown.append(node('span','',tr('言及 ','Out ')+fmt(sent[k]||0)),node('span','',tr('被言及 ','In ')+fmt(got[k]||0)),
    node('strong',direction(k),tr('差 ','Net ')+signed(delta(k))));
   b.querySelector('.track').before(breakdown);
  }
  b.querySelector('.fill').style.background=strokeFor(k);
  function highlight(){
   const [x,y]=loc(k);
   if(!front(k)||!onScreen([x,y]))emphasize(k);
   else showTip(k,x,y,true);
  }
  b.onpointerenter=e=>{if(e.pointerType!=='touch')highlight()};
  b.onfocus=()=>{if(b.matches(':focus-visible'))highlight()};b.onblur=b.onpointerleave=hideTooltip;
  b.onclick=()=>openCounts(k);
  rank.append(b);
 });
 rank.scrollTop=0;
 colorLand();paint(animate);
}
function switchView(next){
 if(mode===next)return;
 pause();mode=next;
 renderChart();render();
}
function nextView(){switchView(modes[(modes.indexOf(mode)+1)%modes.length])}
for(const key of modes)$(key).onclick=()=>switchView(key);
function chooseCountry(k){
 recordInteraction();
 if(k===src){nextView();return}
 pause();src=k;
 if(mode==='out'&&!COUNTS[src])mode='in';
 refreshCenter();
 if(centerMode==='selected'||!front(src)||!onScreen(loc(src)))setCenter('selected');
 renderChart();render();
}
function showYear(y,manual=true){
 if(manual)pause();
 year=clamp(+y,first,last);aggregate=false;
 render();
}
function pause(){
 clearInterval(timer);timer=null;
 $('run').setAttribute('aria-label',tr('再生','Play'));$('run').title=tr('再生','Play');
 $('run').querySelector('use').setAttribute('href','#play');
}
function start(){
 $('run').setAttribute('aria-label',tr('一時停止','Pause'));$('run').title=tr('一時停止','Pause');
 $('run').querySelector('use').setAttribute('href','#pause');
 timer=setInterval(()=>{
  if(year===last){pause();return}
  showYear(year+1,false);
  if(year===last)pause();
 },1150/speed);
}
$('run').onclick=()=>{
 if(timer)return pause();
 start();
 if(aggregate||year===last)showYear(series()[0]??first,false);
};
$('speed').onclick=()=>{
 speed=speed===1?2:speed===2?.5:1;
 $('speed').textContent=speed+'×';
 if(timer){clearInterval(timer);start()}
};
$('all').onclick=()=>{pause();aggregate=!aggregate;render()};
$('back').onclick=()=>showYear(aggregate?last:year-1);
$('forward').onclick=()=>showYear(aggregate?first:year+1);
$('scrub').oninput=e=>showYear(e.target.value);
$('scrub').onpointerdown=()=>{pause();if(aggregate){aggregate=false;render(false)}};
$('scrub').onpointermove=e=>{
 const rect=e.target.getBoundingClientRect(),x=e.clientX-rect.left;
 const y=Math.round(clamp((x-7)/(rect.width-14),0,1)*(last-first))+first;
 const c=yearData(y),t=$('yearTip');
 t.textContent=yearLabel(y)+' · '+(c?mentions(sum(c)):tr('データなし','No data'));
 t.hidden=false;
 t.style.left=clamp(x,t.offsetWidth/2,rect.width-t.offsetWidth/2)+'px';
};
$('scrub').onpointerleave=$('scrub').onpointercancel=()=>$('yearTip').hidden=true;
$('scrub').onpointerup=e=>{if(e.pointerType==='touch')$('yearTip').hidden=true};
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||['INPUT','BUTTON','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='ArrowLeft')$('back').click();
 if(e.key==='ArrowRight')$('forward').click();
 if(e.code==='Space'){e.preventDefault();$('run').click()}
});
const extra={USA:'米国 アメリカ合衆国 us',GBR:'英国 イギリス uk',KOR:'大韓民国',PRK:'朝鮮民主主義人民共和国',RUS:'ロシア連邦',SUN:'ソビエト連邦 USSR',CHN:'中華人民共和国',DEU:'西ドイツ',VAT:'聖座',FSM:'ミクロネシア',CIV:'ivory coast',TUR:'turkey',MMR:'ビルマ',COD:'ザイール',SWZ:'スワジランド',NRU:'naoero'};
function searchKey(s){
 return s.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[ ・-]/g,'');
}
function filterOptions(){
 const key=searchKey($('query').value),box=$('options');
 box.replaceChildren();
 for(const k of countryIds){
  const [ja,en,pt,id,a2]=COUNTRIES[k];
  if(![ja,en,k,a2,extra[k]].some(s=>s&&searchKey(s).includes(key)))continue;
  const b=document.createElement('button');
  b.className='opt'+(k===src?' active':'');
  b.innerHTML=flag(k)+'<span>'+nameOf(k)+'</span><small>'+k+'</small>';
  b.onclick=()=>{$('picker').close();chooseCountry(k)};
  box.append(b);
 }
 if(!box.children.length)box.innerHTML='<div class="empty">'+tr('一致する国・地域がありません。','No countries or territories found.')+'</div>';
 box.scrollTop=0;
}
$('query').oninput=filterOptions;
$('query').onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('options').querySelector('button')?.click()}
 if(e.key==='ArrowDown')$('options').querySelector('button')?.focus();
};
$('choose').onclick=()=>{
 pause();$('query').value='';filterOptions();$('picker').showModal();$('query').focus();
};
$('about').onclick=()=>{pause();$('method').showModal()};
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('[data-close]').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
 });
}
// CSV always spans the full timeline and both directions. Keep pairs
// recorded on just one side, and keep a row for years with no mentions.
function bilateralRows(selected){
 const rows=[['year','selected','selected_'+lang(),'peer','peer_'+lang(),
  'outgoing','incoming','total','net','absolute_difference','selected_source','peer_source']];
 for(const y of years){
  const out=COUNTS[selected]?.[y]||{};
  const into=received[selected]?.[y]||{};
  const pairs=Object.entries(combine(out,into));
  const source=note(selected,y);
  if(!pairs.length)rows.push([y,selected,nameOf(selected),'','',0,0,0,0,0,source,'']);
  for(const [peer,total] of pairs){
   const a=out[peer]||0,b=into[peer]||0;
   rows.push([y,selected,nameOf(selected),peer,nameOf(peer),a,b,total,a-b,Math.abs(a-b),source,note(peer,y)]);
  }
 }
 return rows;
}
$('csv').onclick=()=>{
 const rows=bilateralRows(src);
 const url=URL.createObjectURL(new Blob(['\uFEFF',rows.map(r=>r.map(value=>/[",\r\n]/.test(value)?'"'+String(value).replaceAll('"','""')+'"':value).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='UN-mentions-bilateral-'+src+'-'+first+'-'+last+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),5000);
};
function switchLanguage(en){
 english=en;
 try{localStorage.setItem(preferenceKey,lang())}catch{}
 if(params.has('lang')){
  params.set('lang',lang());
  try{history.replaceState(null,'','?'+params+location.hash)}catch{}
 }
 countryIds.sort((a,b)=>nameOf(a).localeCompare(nameOf(b),lang()));
 localize();refreshCenter();renderChart();render(false);
}
$('ja').onclick=()=>switchLanguage(false);
$('en').onclick=()=>switchLanguage(true);
localize();refreshCenter();setProjection(isGlobe,false);renderChart();render(false);locate(true);
new ResizeObserver(newMap).observe($('map'));
