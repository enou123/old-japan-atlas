'use strict';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const map=$('map'), shapes=$('shapes'), labels=$('labels');
const regions=['全国','北海道','東北','関東','中部','近畿','中国','四国','九州','沖縄'];
const palette={'北海道':'#b7d2c4','東北':'#b4cce0','関東':'#d6c2df','中部':'#b9d8ad','近畿':'#edd0a5','中国':'#e2b6c0','四国':'#c4b9de','九州':'#e7c491','沖縄':'#a3d5d1'};
const notes={K68:'熊本県を中心とした旧国。肥後の名は肥後細川家や肥後てまりなどにも残っています。',K61:'愛媛県にあたる旧国。伊予柑や伊予鉄道など、今も名前が使われています。',K16:'東京・埼玉・神奈川の一部を含む広い旧国。武蔵野という地名にも残っています。',K71:'鹿児島県西部を中心とした旧国。薩摩藩やさつまいもの名前でもおなじみです。',K24:'長野県を中心とした旧国。信州という別称でも親しまれています。',K31:'明治初期に分割された後の陸奥国。分割前の陸奥は東北の広い範囲を指しました。',K32:'明治初期に出羽国を分割して成立した国です。',K33:'明治初期に出羽国を分割して成立した国です。',K74:'琉球王国の地域。明治12年（1879年）に沖縄県が設置されました。',K85:'明治初期の歴史上の国名・範囲を示しています。現代の行政区分とは一致しません。'};
let region='全国',mode='old',selected='K68',view=[0,0,1250,1150],startView,dragging=false,query='';
const svg=(tag,attr={})=>{const e=document.createElementNS(ns,tag);Object.entries(attr).forEach(([k,v])=>e.setAttribute(k,v));return e};
const byId=Object.fromEntries(provinces.map(p=>[p.id,p]));
const bounds=ps=>ps.reduce((a,p)=>[Math.min(a[0],p.bounds[0]),Math.min(a[1],p.bounds[1]),Math.max(a[2],p.bounds[2]),Math.max(a[3],p.bounds[3])],[Infinity,Infinity,-Infinity,-Infinity]);
function getFit(b,pad=.12){let w=Math.max(b[2]-b[0],25),h=Math.max(b[3]-b[1],25);let x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;w*=1+pad*2;h*=1+pad*2;const ar=(map.clientWidth||500)/(map.clientHeight||400);if(w/h<ar)w=h*ar;else h=w/ar;return[x-w/2,y-h/2,w,h]}
function regionalBounds(r){if(r==='全国')return bounds(provinces);return bounds(provinces.filter(p=>p.region===r))}
function fit(r=region){view=getFit(regionalBounds(r));draw()}
function draw(){map.setAttribute('viewBox',view.join(' '));renderLabels()}
function layoutLabels(vw,vh,box,activeRegion,activeMode,selectedId){
 const scale=Math.min(vw/box[2],vh/box[3]),size=15,occupied=[],placed=[];
 const area=p=>(p.bounds[2]-p.bounds[0])*(p.bounds[3]-p.bounds[1]);
 const isLocal=p=>activeRegion!=='全国'&&p.region===activeRegion;
 const sorted=[...provinces].sort((a,b)=>Number(isLocal(b))-Number(isLocal(a))||Number(b.id===selectedId)-Number(a.id===selectedId)||area(b)-area(a));
 const W=box[2]*scale,H=box[3]*scale;
 const offsets=[[0,0]];
 for(const r of [12,20,30,42,55,72,90,110,135]){
   for(let k=0;k<16;k++){const ang=k*Math.PI/8;offsets.push([r*Math.cos(ang),r*Math.sin(ang)])}
 }
 for(const p of sorted){
   const [x,y]=p.xy;
   if(x<box[0]||x>box[0]+box[2]||y<box[1]||y>box[1]+box[3])continue;
   let name=activeMode==='reading'?p.yomi:activeMode==='modern'?p.pref.replace(/県|府|東京都/g,m=>m==='東京都'?'東京':'').split('・')[0]:p.name;
   if(activeMode==='modern'&&p.id==='K85')name='千島';
   const sx=(x-box[0])*scale,sy=(y-box[1])*scale,w=Math.max(29,name.length*size+5),h=19;
   const mustPlace=isLocal(p)||p.id===selectedId;
   const fits=(cx,cy)=>cx-w/2>=2&&cx+w/2<=W-2&&cy-h/2>=2&&cy+h/2<=H-2&&!occupied.some(o=>Math.abs(o.x-cx)<(o.w+w)/2+3&&Math.abs(o.y-cy)<(o.h+h)/2+2);
   let point;
   if(fits(sx,sy))point=[sx,sy];
   else if(mustPlace){for(const [dx,dy] of offsets.slice(1)){if(fits(sx+dx,sy+dy)){point=[sx+dx,sy+dy];break}}}
   if(!point&&mustPlace){
     // Emergency fallback for a tiny viewport: keep the geographic label instead of hiding it.
     point=[Math.max(w/2+2,Math.min(W-w/2-2,sx)),Math.max(h/2+2,Math.min(H-h/2-2,sy))];
   }
   if(!point)continue;
   const [cx,cy]=point;
   occupied.push({x:cx,y:cy,w,h});
   placed.push({id:p.id,name,anchor:[x,y],xy:[box[0]+cx/scale,box[1]+cy/scale],shifted:Math.hypot(cx-sx,cy-sy)>6,scale});
 }
 return placed;
}
function renderLabels(){
 const vw=map.clientWidth||500,vh=map.clientHeight||400;
 const placed=layoutLabels(vw,vh,view,region,mode,selected);
 labels.replaceChildren();
 for(const item of placed){
   if(!item.shifted)continue;
   const [x,y]=item.anchor,[xx,yy]=item.xy;
   const line=svg('line',{x1:x,y1:y,x2:xx,y2:yy,stroke:'#4b625e','stroke-width':1.15,'vector-effect':'non-scaling-stroke','pointer-events':'none'});
   labels.append(line);
 }
 for(const item of placed){
   const [x,y]=item.xy,scale=item.scale;
   const e=svg('text',{x,y,'class':'maplabel','data-province':item.id,'font-size':15/scale,'stroke-width':2.4/scale});
   e.style.strokeWidth=(2.6/scale)+'px';e.textContent=item.name;labels.append(e);
 }
}
for(const p of provinces){const e=svg('path',{d:p.path,fill:palette[p.region],class:'province','data-id':p.id,'fill-rule':'evenodd','aria-label':p.name+' '+p.pref});const t=svg('title');t.textContent=p.name+'（'+p.yomi+'） '+p.pref;e.append(t);shapes.append(e)}
for(const r of regions){const b=document.createElement('button');b.textContent=r;b.dataset.region=r;b.addEventListener('click',()=>setRegion(r));$('regions').append(b)}
for(const r of regions.slice(1)){const e=document.createElement('span');e.className='key';e.innerHTML='<i class="swatch" style="background:'+palette[r]+'"></i>'+r;$('legend').append(e)}
function mark(){document.querySelectorAll('[data-region]').forEach(b=>{b.classList.toggle('active',b.dataset.region===region);b.setAttribute('aria-pressed',b.dataset.region===region)});document.querySelectorAll('.province').forEach(p=>p.classList.toggle('chosen',p.dataset.id===selected))}
function setRegion(r){region=r;query='';$('search').value='';mark();fit();renderList()}
function matches(p){let q=query.trim().toLowerCase().replace(/\s+/g,'');return !q||(p.name+p.yomi+p.pref+p.region).replace(/\s+/g,'').toLowerCase().includes(q)}
function renderList(){let ps=provinces.filter(p=>matches(p)&&(query||region==='全国'||p.region===region));$('count').textContent=ps.length+' 件';$('list').replaceChildren();
if(!ps.length){$('list').innerHTML='<p class="empty">見つかりません。別の名前で検索してみてください。</p>';return}
for(const p of ps){const b=document.createElement('button');b.className='entry'+(p.id===selected?' chosen':'');b.innerHTML='<div><strong>'+p.name+'</strong><small>'+p.yomi+'</small></div><span>'+p.pref+'</span>';b.addEventListener('click',()=>choose(p.id,true,true));$('list').append(b)}
}
function detail(){const p=byId[selected];$('detail').innerHTML='<div class="detailhead"><h2>選んだ国</h2><span class="chip">'+p.region+'</span></div><h3 class="big">'+p.name+'</h3><p class="read">'+p.yomi+'</p><div class="now"><small>現在のおもな地域</small><strong>'+p.pref+'</strong></div><p>'+ (notes[p.id]||'昔の地域区分で使われた国名です。現在の都道府県と境界が異なる場合があります。')+'</p><p><a href="https://geoshape.ex.nii.ac.jp/kg/resource/'+p.id+'.html" target="_blank" rel="noopener">旧郡一覧・詳しい資料（'+p.n+'郡）</a></p><button id="focusProvince">この国を拡大</button> ';$('focusProvince').onclick=()=>{view=getFit(p.bounds,.35);draw();map.scrollIntoView({behavior:'smooth',block:'center'})}}
function choose(id,focus=false,scroll=false){selected=id;const p=byId[id];if(focus){region=p.region;view=getFit(regionalBounds(region),.1)}mark();detail();renderList();draw();if(scroll&&innerWidth<761)$('detail').scrollIntoView({behavior:'smooth',block:'nearest'})}
$('quick').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('search').value='';query='';choose(b.dataset.pick,true,true)});
$('search').addEventListener('input',()=>{query=$('search').value;renderList();if(query.trim()){let found=provinces.filter(matches);if(found.length===1)choose(found[0].id,true,false)}});
$('search').addEventListener('keydown',e=>{if(e.key==='Enter'){let found=provinces.filter(matches);if(found.length)choose(found[0].id,true,true)}});
$('clear').onclick=()=>{$('search').value='';query='';renderList();$('search').focus()};
for(let [id,m] of [['old','old'],['reading','reading'],['modern','modern']])$(id).onclick=()=>{mode=m;for(const id of ['old','reading','modern']){$(id).classList.toggle('active',id===m);$(id).setAttribute('aria-pressed',id===m)}renderLabels()};
function zoom(factor,x=view[0]+view[2]/2,y=view[1]+view[3]/2){const w=Math.min(5000,Math.max(20,view[2]*factor)),h=view[3]*w/view[2];view=[x+(view[0]-x)*w/view[2],y+(view[1]-y)*h/view[3],w,h];draw()}
$('plus').onclick=()=>zoom(.72);$('minus').onclick=()=>zoom(1.4);$('reset').onclick=()=>fit();$('print').onclick=()=>window.print();
function coords(x,y){const p=map.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(map.getScreenCTM().inverse())}
const pointers=new Map();let pinchDistance=0,initial=null;
map.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);map.setPointerCapture(e.pointerId);if(pointers.size===1){initial={x:e.clientX,y:e.clientY,target:e.target.closest('.province')?.dataset.id};dragging=false} else {dragging=true;let a=[...pointers.values()];pinchDistance=Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1])}});
map.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const last=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>=2){let a=[...pointers.values()];const d=Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1]);if(pinchDistance>0&&d>0){const c=coords((a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2);zoom(pinchDistance/d,c.x,c.y)}pinchDistance=d;return}if(initial&&Math.hypot(e.clientX-initial.x,e.clientY-initial.y)>6)dragging=true;if(dragging){let a=coords(...last),b=coords(e.clientX,e.clientY);view[0]+=a.x-b.x;view[1]+=a.y-b.y;draw()}});
map.addEventListener('pointerup',e=>{pointers.delete(e.pointerId);if(!pointers.size){if(!dragging&&initial?.target)choose(initial.target,false,true);initial=null;dragging=false}});
map.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(!pointers.size){initial=null;dragging=false}});
map.addEventListener('wheel',e=>{e.preventDefault();const c=coords(e.clientX,e.clientY);zoom(e.deltaY>0?1.18:.84,c.x,c.y)},{passive:false});
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>fit(),100)});
let beforePrint;window.addEventListener('beforeprint',()=>{beforePrint=[...view];view=getFit(bounds(provinces),.07);draw()});window.addEventListener('afterprint',()=>{if(beforePrint){view=beforePrint;draw()}});
mark();detail();renderList();fit();
