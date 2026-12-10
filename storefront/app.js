/* 가게 한 장: 입력 → 자동 문구 → 한 장 홈페이지 미리보기 → HTML 내려받기. 서버 없음, 이 기기(IndexedDB)에만 저장. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

/* ---------- 고정 목록 ---------- */
var KINDS=[
  {k:'cafe',label:'카페',place:'카페',thing:'커피',mood:'따뜻한 쉼표',hit:'커피 맛집',menu:'메뉴',close:'천천히 머물다 가세요.'},
  {k:'food',label:'식당',place:'식당',thing:'한 끼',mood:'든든한 한 끼',hit:'밥 맛집',menu:'메뉴',close:'맛있게 드시고 또 오세요.'},
  {k:'bakery',label:'베이커리',place:'빵집',thing:'빵',mood:'갓 구운 행복',hit:'빵 맛집',menu:'오늘의 빵',close:'갓 나온 빵 시간에 맞춰 들러 주세요.'},
  {k:'beauty',label:'미용·뷰티',place:'숍',thing:'스타일',mood:'나다운 변화',hit:'손 잘하는 집',menu:'시술·가격',close:'편하게 상담부터 받아 보세요.'},
  {k:'flower',label:'꽃집',place:'꽃집',thing:'꽃',mood:'마음을 전하는 꽃',hit:'꽃 예쁜 집',menu:'상품·가격',close:'특별한 날, 미리 말씀 주시면 더 예쁘게 준비해요.'},
  {k:'craft',label:'공방',place:'공방',thing:'손작업',mood:'손으로 만드는 즐거움',hit:'손끝 좋은 공방',menu:'수업·가격',close:'처음이어도 괜찮아요. 함께 만들어요.'},
  {k:'academy',label:'학원·레슨',place:'교실',thing:'수업',mood:'실력이 느는 시간',hit:'실력 느는 곳',menu:'수업·수강료',close:'상담 예약 후 편하게 방문해 주세요.'},
  {k:'etc',label:'기타',place:'가게',thing:'서비스',mood:'기분 좋은 경험',hit:'단골 많은 집',menu:'상품·가격',close:'언제든 편하게 찾아 주세요.'}
];
var TONES=[{k:'warm',label:'따뜻하게'},{k:'clean',label:'깔끔하게'},{k:'lively',label:'활기차게'}];
var COLORS=[{c:'#007AFF',n:'블루'},{c:'#248A3D',n:'그린'},{c:'#D9480F',n:'오렌지'},{c:'#6E56CF',n:'퍼플'},{c:'#1D1D1F',n:'블랙'}];
var DAYS=['월','화','수','목','금','토','일'];

var TAG={
  warm:['{area}에서 만나는 {mood}','오늘도 정성껏 준비한 {thing}','{name}에서 {mood}을 드려요','작지만 마음을 담은 {place}'],
  clean:['{thing}, 기본에 충실하게','{area} {place} {name}','좋은 {thing}만 담았습니다','단정하게, 정확하게, {name}'],
  lively:['{hit}? 바로 여기예요!','{area}에서 제일 신나는 {place}','오늘은 {name} 가는 날!','한 번 오면 단골 되는 {place}']
};
var INTRO={
  warm:['{area} 한편에 자리한 {name}은 매일 정성을 다해 {thing}을 준비하는 {place}이에요.','{name}은 동네 이웃처럼 편하게 들를 수 있는 {place}을 꿈꾸며 문을 열었어요.','바쁜 하루 속 {mood}이 필요할 때, {name}이 기다리고 있을게요.'],
  clean:['{name}은 {area}에 있는 {place}입니다.','{name}은 좋은 재료와 정확한 손길로 {thing}에 집중합니다.','{area}의 {place} {name}, 기본을 지키는 것이 저희의 원칙입니다.'],
  lively:['{area}에 {hit}이 생겼어요! 바로 {name}이에요.','{name}은 오는 분마다 기분 좋아지는 {place}이에요!','{thing} 좋아하는 분들 모두 모여라! {name}이 준비했어요.']
};
var TAGS_LINE={warm:'{tags}까지 세심하게 준비했어요.',clean:'{tags}을 갖추었습니다.',lively:'{tags}까지 다 있어요!'};

/* ---------- 상태 ---------- */
function blank(){
  var h=[];for(var i=0;i<7;i++)h.push({off:i===6,open:'10:00',close:i>=5?'20:00':'21:00'});
  return {v:1,name:'',kind:'cafe',tags:'',about:'',photos:[],menu:[{n:'',p:'',d:''},{n:'',p:'',d:''}],hours:h,holidayNote:'',address:'',phone:'',insta:'',booking:'',color:COLORS[0].c,tone:'warm',seed:0,example:false};
}
var S=blank();

/* ---------- 저장 (IndexedDB) ---------- */
var DB=null;
function db(){return DB||(DB=new Promise(function(ok,no){var r=indexedDB.open('storefront',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}))}
function idb(mode,fn){return db().then(function(d){return new Promise(function(ok,no){var t=d.transaction('kv',mode);var q=fn(t.objectStore('kv'));t.oncomplete=function(){ok(q&&q.result)};t.onerror=function(){no(t.error)}})})}
var saveT=0;
function save(){clearTimeout(saveT);status('저장 중…');saveT=setTimeout(function(){idb('readwrite',function(s){return s.put(S,'draft')}).then(function(){status('자동 저장됨')},function(){status('저장 실패: 사진이 너무 많을 수 있어요')})},400)}
function status(t){$('#status').textContent=t}

/* ---------- 유틸 ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function kindOf(k){for(var i=0;i<KINDS.length;i++)if(KINDS[i].k===k)return KINDS[i];return KINDS[0]}
function toast(t){var el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){el.classList.remove('on')},2200)}
/* 받침 따라 조사 고르기: 을/를, 이/가, 은/는, 과/와, 으로/로 */
function jo(word,a,b){var s=String(word||'').trim();var c=s.charCodeAt(s.length-1);if(c>=0xAC00&&c<=0xD7A3){return ((c-0xAC00)%28)?a:b}return /[0-9LMNRlmnr]$/.test(s)?a:b}
function fill(tpl,v){
  return tpl.replace(/\{(\w+)\}(이에요|예요|으로|을|를|이|가|은|는|과|와|로)?/g,function(_,k,p){
    var w=v[k]==null?'':String(v[k]);if(!p)return w;
    var pairs={'을':['을','를'],'를':['을','를'],'이':['이','가'],'가':['이','가'],'은':['은','는'],'는':['은','는'],'과':['과','와'],'와':['과','와'],'으로':['으로','로'],'로':['으로','로'],'이에요':['이에요','예요'],'예요':['이에요','예요']}[p];
    return w+jo(w,pairs[0],pairs[1]);
  });
}
function areaOf(addr){
  var t=String(addr||'').trim().split(/\s+/).filter(Boolean);if(!t.length)return '우리 동네';
  for(var i=t.length-1;i>=0;i--){if(/(동|읍|면)$/.test(t[i])&&!/\d/.test(t[i]))return t[i]}
  for(i=1;i<t.length;i++){if(/(구|군)$/.test(t[i]))return t[i]}
  return t[Math.min(1,t.length-1)].replace(/\d.*$/,'')||t[0];
}
function tagList(){return String(S.tags||'').split(/[,，、]/).map(function(x){return x.trim()}).filter(Boolean).slice(0,8)}
function priceText(p){p=String(p||'').trim();if(/^\d[\d,]*$/.test(p)){return Number(p.replace(/,/g,'')).toLocaleString('ko-KR')+'원'}return p}
function copy(){
  var K=kindOf(S.kind),T=S.tone,sd=S.seed|0,v={name:S.name.trim()||'우리 가게',area:areaOf(S.address),place:K.place,thing:K.thing,mood:K.mood,hit:K.hit};
  var tl=TAG[T],it=INTRO[T];
  var tagline=fill(tl[sd%tl.length],v);
  var about=String(S.about||'').trim();
  if(!about){
    var parts=[fill(it[sd%it.length],v)];var tg=tagList();
    if(tg.length)parts.push(fill(TAGS_LINE[T],{tags:tg.slice(0,3).join(', ')}));
    parts.push(K.close);about=parts.join(' ');
  }
  return {tagline:tagline,about:about,auto:!String(S.about||'').trim()};
}

/* ---------- 결과 홈페이지 만들기 ---------- */
function build(){
  var K=kindOf(S.kind),C=copy(),name=S.name.trim()||'우리 가게',ac=S.color,tags=tagList();
  var menu=S.menu.filter(function(m){return (m.n||'').trim()});
  var cover=S.photos[0],gallery=S.photos.slice(1);
  var q=encodeURIComponent(((S.address||'').trim()+' '+name).trim());
  var hasAddr=!!(S.address||'').trim(),phone=(S.phone||'').trim(),tel=phone.replace(/[^\d+]/g,'');
  var insta=(S.insta||'').trim().replace(/^@/,'').replace(/[^\w.]/g,'');
  var booking=/^https?:\/\//i.test((S.booking||'').trim())?S.booking.trim():'';
  var mapN='https://map.naver.com/p/search/'+q,mapK='https://map.kakao.com/link/search/'+q,mapG='https://www.google.com/maps/search/?api=1&query='+q;
  var hrs=S.hours.map(function(h,i){return {d:DAYS[i],off:!!h.off,o:h.open||'',c:h.close||''}});
  var year=new Date().getFullYear();
  var ld={'@context':'https://schema.org','@type':'LocalBusiness',name:name,description:C.tagline};
  if(hasAddr)ld.address=S.address.trim();if(phone)ld.telephone=phone;
  var dn=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  ld.openingHoursSpecification=hrs.map(function(h,i){return h.off?null:{'@type':'OpeningHoursSpecification',dayOfWeek:dn[i],opens:h.o,closes:h.c}}).filter(Boolean);
  var ldJson=JSON.stringify(ld).replace(/</g,'\\u003c');
  var initial=esc(Array.from(name)[0]||'가');

  var css=''
  +':root{--ac:'+ac+';--bg:#F2F2F7;--s1:#fff;--txt:#171719;--txt2:rgba(46,47,51,.88);--txt3:rgba(55,56,60,.72);--line:rgba(112,115,124,.08);--r:22px;--ri:12px}'
  +'*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:84px}body{margin:0;font-family:"Pretendard Variable",Pretendard,"Malgun Gothic",system-ui,sans-serif;color:var(--txt);line-height:1.6;-webkit-font-smoothing:antialiased;'
  +'background:radial-gradient(60% 40% at 0% 0%,color-mix(in srgb,var(--ac) 9%,transparent),transparent 70%),radial-gradient(50% 40% at 100% 100%,rgba(112,115,124,.10),transparent 70%),#F2F2F7}'
  +'a{color:inherit}.w{max-width:1040px;margin:0 auto;padding:0 20px}'
  +'.glass{background:linear-gradient(160deg,rgba(255,255,255,.66),rgba(255,255,255,.4));-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);box-shadow:inset 0 1px 0 rgba(255,255,255,.85),inset 0 0 0 1px rgba(0,0,0,.07),0 10px 30px -12px rgba(0,0,0,.18),0 2px 6px -2px rgba(0,0,0,.06)}'
  +'nav{position:sticky;top:12px;z-index:10;margin:12px auto 0;max-width:1000px;width:calc(100% - 24px);height:56px;border-radius:999px;display:flex;align-items:center;gap:6px;padding:0 8px 0 20px}'
  +'nav b{flex:1;font-size:17px;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}nav a.l{text-decoration:none;font-size:14px;font-weight:600;color:var(--txt2);padding:8px 12px;border-radius:999px}nav a.l:hover{background:rgba(0,0,0,.05)}'
  +'.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:44px;padding:0 20px;border-radius:999px;text-decoration:none;font-weight:700;font-size:15px;background:#fff;box-shadow:inset 0 0 0 1px rgba(112,115,124,.32);white-space:nowrap}'
  +'.btn.p{background:var(--ac);color:#fff;box-shadow:none}.btn.s{height:38px;padding:0 16px;font-size:14px}'
  +'.hero{margin-top:18px;position:relative;border-radius:28px;overflow:hidden;min-height:440px;display:flex;align-items:flex-end;color:#fff;'
  +(cover?'background:#222':'background:linear-gradient(135deg,var(--ac),color-mix(in srgb,var(--ac) 45%,#000))')+'}'
  +'.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.62))}'
  +'.hero .big{position:absolute;right:-2%;top:-10%;font-size:340px;font-weight:800;opacity:.14;line-height:1}'
  +'.hero .in{position:relative;z-index:1;padding:36px;width:100%}.badge{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}'
  +'.badge i{width:8px;height:8px;border-radius:50%;background:#bbb}.badge.open i{background:#34C759}.badge.closed i{background:#FF453A}'
  +'h1{margin:12px 0 6px;font-size:clamp(34px,6vw,56px);line-height:1.12;letter-spacing:-.03em}.hero p{margin:0 0 22px;font-size:clamp(16px,2.2vw,20px);opacity:.92}.cta{display:flex;gap:8px;flex-wrap:wrap}.hero .btn:not(.p){background:rgba(255,255,255,.92);color:#171719}'
  +'section.c{background:var(--s1);border-radius:var(--r);box-shadow:0 1px 2px rgba(0,0,0,.04),inset 0 0 0 1px var(--line);padding:28px;margin-top:16px}'
  +'h2{margin:0 0 14px;font-size:22px;letter-spacing:-.02em}.about{font-size:17px;color:var(--txt2);margin:0;white-space:pre-line}'
  +'.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}.tags span{height:32px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;background:color-mix(in srgb,var(--ac) 10%,#fff);color:color-mix(in srgb,var(--ac) 80%,#000);font-weight:600;font-size:14px}'
  +'.menu{display:grid;grid-template-columns:repeat(2,1fr);gap:0 28px}.mi{display:flex;gap:12px;align-items:baseline;padding:14px 0;border-bottom:1px solid var(--line)}.mi div{flex:1;min-width:0}.mi b{font-size:16px}.mi small{display:block;color:var(--txt3);font-size:14px}.mi .pr{font-weight:700;color:var(--ac);font-variant-numeric:tabular-nums;white-space:nowrap}'
  +'.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.gal img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--ri);display:block}'
  +'.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.two section.c{margin-top:16px}'
  +'table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td{padding:10px 12px}td:last-child{text-align:right}tr.today td{background:color-mix(in srgb,var(--ac) 10%,#fff);font-weight:700}tr.today td:first-child{border-radius:10px 0 0 10px}tr.today td:last-child{border-radius:0 10px 10px 0}.offc{color:var(--txt3)}'
  +'.note{margin:12px 0 0;font-size:14px;color:var(--txt3)}.addr{font-size:17px;font-weight:600;margin:0 0 14px}.maps{display:flex;gap:8px;flex-wrap:wrap}.contact{margin-top:18px;display:flex;flex-direction:column;gap:8px;font-size:15px}.contact a{text-decoration:none;font-weight:600}'
  +'footer{padding:36px 20px 120px;text-align:center;font-size:13px;color:var(--txt3)}'
  +'.ex{background:#171719;color:#fff;text-align:center;font-size:13px;font-weight:600;padding:8px}.dock{display:none}'
  +'@media(max-width:720px){nav a.l{display:none}.hero{min-height:380px;border-radius:24px}.hero .in{padding:24px}.menu,.two{grid-template-columns:1fr}section.c{padding:22px}.w{padding:0 12px}'
  +'.dock{display:flex;position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:10;border-radius:999px;padding:5px;gap:4px}.dock .btn{height:42px;padding:0 18px}}';

  var menuHtml=menu.length?'<section class="c" id="menu"><h2>'+esc(K.menu)+'</h2><div class="menu">'+menu.map(function(m){
      return '<div class="mi"><div><b>'+esc(m.n.trim())+'</b>'+((m.d||'').trim()?'<small>'+esc(m.d.trim())+'</small>':'')+'</div>'+(priceText(m.p)?'<span class="pr">'+esc(priceText(m.p))+'</span>':'')+'</div>'}).join('')+'</div></section>':'';
  var galHtml=gallery.length?'<section class="c" id="photos"><h2>사진</h2><div class="gal">'+gallery.map(function(p,i){return '<img src="'+p+'" alt="'+esc(name)+' 사진 '+(i+2)+'" loading="lazy">'}).join('')+'</div></section>':'';
  var hoursHtml='<section class="c" id="hours"><h2>영업시간</h2><table>'+hrs.map(function(h,i){return '<tr data-d="'+i+'"><td>'+h.d+'요일</td><td'+(h.off?' class="offc">휴무':'>'+esc(h.o)+' ~ '+esc(h.c))+'</td></tr>'}).join('')+'</table>'+((S.holidayNote||'').trim()?'<p class="note">'+esc(S.holidayNote.trim())+'</p>':'')+'</section>';
  var contact=[];
  if(phone)contact.push('<a href="tel:'+esc(tel)+'">📞 '+esc(phone)+'</a>');
  if(insta)contact.push('<a href="https://instagram.com/'+esc(insta)+'" target="_blank" rel="noopener">📷 @'+esc(insta)+'</a>');
  if(booking)contact.push('<a href="'+esc(booking)+'" target="_blank" rel="noopener">🗓 예약·주문하기</a>');
  var locHtml='<section class="c" id="map"><h2>오시는 길</h2>'+(hasAddr?'<p class="addr">'+esc(S.address.trim())+'</p><div class="maps"><a class="btn s" href="'+mapN+'" target="_blank" rel="noopener">네이버 지도</a><a class="btn s" href="'+mapK+'" target="_blank" rel="noopener">카카오맵</a><a class="btn s" href="'+mapG+'" target="_blank" rel="noopener">구글 지도</a></div>':'<p class="note">주소를 넣으면 지도 길찾기 단추가 생겨요.</p>')
    +(contact.length?'<div class="contact">'+contact.join('')+'</div>':'')+'</section>';
  var cta=[];
  if(booking)cta.push('<a class="btn p" href="'+esc(booking)+'" target="_blank" rel="noopener">예약·주문하기</a>');
  if(phone)cta.push('<a class="btn'+(booking?'':' p')+'" href="tel:'+esc(tel)+'">전화하기</a>');
  if(hasAddr)cta.push('<a class="btn" href="'+mapN+'" target="_blank" rel="noopener">길찾기</a>');
  var dock=[];
  if(phone)dock.push('<a class="btn" href="tel:'+esc(tel)+'">전화</a>');
  if(hasAddr)dock.push('<a class="btn" href="'+mapN+'" target="_blank" rel="noopener">길찾기</a>');
  if(booking)dock.push('<a class="btn p" href="'+esc(booking)+'" target="_blank" rel="noopener">예약</a>');
  var hoursJs=JSON.stringify(hrs.map(function(h){return h.off?null:[h.o,h.c]}));
  var script='(function(){var H='+hoursJs+',n=new Date(),d=(n.getDay()+6)%7,m=n.getHours()*60+n.getMinutes();'
    +'function t(s){var p=String(s||"").split(":");return (+p[0])*60+(+p[1]||0)}'
    +'var r=document.querySelector(\'tr[data-d="\'+d+\'"]\');if(r)r.className="today";'
    +'function on(i,mm,prev){var h=H[i];if(!h||!h[0]||!h[1])return false;var o=t(h[0]),c=t(h[1]);if(c<=o){return prev?mm<c:mm>=o}return !prev&&mm>=o&&mm<c}'
    +'var open=on(d,m,false)||on((d+6)%7,m,true),b=document.getElementById("now");if(b){b.className="badge "+(open?"open":"closed");b.lastChild.textContent=open?"지금 영업 중":(!H[d]?"오늘은 쉬어요":(m<t(H[d][0])?"오늘 "+H[d][0]+" 문 열어요":"오늘 영업 마감"))}})();';

  return '<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  +'<title>'+esc(name)+' · '+esc(C.tagline)+'</title>\n<meta name="description" content="'+esc(C.about.slice(0,150))+'">\n<meta name="theme-color" content="#F2F2F7">\n'
  +'<meta property="og:title" content="'+esc(name)+'">\n<meta property="og:description" content="'+esc(C.tagline)+'">\n'
  +'<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">\n'
  +'<script type="application/ld+json">'+ldJson+'</'+'script>\n<style>'+css+'</style>\n</head>\n<body>\n'
  +(S.example?'<div class="ex">예시 페이지예요 · 내 가게 정보로 바꿔 주세요</div>':'')+'<nav class="glass"><b>'+esc(name)+'</b>'+(menu.length?'<a class="l" href="#menu">'+esc(K.menu)+'</a>':'')+'<a class="l" href="#hours">영업시간</a><a class="l" href="#map">오시는 길</a>'+(phone?'<a class="btn p s" href="tel:'+esc(tel)+'">전화</a>':'')+'</nav>\n'
  +'<main class="w">\n<header class="hero">'+(cover?'<img src="'+cover+'" alt="'+esc(name)+' 대표 사진">':'<span class="big" aria-hidden="true">'+initial+'</span>')
  +'<div class="in"><span class="badge" id="now"><i></i><span>'+esc(K.label)+'</span></span><h1>'+esc(name)+'</h1><p>'+esc(C.tagline)+'</p>'+(cta.length?'<div class="cta">'+cta.join('')+'</div>':'')+'</div></header>\n'
  +'<section class="c" id="about"><h2>소개</h2><p class="about">'+esc(C.about)+'</p>'+(tags.length?'<div class="tags">'+tags.map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+'</div>':'')+'</section>\n'
  +menuHtml+galHtml+'<div class="two">'+hoursHtml+locHtml+'</div>\n</main>\n'
  +'<footer>© '+year+' '+esc(name)+(S.example?' · 이 페이지는 예시예요':'')+'</footer>\n'
  +(dock.length?'<div class="dock glass">'+dock.join('')+'</div>\n':'')
  +'<script>'+script+'</'+'script>\n</body>\n</html>\n';
}

/* ---------- 미리보기 ---------- */
var pv=$('#pv'),pvT=0,lastHtml='';
function render(){clearTimeout(pvT);pvT=setTimeout(function(){
  var html=build();if(html===lastHtml)return;lastHtml=html;
  var y=0;try{y=pv.contentWindow.scrollY||0}catch(e){}
  pv.onload=function(){try{pv.contentWindow.document.documentElement.style.scrollBehavior='auto';pv.contentWindow.scrollTo(0,y);pv.contentWindow.document.documentElement.style.scrollBehavior=''}catch(e){}};
  pv.srcdoc=html;
  var C=copy();$('#copyNote').textContent=C.auto?'소개 문구 자동 작성 중 · 말투: '+TONES.filter(function(t){return t.k===S.tone})[0].label:'소개는 직접 쓴 글을 써요 (맨 위 한 줄만 자동)';
},120)}
function changed(){save();render()}

/* ---------- 폼 그리기 ---------- */
var F=$('#form');
function radios(box,list,key,lab){
  box.innerHTML=list.map(function(x){return '<button type="button" class="chip" role="radio" data-v="'+x.k+'" aria-checked="false">'+esc(x[lab])+'</button>'}).join('');
  box.addEventListener('click',function(e){var b=e.target.closest('[data-v]');if(!b)return;S[key]=b.dataset.v;mark();changed()});
}
radios($('#kinds'),KINDS,'kind','label');
radios($('#tones'),TONES,'tone','label');
$('#colors').innerHTML=COLORS.map(function(x){return '<button type="button" class="sw" role="radio" style="background:'+x.c+';--c:'+x.c+'" data-c="'+x.c+'" aria-label="'+x.n+'" aria-checked="false"></button>'}).join('');
$('#colors').addEventListener('click',function(e){var b=e.target.closest('[data-c]');if(!b)return;S.color=b.dataset.c;mark();changed()});
function mark(){
  $$('#kinds [data-v]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.v===S.kind)});
  $$('#tones [data-v]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.v===S.tone)});
  $$('#colors [data-c]').forEach(function(b){b.setAttribute('aria-checked',b.dataset.c===S.color)});
}
var TEXT=['name','tags','about','holidayNote','address','phone','insta','booking'];
function fillForm(){
  TEXT.forEach(function(k){F.elements[k].value=S[k]||''});
  mark();drawPhotos();drawMenu();drawHours();
}
F.addEventListener('input',function(e){var n=e.target.name;if(TEXT.indexOf(n)>=0){S[n]=e.target.value;if(S.example&&n==='name')S.example=false;changed()}});
F.addEventListener('submit',function(e){e.preventDefault()});

function drawMenu(){
  var K=kindOf(S.kind);
  $('#menu').innerHTML=S.menu.map(function(m,i){return '<div class="mrow" data-i="'+i+'"><input data-f="n" maxlength="40" placeholder="이름 (예: 아메리카노)" value="'+esc(m.n)+'"><input data-f="p" maxlength="20" inputmode="numeric" placeholder="가격" value="'+esc(m.p)+'"><button type="button" class="del" aria-label="'+(i+1)+'번 항목 지우기">×</button><input class="desc" data-f="d" maxlength="80" placeholder="한 줄 설명 (선택)" value="'+esc(m.d)+'"></div>'}).join('');
  $('#menu').closest('.card').querySelector('h2').textContent=K.menu;
}
$('#menu').addEventListener('input',function(e){var r=e.target.closest('.mrow');if(!r)return;S.menu[+r.dataset.i][e.target.dataset.f]=e.target.value;changed()});
$('#menu').addEventListener('click',function(e){if(!e.target.classList.contains('del'))return;S.menu.splice(+e.target.closest('.mrow').dataset.i,1);if(!S.menu.length)S.menu.push({n:'',p:'',d:''});drawMenu();changed()});
$('#addMenu').addEventListener('click',function(){if(S.menu.length>=30)return toast('메뉴는 30개까지 넣을 수 있어요');S.menu.push({n:'',p:'',d:''});drawMenu();var ins=$$('#menu .mrow input[data-f=n]');ins[ins.length-1].focus();changed()});
$('#kinds').addEventListener('click',function(){drawMenu()});

function drawHours(){
  $('#hours').innerHTML=S.hours.map(function(h,i){return '<div class="hrow'+(h.off?' off':'')+'" data-i="'+i+'"><b>'+DAYS[i]+'</b><input type="time" data-f="open" value="'+esc(h.open)+'" aria-label="'+DAYS[i]+'요일 여는 시간"'+(h.off?' disabled':'')+'><i>~</i><input type="time" data-f="close" value="'+esc(h.close)+'" aria-label="'+DAYS[i]+'요일 닫는 시간"'+(h.off?' disabled':'')+'><label><input type="checkbox" data-f="off"'+(h.off?' checked':'')+'>휴무</label></div>'}).join('');
}
$('#hours').addEventListener('change',function(e){var r=e.target.closest('.hrow');if(!r)return;var h=S.hours[+r.dataset.i],f=e.target.dataset.f;if(f==='off'){h.off=e.target.checked;drawHours()}else h[f]=e.target.value;changed()});
$('#copyWeekday').addEventListener('click',function(){var m=S.hours[0];for(var i=1;i<5;i++)S.hours[i]={off:m.off,open:m.open,close:m.close};drawHours();changed();toast('화~금요일을 월요일과 같게 맞췄어요')});

/* ---------- 사진 ---------- */
function drawPhotos(){
  $('#photos').innerHTML=S.photos.map(function(p,i){return '<div class="ph'+(i?'':' cover')+'" data-i="'+i+'"><img src="'+p+'" alt="사진 '+(i+1)+'"><button type="button" class="first">'+(i?'대표로':'대표')+'</button><button type="button" class="x" aria-label="사진 '+(i+1)+' 빼기">×</button></div>'}).join('');
}
$('#photos').addEventListener('click',function(e){var c=e.target.closest('.ph');if(!c)return;var i=+c.dataset.i;
  if(e.target.classList.contains('x')){S.photos.splice(i,1)}else if(e.target.classList.contains('first')&&i){S.photos.unshift(S.photos.splice(i,1)[0])}else return;drawPhotos();changed()});
function shrink(file){return new Promise(function(ok,no){var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var M=1400,w=im.naturalWidth,h=im.naturalHeight,s=Math.min(1,M/Math.max(w,h));var cv=document.createElement('canvas');cv.width=Math.round(w*s);cv.height=Math.round(h*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);ok(cv.toDataURL('image/jpeg',.82))};im.onerror=function(){URL.revokeObjectURL(u);no()};im.src=u})}
$('#photoInput').addEventListener('change',function(e){
  var fs=Array.prototype.slice.call(e.target.files||[]).filter(function(f){return /^image\//.test(f.type)});e.target.value='';
  var room=6-S.photos.length;if(room<=0)return toast('사진은 6장까지예요');if(fs.length>room)toast('6장까지라 앞의 '+room+'장만 넣었어요');
  status('사진 줄이는 중…');
  Promise.all(fs.slice(0,room).map(function(f){return shrink(f).catch(function(){return null})})).then(function(list){list.forEach(function(d){if(d)S.photos.push(d)});drawPhotos();changed()});
});

/* ---------- 단추 ---------- */
$('#rewrite').addEventListener('click',function(){
  S.seed=(S.seed|0)+1;
  if(String(S.about||'').trim())toast('맨 위 한 줄을 바꿨어요. 소개를 비우면 소개도 자동으로 바뀌어요');
  else toast('다른 문구로 바꿨어요');
  changed();
});
function fileName(){return ((S.name||'').trim()||'우리가게').replace(/[\\/:*?"<>|\s]+/g,'-')+'-홈페이지.html'}
function download(){
  if(!(S.name||'').trim()){toast('가게 이름을 먼저 넣어 주세요');showPane('form');F.elements.name.focus();return}
  var b=new Blob([build()],{type:'text/html;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download=fileName();document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000);
  toast('내려받았어요. 이 파일 하나를 호스팅에 올리면 바로 홈페이지가 돼요');
}
$('#downloadBtn').addEventListener('click',download);
$('#openNew').addEventListener('click',function(){var u=URL.createObjectURL(new Blob([build()],{type:'text/html;charset=utf-8'}));window.open(u,'_blank','noopener');setTimeout(function(){URL.revokeObjectURL(u)},60000)});
$('#resetBtn').addEventListener('click',function(){if(!confirm('입력한 내용과 사진을 모두 지우고 새로 쓸까요?'))return;S=blank();fillForm();changed();toast('새로 쓰기를 시작해요')});
$('#sampleBtn').addEventListener('click',function(){
  if((S.name||'').trim()&&!S.example&&!confirm('지금 입력한 내용 대신 예시로 채울까요?'))return;
  S=blank();
  S.example=true;S.name='골목 끝 커피';S.kind='cafe';S.tags='직접 로스팅, 반려견 동반, 노트북 자리';S.address='서울 마포구 망원동';S.phone='02-000-0000';
  S.menu=[{n:'아메리카노',p:'4500',d:'이번 주 원두: 에티오피아 예가체프'},{n:'카페라테',p:'5000',d:''},{n:'바닐라빈 라테',p:'5800',d:'직접 만든 바닐라 시럽'},{n:'오늘의 쿠키',p:'3000',d:''}];
  S.holidayNote='예시 데이터예요. 내 가게 정보로 바꿔 주세요.';
  fillForm();changed();toast('예시로 채웠어요. 내 가게 정보로 바꿔 보세요');
});

/* 폰: 입력 / 미리보기 탭 */
function showPane(p){$('#wrap').dataset.pane=p;$$('.tabbar [data-pane]').forEach(function(b){b.classList.toggle('on',b.dataset.pane===p)});if(p==='preview')render();window.scrollTo(0,0)}
$('.tabbar').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.act==='download')return download();showPane(b.dataset.pane)});
$$('.seg button').forEach(function(b){b.addEventListener('click',function(){$$('.seg button').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});$('#stage').dataset.dev=b.dataset.dev})});

/* ---------- 시작 ---------- */
idb('readonly',function(s){return s.get('draft')}).then(function(d){if(d&&d.v===1){S=Object.assign(blank(),d)}},function(){}).then(function(){fillForm();lastHtml='';render();status('자동 저장됨')});
window.__store={state:function(){return S},build:build,copy:copy};
})();
