/* 누크 링크: 블레스 누크 방(앱)들이 같은 기기 안에서 일정·오늘 카드·프로필을 나눠 쓰는 작은 공용 저장소.
   places 아래 앱들은 주소(출처)가 같아서 localStorage 하나를 함께 볼 수 있어요. 서버로 아무것도 보내지 않아요.
   다른 주소(누크 OS 등)나 외부 캘린더와는 .ics 파일로 주고받아요.

   쓰는 법:
     <script src="../shared/nook-link.js"></script>
     NookLink.publishToday('gym', {title:'오늘의 운동', line:'상체 45분', href:'/places/gym/#today'});
     NookLink.putEvents('gym', [{id, title, start:'2026-12-09T19:00', end:'2026-12-09T20:00', rrule:'FREQ=WEEKLY;BYDAY=MO,WE,FR'}]);
     NookLink.events()  // 모든 방의 일정
     NookLink.today()   // {gym:{...}, closet:{...}}
     NookLink.onChange(fn)  // 다른 탭·방에서 바뀌면 불러요
*/
(function(){
  'use strict';
  const KEY = 'nook.link.v1';
  const ROOMS = {
    practice:{n:'연습실', href:'/places/violin/'}, closet:{n:'옷장', href:'/places/closet/'}, gym:{n:'운동방', href:'/places/gym/'}, kitchen:{n:'조리방', href:'/places/kitchen/'}, camp:{n:'캠핑', href:'/places/camp/'}, invest:{n:'투자방', href:'/places/invest/'},
    games:{n:'게임방', href:'/places/games/'}, os:{n:'누크 OS', href:'https://os.blessbannatt.com/'}
  };
  const read = () => { try { const v=JSON.parse(localStorage.getItem(KEY)); return v && typeof v==='object' ? v : {}; } catch(e){ return {}; } };
  const write = v => { v.updated=Date.now(); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch(e){} return v; };
  const edit = fn => { const v=read(); fn(v); return write(v); };

  function publishToday(room, card){ return edit(v => { v.today=v.today||{}; v.today[room]=Object.assign({at:Date.now()}, card); }); }
  function today(){ const t=read().today||{}, out={}, day=new Date().toDateString();
    Object.keys(t).forEach(k => { if(new Date(t[k].at).toDateString()===day) out[k]=t[k]; }); return out; }
  function putEvents(room, list){ return edit(v => { v.events=(v.events||[]).filter(e => e.room!==room).concat((list||[]).map(e => Object.assign({}, e, {room}))); }); }
  function events(room){ const e=read().events||[]; return room ? e.filter(x => x.room===room) : e; }
  // 이번 주 요약: 방마다 이번 주 도전·순위를 남기면 누크 OS '이번 주 도전' 카드가 모아 보여요(덮어쓰지 않고 합쳐요)
  function putWeek(room, d){ return edit(v => { v.week=v.week||{}; v.week[room]=Object.assign({}, v.week[room]||{}, d, {at:Date.now()}); }); }
  function week(){ return read().week||{}; }
  function profile(){ return read().profile||{}; }
  function setProfile(p){ return edit(v => { v.profile=Object.assign({}, v.profile||{}, p); }); }
  function onChange(fn){ addEventListener('storage', e => { if(e.key===KEY) fn(read()); }); }

  /* .ics: 다른 앱(구글 캘린더, 애플 캘린더, 누크 OS, 옷장 방)과 주고받기 */
  const icsEsc = s => String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
  const icsTime = s => s.replace(/[-:]/g,'').slice(0,13) + (s.length>13 ? s.replace(/[-:]/g,'').slice(13,15) : '00');
  function toICS(list, name){
    const now = new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
    const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bless Nook//Nook Link//KO','CALSCALE:GREGORIAN','X-WR-CALNAME:'+icsEsc(name||'블레스 누크'),'X-WR-TIMEZONE:Asia/Seoul'];
    list.forEach(e => { L.push('BEGIN:VEVENT','UID:'+icsEsc(e.id)+'@blessnook','DTSTAMP:'+now,'DTSTART;TZID=Asia/Seoul:'+icsTime(e.start),'DTEND;TZID=Asia/Seoul:'+icsTime(e.end||e.start),'SUMMARY:'+icsEsc(e.title));
      if(e.rrule) L.push('RRULE:'+e.rrule); if(e.note) L.push('DESCRIPTION:'+icsEsc(e.note)); if(e.alarm) L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(e.title),'TRIGGER:-PT'+e.alarm+'M','END:VALARM'); L.push('END:VEVENT'); });
    L.push('END:VCALENDAR'); return L.join('\r\n');
  }
  function parseICS(text){
    const lines = String(text).replace(/\r?\n[ \t]/g,'').split(/\r?\n/), out=[]; let cur=null;
    const val = l => l.slice(l.indexOf(':')+1).replace(/\\n/g,'\n').replace(/\\([,;\\])/g,'$1');
    const dt = l => { const v=val(l).trim(), m=v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/); if(!m) return null;
      if(/Z$/.test(v) && m[4]){ const d=new Date(Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5])); const p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; }
      return `${m[1]}-${m[2]}-${m[3]}${m[4]?`T${m[4]}:${m[5]}`:''}`; };
    lines.forEach(l => { if(l==='BEGIN:VEVENT') cur={}; else if(l==='END:VEVENT'){ if(cur && cur.start) out.push(cur); cur=null; }
      else if(cur){ if(/^SUMMARY/.test(l)) cur.title=val(l); else if(/^DTSTART/.test(l)) cur.start=dt(l); else if(/^DTEND/.test(l)) cur.end=dt(l); else if(/^UID/.test(l)) cur.id=val(l); else if(/^RRULE/.test(l)) cur.rrule=val(l); } });
    return out;
  }
  function download(name, text, type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text], {type:type||'text/calendar'})); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

  window.NookLink = {KEY, ROOMS, read, publishToday, putWeek, week, today, putEvents, events, profile, setProfile, onChange, toICS, parseICS, download};
})();
