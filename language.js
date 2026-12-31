'use strict';
const params=new URLSearchParams(location.search);
const preferenceKey='unga-mentions-language';
function initialLanguage(){
 let saved;
 try{saved=localStorage.getItem(preferenceKey)}catch{}
 return [params.get('lang'),document.documentElement.dataset.startLanguage,saved]
   .find(l=>l==='en'||l==='ja')||(/^ja/i.test(navigator.language)?'ja':'en');
}
let english=initialLanguage()==='en';
const lang=()=>english?'en':'ja';
const tr=(ja,en)=>english?en:ja;
const yearLabel=y=>String(y)+tr('年','');
const mentions=n=>fmt(n)+tr(' 回',n===1?' mention':' mentions');
const translations={
 '国連演説マップ':'UN Speech Map','集計方法':'Methods','を保存':'',
 '世界地図':'World map','言及の向き':'Direction of mentions','言及した':'Outgoing','言及された':'Incoming',
 '差分':'Difference','言及が多い':'More outgoing','被言及が多い':'More incoming','同数':'Tie',
 '国の濃さと線幅は合計、矢印の濃さは差':'Land shade & width = total · Arrow shade = gap',
 '向き':'Direction','双方向':'Both ways',
 '平面':'Map','地球儀':'Globe','拡大':'Zoom in','縮小':'Zoom out','全体を表示':'Reset rotation and zoom',
 '濃さ・線幅＝言及回数':'Shade & width = mentions','回':'','か国・地域':'','言及一覧':'Mentions',
 '時系列':'Timeline','再生':'Play','前の年':'Previous year','次の年':'Next year','再生速度を変更':'Change playback speed',
 '演説データなし':'Speech unavailable','表示年':'Year','選択国の言及・被言及・差分を全年度まとめて保存':'Download both directions and differences for the selected country across all years',
 '国・地域を選択':'Choose a country or territory','閉じる':'Close','国名・英語名・国コードで検索':'Country name or code','国名で検索':'Search by country',
 '年':'Year','相手国で絞り込み':'Filter by country','年で絞り込み':'Filter by year','年別の言及回数':'Annual counts',
 '演説国 → 言及先':'Speaker → Country mentioned','言及回数':'Mentions','出典':'Source',
 '出典は外部サイトで開きます。':'Source links open external sites.',
 '前のページ':'Previous page','次のページ':'Next page','地図の見方と集計方法':'How to read the map and how we count'
};
// Retain the original labels, including text next to inline SVG icons.
const applyLabels=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const text=walker.currentNode;
 if(text.parentElement.closest('script,style,article'))continue;
 const ja=text.nodeValue;
 if(Object.hasOwn(translations,ja))applyLabels.push(()=>text.nodeValue=tr(ja,translations[ja]));
}
for(const el of document.querySelectorAll('[aria-label],[placeholder],[title]')){
 for(const attr of ['aria-label','placeholder','title']){
  const ja=el.getAttribute(attr);
  if(Object.hasOwn(translations,ja))applyLabels.push(()=>el.setAttribute(attr,tr(ja,translations[ja])));
 }
}
function localize(){
 document.documentElement.lang=lang();
 document.title=tr('国連演説マップ','UN Speech Map')+' | 1946–2026';
 document.querySelector('meta[name="description"]').content=tr('国連総会の一般討論演説で、どの国がどの国に何回言及したかを世界地図と年表でたどります。','Explore who mentioned whom in UN General Debate speeches, from 1946 to 2026.');
 applyLabels.forEach(fn=>fn());
 $('ja').setAttribute('aria-pressed',String(!english));
 $('en').setAttribute('aria-pressed',String(english));
 $('modes').setAttribute('aria-label',tr('地図の種類','Map projection'));
 $('tipLine').textContent=tr('ドラッグで回転　同じ国で表示切替　矢印で言及一覧','Drag to rotate · Reselect to change mode · Click arrows for mentions');
 $('resetZoom').title=tr('初期位置と倍率に戻す','Reset rotation and zoom');
 for(const id of ['about','csv','resetZoom']){
  $(id).setAttribute('aria-label',id==='about'?tr('集計方法','Methods'):$(id).title);
 }
 $('run').title=timer?tr('一時停止','Pause'):tr('再生','Play');
 $('run').setAttribute('aria-label',$('run').title);
}
