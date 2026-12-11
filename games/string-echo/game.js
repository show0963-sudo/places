/* 현의 메아리 — 게임방 7호작
   바이올린 네 현(G·D·A·E)으로 길을 여는 2D 탐험 액션. 실루엣 + 하늘빛 그림체, 모두 코드로 그려요. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const {STAGES, ROWS} = window.SE_LEVELS;
const KEY = 'stringecho.v1';
const COL = {G:'#FF5A5F', D:'#FFB020', A:'#34C759', E:'#2F9BFF'};
const NAME = {G:'활', D:'도약', A:'공명', E:'화살'};
const NOTE = {G:196, D:293.66, A:440, E:659.25};
const DEF = () => ({stages:{}, shards:0, up:{hp:0, bow:0, wave:0, arrow:0}, abil:['G', 'D'], ach:{}, stats:{plays:0, kills:0, deaths:0, shards:0, gates:0, echoes:0, shells:0, sheets:0, time:0, clears:0, weekly:0}, set:{music:true, sfx:true, vib:true, ghost:true}, week:{}, seenTip:{}});
let save; try{ save = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); }catch(e){ save = DEF(); }
for(const k of ['up', 'stats', 'set']) save[k] = Object.assign(DEF()[k], save[k]);
const persist = () => { try{ localStorage.setItem(KEY, JSON.stringify(save)); }catch(e){} };
const IS_TOUCH = matchMedia('(pointer:coarse)').matches;

/* ───────── 업적 ───────── */
const ACH = [
  {id:'s1', name:'첫 울림', desc:'새벽 현의 숲을 지나요'},
  {id:'s2', name:'이슬을 건너', desc:'이슬 협곡을 지나요'},
  {id:'s3', name:'바람을 타고', desc:'바람 언덕을 지나요'},
  {id:'s4', name:'노을의 화살', desc:'노을 폐허를 지나요'},
  {id:'s5', name:'별빛 아래', desc:'별빛 동굴을 지나요'},
  {id:'boss', name:'침묵을 깨다', desc:'침묵의 거목을 쓰러뜨려요'},
  {id:'all4', name:'네 현의 주인', desc:'G·D·A·E 네 현을 모두 되찾아요'},
  {id:'sheet1', name:'첫 악보', desc:'잃어버린 악보를 하나 찾아요'},
  {id:'sheet9', name:'악보 수집가', desc:'잃어버린 악보 9장'},
  {id:'sheet18', name:'완성된 악보집', desc:'잃어버린 악보 18장 모두'},
  {id:'nodeath', name:'흔들림 없이', desc:'한 번도 쓰러지지 않고 스테이지를 지나요'},
  {id:'nohitboss', name:'완벽한 연주', desc:'한 번도 맞지 않고 거목을 쓰러뜨려요'},
  {id:'fast1', name:'바람보다 빠르게', desc:'새벽 현의 숲을 90초 안에 지나요'},
  {id:'par', name:'정박자', desc:'스테이지를 기준 시간 안에 지나요'},
  {id:'kill100', name:'소음 정리', desc:'적을 누적 100마리 물리쳐요'},
  {id:'kill500', name:'고요한 숲', desc:'적을 누적 500마리 물리쳐요'},
  {id:'trio', name:'삼중주', desc:'2초 안에 적 셋을 물리쳐요'},
  {id:'gate10', name:'울림문 열 개', desc:'울림문을 누적 10번 열어요'},
  {id:'echo50', name:'메아리 길', desc:'메아리 발판을 누적 50번 깨워요'},
  {id:'shell20', name:'껍질 깨기', desc:'딱정벌레 껍질을 누적 20번 깨요'},
  {id:'snipe', name:'명사수', desc:'8칸 넘게 떨어진 스위치를 화살로 맞혀요'},
  {id:'shard500', name:'울림 부자', desc:'울림 조각을 누적 500개 모아요'},
  {id:'upAll', name:'조율 완성', desc:'조율대 강화를 모두 최대로'},
  {id:'weekly', name:'이번 주 악보', desc:'이번 주 도전을 끝내요'},
  {id:'s7', name:'여운을 건너', desc:'보너스 스테이지 여운의 다리를 지나요'},
  {id:'bloom30', name:'꽃잎 도약', desc:'공명 꽃을 누적 30번 밟아요'},
  {id:'skills3', name:'세 가지 현 기술', desc:'조율대에서 현 기술을 셋 배워요'},
  {id:'skills4', name:'네 가지 현 기술', desc:'조율대에서 현 기술을 넷 배워요'},
  {id:'skills5', name:'다섯 가지 현 기술', desc:'조율대에서 현 기술을 다섯 배워요'},
  {id:'dacapo5', name:'도돌이 끊기', desc:'다 카포 꽃이 한 번도 못 되살리게 하고 누적 5송이 꺾어요'},
  {id:'skills6', name:'모든 현 기술', desc:'조율대에서 현 기술 여섯을 모두 배워요'},
  {id:'glide60', name:'길게 늘인 음', desc:'늘임표 활공으로 누적 60초 떠 있어요'},
  {id:'glideLong', name:'구름 위 페르마타', desc:'한 번의 활공으로 10칸 넘게 날아가 땅에 내려요'},
  {id:'ward20', name:'쉼표의 쉼', desc:'쉼표 방패로 피해를 누적 20번 막아요'},
  {id:'mend10', name:'치유의 선율', desc:'회복의 선율로 체력을 누적 10번 되찾아요'},
  {id:'toad5', name:'북소리 잠재우기', desc:'A현 공명으로 북 두꺼비를 다섯 번 뒤집어요'},
  {id:'s8', name:'숨 쉬는 숲', desc:'보너스 스테이지 오르간 숲 입구를 지나요'},
  {id:'wind60', name:'바람 타는 법', desc:'오르간 바람 기둥을 누적 60초 타요'},
  {id:'ghost', name:'나를 넘어서', desc:'최고 기록 유령보다 빨리 스테이지를 지나요'},
  {id:'spider5', name:'거미줄 끊기', desc:'현 거미를 다섯 마리 잡아요'},
  {id:'pend20', name:'박자 사이로', desc:'메트로놈 진자 밑을 맞지 않고 누적 20번 지나가요'},
  {id:'pend10', name:'진자 멈추기', desc:'A현 공명으로 메트로놈 진자를 누적 10번 멈춰요'},
  {id:'hedge5', name:'가시 다듬기', desc:'가시 고슴도치를 누적 5마리 쓰러뜨려요'},
  {id:'beak5', name:'꽂힌 부리', desc:'땅에 꽂힌 부리 찌르레기를 누적 5마리 쓰러뜨려요'},
  {id:'twang30', name:'하프 연주자', desc:'구덩이 위 하프 줄을 밟아 누적 30번 튕겨 올라요'},
  {id:'mole8', name:'두더지 잡기', desc:'음표 두더지를 누적 8마리 잡아요'},
  {id:'beat10', name:'박자 건너기', desc:'박자 발판을 밟고 구덩이를 누적 10번 건너요'},
  {id:'drum8', name:'북 잠재우기', desc:'통통 북공을 누적 8마리 쓰러뜨려요'},
  {id:'crumb15', name:'건반 위의 발레', desc:'부서지는 건반 다리를 15번 건너요'},
  {id:'lift15', name:'활 위의 여행자', desc:'활 발판을 타고 구덩이를 누적 15번 건너요'},
  {id:'rsp15', name:'박자 걸음', desc:'박자 가시를 한 번도 안 찔리고 누적 15번 지나요'},
  {id:'adagio10', name:'느리게, 더 느리게', desc:'아다지오 모래시계를 누적 10번 뒤집어요'},
  {id:'parry10', name:'되돌려 드려요', desc:'토카타 대포의 음표 탄을 활로 누적 10번 되받아쳐요'},
  {id:'cannon5', name:'대포 잠재우기', desc:'되받아친 탄으로 토카타 대포를 누적 5개 부숴요'},
  {id:'adagio30', name:'느린 시간의 사냥꾼', desc:'아다지오 모래시계로 느려진 적을 누적 30마리 쓰러뜨려요'},
  {id:'ice15', name:'레가토 스케이터', desc:'미끄러운 레가토 얼음을 안 다치고 누적 15번 건너요'},
  {id:'iceSlide', name:'손 떼고 주르륵', desc:'방향키를 누르지 않고 레가토 얼음 끝까지 미끄러져 건너요'},
  {id:'bell25', name:'종지기', desc:'울림 종으로 적을 누적 25번 얼려요'},
  {id:'zip15', name:'줄타기 명수', desc:'현 줄타기로 구덩이를 누적 15번 건너요'},
  {id:'pad20', name:'질주 본능', desc:'질주 현판을 누적 20번 밟아요'},
  {id:'echo10', name:'메아리 떨치기', desc:'메아리 그림자를 버티거나 흩어 누적 10번 떨쳐요'},
  {id:'under10', name:'북 아래로', desc:'높이 뜬 통통 북공 밑을 누적 10번 빠져나가요'},
  {id:'bubble25', name:'방울 톡톡', desc:'구덩이 위 울림 방울을 누적 25번 터뜨려요'},
  {id:'bubChain5', name:'방울 징검다리', desc:'땅에 닿지 않고 울림 방울 두 개를 이어 터뜨리기 누적 5번'},
  {id:'jelly5', name:'톡톡 해파리', desc:'A현 공명으로 울림 해파리를 누적 5마리 터뜨려요'},
  {id:'ring10', name:'무지개 고리', desc:'음표 고리 줄 5개를 3초 안에 모두 지나기를 누적 10번 해내요'},
  {id:'secret10', name:'숨은 울림', desc:'A현 공명으로 숨은 울림 상자를 누적 10개 찾아요'},
  {id:'rit10', name:'다시 제 빠르기로', desc:'리타르단도 구름을 누적 10마리 걷어 내요'},
  {id:'dbat10', name:'박쥐 내리기', desc:'다운보우 박쥐를 누적 10마리 쓰러뜨려요'},
  {id:'dbowDodge15', name:'머리 위 조심', desc:'다운보우 박쥐가 떨어뜨린 침을 가까이서 누적 15번 피해요'},
  {id:'stc8', name:'짧게 끊어', desc:'스타카토 점을 누적 8번 켜요'},
  {id:'stc150', name:'톡톡톡톡', desc:'스타카토가 켜진 채 활을 누적 150번 그어요'},
  {id:'vib8', name:'떨리는 현', desc:'비브라토 표지를 누적 8번 켜요'},
  {id:'breath8', name:'한숨 돌리기', desc:'숨표 표지에 누적 8번 닿아요'},
  {id:'dim10', name:'박쥐 재우기', desc:'디미누엔도 박쥐를 누적 10마리 쓰러뜨려요'},
  {id:'harm10', name:'잠자리 잡기', desc:'하모닉스 잠자리를 누적 10마리 쓰러뜨려요'},
  {id:'hem10', name:'셋잇단 착지', desc:'헤미올라 메뚜기를 누적 10마리 쓰러뜨려요'},
  {id:'sotto10', name:'작은 목소리', desc:'소토 보체 부엉이를 누적 10마리 쓰러뜨려요'},
  {id:'sottoDodge15', name:'속삭임 곁으로', desc:'소토 보체 부엉이의 소리 쐐기를 한 번도 안 맞고 누적 15번 피해요'},
  {id:'ram10', name:'숫양 달래기', desc:'리솔루토 숫양을 누적 10마리 쓰러뜨려요'},
  {id:'ramFace15', name:'물러서지 않기', desc:'리솔루토 숫양이 들이받을 때 그 쪽을 마주 보고 버텨 누적 15번 피해요'},
  {id:'peng10', name:'펭귄 무리 흩기', desc:'스트레토 펭귄을 누적 10마리 쓰러뜨려요'},
  {id:'pengHug15', name:'꼭 붙어 버티기', desc:'스트레토 펭귄이 날개를 퍼덕일 때 바짝 붙어 누적 15번 피해요'},
  {id:'crane10', name:'두루미 날려 보내기', desc:'모데라토 두루미를 누적 10마리 쓰러뜨려요'},
  {id:'magpie10', name:'까치 소리 그만', desc:'브릴란테 까치를 누적 10마리 쓰러뜨려요'},
  {id:'magpieGrab15', name:'반짝이는 건 내 거', desc:'브릴란테 까치가 반짝이를 떨굴 때 2초 안에 하나를 주워 누적 15번 버텨요'},
  {id:'boar10', name:'멧돼지 몰이', desc:'콘 푸오코 멧돼지를 누적 10마리 쓰러뜨려요'},
  {id:'boarCalm15', name:'불은 불로', desc:'콘 푸오코 멧돼지가 씩씩댈 때 그 멧돼지를 한 대라도 맞혀 누적 15번 기세를 꺾어요'},
  {id:'fox10', name:'여우 굴 찾기', desc:'페르덴도시 여우를 누적 10마리 쓰러뜨려요'},
  {id:'foxFlee15', name:'뒤도 안 보고', desc:'페르덴도시 여우가 으르렁댈 때 여우에게서 힘껏 달아나 누적 15번 버텨요'},
  {id:'beaver10', name:'비버 댐 허물기', desc:'트레몰로 비버를 누적 10마리 쓰러뜨려요'},
  {id:'beaverTrem15', name:'떨림에는 떨림으로', desc:'트레몰로 비버가 이를 갈 때 곁에서 G·A·E현을 세 번 넘게 켜 누적 15번 버텨요'},
  {id:'badger10', name:'오소리 굴 메우기', desc:'아우다체 오소리를 누적 10마리 쓰러뜨려요'},
  {id:'badgerDare15', name:'겁 없는 돌진', desc:'아우다체 오소리가 으르렁댈 때 오소리 쪽으로 힘껏 달려들어 누적 15번 버텨요'},
  {id:'frog10', name:'개구리 건너 보내기', desc:'살탄도 개구리를 누적 10마리 쓰러뜨려요'},
  {id:'frogCross15', name:'훌쩍 넘어가기', desc:'살탄도 개구리가 뛰어오를 때 개구리를 뛰어넘어 건너편으로 가서 누적 15번 피해요'},
  {id:'craneKeep15', name:'알맞은 거리', desc:'모데라토 두루미가 부리를 겨눌 때 3~6칸 거리를 지켜 누적 15번 피해요'},
  {id:'swallow10', name:'제비 돌려보내기', desc:'볼란테 제비를 누적 10마리 쓰러뜨려요'},
  {id:'swallowLow15', name:'낮게 엎드려', desc:'볼란테 제비가 낮게 스칠 때 땅에 붙어 있어 누적 15번 피해요'},
  {id:'moto10', name:'치타 따돌리기', desc:'콘 모토 치타를 누적 10마리 쓰러뜨려요'},
  {id:'motoRun15', name:'멈추지 않는 발', desc:'콘 모토 치타가 웅크렸다 뛰어들 때 달리고 있어 누적 15번 피해요'},
  {id:'leg10', name:'날개 접기', desc:'레지에로 나비를 누적 10마리 쓰러뜨려요'},
  {id:'legAir15', name:'사뿐히 떠오르기', desc:'레지에로 나비가 날개를 펄럭일 때 공중에 떠 있어 누적 15번 피해요'},
  {id:'lac10', name:'눈물 닦기', desc:'라크리모소 사슴을 누적 10마리 쓰러뜨려요'},
  {id:'lacAway15', name:'못 본 척', desc:'라크리모소 사슴이 울 때 등을 돌려 누적 15번 피해요'},
  {id:'batt10', name:'박자 멈춤', desc:'바투타 딱따구리를 누적 10마리 쓰러뜨려요'},
  {id:'battOn15', name:'딱 맞춘 셋째 박', desc:'바투타 딱따구리의 셋째 박에 맞춰 현을 켜 누적 15번 받아쳐요'},
  {id:'call10', name:'메아리 끝', desc:'콜 앤 리스폰스 미어캣을 누적 10마리 쓰러뜨려요'},
  {id:'callAnswer15', name:'척하면 척', desc:'콜 앤 리스폰스 미어캣이 부른 현을 제때 따라 켜 누적 15번 대답해요'},
  {id:'tacet10', name:'잠을 깨우다', desc:'타셋 나무늘보를 누적 10마리 쓰러뜨려요'},
  {id:'tacetQuiet15', name:'쉼표를 지키는 연주자', desc:'타셋 나무늘보가 tacet 하는 동안 현을 하나도 안 켜고 누적 15번 버텨요'},
  {id:'rubato10', name:'느리게, 빠르게', desc:'루바토 카멜레온을 누적 10마리 쓰러뜨려요'},
  {id:'rubatoDodge15', name:'흔들리는 박자 읽기', desc:'루바토 카멜레온의 혀를 한 번도 안 맞고 누적 15번 피해요'},
  {id:'cluster10', name:'화음 덩어리 풀기', desc:'클러스터 고릴라를 누적 10마리 쓰러뜨려요'},
  {id:'clusterGap15', name:'빈 건반 찾기', desc:'클러스터 고릴라의 건반 기둥 사이 빈자리에 서서 누적 15번 피해요'},
  {id:'hemDodge15', name:'3박자 피하기', desc:'헤미올라 메뚜기의 세 번 쿵을 한 번도 안 맞고 누적 15번 피해요'},
  {id:'volta10', name:'두 번째 마침', desc:'볼타 사슴벌레를 누적 10마리 쓰러뜨려요'},
  {id:'voltaDodge15', name:'1.과 2. 사이', desc:'볼타 사슴벌레의 1번·2번 마침 내리찍기를 한 번도 안 맞고 누적 15번 피해요'},
  {id:'stretto10', name:'그림자 걷기 끝', desc:'스트레토 거미를 누적 10마리 쓰러뜨려요'},
  {id:'strDodge15', name:'내 발자국에 안 잡혀', desc:'스트레토 거미가 띄운 내 그림자에게 한 번도 안 잡히고 누적 15번 버텨요'},
  {id:'harmDodge15', name:'낮게, 더 낮게', desc:'하모닉스 잠자리의 머리 위 배음 줄을 한 번도 안 맞고 누적 15번 피해요'},
  {id:'dimDodge15', name:'고리 밖으로', desc:'디미누엔도 박쥐의 오므라드는 소리 고리를 한 번도 안 맞고 누적 15번 피해요'},
  {id:'obl10', name:'해파리 잠재우기', desc:'오블리가토 해파리를 누적 10마리 쓰러뜨려요'},
  {id:'oblDodge15', name:'방울 따돌리기', desc:'오블리가토 해파리의 쫓아오는 음표 방울을 한 번도 안 맞고 누적 15번 따돌리거나 베어요'},
  {id:'lion10', name:'사자 잠재우기', desc:'포르티시모 사자를 누적 10마리 쓰러뜨려요'},
  {id:'ffDodge15', name:'함성 위로 껑충', desc:'포르티시모 사자의 땅울림을 한 번도 안 맞고 누적 15번 뛰어넘어요'},
  {id:'invert10', name:'거울 깨기', desc:'전위 거울새를 누적 10마리 쓰러뜨려요'},
  {id:'invCalm15', name:'거꾸로도 침착하게', desc:'좌우가 뒤바뀐 동안 한 번도 안 다치고 누적 15번 버텨요'},
  {id:'legato10', name:'이음줄 끊기', desc:'레가토 문어를 누적 10마리 쓰러뜨려요'},
  {id:'legDodge15', name:'끌려가지 않기', desc:'레가토 문어의 이음줄에 한 번도 안 잡히고 누적 15번 버텨요'},
  {id:'ferm10', name:'올빼미 재우기', desc:'페르마타 올빼미를 누적 10마리 쓰러뜨려요'},
  {id:'fermStill15', name:'늘임표처럼', desc:'페르마타 올빼미가 지켜보는 동안 한 번도 안 움직이고 누적 15번 버텨요'},
  {id:'tutti8', name:'모두 함께', desc:'투티 표지에 누적 8번 닿아요'},
  {id:'tuttiHit40', name:'합주의 울림', desc:'투티로 둘레 적을 누적 40번 울려요'},
  {id:'attacca8', name:'쉼 없이 이어서', desc:'아타카 표지에 누적 8번 닿아요'},
  {id:'fp8', name:'세게, 곧 여리게', desc:'포르테피아노 표지에 누적 8번 닿아요'},
  {id:'mrd8', name:'잦아드는 소리', desc:'모렌도 표지에 누적 8번 닿아요'},
  {id:'mrdHit30', name:'숨 고르게 끝내기', desc:'모렌도로 이미 다친 적에게 활질을 누적 30번 더 세게 넣어요'},
  {id:'mst8', name:'당당한 입장', desc:'마에스토소 표지에 누적 8번 닿아요'},
  {id:'trq8', name:'고요한 마음', desc:'트란퀼로 표지에 누적 8번 닿아요'},
  {id:'trqHit30', name:'잔잔한 활', desc:'트란퀼로가 켜진 채 4초 넘게 안 맞고 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'anm8', name:'신바람', desc:'아니마토 표지에 누적 8번 닿아요'},
  {id:'dvs8', name:'여럿이 함께', desc:'디비지 표지에 누적 8번 닿아요'},
  {id:'bta8', name:'박자에 몸을 싣고', desc:'바투타 표지에 누적 8번 닿아요'},
  {id:'seg8', name:'이어지는 현', desc:'세궤 표지에 누적 8번 닿아요'},
  {id:'fzd8', name:'힘주어 첫 박', desc:'포르찬도 표지에 누적 8번 닿아요'},
  {id:'pun8', name:'활 끝의 감각', desc:'아 푼타 표지에 누적 8번 닿아요'},
  {id:'punHit30', name:'닿을락 말락', desc:'아 푼타가 켜진 채 곁에 적을 붙이지 않고 그은 활질로 누적 30번 맞혀요'},
  {id:'rtg8', name:'거꾸로 읽는 악보', desc:'레트로그레이드 표지에 누적 8번 닿아요'},
  {id:'rtgHit30', name:'뒤돌아 베기', desc:'레트로그레이드가 켜진 채 지나온 쪽(왼쪽)을 보고 그은 활질로 누적 30번 맞혀요'},
  {id:'pnt8', name:'브리지 곁으로', desc:'술 폰티첼로 표지에 누적 8번 닿아요'},
  {id:'pntHit30', name:'긁듯이 바짝', desc:'술 폰티첼로가 켜진 채 적에게 바짝 붙어 그은 활질로 누적 30번 맞혀요'},
  {id:'fzdHit30', name:'첫 활에 실린 힘', desc:'포르찬도가 켜진 채 이어 긋기의 첫 활질로 적을 누적 30번 맞혀요'},
  {id:'segHit30', name:'끊김 없는 연주', desc:'세궤가 켜진 채 음파나 화살 바로 뒤 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'btaHit30', name:'박마다 한 획', desc:'바투타가 켜진 채 박이 울릴 때 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'dvsHit30', name:'나눠 그어도 세게', desc:'디비지가 켜진 채 곁에 적이 셋 넘을 때 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'anmHit30', name:'기세를 몰아', desc:'아니마토가 켜진 채 적을 쓰러뜨린 뒤 2초 안에 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'dlr8', name:'아픈 노래', desc:'돌로레 표지에 누적 8번 닿아요'},
  {id:'dlrHit30', name:'아픔을 노래로', desc:'돌로레가 켜진 채 맞은 뒤 2초 안에 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'solo8', name:'독주 무대', desc:'솔로 표지에 누적 8번 닿아요'},
  {id:'soloHit30', name:'하나씩 차례로', desc:'솔로가 켜진 채 곁에 적이 하나뿐일 때 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'gio8', name:'통통 튀는 활', desc:'지오코소 표지에 누적 8번 닿아요'},
  {id:'gioHit30', name:'내려앉으며 한 획', desc:'지오코소가 켜진 채 착지 직후 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'fur8', name:'불붙은 활', desc:'푸리오소 표지에 누적 8번 닿아요'},
  {id:'furHit30', name:'벼랑 끝 연주', desc:'푸리오소가 켜진 채 체력이 절반 아래일 때 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'mstHit30', name:'흠 없는 활', desc:'마에스토소가 켜진 채 체력이 가득할 때 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'agt8', name:'들뜬 걸음', desc:'아지타토 표지에 누적 8번 닿아요'},
  {id:'agtHit30', name:'달리며 긋는 활', desc:'아지타토가 켜진 채 달리며 그은 활질로 적을 누적 30번 맞혀요'},
  {id:'dol8', name:'부드럽게, 달콤하게', desc:'돌체 표지에 누적 8번 닿아요'},
  {id:'dolHeal20', name:'달콤한 숨', desc:'돌체로 활질하며 체력을 누적 20번 채워요'},
  {id:'mrq8', name:'또렷하게 찍기', desc:'마르카토 표지에 누적 8번 닿아요'},
  {id:'mrqHit30', name:'강세 화살', desc:'마르카토로 세진 E현 화살을 누적 30번 맞혀요'},
  {id:'grv8', name:'무겁게, 깊게', desc:'그라베 표지에 누적 8번 닿아요'},
  {id:'grvHit30', name:'뿌리 내린 활', desc:'그라베로 땅에 버티고 서서 누적 30번 베어요'},
  {id:'fpHit30', name:'첫 한 방의 무게', desc:'포르테피아노로 아직 안 맞은 적에게 누적 30번 첫 한 방을 넣어요'},
  {id:'attacca30', name:'끊김 없는 악장', desc:'아타카로 적을 쓰러뜨려 활 대기를 누적 30번 풀어요'},
  {id:'port8', name:'미끄러지는 활', desc:'포르타멘토 표지에 누적 8번 닿아요'},
  {id:'portHit30', name:'스르륵 베기', desc:'포르타멘토로 미끄러져 들어가며 적을 누적 30번 베어요'},
  {id:'spic8', name:'통통 튀는 활', desc:'스피카토 표지에 누적 8번 닿아요'},
  {id:'spicHit30', name:'공중 줄타기', desc:'스피카토로 공중에서 적을 베고 튀어 오르기를 누적 30번 해요'},
  {id:'pes8', name:'무거운 활', desc:'페산테 표지에 누적 8번 닿아요'},
  {id:'pesHit30', name:'휘청휘청', desc:'페산테로 적을 누적 30번 휘청이게 해요'},
  {id:'mart8', name:'쿵쿵 발소리', desc:'마르텔라토 표지에 누적 8번 닿아요'},
  {id:'martHit30', name:'망치처럼 착지', desc:'마르텔라토 착지로 적을 누적 30번 울려요'},
  {id:'rinf8', name:'힘주어 한 번 더', desc:'린포르찬도 표지에 누적 8번 닿아요'},
  {id:'rfHit40', name:'세 번째 활의 힘', desc:'린포르찬도가 켜진 동안 3번째 활질로 적을 누적 40번 베어요'},
  {id:'acnt8', name:'힘주어 연주', desc:'악센트 표지에 누적 8번 닿아요'},
  {id:'acntHit30', name:'예고 끊기 명수', desc:'악센트가 켜진 채 예고 중인 적을 누적 30번 때려요'},
  {id:'cad8', name:'즉흥 연주', desc:'카덴차 표지에 누적 8번 닿아요'},
  {id:'cadShot60', name:'화려한 카덴차', desc:'카덴차가 켜진 동안 고음 화살을 누적 60번 쏴요'},
  {id:'ten8', name:'길게 끌어', desc:'테누토 표지에 누적 8번 닿아요'},
  {id:'tenFar40', name:'끝까지 닿는 활', desc:'테누토가 켜진 동안 원래 활질이 안 닿던 거리의 적을 누적 40번 베어요'},
  {id:'breath40', name:'숨 고르고 울려', desc:'숨표가 켜진 동안 A현 공명을 누적 40번 켜요'},
  {id:'vibHit40', name:'넓게 울려', desc:'비브라토로 넓어진 공명 끝자락에 적을 누적 40번 맞혀요'},
  {id:'sost8', name:'떠 있는 소리', desc:'소스테누토 표지를 누적 8번 켜요'},
  {id:'sosJump30', name:'한 번 더 위로', desc:'소스테누토로 덤 점프를 누적 30번 해요'},
  {id:'coda8', name:'끝맺음 표지', desc:'코다 표지를 누적 8번 켜요'},
  {id:'codaHeal10', name:'마무리가 좋으면', desc:'코다로 체력을 누적 10번 채워요'},
  {id:'trem8', name:'떨리는 활', desc:'트레몰로 표지를 누적 8번 켜요'},
  {id:'trem200', name:'쉬지 않는 화살', desc:'트레몰로로 저절로 E현 화살을 누적 200발 쏴요'},
  {id:'tremKill30', name:'떨림의 비', desc:'트레몰로 화살로 적을 누적 30마리 쓰러뜨려요'},
  {id:'stcKill30', name:'끊어 치는 활', desc:'스타카토가 켜진 채 적을 누적 30마리 쓰러뜨려요'},
  {id:'bis8', name:'앙코르!', desc:'앙코르 표지를 누적 8번 켜요'},
  {id:'bis60', name:'한 번 더, 한 번 더', desc:'앙코르 동안 음표 조각을 누적 60개 더 받아요'},
  {id:'ost10', name:'되풀이 끝', desc:'오스티나토 딱정벌레를 누적 10마리 쓰러뜨려요'},
  {id:'ostDodge15', name:'박자 맞춰 폴짝', desc:'오스티나토 딱정벌레가 굴린 음표 세 개를 하나도 안 맞고 누적 15번 넘어요'},
  {id:'rtn10', name:'돌림노래 끝', desc:'리토르넬로 앵무새를 누적 10마리 쓰러뜨려요'},
  {id:'rtnDodge15', name:'갔다 와도 휙', desc:'리토르넬로 앵무새의 되돌아오는 음표를 두 번 다 넘어 누적 15번 피해요'},
  {id:'ricDuck10', name:'물수제비 그만', desc:'리코셰 오리를 누적 10마리 쓰러뜨려요'},
  {id:'ricDodge15', name:'통통 넘기', desc:'리코셰 오리가 튕겨 보낸 물수제비 돌을 맞지 않고 누적 15번 넘겨요'},
  {id:'subito10', name:'숨은 그림 찾기', desc:'수비토 카멜레온을 누적 10마리 찾아 쓰러뜨려요'},
  {id:'subDodge15', name:'혀끝 피하기', desc:'수비토 카멜레온의 혀를 뛰어넘어 누적 15번 피해요'},
  {id:'marc10', name:'덩굴 걷기', desc:'마르카토 덩굴을 누적 10개 걷어 내요'},
  {id:'marcDodge15', name:'발밑을 조심', desc:'마르카토 덩굴이 발밑에 솟게 한 가시를 누적 15번 비켜 피해요'},
  {id:'hedge10', name:'가시 다듬기', desc:'크레셴도 고슴도치를 누적 10마리 쓰러뜨려요'},
  {id:'crescDodge15', name:'가시 비 사이로', desc:'크레셴도 고슴도치가 흩뿌린 가시를 하나도 안 맞고 누적 15번 피해요'},
  {id:'squirrel10', name:'도토리 줍기 끝', desc:'피치카토 다람쥐를 누적 10마리 쓰러뜨려요'},
  {id:'acornDodge15', name:'톡 떨어져도 휙', desc:'피치카토 다람쥐가 던진 도토리를 가까이서 누적 15번 피해요'},
  {id:'gliss10', name:'미끄럼틀 정리', desc:'글리산도 뱀을 누적 10마리 쓰러뜨려요'},
  {id:'glissJump15', name:'쭉 미끄러져도 훌쩍', desc:'글리산도 뱀의 돌진을 뛰어 넘어 누적 15번 피해요'},
  {id:'trip10', name:'반딧불 잡기', desc:'셋잇단 반딧불을 누적 10마리 쓰러뜨려요'},
  {id:'tripDodge15', name:'세 갈래 사이로', desc:'셋잇단 반딧불의 음표 세 발을 한 발도 안 맞고 누적 15번 피해요'},
  {id:'pp10', name:'방패 요정 잠재우기', desc:'피아니시모 방패 요정을 누적 10마리 쓰러뜨려요'},
  {id:'ppPop10', name:'거품 톡톡', desc:'방패 요정이 씌운 거품을 A현 공명으로 누적 10번 터뜨려요'},
  {id:'ritFree5', name:'느려도 끝까지', desc:'구름 안에서 느려진 채로 리타르단도 구름을 누적 5마리 걷어 내요'},
  {id:'conductor8', name:'지휘봉 압수', desc:'템포 지휘봉 요정을 누적 8마리 쓰러뜨려요'},
  {id:'tempoCalm', name:'모두 제 박자로', desc:'빨라진 적이 셋 넘게 있을 때 템포 지휘봉 요정을 쓰러뜨려요'},
  {id:'clef8', name:'음자리표 수집가', desc:'높은음자리표 자석을 누적 8번 밟아요'},
  {id:'clef60', name:'끌려오는 조각들', desc:'음자리표 자석으로 음표 조각을 누적 60개 끌어와요'},
  {id:'accel8', name:'점점 빠르게', desc:'아첼레란도 기호를 누적 8번 밟아요'},
  {id:'accKill20', name:'빠른 템포의 활', desc:'아첼레란도로 빨라진 채 적을 누적 20마리 쓰러뜨려요'},
  {id:'arp40', name:'펼친 화음', desc:'아르페지오 기호로 갈래 화살을 누적 40번 쏴요'},
  {id:'arpKill10', name:'세 갈래 명중', desc:'아르페지오 갈래 화살로 적을 누적 10마리 쓰러뜨려요'},
  {id:'forte20', name:'포르티시모', desc:'포르테 기호로 세진 공격을 누적 20번 해요'},
  {id:'chord8', name:'세 음의 화음', desc:'화음 건반을 순서대로 밟아 화음을 누적 8번 울려요'},
  {id:'bench8', name:'쉬어 가는 연주', desc:'쉼표 의자에서 누적 8번 쉬어 가요'},
  {id:'benchHeal5', name:'숨 고르기', desc:'쉼표 의자에서 체력을 누적 5번 채워요'},
  {id:'tri30', name:'울림의 지휘자', desc:'트라이앵글 울림으로 적을 누적 30번 때려요'},
  {id:'tri3', name:'한 번에 세 마리', desc:'트라이앵글을 한 번 울려 적 3마리 이상을 함께 때려요'},
  {id:'mbox30', name:'태엽 감는 손', desc:'오르골이 울리는 동안 적을 누적 30마리 쓰러뜨려요'},
  {id:'sfz10', name:'불씨 끄기', desc:'스포르찬도 폭탄벌레를 누적 10마리 쓰러뜨려요'},
  {id:'sfzDodge15', name:'쾅 소리만', desc:'스포르찬도 폭탄벌레가 터질 때 물러서 누적 15번 피해요'},
  {id:'pedal8', name:'발끝의 울림', desc:'서스테인 페달을 누적 8번 밟아요'},
  {id:'susKill30', name:'길게 남는 소리', desc:'페달 울림(메아리 활질)으로 적을 누적 30마리 쓰러뜨려요'},
  {id:'snare8', name:'북채 장인', desc:'작은북을 누적 8개 터뜨려요'},
  {id:'snareFast', name:'드럼 롤', desc:'작은북을 처음 친 뒤 2.5초 안에 터뜨려요'},
  {id:'mbox5', name:'오르골 한 곡', desc:'오르골 한 번이 울리는 동안 적 5마리를 쓰러뜨려요'},
  {id:'canon10', name:'돌림노래 끝', desc:'카논 개구리를 누적 10마리 쓰러뜨려요'},
  {id:'canonDodge15', name:'엇박 피하기', desc:'따라 뛴 카논 개구리의 쿵 착지를 누적 15번 피해요'},
  {id:'tie10', name:'붙임줄 가위', desc:'붙임줄 쌍둥이를 둘 다 쓰러뜨려 누적 10쌍 끊어요'},
  {id:'tieFast5', name:'동시 타격', desc:'붙임줄 쌍둥이 둘을 1초 안에 연달아 쓰러뜨리기를 누적 5번 해요'},
  {id:'moth10', name:'약음기 치우기', desc:'약음기 나방을 누적 10마리 쓰러뜨려요'},
  {id:'muteDodge15', name:'맑은 현', desc:'약음기 나방의 회색 가루 고리를 누적 15번 빠져나가요'},
  {id:'trill10', name:'트릴 그치기', desc:'트릴 벌을 누적 10마리 쓰러뜨려요'},
  {id:'trill15', name:'음파 줄넘기', desc:'트릴 벌의 음파 줄을 누적 15번 뛰어넘어요'},
  {id:'cresc10', name:'점점 세게', desc:'크레센도 달팽이를 누적 10마리 쓰러뜨려요'},
  {id:'crescP8', name:'피아노로 끝내기', desc:'크레센도 달팽이가 커지기 전에 누적 8마리 쓰러뜨려요'},
  {id:'warp10', name:'조옮김 여행자', desc:'조옮김 포털을 누적 10번 지나요'},
  {id:'warpAll', name:'모든 조로', desc:'서로 다른 3개 스테이지에서 조옮김 포털을 지나요'},
  {id:'octave10', name:'높은 음자리', desc:'8va 옥타브 기호를 누적 10번 써요'},
  {id:'octAir15', name:'한 옥타브 위에서', desc:'8va로 높이 뛴 채 공중에서 적을 누적 15마리 쓰러뜨려요'},
  {id:'forteAll', name:'세 번 모두 크게', desc:'포르테 기호 하나로 세진 공격 세 번을 8초 안에 모두 써요'},
  {id:'hopAir12', name:'공중 스타카토', desc:'뛰어오른 스타카토 메뚜기를 공중에서 누적 12번 때려요'},
  {id:'hopper10', name:'메뚜기 잡이', desc:'스타카토 메뚜기를 누적 10마리 쓰러뜨려요'},
  {id:'ghost8', name:'쉼표 지우개', desc:'쉼표 유령을 누적 8마리 쓰러뜨려요'},
  {id:'restOn15', name:'정박의 활', desc:'쉼표 유령이 나타나는 순간 누적 15번 때려요'},
  {id:'fork8', name:'굽쇠 잠재우기', desc:'소리굽쇠 나비를 누적 8마리 떨어뜨려요'},
  {id:'forkQuick', name:'울리기 전에', desc:'음표를 떨어뜨리기 전에 소리굽쇠 나비를 3마리 잡아요'},
  {id:'hedgeBack', name:'등 뒤의 연주', desc:'공명 없이 뒤에서 쳐서 가시 고슴도치를 3마리 쓰러뜨려요'},
];
function grant(id){ if(save.ach[id]) return; save.ach[id] = Date.now(); persist(); toast(`업적 · ${ACH.find(a => a.id === id).name}`, true); sfx('ach'); }

/* ───────── 소리: 바이올린 같은 현 소리 + 잔잔한 숲 음악 ───────── */
let actx = null, master, musicG, sfxG, verb;
function audio(){
  if(actx){ if(actx.state === 'suspended') actx.resume(); return; }
  try{
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = .9; master.connect(actx.destination);
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(master);
    musicG = actx.createGain(); sfxG = actx.createGain(); musicG.connect(comp); sfxG.connect(comp);
    // 짧은 울림(숲 속 메아리)
    verb = actx.createConvolver(); const len = actx.sampleRate * 2.2, buf = actx.createBuffer(2, len, actx.sampleRate);
    for(let c = 0; c < 2; c++){ const d = buf.getChannelData(c); for(let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = buf; const vg = actx.createGain(); vg.gain.value = .32; verb.connect(vg).connect(comp);
    applyAudio();
  }catch(e){ actx = null; }
}
function applyAudio(){ if(!actx) return; musicG.gain.value = save.set.music ? .55 : 0; sfxG.gain.value = save.set.sfx ? 1 : 0; }
function env(g, t, a, peak, d){ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + a + d); }
function violin(f, dur, vol, dest, t){
  if(!actx) return; t = t || actx.currentTime;
  const o1 = actx.createOscillator(), o2 = actx.createOscillator(), lp = actx.createBiquadFilter(), g = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain();
  o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = f; o2.frequency.value = f * 1.003;
  lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .006, t + .18); lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(2600 + f, t + .06); lp.Q.value = 1.2;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .035); g.gain.setValueAtTime(vol * .8, t + dur * .6); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest || sfxG); g.connect(verb);
  for(const o of [o1, o2, lfo]){ o.start(t); o.stop(t + dur + .05); }
}
function tone(f, dur, type, vol, t, f2, dest){
  if(!actx) return; t = t || actx.currentTime; const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, .006, vol, dur); o.connect(g); g.connect(dest || sfxG); if(dest !== musicG) g.connect(verb); o.start(t); o.stop(t + dur + .05);
}
// 피치카토: 손가락으로 튕긴 짧은 현
function pizz(f, vol, dest, t){
  if(!actx) return; t = t || actx.currentTime; const o = actx.createOscillator(), o2 = actx.createOscillator(), lp = actx.createBiquadFilter(), g = actx.createGain();
  o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.01, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); o2.frequency.value = f;
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(4000, t); lp.frequency.exponentialRampToValueAtTime(500, t + .25);
  const g2 = actx.createGain(); g2.gain.value = .25; o2.connect(g2).connect(lp); o.connect(lp);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + .45);
  lp.connect(g); g.connect(dest || sfxG); g.connect(verb); o.start(t); o2.start(t); o.stop(t + .5); o2.stop(t + .5);
}
// 하모닉스: 줄을 살짝 짚은 유리 같은 높은 소리
function harm(f, dur, vol, dest, t){
  if(!actx) return; t = t || actx.currentTime;
  for(const [m, v] of [[1, 1], [2, .35], [3, .12]]){ const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f * m * (m === 2 ? 1.002 : 1); env(g, t, .008, vol * v, dur); o.connect(g); g.connect(dest || sfxG); g.connect(verb); o.start(t); o.stop(t + dur + .05); }
}
// 트레몰로: 활을 빠르게 떨어 긴장을 만드는 현
function tremolo(f, dur, vol, dest, t){
  if(!actx) return; t = t || actx.currentTime; const o = actx.createOscillator(), o2 = actx.createOscillator(), lp = actx.createBiquadFilter(), g = actx.createGain(), am = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain();
  o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * .997; lp.type = 'lowpass'; lp.frequency.value = 1600;
  lfo.type = 'square'; lfo.frequency.value = 11; lg.gain.value = .5; am.gain.value = .5; lfo.connect(lg).connect(am.gain);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(lp); o2.connect(lp); lp.connect(am).connect(g); g.connect(dest || sfxG); g.connect(verb);
  for(const x of [o, o2, lfo]){ x.start(t); x.stop(t + dur + .05); }
}
function timp(f, vol, dest, t){ if(!actx) return; t = t || actx.currentTime; tone(f * 1.5, .5, 'sine', vol, t, f, dest); const n = actx.createBufferSource(), b = actx.createBuffer(1, actx.sampleRate * .15, actx.sampleRate), d = b.getChannelData(0); for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; const fl = actx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 300; const g = actx.createGain(); env(g, t, .002, vol * .6, .15); n.connect(fl).connect(g).connect(dest || sfxG); n.start(t); }
function noise(dur, vol, type, f, t){
  if(!actx) return; t = t || actx.currentTime; const n = actx.createBufferSource(), b = actx.createBuffer(1, actx.sampleRate * dur, actx.sampleRate), d = b.getChannelData(0);
  for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; const fl = actx.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.value = f || 1200; const g = actx.createGain(); env(g, t, .004, vol, dur);
  n.connect(fl).connect(g).connect(sfxG); n.start(t);
}
function sfx(n, a){
  if(!actx || !save.set.sfx) return; const t = actx.currentTime;
  switch(n){
    case 'str':
      if(a === 'G'){ violin(NOTE.G, .5, .12); tone(NOTE.G / 2, .25, 'sine', .07); } // 낮고 따뜻한 활
      else if(a === 'D') pizz(NOTE.D, .16); // 튕겨 오르는 피치카토
      else if(a === 'A'){ violin(NOTE.A, .7, .07); harm(NOTE.A * 1.5, .9, .03); } // 울리는 공명
      else harm(NOTE.E, .5, .07); // 높고 맑은 하모닉스
      break;
    case 'echo': { const f = NOTE[a]; harm(f, 1.2, .035); harm(f * 1.5, 1.2, .025, sfxG, t + .05); harm(f * 2, 1.4, .02, sfxG, t + .1); break; } // 깨어난 발판의 화음
    case 'echoTick': tone(NOTE[a] * 2, .06, 'sine', .03); break;
    case 'hit': noise(.08, .22, 'bandpass', 1800); tone(150, .1, 'sine', .25, t, 70); break;
    case 'tick': tone(2100, .04, 'square', .025, t); tone(1400, .06, 'triangle', .03, t); break;
    case 'clang': tone(1200, .18, 'square', .05, t, 900); tone(1800, .12, 'triangle', .05); break;
    case 'kill': tone(520, .2, 'triangle', .08, t, 260); noise(.18, .12, 'highpass', 3000); break;
    case 'hurt': tone(220, .25, 'sawtooth', .09, t, 110); noise(.12, .15, 'lowpass', 600); break;
    case 'shard': tone(1568 + Math.random() * 200, .18, 'sine', .05); tone(2349, .12, 'sine', .02, t + .03); break;
    case 'sheet': [523, 659, 784, 1047].forEach((f, i) => violin(f, .5, .06, sfxG, t + i * .09)); break;
    case 'gate': [392, 494, 587, 784].forEach((f, i) => violin(f, .9, .06, sfxG, t + i * .06)); noise(.6, .05, 'highpass', 5000, t + .2); break;
    case 'wrong': tone(233, .2, 'sawtooth', .06); tone(247, .2, 'sawtooth', .06); break;
    case 'crystal': for(let i = 0; i < 6; i++) tone(2000 + Math.random() * 2500, .25, 'sine', .04, t + i * .02); noise(.3, .12, 'highpass', 4000); break;
    case 'door': tone(110, .6, 'sine', .2, t, 60); noise(.5, .1, 'lowpass', 400); break;
    case 'switch': tone(880, .15, 'square', .05); tone(1320, .2, 'triangle', .05, t + .08); break;
    case 'jump': tone(380, .08, 'sine', .03, t, 600); break;
    case 'wind': tone(196, .7, 'sine', .035, t, 262); tone(294, .7, 'triangle', .02, t + .03, 392); break;
    case 'bloom': harm(784, .5, .05); harm(1175, .6, .035, sfxG, t + .05); tone(330, .2, 'sine', .12, t, 880); break;
    case 'land': noise(.06, .06, 'lowpass', 300); break;
    case 'relic': [196, 294, 440, 659, 880].forEach((f, i) => violin(f, 1.6, .07, sfxG, t + i * .12)); break;
    case 'lamp': violin(587, .8, .06); violin(880, .8, .04, sfxG, t + .1); break;
    case 'ach': [784, 988, 1175].forEach((f, i) => tone(f, .3, 'triangle', .06, t + i * .07)); break;
    case 'boss': tone(55, 1.4, 'sawtooth', .18, t, 40); noise(1.2, .12, 'lowpass', 300); break;
    case 'root': noise(.35, .25, 'lowpass', 500); tone(80, .3, 'sine', .25, t, 45); break;
    case 'timp': tone(70, .45, 'sine', .32, t, 42); tone(140, .18, 'triangle', .08, t, 90); noise(.12, .12, 'lowpass', 700); break;
    case 'warn': tone(660, .1, 'square', .03); tone(660, .1, 'square', .03, t + .15); break;
    case 'wave': tone(220, .4, 'sine', .12, t, 440); noise(.35, .06, 'bandpass', 900); break;
    case 'arrow': tone(1800, .12, 'triangle', .05, t, 2600); break;
    case 'die': [440, 370, 294, 220].forEach((f, i) => violin(f, .5, .06, sfxG, t + i * .12)); break;
    case 'clear': [392, 494, 587, 784, 988].forEach((f, i) => violin(f, 1.2, .07, sfxG, t + i * .1)); break;
    case 'ui': tone(880, .06, 'sine', .04); break;
  }
}
const vib = p => { if(save.set.vib && navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} };
// 숲 음악: 느린 화음 + 피치카토 아르페지오, 스테이지마다 조가 달라요
const KEYS = [[55, [0, 3, 7, 10], [0, 5, 8, 12]], [57, [0, 4, 7, 11], [5, 9, 12, 16]], [53, [0, 4, 7, 9], [7, 11, 14, 17]], [52, [0, 3, 7, 10], [8, 12, 15, 19]], [50, [0, 3, 7, 10], [3, 7, 10, 14]], [48, [0, 3, 6, 10], [1, 5, 8, 13]]];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const Music = {on:false, next:0, step:0, key:0, timer:null, boss:false,
  start(k){ this.key = k; if(!actx || this.on) return; this.on = true; this.next = actx.currentTime + .1; this.step = 0; this.timer = setInterval(() => this.tick(), 120); },
  stop(){ this.on = false; clearInterval(this.timer); },
  tick(){ if(!actx || !this.on) return; const spb = this.boss ? (boss && boss.phase === 2 ? .2 : .25) : .42; while(this.next < actx.currentTime + .4){ const t = this.next, s = this.step++, [root, ch1, ch2] = KEYS[this.key % KEYS.length], ch = Math.floor(s / 16) % 2 ? ch2 : ch1;
      if(s % 16 === 0) for(const n of ch) { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = mtof(root + n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + 1.2); g.gain.linearRampToValueAtTime(0, t + spb * 16); o.connect(g); g.connect(musicG); g.connect(verb); o.start(t); o.stop(t + spb * 16 + .1); }
      if([0, 3, 6, 8, 11, 14].includes(s % 16)){ const n = ch[(s * 7) % 4] + 12 + (s % 32 > 15 ? 0 : 12); tone(mtof(root + n), .5, 'triangle', .028, t, null, musicG); }
      if(this.boss){ // 보스: 낮은 피치카토 오스티나토 + 팀파니 + 트레몰로
        const ph2 = boss && boss.phase === 2, ost = [0, 0, 7, 0, 3, 0, 7, 10];
        if(s % 2 === 0) pizz(mtof(root - 12 + ost[(s / 2) % 8]), .09, musicG, t);
        if(s % 8 === 0) timp(mtof(root - 24), .16, musicG, t); if(ph2 && s % 8 === 4) timp(mtof(root - 17), .12, musicG, t);
        if(s % 16 === 0) tremolo(mtof(root + (ph2 ? 15 : 12)), spb * 15, ph2 ? .02 : .014, musicG, t);
      } else if(s % 8 === 0) pizz(mtof(root - 12 + ch[0]), .05, musicG, t); // 숲: 부드러운 낮은 피치카토
      if(!this.boss && Math.random() < .045){ const bf = 2400 + Math.random() * 1400; tone(bf, .07, 'sine', .012, t, bf * 1.3, musicG); tone(bf * 1.1, .06, 'sine', .01, t + .09, bf * 1.4, musicG); } // 새소리
      if(s % 32 === 30 && !this.boss) violin(mtof(root + ch[2] + 12), spb * 6, .022, musicG, t);
      this.next += spb; } }
};

/* ───────── 화면 크기 ───────── */
const cv = $('cv'); let ctx = cv.getContext('2d'), W = 0, H = 0, DPR = 1, S = 40;
function resize(){
  DPR = Math.min(window.AutoQ ? AutoQ.cap('echo', 2) : 2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  S = clamp(Math.min(H / 11.5, W / 9.5), 30, 64);
}
addEventListener('resize', resize); resize();

/* ───────── 상태 ───────── */
let state = 'title', st = null, L = null, P = null, foes = [], items = [], fx = [], rings = [], shots = [], quakes = [], texts = [], boss = null, cam = {x:0, y:0}, shake = 0, T = 0;
let tileState = null; // 칸 상태: 수정·문·울림문
const keys = {}, btn = {L:false, R:false};
function tileAt(x, y){ if(x < 0 || x >= L.w) return '#'; if(y < 0 || y >= ROWS) return ' '; return L.g[y][x]; }
function solidCh(ch){ return ch === '#' || ch === 'V' || ch === 'H' || ch === 'C' || ch === 'B' || ch === 'W'; }
function echoOn(ch){ return 'gdae'.includes(ch) && L.echo[ch] > 0; }
// 최고 기록 유령: 가장 빨랐던 길을 반투명하게 함께 달려요
const GHOST_KEY = si => 'stringecho.ghost.' + si;
let ghost = null, ghostRec = null;
function loadGhost(si){ try{ const g = JSON.parse(localStorage.getItem(GHOST_KEY(si)) || 'null'); return g && g.p && g.p.length ? g : null; }catch(e){ return null; } }
function recordGhost(){ if(!ghostRec || st.t < ghostRec.next) return; ghostRec.next += 1 / 15; ghostRec.p.push(Math.round(P.x * 100) / 100, Math.round(P.y * 100) / 100, P.face); }
function ghostAt(t){ if(!ghost) return null; const p = ghost.p, i = Math.floor(t * 15), n = p.length / 3; if(i >= n - 1) return null; const k = t * 15 - i, a = i * 3, b = a + 3; return {x:p[a] + (p[b] - p[a]) * k, y:p[a + 1] + (p[b + 1] - p[a + 1]) * k, f:p[a + 2]}; }
function drawGhost(){
  const g = ghostAt(st.t); if(!g) return; const [sx, sy] = world2screen(g.x, g.y);
  if(sx < -S * 3 || sx > W + S * 3) return;
  ctx.save(); ctx.globalAlpha = .42; glow(sx, sy - S * 1.1, S * 1.9, 'rgba(140,190,255,.45)');
  ctx.translate(sx, sy); ctx.scale(g.f * S / 40, S / 40); ctx.fillStyle = '#7FB2FF';
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(14, -34, 15, -16); ctx.quadraticCurveTo(0, -12, -15, -17); ctx.quadraticCurveTo(-13, -34, 0, -46); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -50, 9.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -54); ctx.quadraticCurveTo(-4, -66, -14, -70); ctx.quadraticCurveTo(2, -66, 8, -56); ctx.fill();
  ctx.fillRect(-5, -20, 3.5, 18); ctx.fillRect(2, -20, 3.5, 18);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = .8; ctx.fillStyle = '#D6E6FF'; ctx.font = `600 ${Math.round(S * .32)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('최고 기록', sx, sy - S * 2.05); ctx.restore();
}
function startStage(si, weekly){
  audio(); st = {si, def:STAGES[si], weekly:!!weekly, t:0, shards:0, sheets:[], deaths:0, hits:0, kills:[], done:false, bossHit:0};
  const D = st.def;
  L = {bloom:{}, w:D.w, g:D.rows.map(r => r.split('')), echo:{g:0, d:0, a:0, e:0}, gates:D.gates.map(g => ({...g, prog:0, open:0, solved:false})), lamps:[], cave:!!D.cave, doorOpen:0};
  if(L.cave) for(let x = 0; x < L.w; x++){ L.g[0][x] = '#'; if(Math.sin(x * .7) + Math.sin(x * .23) > .6) L.g[1][x] = '#'; }
  ghost = !weekly && save.set.ghost ? loadGhost(si) : null; ghostRec = weekly ? null : {next:0, p:[]};
  foes = []; items = []; fx = []; rings = []; shots = []; quakes = []; texts = []; boss = null; let sN = 0, bN = 0, wN = 0, oN = 0, tN = 0; let gN = 0, jN = 0, tjN = 0, cN = 0, yN = 0, xN = 0, kxN = 0, eN = 0, iN = 0;
  let start = [2, 10];
  for(let y = 0; y < ROWS; y++) for(let x = 0; x < L.w; x++){
    const ch = L.g[y][x]; let clear = true;
    if(ch === 'P') start = [x, y];
    else if(ch === 'n') items.push({k:'n', x:x + .5, y:y + .5});
    else if(ch === '*'){ const id = items.filter(i => i.k === '*').length; items.push({k:'*', x:x + .5, y:y + .5, id, got:!!(save.stages[si] && save.stages[si].sheets && save.stages[si].sheets[id])}); }
    else if(ch === 'h') items.push({k:'h', x:x + .5, y:y + .5});
    else if(ch === 'R') items.push({k:'R', x:x + .5, y:y + .4, abil:D.relic});
    else if(ch === 'X') items.push({k:'X', x:x + .5, y:y + 1});
    else if(ch === 'K') L.lamps.push({x:x + .5, y:y + 1, lit:false});
    else if(ch === 'S') items.push({k:'S', x:x + .5, y:y + .5, lit:false});
    else if('swbotk'.includes(ch)){ let k = ch; if(k === 's' && si >= 2 && !D.bonus && (sN++ % 2 === 0)) k = 'k'; if(k === 's' && si >= 1 && !D.bonus && (jN++ % 2 === 0)) k = 'j'; if(k === 's' && si >= 1 && !D.bonus) k = 'c'; if(k === 't' && si >= 3 && !D.bonus && (tN++ % 2 === 0)) k = 'm'; if(k === 't' && si >= 1 && !D.bonus && (tjN++ % 3 === (si >= 2 ? 0 : 1))) k = 'j'; if(k === 'b' && si >= 2 && !D.bonus){ const bi = bN++; if(bi % 2 === 0) k = 'r'; else if(si >= 3) k = 'p'; } if(k === 'w' && si >= 2 && !D.bonus && (wN++ % 2 === 1)) k = 'q'; if(k === 'w' && si >= 3 && !D.bonus && wN % 4 === 1) k = 'h'; if(k === 'w' && si >= 2 && !D.bonus && (cN++ % 2 === 0)) k = 'c'; if(k === 'o' && si >= 2 && !D.bonus){ if(oN++ % 2 === 0) k = 'u'; else if(si >= 3) k = 'v'; } if(k === 'q' && si >= 3 && !D.bonus && (gN++ % 2 === 0)) k = 'g'; if((k === 'o' && si >= 1 || k === 'u' && si >= 3) && !D.bonus && (yN++ % 2 === 0)) k = 'y'; if(k === 'b' && si >= 1 && !D.bonus) k = 'l'; if(k === 't' && si >= 1 && !D.bonus && (xN++ % 3 === 2)) k = 'x'; if(k === 'k' && si >= 3 && !D.bonus && (kxN++ % 2 === 0)) k = 'x'; if(((k === 't' && si === 1) || (k === 'r' && si >= 2)) && !D.bonus && (eN++ % 2 === 0)) k = 'e'; if(k === 'c' && si >= 2 && !D.bonus && (iN++ % 2 === 0)) k = 'i'; if(k === 'm' && si >= 4 && !D.bonus && (iN++ % 2 === 1)) k = 'i'; spawn(k, x + .5, y + 1); } // 3스테이지부터 가시 이끼 둘 중 하나는 북 두꺼비
    else if(ch === 'Z') L.bossAt = x;
    else clear = false;
    if(clear) L.g[y][x] = ' ';
  }
  L.pipes = []; // 오르간 관: 맨 위 칸에서 바람 기둥이 7칸 위로 솟아요
  for(let y = 0; y < ROWS; y++) for(let x = 0; x < L.w; x++) if(L.g[y][x] === 'V' && (y === 0 || L.g[y - 1][x] !== 'V')){ let top = y - 1, n = 0; while(top >= 0 && n < 7 && !solidCh(L.g[top][x])){ top--; n++; } L.pipes.push({x, y, top:top + 1, ph:(x * .37) % 3.2, on:0}); }
  placePendulums(si); placeSecrets(si); placeRings(si); placeBeats(si); placeLifts(si); placeHarps(si); placeBubbles(si); placeEchoes(si); placePads(si); placeCrumbs(si); placeZips(si); placeBells(si); placeRSpikes(si); placeDaCapo(si); placeConductors(si); placeRits(si); placeTacets(si); placeCalls(si); placeBatts(si); placeLacs(si); placeLegs(si); placeMotos(si); placeSwallows(si); placeRams(si); placePengs(si); placeCranes(si); placeFrogs(si); placeBadgers(si); placeBeavers(si); placeFoxes(si); placeBoars(si); placeMagpies(si); placeGuards(si); placeTrips(si); placeGliss(si); placeAcorns(si); placeDbows(si); placeHedges(si); placeMarcs(si); placeSubs(si); placeRics(si); placeRtns(si); placeOsts(si); placeFerms(si); placeLegatos(si); placeInverts(si); placeLions(si); placeObls(si); placeDims(si); placeHarms(si); placeStrs(si); placeVoltas(si); placeHems(si); placeClusters(si); placeRubatos(si); placeSottos(si); placeIces(si); placeGlasses(si); placeFortes(si); placeOctaves(si); placeWarps(si); placeChords(si); placeBenches(si); placeTris(si); placeMboxes(si); placeSnares(si); placePedals(si); placeArps(si); placeAccels(si); placeClefs(si); placeBises(si); placeStaccs(si); placeTrems(si); placeCodas(si); placeSosts(si); placeVibs(si); placeBreaths(si); placeTenutos(si); placeCadenzas(si); placeAcnts(si); placeTuttis(si); placeRinfs(si); placeMarts(si); placePess(si); placeSpics(si); placePorts(si); placeAtcs(si); placeFps(si); placeGrvs(si); placeMrqs(si); placeMrds(si); placeDols(si); placeAgts(si); placeMsts(si); placeFurs(si); placeGios(si); placeSolos(si); placeDlrs(si); placeTrqs(si); placeAnms(si); placeDvss(si); placeBtas(si); placeSegs(si); placeFzds(si); placePnts(si); placeRtgs(si); placePuns(si); placeCannons(si);
  const hp = 5 + save.up.hp;
  P = {x:start[0] + .5, y:start[1] + 1, vx:0, vy:0, face:1, onG:true, coyote:0, buf:0, jumps:0, hp:st.weekly ? 1 : hp, maxHp:st.weekly ? 1 : hp, inv:0, atkT:0, combo:0, comboT:0, cd:{G:0, A:0, E:0}, run:0, land:0, spawn:[start[0] + .5, start[1] + 1], safe:[start[0] + .5, start[1] + 1], dead:0, scarf:[]};
  for(let i = 0; i < 10; i++) P.scarf.push({x:P.x, y:P.y - 1.1, px:P.x, py:P.y - 1.1});
  cam.x = P.x; cam.y = 9;
  state = 'play'; setHud(true); showScreen(null); updateHud();
  Music.boss = false; Music.stop(); if(save.set.music) Music.start(si);
  save.stats.plays++; persist();
  const tips = [['move', IS_TOUCH ? '왼쪽 단추로 걷고, D(도약)로 뛰어요. G(활)로 적을 그어요.' : '← → 로 걷고 스페이스나 S로 뛰어요. A키가 G현(활)이에요.'], ['gate', '울림문 앞에서는 위에 보이는 순서대로 현을 켜요.']];
  if(si === 0 && !save.seenTip.move){ save.seenTip.move = 1; setTimeout(() => toast(tips[0][1], true), 600); }
  $('hStage').textContent = (st.weekly ? '이번 주 · ' : '') + D.name;
}
// 숨은 울림 상자: 2스테이지부터 땅 위 빈칸에 둘 숨어 있어요. A현 공명이 닿으면 드러나요
function placeSecrets(si){
  const D = STAGES[si]; if(si < 1) return; const n = 2;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  for(let k = 0; k < n; k++){
    const a = Math.floor(L.w * (.08 + k * .45)), b = Math.floor(L.w * (.5 + k * .42)); let pickX = -1;
    for(let t = 0; t < 200 && pickX < 0; t++){ const x = a + Math.floor(hash(si * 13 + k, t * 7 + 1) * (b - a)), g = groundAt(x); if(g < 4) continue;
      if(groundAt(x - 1) !== g || groundAt(x + 1) !== g) continue; if(tileAt(x, g - 1) !== ' ' || tileAt(x, g - 2) !== ' ' || tileAt(x, g - 3) !== ' ') continue;
      if(L.bossAt && x > L.bossAt - 4) continue; if(items.some(i => Math.abs(i.x - x) < 3 && Math.abs(i.y - g) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || foes.some(f => Math.abs(f.x - x) < 3)) continue;
      if(L.pends && L.pends.some(p => Math.abs(p.x - x) < 5)) continue; pickX = x;
      items.push({k:'Q', x:x + .5, y:g - .5, hid:true, rev:0, id:k}); }
  }
}
// 하프 줄: 2스테이지부터 구덩이 위에 팽팽한 줄이 걸려 있어요. 밟으면 퉁 하고 높이 튕겨요
const HARP_NOTES = [392, 440, 494, 587, 659];
function placeHarps(si){
  L.harps = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 1 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  let last = -99;
  for(let x = 8; x < L.w - 8 && L.harps.length < 3; x++){
    if(x - last < 24 || (L.bossAt && x > L.bossAt - 6) || (L.beatZ || []).some(z => x > z.x0 - 4 && x < z.x1 + 4) || (L.lifts || []).some(l => x > l.a - 4 && x < l.b + LIFT_W + 4)) continue; const g = groundAt(x - 1); if(g < 5 || !pit(x, g)) continue;
    let w = 0; while(w < 13 && pit(x + w, g)) w++; const g2 = groundAt(x + w); if(w < 2 || w > 12 || g2 < 0 || Math.abs(g2 - g) > 3 || tileAt(x + w, g2 - 1) === '^') continue;
    let clear = true; for(let dx = 0; dx < w && clear; dx++) for(let y = g - 2; y < g; y++) if(solidCh(tileAt(x + dx, y))){ clear = false; break; } if(!clear) continue;
    L.harps.push({x0:x - .05, x1:x + w + .05, y:g - .02, sag:0, ph:0, n:L.harps.length}); last = x + w; x += w;
  }
}
// 박자 발판: 구덩이 위 두 칸짜리 발판이 박자(1.4초)마다 번갈아 나타나요. 사라지기 전에 깜빡여요
const BEAT_T = 1.4;
function placeBeats(si){
  L.beats = []; L.beatZ = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 1 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  let last = -99;
  for(let x = 10; x < L.w - 8 && L.beatZ.length < 2; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 6)) continue; const g = groundAt(x - 1); if(g < 5 || !pit(x, g)) continue;
    let w = 0; while(w < 13 && pit(x + w, g)) w++; const g2 = groundAt(x + w); if(w < 4 || w > 12 || g2 < 0 || Math.abs(g2 - g) > 2) continue;
    let clear = true; for(let dx = -1; dx <= w && clear; dx++) for(let y = g - 5; y <= g; y++){ const c = tileAt(x + dx, y); if((y < g && solidCh(c)) || 'gdae='.includes(c) && c !== ' ' && c){ clear = false; break; } } if(!clear) continue;
    const z = {x0:x, x1:x + w, y:g, n:L.beatZ.length, on:false}; L.beatZ.push(z);
    for(let k = 0; k * 2 < w; k++) L.beats.push({x0:x + k * 2 + .04, x1:Math.min(x + w, x + k * 2 + 2) - .04, y:g, grp:k % 2, z});
    last = x + w; x += w;
  }
}
const beatOn = b => (Math.floor(T / BEAT_T) % 2) === b.grp, beatLeft = () => BEAT_T - (T % BEAT_T);
function stepBeats(dt, py0){
  if(!L.beats || !L.beats.length || P.dead > 0) return;
  for(const b of L.beats){ if(!beatOn(b)) continue;
    if(P.vy >= 0 && P.x > b.x0 - .2 && P.x < b.x1 + .2 && py0 <= b.y + .05 && P.y >= b.y - .05){ if(!P.onG && P.vy > 4){ P.land = .15; sfx('land'); } P.y = b.y; P.vy = 0; P.onG = true; b.z.on = true; } }
  for(const z of L.beatZ){ if(z.on && P.onG && P.x > z.x1 + .2){ z.on = false; if(!z.done){ z.done = true; save.stats.beatCross = (save.stats.beatCross || 0) + 1; if(save.stats.beatCross >= 10) grant('beat10'); texts.push({x:P.x, y:P.y - 1.6, s:'박자 맞춰 건넜어요!', c:'#FFD27A', t:.9}); } }
    if(z.on && P.x < z.x0 - .5) z.on = false;
    if(!save.seenTip.B && Math.abs(P.x - z.x0) < 7 && !st.weekly) tip('B'); }
}
function drawBeats(){
  if(!L.beats || !L.beats.length) return; ctx.save(); const left = beatLeft(), blink = left < .38 && Math.sin(T * 40) > 0;
  for(const b of L.beats){ const [ax, ay] = world2screen(b.x0, b.y), [bx] = world2screen(b.x1, b.y); if(bx < -S || ax > W + S) continue; const on = beatOn(b), w = bx - ax;
    if(on){ ctx.globalAlpha = blink ? .45 : 1; glow(ax + w / 2, ay + S * .1, S * 1.1, b.grp ? 'rgba(255,159,28,.28)' : 'rgba(90,200,250,.28)'); ctx.fillStyle = b.grp ? '#FF9F1C' : '#5AC8FA'; roundRect(ax, ay, w, S * .26, S * .12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(ax + S * .12, ay + S * .05, w - S * .24, S * .05); ctx.fillStyle = INK; ctx.font = `800 ${Math.round(S * .3)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♩', ax + w / 2, ay - S * .08); ctx.globalAlpha = 1; }
    else { ctx.strokeStyle = b.grp ? 'rgba(255,159,28,.55)' : 'rgba(90,200,250,.55)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); roundRect(ax, ay, w, S * .26, S * .12); ctx.stroke(); ctx.setLineDash([]);
      const k = 1 - left / BEAT_T; ctx.fillStyle = b.grp ? 'rgba(255,159,28,.35)' : 'rgba(90,200,250,.35)'; ctx.fillRect(ax + 2, ay + S * .2, (w - 4) * k, S * .05); } }
  ctx.restore();
}
// 울림 방울: 2스테이지부터 하프·박자 발판이 없는 구덩이 위에 떠 있어요. 공중에서 닿으면 톡 터지며 튀어 오르고 한 번 더 뛸 수 있어요
const BUB_BACK = 3, ECHO_LAG = 1.5, ECHO_LIFE = 10;
// 메아리 그림자: 지나간 자리에서 일어나 1.5초 늦게 내 발자취를 그대로 따라와요. 10초 버티거나 A현 공명으로 흩어요
function placeEchoes(si){
  L.echoes = []; L.echoH = []; L.echoClock = 0; if(si < 4 || STAGES[si].bonus) return;
  for(const k of [.3, .62]){ let x = Math.floor(L.w * k); if(L.bossAt && x > L.bossAt - 10) continue; let gy = ROWS - 1; for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))){ gy = y; break; } L.echoes.push({x, y:0, gy, st:'wait', t:0, n:L.echoes.length}); }
}
// 질주 현판: 평평한 땅의 빛나는 화살표 판. 밟으면 2.2초 동안 1.7배 빨라져 멀리 뛰어요
const PAD_T = 2.2;
function placePads(si){
  L.pads = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 4) || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 6) || (L.pends || []).some(p => Math.abs(p.x - x) < 6) || (L.rings || []).some(q => Math.abs(q.x - x) < 8) || (L.beatZ || []).some(z => x > z.x0 - 4 && x < z.x1 + 4) || (L.harps || []).some(h => x > h.x0 - 4 && x < h.x1 + 4) || foes.some(f => Math.abs(f.x - x) < 4);
  let last = -99; const off = Math.floor(hash(si * 5 + 1, 13) * 10);
  for(let x = 10 + off; x < L.w - 22 && L.pads.length < 2; x++){
    if(x - last < 30) continue; const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = 0; dx < 3 && ok; dx++){ if(groundAt(x + dx) !== g) ok = false; for(let y = g - 3; y < g && ok; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    // 앞쪽 8칸 안에 구덩이나 높은 턱이 있으면 더 좋아요(멀리 뛰기)
    let gap = false; for(let dx = 3; dx < 14; dx++){ const gg = groundAt(x + dx); if(gg === -1 || gg > g + 1 || gg < g - 2){ gap = true; break; } }
    if(!ok || !gap || busy(x + 1)) continue;
    L.pads.push({x0:x, x1:x + 3, y:g, t:0}); last = x;
  }
}
function stepPads(dt){
  if(P.padT > 0) P.padT -= dt; if(!L.pads || !L.pads.length || P.dead > 0) return;
  for(const p of L.pads){ p.t = Math.max(0, p.t - dt);
    if(P.onG && P.x > p.x0 && P.x < p.x1 && Math.abs(P.y - p.y) < .2 && !(P.padT > PAD_T - .4)){
      P.padT = PAD_T; p.t = .4; save.stats.padRuns = (save.stats.padRuns || 0) + 1; if(save.stats.padRuns >= 20) grant('pad20');
      if(actx && save.set.sfx){ tone(523, .1, 'triangle', .05); tone(784, .14, 'triangle', .04, actx.currentTime + .06); }
      burst(P.x, P.y - .2, ['#FFD27A', '#FFFFFF', '#FF9F1C'], 10, 4); if(!save.seenTip.pd && !st.weekly) tip('pd'); } }
}
// 울림 종: 적이 모인 곳 앞 땅에 선 금빛 종. G현 활이나 A현 공명으로 치면 7칸 안 적이 2.5초 얼어붙어요(8초 뒤 다시)
const BELL_R = 7, BELL_T = 2.5, BELL_CD = 8;
// 다 카포 꽃: 무리 뒤에 피어 있다가 5초마다 근처에서 쓰러진 적 하나를 처음부터 다시(D.C.) 일으켜요
const DC_CD = 5, DC_R = 9, DC_T = .8;
function placeDaCapo(si){
  L.graves = []; if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const used = x => L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || (L.bossAt && x > L.bossAt - 14) || items.some(i => Math.abs(i.x - x) < 1.5) || (L.bells || []).some(b => Math.abs(b.x - x) < 6) || (L.lifts || []).some(l => x > Math.min(l.a, l.b) - 2 && x < Math.max(l.a, l.b) + 5);
  let last = -99, n = 0;
  for(let x = 16; x < L.w - 14 && n < 1; x++){
    if(x - last < 40 || used(x)) continue; const g = groundAt(x); if(g < 4 || groundAt(x - 1) !== g || groundAt(x + 1) !== g) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    const near = foes.filter(f => !f.dead && f.k !== 'n' && Math.abs(f.x - (x - 5)) < 5).length; if(near < 2) continue;
    spawn('n', x + .5, g); last = x; n++;
  }
}
// 템포 지휘봉 요정: 적이 모인 곳 위에 떠서 지휘봉을 흔들어요. 둘레 TEMPO_R 안 적이 TEMPO_K배 빨라져요
const TEMPO_R = 7, TEMPO_K = 1.6;
// 리타르단도 구름: 제자리에서 둥실, 둘레 RIT_R칸 안에 들어오면 내 달리기가 느려져요(점프는 그대로)
const RIT_R = 3.6, RIT_K = .55;
function placeRits(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 26; x < L.w - 16 && n < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 6) continue;
    let ok = true; for(let y = g - 5; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    if(foes.some(f => !f.dead && (f.k === 'z' || f.k === 'a') && Math.abs(f.x - x) < 12)) continue;
    const near = foes.filter(f => !f.dead && f.k !== 'n' && Math.abs(f.x - x) < 8).length; if(near < 1) continue;
    spawn('a', x + .5, g - 1); last = x; n++; } }
// 피아니시모 방패 요정: 둥실 떠서 PP_R칸 안 가장 가까운 적 하나에 분홍 거품을 씌워요. 거품 낀 적은 맞지 않아요(A현 공명으로 톡 터뜨리면 PP_CD초 동안 다시 못 씌워요)
const PP_R = 7, PP_CD = 4;
function placeGuards(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 34; x < L.w - 16 && n < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 6) continue;
    let ok = true; for(let y = g - 5; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    if(foes.some(f => !f.dead && 'zaf'.includes(f.k) && Math.abs(f.x - x) < 12)) continue;
    const near = foes.filter(f => !f.dead && !'nzaf'.includes(f.k) && Math.abs(f.x - x) < PP_R).length; if(near < 1) continue;
    spawn('f', x + .5, g - 1); last = x; n++; } }
// 셋잇단 반딧불: 둥실 떠서 가까우면 TRIP_WARN초 반짝이다 부채꼴로 음표 세 발(±TRIP_A)을 쏴요
const TRIP_WARN = .6, TRIP_A = .24, TRIP_CD = 3.5, TRIP_V = 6;
function placeTrips(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && n < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 6) continue;
    let ok = true; for(let y = g - 5; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    if(foes.some(f => !f.dead && 'zafd'.includes(f.k) && Math.abs(f.x - x) < 12)) continue;
    spawn('d', x + .5, g - 1); last = x; n++; } }
// 다운보우 박쥐: 높이 떠서 내 머리 위로 따라와요. 바로 위에 오면 몸을 떨고(DBOW_WARN) 아래로 활 모양 침을 툭 떨어뜨려요
const DBOW_WARN = .5, DBOW_V = 10, DBOW_CD = 2.6, DBOW_LEASH = 7, DBOW_SP = 2.2;
function placeDbows(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 58; x < L.w - 16 && n < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 7) continue;
    let ok = true; for(let y = g - 6; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    if(foes.some(f => !f.dead && 'zafdW'.includes(f.k) && Math.abs(f.x - x) < 12)) continue;
    spawn('W', x + .5, g - 3.5); last = x; n++; } }
function dbowLand(s){ const f = s.dbow; burst(s.x, s.y - .1, ['#7A5CFF', '#D8CCFF', '#FFFFFF'], 8, 2.5); rings.push({x:s.x, y:s.y - .1, r:.2, R:1, c:'#7A5CFF', l:.3, max:.3});
  if(P.dead > 0 || f.dbHit) return; if(Math.abs(P.x - s.x) < 3 && Math.abs(P.y - s.y) < 3){ save.stats.dbowDodge = (save.stats.dbowDodge || 0) + 1; if(save.stats.dbowDodge >= 15) grant('dbowDodge15'); texts.push({x:P.x, y:P.y - 2, s:'다운보우 피하기!', c:'#7A5CFF', t:.6}); } }
// 글리산도 뱀: 땅을 기다가 가까우면 몸을 말았다(GLISS_WARN) 미끄러지듯 쭉 돌진(GLISS_V, GLISS_T초). 뛰어 넘어요
const GLISS_WARN = .55, GLISS_T = .9, GLISS_V = 9, GLISS_CD = 3.2, GLISS_NEAR = 7;
function placeGliss(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 36; x < L.w - 16 && n < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -4; k <= 4; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) for(let k = -2; k <= 2; k++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 6)) continue;
    spawn('Q', x + .5, g); last = x; n++; } }
// 피치카토 다람쥐: 땅에서 거리를 재다 꼬리를 세우고(ACORN_WARN) 내 자리로 도토리를 포물선으로 던져요(ACORN_T초 뒤 떨어짐)
const ACORN_WARN = .6, ACORN_T = 1, ACORN_G = 18, ACORN_CD = 3.4, ACORN_NEAR = 9, ACORN_R = 1.1;
function placeAcorns(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 46; x < L.w - 16 && n < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -4; k <= 4; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) for(let k = -2; k <= 2; k++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 6)) continue;
    spawn('R', x + .5, g); last = x; n++; } }
// 크레셴도 고슴도치: 땅을 천천히 걷다 가까우면 점점 부풀고(CRESC_WARN, < 표시) 가시 다섯 개를 분수처럼 위로 흩뿌려요(떨어지며 아파요)
const CRESC_WARN = .9, CRESC_N = 5, CRESC_V = 8, CRESC_G = 14, CRESC_CD = 3.6, CRESC_NEAR = 6.5;
// 마르카토 덩굴 'N': 제자리에서 내 발밑에 ^ 표시 → MAR_WARN초 뒤 가시가 솟아요
const MAR_NEAR = 8, MAR_WARN = .8, MAR_FOLLOW = .35, MAR_R = .8, MAR_H = 2.3, MAR_CD = 3;
function placeMarcs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && n < max; x++){
    if(x - last < 42 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('N', x + .5, g); last = x; n++; } }
// 수비토 카멜레온 'P': 거의 안 보이게 숨어 있다가(숨은 채 치면 +1 기습) 가까이 오면 갑자기 나타나 SUB_WARN초 뒤 혀를 쭉 — 뛰어넘으면 피해요
const SUB_NEAR = 4.5, SUB_WARN = .5, SUB_T = .25, SUB_LEN = 5, SUB_CD = 3, SUB_HIDE = 7;
function placeSubs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 46; x < L.w - 16 && n < max; x++){
    if(x - last < 44 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('P', x + .5, g); last = x; n++; } }
// 리코셰 오리 'T': 땅을 천천히 걷다 가까우면 멈춰 날개를 펴고(ric., RIC_WARN) → 돌을 땅에 통통 튕겨 내 쪽으로 보내요(RIC_BN번 튕김). 낮게 튈 때 뛰어넘어요
const RIC_NEAR = 9, RIC_WARN = .6, RIC_VX = 6, RIC_BV = 6, RIC_G = 18, RIC_BN = 3, RIC_CD = 3.4;
function placeRics(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 44; x < L.w - 16 && n < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('T', x + .5, g); last = x; n++; } }
// 리토르넬로 앵무새 'F': 땅을 천천히 걷다 가까우면 날개를 들고(ritor., RTN_WARN) → 가슴 높이로 음표를 던져요. 음표는 RTN_OUT초 날아갔다 되돌아오니 두 번 뛰어넘어요
const RTN_NEAR = 8, RTN_WARN = .6, RTN_V = 8, RTN_OUT = .8, RTN_CD = 3.6;
function placeRtns(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 48; x < L.w - 16 && n < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; for(let k = -5; k <= 5; k++) if(solidCh(tileAt(x + k, g - 1))) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('F', x + .5, g); last = x; n++; } }
const OST_NEAR = 8, OST_WARN = .6, OST_N = 3, OST_GAP = .45, OST_V = 7, OST_CD = 4, OST_CHK = 2.2; // 오스티나토 딱정벌레: 예고 뒤 발목 높이 음표 셋을 0.45초 간격으로 굴려요. 박자 맞춰 세 번 뛰어넘어요
function placeOsts(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && n < max; x++){
    if(x - last < 36 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; for(let k = -4; k <= 4; k++) if(solidCh(tileAt(x + k, g - 1))) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('I', x + .5, g); last = x; n++; } }
const FERM_NEAR = 8, FERM_WARN = .6, FERM_T = 1.3, FERM_MOVE = 1.2, FERM_CD = 4.5; // 페르마타 올빼미: 'ferm.' 예고 뒤 1.3초 동안 눈을 크게 떠요. 그동안 움직이면(속도 1.2 넘게) 한 번 찔려요 · 멈춰 서 있으면 무사
function placeFerms(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && n < max; x++){
    if(x - last < 36 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('L', x + .5, g); last = x; n++; } }
const LEG_NEAR = 7, LEG_WARN = .6, LEG_T = 1.6, LEG_PULL = 3.2, LEG_GRAB = 1.1, LEG_BREAK = 9, LEG_CD = 4.5; // 레가토 문어: 'legato ⌒' 예고 뒤 1.6초 동안 이음줄로 나를 초당 3.2씩 끌어당겨요 · 붙잡히면(1.1 안) 한 번 찔려요 · 9 넘게 달아나면 줄이 끊겨요
function placeLegatos(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 44; x < L.w - 16 && n < max; x++){
    if(x - last < 36 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('A', x + .5, g); last = x; n++; } }
const INV_NEAR = 8, INV_WARN = .7, INV_T = 2.5, INV_CD = 6; // 전위 거울새: 'inv. ⇄' 예고 뒤 2.5초 동안 내 왼쪽·오른쪽 움직임이 뒤바뀌어요 · 그동안 다치지 않으면 버틴 걸로
const FF_NEAR = 8, FF_WARN = .7, FF_SPD = 9, FF_LEN = 9, FF_BAND = .55, FF_CD = 5; // 포르티시모 사자: 'ff!' 예고 뒤 땅을 따라 양쪽으로 퍼지는 함성 고리(9칸) · 땅에 서 있을 때 고리가 지나가면 맞아요, 뛰어서 넘어요
function placeLions(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && n < max; x++){
    if(x - last < 30 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('X', x + .5, g); last = x; n++; } }
// 오블리가토 해파리('O'): 'obbl. ♫' 예고 뒤 나를 쫓아오는 음표 방울을 띄워요 · 3.2초 버티거나 활로 베면 사라져요
const DIM_NEAR = 9, DIM_WARN = .7, DIM_T = 1.1, DIM_R0 = 3.6, DIM_BAND = .45, DIM_CD = 5; // 디미누엔도 박쥐: 'dim. >' 예고(내 자리에 반지름 3.6 점선 고리) → 1.1초 동안 고리가 가운데로 오므라듦, 고리 띠에 닿으면 한 번 피해
function placeDims(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 34; x < L.w - 16 && n < max; x++){
    if(x - last < 26 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('Z', x + .5, g); last = x; n++; } }
const HM_NEAR = 9, HM_WARN = .7, HM_T = 1.0, HM_H = 2.1, HM_LEN = 8, HM_CD = 5; // 하모닉스 잠자리('K'): 'harm. ◦' 예고(머리 높이 점선 줄) → 1초 동안 땅에서 2.1칸 위 가로 배음 줄(양쪽 8칸)이 떨려요, 뛰어 있으면 맞고 땅에 서 있으면 안전
function placeHarms(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && n < max; x++){
    if(x - last < 24 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('K', x + .5, g); last = x; n++; } }
const STR_NEAR = 9, STR_WARN = .7, STR_T = 3.2, STR_LAG = .9, STR_CD = 6, STR_HX = .6, STR_HY = .9; // 스트레토 거미('U'): 'str. ↺' 예고 → 3.2초 동안 내 발자국을 0.9초 늦게 그대로 따라오는 그림자, 닿으면 맞음(멈추면 잡혀요)
function placeStrs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 28; x < L.w - 16 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('U', x + .5, g); last = x; n++; } }
const VO_NEAR = 7, VO_WARN = .8, VO_GAP = .7, VO_IN = .4, VO_MID = 4.4, VO_OUT = 8.4, VO_H = 2.8, VO_CD = 5; // 볼타 사슴벌레('V'): 'volta' 예고(내 쪽 1.·2. 괄호) → 가까운 1번 마침(0.4~4.4칸) 내리찍고 0.7초 뒤 먼 2번 마침(4.4~8.4칸) 내리찍어요
const HE_NEAR = 8, HE_WARN = .8, HE_HOP = .42, HE_STEP = 2.4, HE_N = 3, HE_R = 1.25, HE_ARC = 1.5, HE_CD = 5; // 헤미올라 메뚜기('J'): 'hemiola 3:2' 예고(내 쪽 착지 자리 셋) → 0.42초마다 2.4칸씩 세 번 뛰어 착지 자리에 쿵(땅 위 1.25칸 안이면 맞음, 한 번만)
function placeHems(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && n < max; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('J', x + .5, g); last = x; n++; } }
function hemSpots(f){ const L2 = []; let x = f.x; for(let i = 0; i < HE_N; i++){ const nx = x + f.hs * HE_STEP, tx = Math.floor(nx), gy = Math.round(f.y); if(!solidCh(tileAt(tx, gy)) || tileAt(tx, gy - 1) !== ' ' || tileAt(tx, gy - 2) !== ' ') break; let clear = true; for(let k = 1; k < 4; k++){ const mx = Math.floor(x + f.hs * HE_STEP * k / 4); if(solidCh(tileAt(mx, gy - 1))) clear = false; } if(!clear) break; L2.push(nx); x = nx; } return L2; }
function hemLand(f, x){ for(let i = 0; i < 5; i++) burst(x + (i - 2) * .4, f.y - .1, ['#74B816', '#D8F5A2'], 2, 3); sfx('land'); rings.push({x, y:f.y - .2, r:.2, R:HE_R, c:'#5C940D', l:.25, max:.25});
  if(!f.heHit && P.dead <= 0 && !(P.inv > 0) && P.onG && Math.abs(P.x - x) < HE_R && Math.abs(P.y - f.y) < 1){ f.heHit = true; save.stats.hemHits = (save.stats.hemHits || 0) + 1; hurtP(1, x); texts.push({x:P.x, y:P.y - 2, s:'쿵!', c:'#5C940D', t:.6}); } }
function drawHems(){
  for(const f of foes){ if(f.dead || f.k !== 'J' || !(f.state === 'wind' || f.state === 'hop') || !f.heS) continue;
    f.heS.forEach((x, i) => { if(f.state === 'hop' && i < f.hi) return; const [sx, sy] = world2screen(x, f.y); if(sx < -S * 2 || sx > W + S * 2) return; const next = f.state === 'hop' ? i === f.hi : i === 0;
      ctx.save(); ctx.globalAlpha = next ? .9 : .45; ctx.strokeStyle = '#5C940D'; ctx.fillStyle = 'rgba(116,184,22,.14)'; ctx.lineWidth = Math.max(2, S * .06); ctx.setLineDash([S * .16, S * .12]);
      ctx.beginPath(); ctx.ellipse(sx, sy - S * .05, HE_R * S, S * .28, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#5C940D'; ctx.font = `800 ${Math.max(12, S * .4) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), sx, sy - S * .45); ctx.restore(); }); } }
const CL_NEAR = 8, CL_WARN = .9, CL_N = 7, CL_T = .4, CL_H = 3, CL_CD = 5.5; // 클러스터 고릴라('G'): 'cluster' 예고 → 내 쪽 7칸에 건반 기둥 자리(하나만 빈자리, 내가 선 칸은 아님) → 0.4초 동안 높이 3 기둥이 솟아요(빈자리에 서면 안전, 뛰어도 못 넘음)
function placeClusters(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 34; x < L.w - 16 && n < max; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('G', x + .5, g); last = x; n++; } }
function clusterCols(f){ const L2 = [], gy = Math.round(f.y); for(let i = 1; i <= CL_N; i++){ const cx = Math.floor(f.x + f.cs * (i + .1)); if(!solidCh(tileAt(cx, gy)) || tileAt(cx, gy - 1) !== ' ') break; L2.push(cx + .5); } return L2; }
function clusterGapPick(f){ const n = f.clC.length; if(n < 2) return -1; const mine = f.clC.findIndex(x => Math.abs(P.x - x) < .5); let g; for(let k = 0; k < 8; k++){ g = 1 + Math.floor(Math.random() * (n - 1)); if(g !== mine) break; } return g; }
function clusterHitP(f){ if(P.dead > 0 || P.inv > 0 || P.y < f.y - CL_H - .2 || Math.abs(P.y - f.y) > CL_H + 1) return false; return f.clC.some((x, i) => i !== f.clG && Math.abs(P.x - x) < .5 + .3); }
function drawClusters(){
  for(const f of foes){ if(f.dead || f.k !== 'G' || !(f.state === 'wind' || f.state === 'clus') || !f.clC) continue; const up = f.state === 'clus';
    f.clC.forEach((x, i) => { const [sx, sy] = world2screen(x, f.y); if(sx < -S * 2 || sx > W + S * 2) return; ctx.save();
      if(i === f.clG){ ctx.strokeStyle = '#2B8A3E'; ctx.lineWidth = Math.max(2, S * .06); ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(sx - S * .4, sy - S * .1); ctx.lineTo(sx - S * .4, sy); ctx.lineTo(sx + S * .4, sy); ctx.lineTo(sx + S * .4, sy - S * .1); ctx.stroke(); ctx.fillStyle = '#2B8A3E'; ctx.font = `800 ${Math.max(11, S * .3) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('여기!', sx, sy - S * .3); ctx.restore(); return; }
      const h = up ? CL_H * S * Math.min(1, (CL_T - f.st) / .08 + .2) : CL_H * S;
      if(up){ ctx.fillStyle = i % 2 ? '#212529' : '#F8F9FA'; ctx.strokeStyle = '#495057'; ctx.lineWidth = 2; ctx.fillRect(sx - S * .42, sy - h, S * .84, h); ctx.strokeRect(sx - S * .42, sy - h, S * .84, h); }
      else { ctx.globalAlpha = .45 + .3 * Math.sin(T * 14); ctx.strokeStyle = '#C92A2A'; ctx.fillStyle = 'rgba(201,42,42,.1)'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.setLineDash([S * .12, S * .1]); ctx.fillRect(sx - S * .42, sy - h, S * .84, h); ctx.strokeRect(sx - S * .42, sy - h, S * .84, h); ctx.setLineDash([]); }
      ctx.restore(); }); } }
const RB_NEAR = 8, RB_WARN = .8, RB_T = 1.1, RB_LEN = 7, RB_BACK = .35, RB_CD = 5; // 루바토 카멜레온('M'): 'rubato' 예고 → 낮은 혀가 1.1초 동안 7칸 뻗는데 처음엔 느리게, 끝엔 확 빨라져요(len = 7 × t³) — 땅에 서 있으면 맞고, 혀끝이 올 때 뛰어넘으면 피함
function placeRubatos(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 26; x < L.w - 14 && n < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('M', x + .5, g); last = x; n++; } }
function rubatoLen(f){ const k = Math.min(1, Math.max(0, 1 - f.st / RB_T)); return RB_LEN * k * k * k; }
function rubatoHitP(f){ if(P.dead > 0 || P.inv > 0) return false; const len = rubatoLen(f), x0 = f.x + f.rs * .4, x1 = x0 + f.rs * len, lo = Math.min(x0, x1), hi = Math.max(x0, x1), ty = f.y - .45;
  return P.x + .3 > lo && P.x - .3 < hi && P.y > ty - .25 && P.y - 1.4 < ty + .25; }
function drawRubatos(){
  for(const f of foes){ if(f.dead || f.k !== 'M' || !(f.state === 'wind' || f.state === 'tongue')) continue; const ty = f.y - .45, x0 = f.x + f.rs * .4;
    ctx.save();
    if(f.state === 'wind'){ const [ax, ay] = world2screen(x0, ty), [bx] = world2screen(x0 + f.rs * RB_LEN, ty); ctx.globalAlpha = .4 + .3 * Math.sin(T * 14); ctx.strokeStyle = '#D6336C'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.setLineDash([S * .14, S * .1]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, ay); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = .9; ctx.fillStyle = '#D6336C'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; for(let i = 1; i <= 3; i++){ const [mx] = world2screen(x0 + f.rs * RB_LEN * (i / 3.4), ty); ctx.fillText(i === 3 ? '≫' : '›', mx, ay - S * .25); } }
    else { const len = rubatoLen(f), [ax, ay] = world2screen(x0, ty), [bx] = world2screen(x0 + f.rs * len, ty); ctx.strokeStyle = '#F06595'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, S * .14); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, ay); ctx.stroke(); ctx.fillStyle = '#C2255C'; ctx.beginPath(); ctx.arc(bx, ay, Math.max(3, S * .13), 0, TAU); ctx.fill(); }
    ctx.restore(); } }
const SV_NEAR = 8, SV_WARN = .9, SV_T = .4, SV_LEN = 8, SV_CY = 2.3, SV_H0 = .15, SV_K = .38, SV_CD = 5; // 소토 보체 부엉이('S'): 'sotto voce' 예고 → 내 쪽으로 벌어지는 소리 쐐기(부엉이 곁은 머리 위로 가늘고 멀수록 넓어져 땅까지 덮음) — 바짝 다가가 쐐기 끝 밑에 서거나 8칸 밖으로
const TC_NEAR = 8, TC_WARN = .8, TC_T = 1.8, TC_R = 7, TC_CD = 5; // 타셋 나무늘보('E'): 'tacet' 예고 → 1.8초 동안 쉼표 구역(곁 7칸), 그동안 G·A·E현(활질·물결·화살)을 켜면 한 번 맞음 — D현(뛰기)과 걷기는 괜찮아요
function placeTacets(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 34; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('E', x + .5, g); last = x; n++; } }
function tacetIn(f){ return Math.abs(P.x - f.x) < TC_R && Math.abs(P.y - f.y) < 4; }
function tacetNoise(){ if(P.dead > 0) return; for(const f of foes){ if(f.dead || f.k !== 'E' || f.state !== 'hush' || f.tcHit || !tacetIn(f)) continue; f.tcHit = true; f.st = Math.min(f.st, .25); save.stats.tacetHits = (save.stats.tacetHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'쉿! 쉼표였어요', c:'#2B8A3E', t:.7}); } }
function drawTacets(){
  for(const f of foes){ if(f.dead || f.k !== 'E' || !(f.state === 'wind' || f.state === 'hush')) continue; const [ax, ay] = world2screen(f.x - TC_R, f.y - 4), [bx, by] = world2screen(f.x + TC_R, f.y + .1);
    ctx.save(); const wnd = f.state === 'wind'; ctx.globalAlpha = wnd ? .08 + .06 * Math.sin(T * 14) : .14; ctx.fillStyle = '#2F9E44'; ctx.fillRect(ax, ay, bx - ax, by - ay);
    ctx.globalAlpha = .8; ctx.strokeStyle = '#2F9E44'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.setLineDash(wnd ? [S * .14, S * .1] : []); ctx.strokeRect(ax, ay, bx - ax, by - ay); ctx.setLineDash([]);
    const [sx, sy] = world2screen(f.x, f.y - 3.3); ctx.globalAlpha = .95; ctx.fillStyle = '#2B8A3E'; ctx.font = `800 ${Math.max(11, S * .3) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(wnd ? '곧 쉼표' : `쉿! 켜지 마 ${Math.max(0, f.st).toFixed(1)}`, sx, sy);
    ctx.restore(); } }
const CR_NEAR = 8, CR_WARN = .8, CR_T = 1.6, CR_R = 7, CR_CD = 5; // 콜 앤 리스폰스 미어캣('C'): 'call ♪' 예고와 함께 G·A·E 중 한 현을 불러요 → 1.6초 안에 곁 7칸에서 그 현을 켜 대답해야 해요, 못 하면 한 번 맞음 — 타셋 나무늘보의 반대
const BT_NEAR = 8, BT_WARN = .5, BT_BEAT = .5, BT_W = .2, BT_R = 7, BT_CD = 5; // 바투타 딱따구리('B'): 'a battuta' 예고 → 0.5초마다 똑·똑·딱! 셋째 박(1.5초째) 앞뒤 0.2초 안에 곁 7칸에서 G·A·E현을 켜야 받아쳐요, 못 하면 한 번 맞음
function battIn(f){ return Math.abs(P.x - f.x) < BT_R && Math.abs(P.y - f.y) < 4; }
function battPress(){ if(P.dead > 0) return; for(const f of foes){ if(f.dead || f.k !== 'B' || f.state !== 'beat' || f.btDone || !battIn(f)) continue; const off = f.bt - BT_BEAT * 3; if(Math.abs(off) > BT_W) continue; f.btDone = true; save.stats.battOn = (save.stats.battOn || 0) + 1; if(save.stats.battOn >= 15) grant('battOn15'); texts.push({x:P.x, y:P.y - 2, s:`딱! ${off < -.05 ? '조금 일찍' : off > .05 ? '조금 늦게' : '딱 맞게'} 받아쳤어요`, c:'#1971C2', t:.7}); burst(P.x, P.y - 1, ['#74C0FC', '#E7F5FF', '#FFFFFF'], 10, 3); } }
function placeBatts(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 42; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('B', x + .5, g); last = x; n++; } }
function drawBatts(){
  for(const f of foes){ if(f.dead || f.k !== 'B' || !(f.state === 'wind' || f.state === 'beat') || f.btDone) continue; const wnd = f.state === 'wind';
    const [px, py] = world2screen(P.x, P.y - 2.9), r = Math.max(5, S * .13); ctx.save(); ctx.globalAlpha = .95;
    for(let i = 0; i < 3; i++){ const done = !wnd && f.bt >= BT_BEAT * (i + 1) - .02, cx = px + (i - 1) * r * 3.2, big = i === 2; ctx.beginPath(); ctx.arc(cx, py, big ? r * 1.4 : r, 0, TAU); if(done){ ctx.fillStyle = big ? '#1971C2' : '#74C0FC'; ctx.fill(); } else { ctx.strokeStyle = big ? '#1971C2' : '#74C0FC'; ctx.lineWidth = 2; ctx.stroke(); } }
    const near = !wnd && Math.abs(f.bt - BT_BEAT * 3) <= BT_W; ctx.fillStyle = near ? '#E03131' : '#1971C2'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(wnd ? '곧 똑·똑·딱' : near ? '지금 켜요!' : '셋째 박에 켜요', px, py - r * 2.4);
    ctx.restore(); } }
const LC_NEAR = 8, LC_WARN = .8, LC_T = 1.6, LC_R = 7, LC_CD = 5; // 라크리모소 사슴('1'): 'lacrimoso' 예고 → 1.6초 울다가 끝날 때 곁 7칸에서 내가 사슴 쪽을 보고 있으면 눈물이 튀어 한 번 맞음 — 등을 돌려야 피함
function lacIn(f){ return Math.abs(P.x - f.x) < LC_R && Math.abs(P.y - f.y) < 4; }
function lacLook(f){ return (Math.sign(f.x - P.x) || 1) === P.face; }
const LG_NEAR = 8, LG_WARN = .8, LG_T = 1.4, LG_R = 7, LG_CD = 5; // 레지에로 나비('2'): 'leggiero' 예고 → 1.4초 날갯짓, 끝날 때 곁 7칸에서 땅에 서 있으면(P.onG) 바람에 한 번 맞음 — 그 순간 뛰어 공중에 있어야 피함
function legIn(f){ return Math.abs(P.x - f.x) < LG_R && Math.abs(P.y - f.y) < 5; }
function placeLegs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 50; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('2', x + .5, g); last = x; n++; } }
function drawLegs(){
  for(const f of foes){ if(f.dead || f.k !== '2' || !(f.state === 'wind' || f.state === 'flap') || !legIn(f)) continue; const wnd = f.state === 'wind', air = !P.onG;
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; const k = wnd ? 1 : Math.max(0, f.lg / LG_T), soon = !wnd && k < .3; ctx.fillStyle = air ? '#2F9E44' : soon ? '#E03131' : '#AE3EC9'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(air ? '좋아요, 떠 있어요' : soon ? '⤴ 지금 뛰어요!' : '막대가 다 줄 때 뛰어요', px, py); if(!wnd){ const w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = soon ? '#E03131' : '#CC5DE8'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
const CM_NEAR = 8, CM_WARN = .8, CM_T = 1.6, CM_R = 7, CM_CD = 5, CM_V = 4; // 콘 모토 치타('3'): 'con moto' 예고 → 1.6초 웅크림, 끝날 때 곁 7칸에서 달리고 있지 않으면(|P.vx|<4) 할퀴어 한 번 맞음 — 페르마타(움직이면 맞음)의 반대
function motoIn(f){ return Math.abs(P.x - f.x) < CM_R && Math.abs(P.y - f.y) < 5; }
function placeMotos(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 54; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('3', x + .5, g); last = x; n++; } }
const RS_NEAR = 8, RS_WARN = .8, RS_T = 1.4, RS_R = 7, RS_CD = 5; // 리솔루토 숫양('5'): 'risoluto' 예고 → 1.4초 머리 낮추기, 끝날 때 곁 7칸에서 숫양 쪽을 보고 있으면(lacLook) 버팀(ramFace), 등을 보이면 한 번 맞음 — 라크리모소 사슴의 반대
function ramIn(f){ return Math.abs(P.x - f.x) < RS_R && Math.abs(P.y - f.y) < 4; }
function placeRams(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 62; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('5', x + .5, g); last = x; n++; } }
const PG_NEAR = 8, PG_WARN = .8, PG_T = 1.6, PG_R = 8, PG_IN = 2, PG_CD = 5; // 스트레토 펭귄('6'): 'stretto' 예고 → 1.6초 날개 퍼덕이기, 끝날 때 곁 8칸 안에서 펭귄과 2칸 안으로 바짝 붙어 있으면 버팀(pengHug), 떨어져 있으면 한 번 맞음 — 물러서면 맞는 첫 적
function pengIn(f){ return Math.abs(P.x - f.x) < PG_R && Math.abs(P.y - f.y) < 4; }
function pengHug(f){ return Math.abs(P.x - f.x) <= PG_IN && Math.abs(P.y - f.y) < 2.5; }
function placePengs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 66; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('6', x + .5, g); last = x; n++; } }
function drawPengs(){
  for(const f of foes){ if(f.dead || f.k !== '6' || !(f.state === 'wind' || f.state === 'huddle') || !pengIn(f)) continue; const hug = pengHug(f), wnd = f.state === 'wind';
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = hug ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(hug ? '좋아요, 꼭 붙어요' : '🐧 펭귄 곁으로 바짝!', px, py); if(!wnd){ const k = Math.max(0, f.pg / PG_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#1C7ED6'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    const [gx, gy] = world2screen(f.x - PG_IN, f.y), [hx] = world2screen(f.x + PG_IN, f.y); ctx.globalAlpha = .12 + .06 * Math.sin(T * 8); ctx.fillStyle = '#4DABF7'; ctx.fillRect(gx, gy - S * 1.4, hx - gx, S * 1.4); ctx.globalAlpha = .6; ctx.strokeStyle = '#1C7ED6'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - S * 1.4); ctx.moveTo(hx, gy); ctx.lineTo(hx, gy - S * 1.4); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } }
const BI_NEAR = 8, BI_WARN = .8, BI_T = 2, BI_R = 8, BI_CD = 5, BI_OFF = 3; // 브릴란테 까치('%'): 'brillante' 예고 → 내 양옆(3칸) 땅에 반짝이 둘, 2초 안에 하나라도 닿으면 버팀(magpieGrab, 조각 +1), 못 닿으면 곁 8칸 안에서 한 번 쪼임 — 서 있는 자리(고릴라)나 움직임 자체(치타)가 아닌 '그 자리에 닿았나'로 판정
function magpieIn(f){ return Math.abs(P.x - f.x) < BI_R && Math.abs(P.y - f.y) < 4; }
function magpieSpots(){ const out = []; for(const d of [-BI_OFF, BI_OFF]){ for(const k of [0, .7, -.7, 1.4]){ const x = P.x + d + Math.sign(d) * k * -1, g = marGround(x); if(g < ROWS && Math.abs(g - P.y) < 2.5 && tileAt(Math.floor(x), g - 1) === ' '){ out.push({x:Math.floor(x) + .5, y:g}); break; } } } if(!out.length) out.push({x:P.x, y:P.y}); return out; }
function magpieTouch(f){ if(f.k !== '%' || f.state !== 'gleam' || f.biGot || P.dead > 0) return; for(const sp of f.bri || []){ if(Math.abs(P.x - sp.x) < .9 && Math.abs(P.y - sp.y) < 1.6){ f.biGot = true; st.shards += 1; sfx('shard'); burst(sp.x, sp.y - .5, ['#FFD43B', '#FFFFFF'], 10, 3); texts.push({x:sp.x, y:sp.y - 1.6, s:'반짝이 주웠어요 +1', c:'#E67700', t:.6}); return; } } }
function placeMagpies(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let k = -1; k <= 1; k++) for(let y = g - 4; y < g; y++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('%', x + .5, g); last = x; n++; } }
function drawMagpies(){
  for(const f of foes){ if(f.dead || f.k !== '%' || !(f.state === 'wind' || f.state === 'gleam') || !magpieIn(f)) continue; const wnd = f.state === 'wind', ok = !wnd && f.biGot;
    ctx.save();
    if(!wnd && !ok) for(const sp of f.bri || []){ const [sx, sy] = world2screen(sp.x, sp.y - .45), r = S * (.22 + .05 * Math.sin(T * 10)); ctx.globalAlpha = .95; ctx.fillStyle = '#FFD43B'; ctx.strokeStyle = '#E67700'; ctx.lineWidth = 1.5; ctx.beginPath(); for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4 + T * 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = .35 + .25 * Math.sin(T * 8); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#E67700'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(wnd ? '곧 반짝이를 떨궈요' : ok ? '좋아요, 반짝이를 지켰어요!' : '✦ 반짝이에 닿아요!', px, py);
    if(!wnd){ const k = Math.max(0, f.bi / BI_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#E67700'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
const CF_NEAR = 8, CF_WARN = .8, CF_T = 1.8, CF_R = 8, CF_CD = 5; // 콘 푸오코 멧돼지('$'): 'con fuoco' 예고 → 1.8초 씩씩, 그동안 멧돼지를 한 대라도 맞히면(G·A·E 어느 공격이든) 기세가 꺾여 버팀(boarCalm), 못 맞히면 곁 8칸 안에서 한 번 들이받힘 — 움직임·현 누르기가 아닌 '그 적을 맞혔나'로 판정
function boarIn(f){ return Math.abs(P.x - f.x) < CF_R && Math.abs(P.y - f.y) < 4; }
function boarHit(f){ if(f.k !== '$' || f.state !== 'snort' || f.cfHit) return; f.cfHit = true; texts.push({x:f.x, y:f.y - 2.3, s:'기세 꺾기!', c:'#2F9E44', t:.6}); }
function placeBoars(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 90; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let k = -1; k <= 1; k++) for(let y = g - 4; y < g; y++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('$', x + .5, g); last = x; n++; } }
function drawBoars(){
  for(const f of foes){ if(f.dead || f.k !== '$' || !(f.state === 'wind' || f.state === 'snort') || !boarIn(f)) continue; const wnd = f.state === 'wind', ok = !wnd && f.cfHit;
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#C92A2A'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(wnd ? '곧 씩씩대요 · 먼저 한 대!' : ok ? '좋아요, 기세가 꺾였어요!' : '멧돼지를 한 대 맞혀요!', px, py);
    if(!wnd){ const k = Math.max(0, f.cf / CF_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#C92A2A'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07);
      if(!ok){ const [bx, by] = world2screen(f.x, f.y - f.h / 2); ctx.globalAlpha = .6 + .3 * Math.sin(T * 12); ctx.strokeStyle = '#C92A2A'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(bx, by, S * .8, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.restore(); } }
const PD_NEAR = 8, PD_WARN = .8, PD_T = 1.6, PD_R = 8, PD_CD = 5, PD_V = 3.5; // 페르덴도시 여우('@'): 'perdendosi' 예고 → 1.6초 캥캥, 끝날 때 여우에게서 멀어지는 쪽으로 달리고 있으면(속도 3.5 넘게) 버팀(foxFlee), 아니면 곁 8칸 안에서 한 번 맞음 — 아우다체 오소리(다가가기)의 반대, 치타는 아무 쪽이나
function foxIn(f){ return Math.abs(P.x - f.x) < PD_R && Math.abs(P.y - f.y) < 4; }
function foxFlee(f){ return Math.abs(P.vx) >= PD_V && Math.sign(P.vx) === (Math.sign(P.x - f.x) || 1); }
function placeFoxes(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 86; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let k = -1; k <= 1; k++) for(let y = g - 4; y < g; y++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('@', x + .5, g); last = x; n++; } }
function drawFoxes(){
  for(const f of foes){ if(f.dead || f.k !== '@' || !(f.state === 'wind' || f.state === 'howl') || !foxIn(f)) continue; const wnd = f.state === 'wind', ok = !wnd && foxFlee(f);
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(ok ? '좋아요, 멀리멀리!' : (f.x > P.x ? '← 여우에게서 달아나요!' : '여우에게서 달아나요! →'), px, py);
    if(!wnd){ const k = Math.max(0, f.pd / PD_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#E8590C'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07);
      const [ax, ay] = world2screen(P.x, P.y - .8), [bx0] = world2screen(f.x, f.y - .8), bx = ax - Math.sign(bx0 - ax) * S * 3.2; ctx.globalAlpha = .55 + .2 * Math.sin(T * 10); ctx.strokeStyle = ok ? '#2F9E44' : '#868E96'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx - Math.sign(bx - ax) * S * .6, ay); ctx.stroke(); ctx.setLineDash([]);
      const tx = bx - Math.sign(bx - ax) * S * .6, sd = Math.sign(bx - ax) || 1; ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(tx + sd * 8, ay); ctx.lineTo(tx - sd * 2, ay - 6); ctx.lineTo(tx - sd * 2, ay + 6); ctx.closePath(); ctx.fill(); }
    ctx.restore(); } }
const BV_NEAR = 8, BV_WARN = .8, BV_T = 1.8, BV_R = 7, BV_N = 3, BV_CD = 5; // 트레몰로 비버('0'): 'tremolo' 예고 → 1.8초 이 갈기, 그동안 곁 7칸에서 G·A·E현을 3번 넘게 켜면 버팀(beaverTrem), 모자라면 한 번 맞음 — 콜 앤 리스폰스(정한 현 한 번)·바투타(한 박)와 달리 '여러 번'
function beaverIn(f){ return Math.abs(P.x - f.x) < BV_R && Math.abs(P.y - f.y) < 4; }
function beaverPress(){ if(P.dead > 0) return; for(const f of foes){ if(f.dead || f.k !== '0' || f.state !== 'gnaw' || !beaverIn(f)) continue; f.bvN = (f.bvN || 0) + 1; if(f.bvN === BV_N) texts.push({x:P.x, y:P.y - 2.4, s:'떨림 맞받기 완성!', c:'#2B8A3E', t:.6}); } }
function placeBeavers(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 82; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let k = -1; k <= 1; k++) for(let y = g - 3; y < g; y++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('0', x + .5, g); last = x; n++; } }
function drawBeavers(){
  for(const f of foes){ if(f.dead || f.k !== '0' || !(f.state === 'wind' || f.state === 'gnaw') || !beaverIn(f)) continue; const wnd = f.state === 'wind', n = f.bvN || 0, ok = !wnd && n >= BV_N;
    const [px, py] = world2screen(P.x, P.y - 2.9), r = Math.max(5, S * .12); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#9C36B5'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(wnd ? '곧 이를 갈아요 · 현을 여러 번!' : ok ? '좋아요, 떨림 맞받기!' : `G·A·E현을 빠르게 ${BV_N - n}번 더!`, px, py - r * 1.6);
    for(let i = 0; i < BV_N; i++){ const cx = px + (i - 1) * r * 2.8; ctx.beginPath(); ctx.arc(cx, py, r, 0, TAU); if(i < n){ ctx.fillStyle = ok ? '#2F9E44' : '#9C36B5'; ctx.fill(); } else { ctx.strokeStyle = '#9C36B5'; ctx.lineWidth = 2; ctx.stroke(); } }
    if(!wnd){ const k = Math.max(0, f.bvT / BV_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + r * 1.5, w, S * .07); ctx.fillStyle = '#9C36B5'; ctx.fillRect(px - w / 2, py + r * 1.5, w * k, S * .07); }
    ctx.restore(); } }
const AU_NEAR = 8, AU_WARN = .8, AU_T = 1.6, AU_R = 8, AU_CD = 5, AU_V = 3.5; // 아우다체 오소리('9'): 'audace' 예고 → 1.6초 으르렁, 끝날 때 오소리 쪽으로 달려들고 있으면(속도 3.5 넘게) 버팀(badgerDare), 아니면 곁 8칸 안에서 한 번 맞음 — 치타는 아무 쪽이나 달리면 되지만 오소리는 '다가가는' 쪽만
function badgerIn(f){ return Math.abs(P.x - f.x) < AU_R && Math.abs(P.y - f.y) < 4; }
function badgerDare(f){ return Math.abs(P.vx) >= AU_V && Math.sign(P.vx) === (Math.sign(f.x - P.x) || 1); }
function placeBadgers(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 78; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let k = -1; k <= 1; k++) for(let y = g - 4; y < g; y++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('9', x + .5, g); last = x; n++; } }
function drawBadgers(){
  for(const f of foes){ if(f.dead || f.k !== '9' || !(f.state === 'wind' || f.state === 'growl') || !badgerIn(f)) continue; const wnd = f.state === 'wind', ok = !wnd && badgerDare(f);
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(ok ? '좋아요, 겁 없이 돌진!' : (f.x > P.x ? '오소리 쪽으로 달려요! →' : '← 오소리 쪽으로 달려요!'), px, py);
    if(!wnd){ const k = Math.max(0, f.au / AU_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#495057'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07);
      const [ax, ay] = world2screen(P.x, P.y - .8), [bx] = world2screen(f.x, f.y - .8); ctx.globalAlpha = .55 + .2 * Math.sin(T * 10); ctx.strokeStyle = ok ? '#2F9E44' : '#868E96'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx - Math.sign(bx - ax) * S * .6, ay); ctx.stroke(); ctx.setLineDash([]);
      const tx = bx - Math.sign(bx - ax) * S * .6, sd = Math.sign(bx - ax) || 1; ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(tx + sd * 8, ay); ctx.lineTo(tx - sd * 2, ay - 6); ctx.lineTo(tx - sd * 2, ay + 6); ctx.closePath(); ctx.fill(); }
    ctx.restore(); } }
const SA_NEAR = 8, SA_WARN = .8, SA_T = 1.8, SA_R = 8, SA_CD = 5; // 살탄도 개구리('8'): 'saltando' 예고 → 1.8초 웅크림, 그사이 개구리를 뛰어넘어 처음과 반대쪽에 서 있으면 버팀(frogCross), 같은 쪽이면 곁 8칸 안에서 한 번 맞음 — 거리(두루미·펭귄)가 아니라 '어느 쪽'을 봐요
function frogIn(f){ return Math.abs(P.x - f.x) < SA_R && Math.abs(P.y - f.y) < 4; }
function frogCross(f){ return (Math.sign(P.x - f.x) || 1) !== f.side0; }
function placeFrogs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 74; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('8', x + .5, g); last = x; n++; } }
function drawFrogs(){
  for(const f of foes){ if(f.dead || f.k !== '8' || !(f.state === 'wind' || f.state === 'crouch') || !frogIn(f)) continue; const wnd = f.state === 'wind', ok = !wnd && frogCross(f);
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = ok ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(ok ? '좋아요, 건너편이에요' : '⤴ 개구리를 뛰어넘어요!', px, py); if(!wnd){ const k = Math.max(0, f.sa / SA_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#2B8A3E'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07);
      const sd = -f.side0, [gx, gy] = world2screen(f.x + sd * .8, f.y), [hx] = world2screen(f.x + sd * SA_R, f.y), x0 = Math.min(gx, hx), w0 = Math.abs(hx - gx); ctx.globalAlpha = .1 + .05 * Math.sin(T * 8); ctx.fillStyle = '#8CE99A'; ctx.fillRect(x0, gy - S * 1.4, w0, S * 1.4);
      const [ax, ay] = world2screen(f.x, f.y - 2.2); ctx.globalAlpha = .7; ctx.strokeStyle = '#2B8A3E'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax - sd * S * 1.2, ay + S * .6); ctx.quadraticCurveTo(ax, ay - S * .6, ax + sd * S * 1.2, ay + S * .6); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore(); } }
const MD_NEAR = 8, MD_WARN = .8, MD_T = 1.6, MD_R = 8, MD_IN0 = 3, MD_IN1 = 6, MD_CD = 5; // 모데라토 두루미('7'): 'moderato' 예고 → 1.6초 긴 부리 겨누기, 끝날 때 곁 8칸 안에서 두루미와 가로 3~6칸(알맞은 거리)이면 버팀(craneKeep), 너무 가깝거나(부리) 조금 멀면(날개) 한 번 맞음 — 펭귄(바짝)과 숫양 사이
function craneIn(f){ return Math.abs(P.x - f.x) < MD_R && Math.abs(P.y - f.y) < 4; }
function craneMid(f){ const ax = Math.abs(P.x - f.x); return ax >= MD_IN0 && ax <= MD_IN1 && Math.abs(P.y - f.y) < 2.5; }
function placeCranes(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 70; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('7', x + .5, g); last = x; n++; } }
function drawCranes(){
  for(const f of foes){ if(f.dead || f.k !== '7' || !(f.state === 'wind' || f.state === 'peck') || !craneIn(f)) continue; const mid = craneMid(f), wnd = f.state === 'wind';
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = mid ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(mid ? '좋아요, 알맞은 거리' : '↔ 두루미와 3~6칸 거리로!', px, py); if(!wnd){ const k = Math.max(0, f.md / MD_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#C92A2A'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    for(const sd of [-1, 1]){ const [gx, gy] = world2screen(f.x + sd * MD_IN0, f.y), [hx] = world2screen(f.x + sd * MD_IN1, f.y); const x0 = Math.min(gx, hx), w0 = Math.abs(hx - gx); ctx.globalAlpha = .12 + .06 * Math.sin(T * 8); ctx.fillStyle = '#FF8787'; ctx.fillRect(x0, gy - S * 1.4, w0, S * 1.4); ctx.globalAlpha = .6; ctx.strokeStyle = '#C92A2A'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - S * 1.4); ctx.moveTo(hx, gy); ctx.lineTo(hx, gy - S * 1.4); ctx.stroke(); ctx.setLineDash([]); } ctx.restore(); } }
function drawRams(){
  for(const f of foes){ if(f.dead || f.k !== '5' || !(f.state === 'wind' || f.state === 'butt') || !ramIn(f)) continue; const look = lacLook(f), wnd = f.state === 'wind';
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = look ? '#2F9E44' : '#E03131'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(look ? '좋아요, 맞서요' : '↪ 숫양 쪽을 봐요!', px, py); if(!wnd){ const k = Math.max(0, f.rs / RS_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#E8590C'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
const VL_NEAR = 8, VL_WARN = .8, VL_T = 1.4, VL_R = 7, VL_CD = 5; // 볼란테 제비('4'): 'volante' 예고 → 1.4초 높이 맴돌기, 끝날 때 곁 7칸에서 공중이면(!P.onG) 낚아채 한 번 맞음, 땅에 붙어 있으면 피함 — 레지에로 나비(땅이면 맞음)의 반대
function swallowIn(f){ return Math.abs(P.x - f.x) < VL_R && Math.abs(P.y - f.y) < 5; }
function placeSwallows(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 58; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('4', x + .5, g); last = x; n++; } }
function drawSwallows(){
  for(const f of foes){ if(f.dead || f.k !== '4' || !(f.state === 'wind' || f.state === 'swoop') || !swallowIn(f)) continue; const wnd = f.state === 'wind', low = P.onG;
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; const k = wnd ? 1 : Math.max(0, f.vl / VL_T), soon = !wnd && k < .3; ctx.fillStyle = low ? '#2F9E44' : soon ? '#E03131' : '#1C7ED6'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(low ? '좋아요, 땅에 붙어 있어요' : soon ? '⤵ 지금 내려와요!' : '뛰지 말고 땅에 있어요', px, py); if(!wnd){ const w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = soon ? '#E03131' : '#4DABF7'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
function drawMotos(){
  for(const f of foes){ if(f.dead || f.k !== '3' || !(f.state === 'wind' || f.state === 'crouch') || !motoIn(f)) continue; const wnd = f.state === 'wind', air = Math.abs(P.vx) >= CM_V;
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; const k = wnd ? 1 : Math.max(0, f.cm / CM_T), soon = !wnd && k < .3; ctx.fillStyle = air ? '#2F9E44' : soon ? '#E03131' : '#E8590C'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(air ? '좋아요, 계속 달려요' : soon ? '→ 지금 달려요!' : '멈추지 말고 달려요', px, py); if(!wnd){ const w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = soon ? '#E03131' : '#FD7E14'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
function placeLacs(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 46; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('1', x + .5, g); last = x; n++; } }
function drawLacs(){
  for(const f of foes){ if(f.dead || f.k !== '1' || !(f.state === 'wind' || f.state === 'weep') || !lacIn(f)) continue; const look = lacLook(f), wnd = f.state === 'wind';
    const [px, py] = world2screen(P.x, P.y - 2.9); ctx.save(); ctx.globalAlpha = .95; ctx.fillStyle = look ? '#E03131' : '#2F9E44'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(look ? '↩ 등을 돌려요!' : '좋아요, 그대로', px, py); if(!wnd){ const k = Math.max(0, f.lc / LC_T), w = S * .9; ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px - w / 2, py + S * .12, w, S * .07); ctx.fillStyle = '#4DABF7'; ctx.fillRect(px - w / 2, py + S * .12, w * k, S * .07); }
    ctx.restore(); } }
function placeCalls(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 38; x < L.w - 14 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('C', x + .5, g); last = x; n++; } }
function callIn(f){ return Math.abs(P.x - f.x) < CR_R && Math.abs(P.y - f.y) < 4; }
function callPick(){ const o = ['G']; if(has('A')) o.push('A'); if(has('E')) o.push('E'); return o[Math.floor(Math.random() * o.length)]; }
function callAnswer(s){ if(P.dead > 0) return; for(const f of foes){ if(f.dead || f.k !== 'C' || f.state !== 'call' || f.crDone || f.crS !== s || !callIn(f)) continue; f.crDone = true; f.st = Math.min(f.st, .2); save.stats.callAnswer = (save.stats.callAnswer || 0) + 1; if(save.stats.callAnswer >= 15) grant('callAnswer15'); texts.push({x:P.x, y:P.y - 2, s:`${s}! 척하면 척`, c:'#E8590C', t:.7}); burst(P.x, P.y - 1, ['#FFA94D', '#FFE8CC', '#FFFFFF'], 10, 3); } }
function drawCalls(){
  for(const f of foes){ if(f.dead || f.k !== 'C' || !(f.state === 'wind' || f.state === 'call') || f.crDone) continue; const wnd = f.state === 'wind';
    const [ax, ay] = world2screen(f.x - CR_R, f.y - 4), [bx, by] = world2screen(f.x + CR_R, f.y + .1);
    ctx.save(); ctx.globalAlpha = .7; ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.setLineDash([S * .14, S * .1]); ctx.strokeRect(ax, ay, bx - ax, by - ay); ctx.setLineDash([]);
    const [px, py] = world2screen(P.x, P.y - 2.9), r = Math.max(12, S * .36); ctx.globalAlpha = .95; ctx.fillStyle = '#FFF4E6'; ctx.strokeStyle = '#E8590C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D9480F'; ctx.font = `900 ${Math.max(13, S * .42) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.crS, px, py + 1);
    ctx.font = `800 ${Math.max(10, S * .24) | 0}px Pretendard, sans-serif`; ctx.fillText(wnd ? '곧 따라 켜기' : `따라 켜! ${Math.max(0, f.st).toFixed(1)}`, px, py + r + Math.max(10, S * .26)); ctx.textBaseline = 'alphabetic';
    ctx.restore(); } }
function placeSottos(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 14 && n < max; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('S', x + .5, g); last = x; n++; } }
function sottoHitP(f){ if(P.dead > 0 || P.inv > 0) return false; const d = (P.x - (f.x + f.sv * .4)) * f.sv; if(d < -.3 || d > SV_LEN) return false; const hh = SV_H0 + Math.max(0, d) * SV_K, cy = f.y - SV_CY; return P.y > cy - hh && P.y - 1.4 < cy + hh; }
function drawSottos(){
  for(const f of foes){ if(f.dead || f.k !== 'S' || !(f.state === 'wind' || f.state === 'blast')) continue; const x0 = f.x + f.sv * .4, cy = f.y - SV_CY, x1 = x0 + f.sv * SV_LEN, h1 = SV_H0 + SV_LEN * SV_K;
    const [ax, ay0] = world2screen(x0, cy - SV_H0), [, ay1] = world2screen(x0, cy + SV_H0), [bx, by0] = world2screen(x1, cy - h1), [, by1] = world2screen(x1, cy + h1);
    ctx.save(); ctx.beginPath(); ctx.moveTo(ax, ay0); ctx.lineTo(bx, by0); ctx.lineTo(bx, by1); ctx.lineTo(ax, ay1); ctx.closePath();
    if(f.state === 'wind'){ ctx.globalAlpha = .12 + .08 * Math.sin(T * 14); ctx.fillStyle = '#7048E8'; ctx.fill(); ctx.globalAlpha = .7; ctx.strokeStyle = '#7048E8'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.setLineDash([S * .14, S * .1]); ctx.stroke(); ctx.setLineDash([]);
      const [sx, sy] = world2screen(x0 + f.sv * 1, f.y - .3); ctx.globalAlpha = .9; ctx.fillStyle = '#2B8A3E'; ctx.font = `800 ${Math.max(10, S * .26) | 0}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('여기 조용', sx, sy); }
    else { ctx.globalAlpha = .45; ctx.fillStyle = '#845EF7'; ctx.fill(); ctx.globalAlpha = .9; ctx.strokeStyle = '#5F3DC4'; ctx.lineWidth = Math.max(2, S * .07); ctx.stroke(); }
    ctx.restore(); } }
function placeVoltas(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 32; x < L.w - 16 && n < max; x++){
    if(x - last < 22 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -2; k <= 2; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 1.5)) continue;
    spawn('V', x + .5, g); last = x; n++; } }
function voltaIn(f, a, b){ const d = (P.x - f.x) * f.vs; return d > a && d < b && P.y > f.y - VO_H && P.y < f.y + 1; }
function voltaStrike(f, z){ const a = z === 1 ? VO_IN : VO_MID, b = z === 1 ? VO_MID : VO_OUT; f.vFlash = z; f.vfT = .25; for(let i = 0; i < 6; i++) burst(f.x + f.vs * (a + (b - a) * i / 5), f.y - .1, ['#F08C00', '#FFD8A8'], 2, 3); sfx('land');
  if(!f.voHit && P.dead <= 0 && !(P.inv > 0) && voltaIn(f, a, b)){ f.voHit = true; save.stats.voltaHits = (save.stats.voltaHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:z === 1 ? '1. 쾅!' : '2. 쾅!', c:'#E8590C', t:.6}); } }
function drawVoltas(){
  for(const f of foes){ if(f.dead || f.k !== 'V' || !(f.state === 'wind' || f.state === 'volta' || f.vfT > 0)) continue;
    for(const z of [1, 2]){ const a = z === 1 ? VO_IN : VO_MID, b = z === 1 ? VO_MID : VO_OUT, x0 = f.x + f.vs * a, x1 = f.x + f.vs * b, [sx0, sy] = world2screen(Math.min(x0, x1), f.y), [sx1] = world2screen(Math.max(x0, x1), f.y), [, ty] = world2screen(0, f.y - VO_H); if(sx1 < -S || sx0 > W + S) continue;
      const live = f.state === 'wind' || (f.state === 'volta' && (z === 2 || f.st > VO_GAP)), flash = f.vfT > 0 && f.vFlash === z; ctx.save();
      if(flash){ ctx.fillStyle = 'rgba(232,89,12,.35)'; ctx.fillRect(sx0, ty, sx1 - sx0, sy - ty); }
      else if(live){ ctx.fillStyle = 'rgba(240,140,0,.1)'; ctx.fillRect(sx0, ty, sx1 - sx0, sy - ty); }
      ctx.globalAlpha = live || flash ? .9 : .3; ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(2, S * .06); ctx.setLineDash([S * .2, S * .14]); ctx.beginPath(); ctx.moveTo(sx0, sy - S * .1); ctx.lineTo(sx0, ty); ctx.lineTo(sx1, ty); ctx.lineTo(sx1, sy - S * .1); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#E8590C'; ctx.font = `italic 800 ${Math.max(12, S * .42) | 0}px serif`; ctx.textAlign = 'left'; ctx.fillText(z + '.', sx0 + S * .12, ty + S * .5); ctx.restore(); } } }
function strShadow(f){ const q = f.srQ || []; if(!q.length) return null; const now = f.srE - STR_LAG; if(now <= q[0].t) return q[0]; let s = q[0]; for(const r of q){ if(r.t <= now) s = r; else break; } return s; }
function drawStrs(){
  for(const f of foes){ if(f.dead || f.k !== 'U' || f.state !== 'str') continue; const sh = strShadow(f); if(!sh) continue; const [sx, sy] = world2screen(sh.x, sh.y); if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.save(); const q = f.srQ; ctx.fillStyle = 'rgba(112,72,232,.35)'; for(let i = 0; i < q.length; i += 4){ if(q[i].t < sh.t) continue; const [px, py] = world2screen(q[i].x, q[i].y); ctx.beginPath(); ctx.arc(px, py - S * .05, Math.max(1.5, S * .06), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = .55 + .2 * Math.sin(T * 10); ctx.fillStyle = '#5F3DC4'; ctx.beginPath(); ctx.ellipse(sx, sy - S * .75, S * .38, S * .75, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = .9; ctx.fillStyle = '#E5DBFF'; ctx.beginPath(); ctx.arc(sx - S * .12, sy - S * 1.15, S * .07, 0, TAU); ctx.arc(sx + S * .12, sy - S * 1.15, S * .07, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7048E8'; ctx.font = `italic 800 ${Math.max(11, S * .38) | 0}px serif`; ctx.textAlign = 'center'; ctx.fillText('str. ' + Math.max(0, f.st).toFixed(1), sx, sy - S * 1.75); ctx.restore(); } }
function harmHitP(f){ return P.y - 1.5 < f.hmy + .15 && P.y > f.hmy - .3 && Math.abs(P.x - f.x) < HM_LEN; }
function drawHarms(){
  for(const f of foes){ if(f.dead || f.k !== 'K' || (f.state !== 'wind' && f.state !== 'harm')) continue; const [ax, ay] = world2screen(f.x - HM_LEN, f.hmy), [bx] = world2screen(f.x + HM_LEN, f.hmy); if(bx < -S || ax > W + S) continue;
    ctx.save(); ctx.strokeStyle = '#0CA678'; if(f.state === 'wind'){ ctx.globalAlpha = .4 + .45 * (1 - f.st / HM_WARN); ctx.lineWidth = Math.max(2, S * .06); ctx.setLineDash([S * .25, S * .18]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, ay); ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.fillStyle = 'rgba(12,166,120,.14)'; ctx.fillRect(ax, ay - S * .3, bx - ax, S * .6); ctx.globalAlpha = .9; ctx.lineWidth = Math.max(3, S * .09); ctx.beginPath(); for(let i = 0; i <= 40; i++){ const x = ax + (bx - ax) * i / 40, y = ay + Math.sin(i * 1.3 + T * 30) * S * .12; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.globalAlpha = .75; ctx.fillStyle = '#087F5B'; ctx.font = `800 ${Math.round(S * .28)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; for(const k of [-1, 1]) ctx.fillText('◦', ax + (bx - ax) * (.5 + k * .35), ay - S * .32); ctx.restore(); } }
function dimR(f){ return f.state === 'dim' ? DIM_R0 * Math.max(0, f.st / DIM_T) : DIM_R0; }
function drawDims(){
  for(const f of foes){ if(f.dead || f.k !== 'Z' || (f.state !== 'wind' && f.state !== 'dim')) continue; const [sx, sy] = world2screen(f.dmx, f.dmy); if(sx < -S * 6 || sx > W + S * 6) continue; const r = dimR(f) * S;
    ctx.save(); ctx.strokeStyle = '#7048E8'; if(f.state === 'wind'){ ctx.globalAlpha = .45 + .4 * (1 - f.st / DIM_WARN); ctx.lineWidth = Math.max(2, S * .06); ctx.setLineDash([S * .25, S * .18]); ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.fillStyle = 'rgba(112,72,232,.12)'; ctx.beginPath(); ctx.arc(sx, sy, r + DIM_BAND * S, 0, TAU); ctx.arc(sx, sy, Math.max(0, r - DIM_BAND * S), 0, TAU, true); ctx.fill(); ctx.globalAlpha = .9; ctx.lineWidth = Math.max(3, S * .1); ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, r), 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = .7; ctx.fillStyle = '#5F3DC4'; ctx.font = `800 ${Math.round(S * .3)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('>', sx, sy); ctx.restore(); } }
const OB_NEAR = 9, OB_WARN = .6, OB_T = 3.2, OB_SPD = 3.4, OB_R = .55, OB_CD = 5;
function placeObls(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && n < max; x++){
    if(x - last < 28 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 2; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    spawn('O', x + .5, g); last = x; n++; } }
function oblEnd(f, how){ const o = f.ob; if(!o) return; f.ob = null; burst(o.x, o.y, ['#F783AC', '#FFDEEB', '#FFFFFF'], 10, 3);
  if(how === 'hit') return; if(how === 'slash'){ save.stats.oblSlash = (save.stats.oblSlash || 0) + 1; texts.push({x:o.x, y:o.y - .8, s:'방울 베기!', c:'#D6336C', t:.6}); }
  if(P.dead <= 0){ save.stats.oblDodge = (save.stats.oblDodge || 0) + 1; if(save.stats.oblDodge >= 15) grant('oblDodge15'); if(how !== 'slash') texts.push({x:P.x, y:P.y - 2, s:'방울 따돌림!', c:'#D6336C', t:.6}); } }
function stepObl(f, dt){ const o = f.ob; if(!o) return; o.t -= dt; const dx = P.x - o.x, dy = (P.y - .8) - o.y, d = Math.hypot(dx, dy) || 1; o.x += dx / d * OB_SPD * dt; o.y += dy / d * OB_SPD * dt;
  if(P.dead <= 0 && !(P.inv > 0) && Math.hypot(P.x - o.x, (P.y - .8) - o.y) < OB_R + .45){ save.stats.oblHits = (save.stats.oblHits || 0) + 1; hurtP(1, o.x); oblEnd(f, 'hit'); return; }
  if(o.t <= 0 || P.dead > 0) oblEnd(f, 'time'); }
function drawObls(){
  for(const f of foes){ const o = f.ob; if(!o) continue; const [sx, sy] = world2screen(o.x, o.y); if(sx < -S * 3 || sx > W + S * 3) continue; const k = o.t / OB_T;
    ctx.save(); ctx.fillStyle = 'rgba(247,131,172,.25)'; ctx.beginPath(); ctx.arc(sx, sy, S * .62, 0, TAU); ctx.fill(); ctx.fillStyle = '#F783AC'; ctx.strokeStyle = '#A61E4D'; ctx.lineWidth = Math.max(2, S * .06); ctx.beginPath(); ctx.arc(sx, sy, S * .4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = `800 ${Math.round(S * .42)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♫', sx, sy + S * .02);
    ctx.strokeStyle = '#D6336C'; ctx.lineWidth = Math.max(2, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .56, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); ctx.restore(); } }
function drawRoars(){
  for(const f of foes){ if(f.dead || f.k !== 'X' || f.state !== 'roar') continue; const k = f.ffR / FF_LEN;
    for(const sg of [-1, 1]){ const [sx, sy] = world2screen(f.x + sg * f.ffR, f.y); if(sx < -S * 3 || sx > W + S * 3) continue; ctx.save(); ctx.strokeStyle = `rgba(232,89,12,${.9 - .6 * k})`; ctx.lineWidth = Math.max(3, S * .12); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(sx, sy, S * .25, S * .75, 0, sg > 0 ? -Math.PI / 2 : Math.PI / 2, sg > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.stroke(); ctx.globalAlpha = .5; ctx.beginPath(); ctx.ellipse(sx - sg * S * .3, sy, S * .18, S * .5, 0, sg > 0 ? -Math.PI / 2 : Math.PI / 2, sg > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.stroke(); ctx.restore(); } } }
function placeInverts(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 46; x < L.w - 16 && n < max; x++){
    if(x - last < 32 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 4) continue;
    let flat = true; for(let k = -1; k <= 1; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    spawn('H', x + .5, g); last = x; n++; } }
function stepInvert(dt){ if(!(st.invT > 0)) return; st.invT -= dt; if(st.invT <= 0){ st.invT = 0; if(!st.invHurt && P.dead <= 0){ save.stats.invCalm = (save.stats.invCalm || 0) + 1; if(save.stats.invCalm >= 15) grant('invCalm15'); texts.push({x:P.x, y:P.y - 2, s:'침착하게 버텼어요!', c:'#4C6EF5', t:.7}); } else texts.push({x:P.x, y:P.y - 2, s:'방향이 돌아왔어요', c:'#4C6EF5', t:.6}); } }
function legEnd(f){ f.state = 'idle'; f.cd = LEG_CD; if(!f.lgHit && f.lgNear && P.dead <= 0){ save.stats.legDodge = (save.stats.legDodge || 0) + 1; if(save.stats.legDodge >= 15) grant('legDodge15'); texts.push({x:P.x, y:P.y - 2, s:'끌려가지 않았어요!', c:'#C2408A', t:.6}); } f.lgNear = false; }
function drawInvert(){ if(!(st.invT > 0) || P.dead > 0) return; const [px, py] = world2screen(P.x, P.y - 2.6); ctx.save(); ctx.fillStyle = '#4C6EF5'; ctx.globalAlpha = .75 + .25 * Math.sin(T * 10); ctx.font = `800 ${Math.round(S * .3)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⇄ ' + st.invT.toFixed(1), px, py); ctx.restore(); }
function drawLegatos(){
  for(const f of foes){ if(f.dead || f.k !== 'A' || (f.state !== 'slur' && f.state !== 'wind')) continue; const [ax, ay] = world2screen(f.x, f.y - .6); if(ax < -S * 12 || ax > W + S * 12) continue;
    const slur = f.state === 'slur', [bx, by] = slur ? world2screen(P.x, P.y - .7) : [ax + (f.face || 1) * S * 2.2, ay]; ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = slur ? '#C2408A' : hexA('#C2408A', .45 + .4 * Math.sin(T * 30)); ctx.lineWidth = slur ? Math.max(3, S * .1) : 2; if(!slur) ctx.setLineDash([7, 6]);
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - S * (.8 + .15 * Math.abs(bx - ax) / S); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke(); ctx.restore(); } }
function rtnEnd(s){ const f = s.rtn; if(!f || s.rtnDone) return; s.rtnDone = true;
  if(!f.rtHit && s.rtnNear && P.dead <= 0){ save.stats.rtnDodge = (save.stats.rtnDodge || 0) + 1; if(save.stats.rtnDodge >= 15) grant('rtnDodge15'); texts.push({x:P.x, y:P.y - 2, s:'두 번 다 넘었어요!', c:'#E0559A', t:.6}); } }
function ricEnd(s){ const f = s.ric; if(!f || s.ricDone) return; s.ricDone = true;
  if(!f.rcHit && s.ricNear && P.dead <= 0){ save.stats.ricDodge = (save.stats.ricDodge || 0) + 1; if(save.stats.ricDodge >= 15) grant('ricDodge15'); texts.push({x:P.x, y:P.y - 2, s:'물수제비 넘기!', c:'#2F9BFF', t:.6}); } }
function subHidden(f){ return f.k === 'P' && f.state === 'hide'; }
function marGround(x){ for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(Math.floor(x), y))) return y; return ROWS; }
function drawMarcs(){
  for(const f of foes){ if(f.dead || f.k !== 'N') continue;
    if(f.state === 'mark'){ const k = 1 - f.st / MAR_WARN, [sx, sy] = world2screen(f.mx, f.mg); if(sx < -S * 2 || sx > W + S * 2) continue; ctx.save(); ctx.strokeStyle = `rgba(46,140,70,${.45 + .5 * k})`; ctx.lineWidth = Math.max(2, S * .08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const w = S * MAR_R, hh = S * (.25 + .25 * k); ctx.beginPath(); ctx.moveTo(sx - w * .7, sy - S * .1); ctx.lineTo(sx, sy - S * .1 - hh); ctx.lineTo(sx + w * .7, sy - S * .1); ctx.stroke();
      ctx.fillStyle = `rgba(46,140,70,${.08 + .18 * k})`; ctx.fillRect(sx - w, sy - S * MAR_H * k, w * 2, S * MAR_H * k); ctx.restore(); }
    if(f.spT > 0){ const [sx, sy] = world2screen(f.mx, f.mg); ctx.save(); ctx.globalAlpha = Math.min(1, f.spT / .15); ctx.fillStyle = '#2E8C46'; ctx.strokeStyle = '#E8FFD8'; ctx.lineWidth = 1.5;
      for(let i = -2; i <= 2; i++){ const bx = sx + i * S * .3, hh = S * MAR_H * (1 - Math.abs(i) * .22); ctx.beginPath(); ctx.moveTo(bx - S * .13, sy); ctx.lineTo(bx, sy - hh); ctx.lineTo(bx + S * .13, sy); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); } } }
function placeHedges(si){
  if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 44; x < L.w - 16 && n < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5)) continue; const g = groundAt(x); if(g < 5) continue;
    let flat = true; for(let k = -3; k <= 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue;
    let ok = true; for(let y = g - 3; y < g; y++) for(let k = -1; k <= 1; k++) if(tileAt(x + k, y) !== ' ') ok = false; if(!ok) continue;
    if(foes.some(f => !f.dead && Math.abs(f.x - x) < 5)) continue;
    spawn('Y', x + .5, g); last = x; n++; } }
function ppPop(f){ const g = f.ppBy; if(!g) return; f.ppBy = null; if(g.ward === f){ g.ward = null; g.ppCd = PP_CD; } burst(f.x, f.y - f.h / 2, ['#FFB8E0', '#FFFFFF'], 12, 4); sfx('crystal'); texts.push({x:f.x, y:f.y - 1.4, s:'거품 톡!', c:'#E0559A', t:.7});
  save.stats.ppPops = (save.stats.ppPops || 0) + 1; if(save.stats.ppPops >= 10) grant('ppPop10'); }
function drawGuards(){
  ctx.save(); for(const g of foes){ if(g.dead || g.k !== 'f' || !g.ward || g.ward.dead) continue; const w = g.ward; const [ax, ay] = world2screen(g.x, g.y - .3), [bx, by] = world2screen(w.x, w.y - w.h / 2); if(Math.max(ax, bx) < -S * 4 || Math.min(ax, bx) > W + S * 4) continue;
    ctx.strokeStyle = 'rgba(224,85,154,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]); ctx.lineDashOffset = -T * 10; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    const r = (Math.max(w.w, w.h) * .75 + .25 + Math.sin(T * 4) * .04) * S; ctx.fillStyle = 'rgba(255,184,224,.22)'; ctx.strokeStyle = 'rgba(224,85,154,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(bx - r * .3, by - r * .3, r * .35, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
  ctx.restore(); }
function drawRits(){
  ctx.save(); for(const f of foes){ if(f.dead || f.k !== 'a') continue; const [sx, sy] = world2screen(f.x, f.y - .3); if(sx < -S * 6 || sx > W + S * 6) continue;
    const near = Math.hypot(P.x - f.x, (P.y - .7) - (f.y - .3)) < RIT_R; ctx.fillStyle = near ? 'rgba(120,150,200,.16)' : 'rgba(120,150,200,.08)'; ctx.beginPath(); ctx.arc(sx, sy, RIT_R * S, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(110,140,190,.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -T * 6; ctx.beginPath(); ctx.arc(sx, sy, RIT_R * S, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore(); }
function placeConductors(si){
  if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99, n = 0; const max = si >= 3 ? 2 : 1;
  for(let x = 18; x < L.w - 14 && n < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4)) continue; const g = groundAt(x); if(g < 5) continue;
    let ok = true; for(let y = g - 4; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    const near = foes.filter(f => !f.dead && f.k !== 'z' && f.k !== 'n' && Math.abs(f.x - x) < TEMPO_R - 1).length; if(near < 3) continue;
    spawn('z', x + .5, g - 1); last = x; n++;
  }
}
const tempoNear = f => f.k !== 'z' && foes.some(z => z.k === 'z' && !z.dead && !(z.stun > 0) && Math.abs(z.x - f.x) < TEMPO_R && Math.abs(z.y - f.y) < TEMPO_R);
function placeBells(si){
  L.bells = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const used = x => (L.pads || []).some(p => x > p.x0 - 2 && x < p.x1 + 2) || (L.zips || []).some(z => x > z.x0 - 2 && x < z.x1 + 2) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || (L.bossAt && x > L.bossAt - 12) || items.some(i => Math.abs(i.x - x) < 1.5);
  let last = -99;
  for(let x = 12; x < L.w - 12 && L.bells.length < 2; x++){
    if(x - last < 40 || used(x)) continue; const g = groundAt(x); if(g < 4 || groundAt(x - 1) !== g || groundAt(x + 1) !== g) continue;
    let ok = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' '){ ok = false; break; } if(!ok) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 3 && f.x < x + 11).length; if(near < 2) continue;
    L.bells.push({x:x + .5, y:g, cd:0, ring:0, n:L.bells.length}); last = x;
  }
}
// 활 발판: 넓은 구덩이 위를 활처럼 오가는 세 칸 발판. 올라타면 함께 실려 가요
const LIFT_W = 3, LIFT_V = 2.4;
function placeLifts(si){
  L.lifts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 3 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  const used = (a, b) => (L.harps || []).some(h => b > h.x0 - 1 && a < h.x1 + 1) || (L.beats || []).some(h => b > h.x0 - 1 && a < h.x1 + 1) || (L.zips || []).some(z => b > z.x0 - 1 && a < z.x1 + 1) || (L.crumbs || []).some(c => b > c.x0 - 1 && a < c.x1 + 1) || (L.bossAt && b > L.bossAt - 8);
  let last = -99;
  for(let x = 8; x < L.w - 8 && L.lifts.length < 1; x++){
    if(x - last < 20) continue; const g = groundAt(x - 1); if(g < 5 || !pit(x, g)) continue;
    let w = 0; while(w < 16 && pit(x + w, g)) w++; const g2 = groundAt(x + w); if(w < 6 || w > 15 || g2 < 0 || Math.abs(g2 - g) > 2 || used(x, x + w)) { x += w; continue; }
    let clear = true; for(let dx = 0; dx < w && clear; dx++) for(let y = g - 3; y < g; y++) if(solidCh(tileAt(x + dx, y))){ clear = false; break; } if(!clear){ x += w; continue; }
    const y = Math.min(g, g2); L.lifts.push({a:x + .1, b:x + w - LIFT_W - .1, x:x + .1, y, dir:1, dx:0, ride:false, n:L.lifts.length}); last = x + w; x += w;
  }
}
function stepLifts(dt, py0){
  if(!L.lifts || !L.lifts.length) return;
  for(const l of L.lifts){ const ox = l.x; l.x += l.dir * LIFT_V * dt; if(l.x >= l.b){ l.x = l.b; l.dir = -1; } else if(l.x <= l.a){ l.x = l.a; l.dir = 1; } l.dx = l.x - ox;
    if(P.dead > 0) continue;
    const on = P.vy >= 0 && P.x > l.x - .25 && P.x < l.x + LIFT_W + .25 && py0 <= l.y + .05 && P.y >= l.y - .05;
    if(on){ if(!P.onG && P.vy > 4){ P.land = .15; sfx('land'); } P.y = l.y; P.vy = 0; P.onG = true; P.x += l.dx; if(!l.ride){ l.ride = true; l.from = P.x < (l.a + l.b) / 2 + 1.5 ? -1 : 1; } if(!save.seenTip.lf && !st.weekly) tip('lf'); }
    else if(l.ride && P.onG){ l.ride = false; const side = P.x < l.a ? -1 : P.x > l.b + LIFT_W ? 1 : 0; if(side && side !== l.from){ save.stats.liftRides = (save.stats.liftRides || 0) + 1; if(save.stats.liftRides >= 15) grant('lift15'); texts.push({x:P.x, y:P.y - 1.8, s:'활 발판으로 건넜어요', c:'#C9A0FF', t:.8}); } }
  }
}
function drawLifts(){
  if(!L.lifts || !L.lifts.length) return; ctx.save();
  for(const l of L.lifts){ const [x, y] = world2screen(l.x, l.y), [ax] = world2screen(l.a, l.y), [bx] = world2screen(l.b + LIFT_W, l.y); if(bx < -S * 2 || ax > W + S * 2) continue;
    ctx.strokeStyle = 'rgba(201,160,255,.35)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(ax, y + S * .12); ctx.lineTo(bx, y + S * .12); ctx.stroke(); ctx.setLineDash([]);
    const w = LIFT_W * S, g = ctx.createLinearGradient(0, y, 0, y + S * .32); g.addColorStop(0, '#8A5A2E'); g.addColorStop(1, '#5A3A1E'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y + S * .38, x + w, y); ctx.lineTo(x + w, y + S * .12); ctx.quadraticCurveTo(x + w / 2, y + S * .5, x, y + S * .12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#F2E6D0'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + S * .1, y - S * .02); ctx.lineTo(x + w - S * .1, y - S * .02); ctx.stroke();
    glow(x + w / 2, y + S * .2, S * .9, 'rgba(201,160,255,' + (l.ride ? .35 : .15) + ')'); }
  ctx.restore();
}
// 박자 가시: 평지 6칸에 가시가 두 칸씩 번갈아 솟아요(1.1초마다). 박자를 보고 건너거나 뛰어넘어요
const RSP_T = 1.1, RSP_W = 6;
// 레가토 얼음: 평평한 땅 7~9칸이 미끄러워요. 잘 안 서고, 방향을 바꾸기 어려워요(뒤 3칸은 늘 땅이라 안전)
const ICE_ACC = .2, ICE_FR = 1.2;
function placeIces(si){
  L.ices = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => (L.pads || []).some(p => x > p.x0 - 3 && x < p.x1 + 3) || (L.zips || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.bells || []).some(b => Math.abs(b.x - x) < 4) || (L.beats || []).some(b => x > b.x0 - 3 && x < b.x1 + 3) || (L.crumbs || []).some(c => x > c.x0 - 3 && x < c.x1 + 3) || (L.rsp || []).some(r => x > r.x0 - 3 && x < r.x1 + 3) || (L.lifts || []).some(l => x > Math.min(l.a, l.b) - 3 && x < Math.max(l.a, l.b) + 3) || foes.some(f => f.k === 'n' && Math.abs(f.x - x) < 4) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 3) || (L.bossAt && x > L.bossAt - 14);
  let last = -99;
  for(let x = 12; x < L.w - 16 && L.ices.length < 2; x++){
    if(x - last < 34) continue; const g = groundAt(x); if(g < 4 || groundAt(x - 1) !== g || groundAt(x - 2) !== g) continue;
    let len = 0; while(len < 12){ const xx = x + len; if(groundAt(xx) !== g || busy(xx)) break; let clear = true; for(let y = g - 2; y < g; y++) if(solidCh(tileAt(xx, y)) || tileAt(xx, y) === '^') clear = false; if(!clear || '^J'.includes(tileAt(xx, g))) break; len++; }
    if(len < 7 + 3) continue; const L2 = Math.min(9, len - 3); L.ices.push({x0:x, x1:x + L2, y:g, in:false}); last = x + L2;
  }
}
// 아다지오 모래시계: 적이 몰린 곳 앞에 떠 있어요. 닿으면 4.5초 동안 적과 적의 탄이 아주 느려져요(보스 제외)
const ADAGIO_T = 4.5, ADAGIO_K = .35;
function placeGlasses(si){
  L.glasses = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99;
  for(let x = 14; x < L.w - 16 && L.glasses.length < 2; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2)) continue;
    const g = groundAt(x); if(g < 4 || groundAt(x + 1) !== g) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 3 && f.x < x + 18).length; if(near < 2) continue;
    L.glasses.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepGlasses(dt){
  if(st.slowT > 0){ st.slowT -= dt; if(st.slowT <= 0){ st.slowT = 0; texts.push({x:P.x, y:P.y - 2, s:'다시 제 박자로', c:'#9FD8FF', t:.8}); } }
  if(!L.glasses || P.dead > 0) return;
  for(const g of L.glasses){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.slowT = ADAGIO_T; sfx('lamp'); burst(g.x, g.y, ['#9FD8FF', '#FFFFFF', '#C9B3FF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#9FD8FF', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'아다지오…', c:'#9FD8FF', t:1}); save.stats.adagios = (save.stats.adagios || 0) + 1; if(save.stats.adagios >= 10) grant('adagio10'); if(!save.seenTip.ag && !st.weekly) tip('ag'); }
}
function drawGlasses(){
  if(st.slowT > 0){ ctx.save(); ctx.fillStyle = `rgba(120,180,255,${Math.min(.14, st.slowT * .05)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if(!L.glasses || !L.glasses.length) return; ctx.save();
  for(const g of L.glasses){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.2 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue; const w = S * .34, h = S * .5;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(159,216,255,.45)'); gl.addColorStop(1, 'rgba(159,216,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(T * 1.3 + g.x) * .15);
    ctx.fillStyle = '#C9A06A'; ctx.fillRect(-w, -h - S * .06, w * 2, S * .07); ctx.fillRect(-w, h, w * 2, S * .07);
    ctx.fillStyle = 'rgba(230,245,255,.85)'; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1, S * .03);
    ctx.beginPath(); ctx.moveTo(-w * .8, -h); ctx.lineTo(w * .8, -h); ctx.lineTo(w * .1, 0); ctx.lineTo(w * .8, h); ctx.lineTo(-w * .8, h); ctx.lineTo(-w * .1, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    const k = (T * .25 + g.x) % 1; ctx.fillStyle = '#FFD27A'; ctx.beginPath(); ctx.moveTo(-w * .55 * (1 - k), -h * (1 - k) + 1); ctx.lineTo(w * .55 * (1 - k), -h * (1 - k) + 1); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-w * .6 * k - 1, h - 1); ctx.lineTo(w * .6 * k + 1, h - 1); ctx.lineTo(0, h - h * .7 * k - 1); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
// 포르테 기호: 적이 몰린 곳 앞에 떠 있는 주황 𝆑𝆑. 닿으면 8초 동안 다음 공격 세 번이 +1 피해
const FORTE_N = 3, FORTE_T = 8, FORTE_ADD = 1;
function placeFortes(si){
  L.fortes = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99;
  for(let x = 20; x < L.w - 16 && L.fortes.length < 2; x++){
    if(x - last < 44 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8)) continue;
    const g = groundAt(x); if(g < 4 || groundAt(x + 1) !== g) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 14).length; if(near < 2) continue;
    L.fortes.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepFortes(dt){
  if(st.forteT > 0){ st.forteT -= dt; if(st.forteN <= 0 && st.forteUsing){ st.forteUsing = false; grant('forteAll'); } if(st.forteT <= 0){ st.forteT = 0; st.forteN = 0; st.forteUsing = false; } }
  if(!L.fortes || P.dead > 0) return;
  for(const g of L.fortes){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.forteN = FORTE_N; st.forteT = FORTE_T; st.forteUsing = true; sfx('lamp'); burst(g.x, g.y, ['#FF7A45', '#FFD27A', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#FF7A45', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'포르테! 세게 세 번', c:'#FF7A45', t:1}); save.stats.fortes = (save.stats.fortes || 0) + 1; if(!save.seenTip.fo && !st.weekly) tip('fo'); }
}
// 아르페지오 기호: 떠 있는 하늘색 물결 화음. 닿으면 ARP_T초 동안 E현 화살이 세 갈래(±ARP_A)로 펼쳐져요
const ARP_T = 8, ARP_A = .26;
function placeArps(si){
  L.arps = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 24; x < L.w - 16 && L.arps.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 6) || (L.warps || []).some(w => Math.abs(w.x - x) < 5 || Math.abs(w.ex - x) < 4) || (L.pedals || []).some(d => Math.abs(d.x - x) < 4)) continue;
    const g = groundAt(x); if(g < 4 || groundAt(x + 1) !== g) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 3 && f.x < x + 18).length; if(near < 1) continue;
    L.arps.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepArps(dt){
  if(st.arpT > 0){ st.arpT -= dt; if(st.arpT < 0) st.arpT = 0; }
  if(!L.arps || P.dead > 0) return;
  for(const g of L.arps){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.arpT = ARP_T; sfx('lamp'); burst(g.x, g.y, ['#5AC8FA', '#BFE0FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5AC8FA', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'아르페지오! 화살 세 갈래', c:'#2F9BFF', t:1}); save.stats.arps = (save.stats.arps || 0) + 1; if(!save.seenTip.ap && !st.weekly) tip('ap'); }
}
function drawArps(){
  if(st.arpT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.1); ctx.save(); ctx.strokeStyle = '#2F9BFF'; ctx.globalAlpha = .55 + .3 * Math.sin(T * 8); ctx.lineWidth = Math.max(1.5, S * .06); ctx.lineCap = 'round';
    for(const a of [-ARP_A * 2, 0, ARP_A * 2]){ ctx.beginPath(); ctx.moveTo(px, py + S * .1); ctx.lineTo(px + Math.sin(a) * S * .4, py + S * .1 - Math.cos(a) * S * .4); ctx.stroke(); } ctx.restore(); }
  if(!L.arps || !L.arps.length) return; ctx.save();
  for(const g of L.arps){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(90,200,250,.4)'); gl.addColorStop(1, 'rgba(90,200,250,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(240,250,255,.92)'; ctx.strokeStyle = '#2F9BFF'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1F6FD0'; ctx.lineWidth = Math.max(1.2, S * .05); ctx.beginPath(); for(let i = 0; i <= 10; i++){ const yy = sy - S * .24 + i * S * .048, xx = sx - S * .1 + (i % 2 ? S * .07 : 0); if(i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke();
    ctx.fillStyle = '#1F6FD0'; for(const k of [0, 1, 2]){ ctx.beginPath(); ctx.ellipse(sx + S * .12, sy + S * .16 - k * S * .17, S * .07, S * .05, -.4, 0, TAU); ctx.fill(); } }
  ctx.restore();
}
// 아첼레란도 기호(accel.): 떠 있는 주황 » 표. 닿으면 ACC_T초 동안 달리기가 ACC_K배 빨라져요
const ACC_T = 6, ACC_K = 1.35;
function placeAccels(si){
  L.accels = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && L.accels.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 6) || (L.arps || []).some(g => Math.abs(g.x - x) < 8) || (L.warps || []).some(w => Math.abs(w.x - x) < 5 || Math.abs(w.ex - x) < 4) || (L.pedals || []).some(g => Math.abs(g.x - x) < 4)) continue;
    const g = groundAt(x); if(g < 4) continue; let flat = true; for(let k = 1; k < 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 3 && f.x < x + 20).length; if(near < 1) continue;
    L.accels.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepAccels(dt){
  if(st.accT > 0){ st.accT -= dt; if(st.accT <= 0){ st.accT = 0; texts.push({x:P.x, y:P.y - 2, s:'a tempo · 제 빠르기로', c:'#FF9F0A', t:.8}); } }
  if(!L.accels || P.dead > 0) return;
  for(const g of L.accels){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.accT = ACC_T; sfx('lamp'); burst(g.x, g.y, ['#FF9F0A', '#FFD27A', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#FF9F0A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'아첼레란도! 점점 빠르게', c:'#E07A00', t:1}); save.stats.accels = (save.stats.accels || 0) + 1; if(save.stats.accels >= 8) grant('accel8'); if(!save.seenTip.ac && !st.weekly) tip('ac'); }
}
function drawAccels(){
  if(st.accT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - .8); ctx.save(); ctx.strokeStyle = '#FF9F0A'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, S * .05); const dir = P.face || 1;
    for(let i = 0; i < 3; i++){ const ph = (T * 3 + i / 3) % 1; ctx.globalAlpha = (1 - ph) * .7; const yy = py - S * .35 + i * S * .35, xx = px - dir * S * (.5 + ph * .6); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - dir * S * .45, yy); ctx.stroke(); } ctx.restore(); }
  if(!L.accels || !L.accels.length) return; ctx.save();
  for(const g of L.accels){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.6 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(255,159,10,.38)'); gl.addColorStop(1, 'rgba(255,159,10,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,.94)'; ctx.strokeStyle = '#FF9F0A'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#E07A00'; ctx.lineWidth = Math.max(1.5, S * .07); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; const sh = ((T * 1.5) % 1) * S * .06;
    for(const o of [-.11, .07]){ ctx.beginPath(); ctx.moveTo(sx + (o - .06) * S + sh, sy - S * .15); ctx.lineTo(sx + (o + .08) * S + sh, sy); ctx.lineTo(sx + (o - .06) * S + sh, sy + S * .15); ctx.stroke(); } }
  ctx.restore();
}
// 높은음자리표 자석: 떠 있는 금빛 𝄞. 닿으면 CLEF_T초 동안 CLEF_R칸 안 음표 조각이 빨려 와요
const CLEF_T = 10, CLEF_R = 9;
// 앙코르(bis) 표지: 떠 있는 분홍 bis 동그라미. 닿으면 BIS_T초 동안 줍는 음표 조각이 두 배
const BIS_T = 10;
function placeClefs(si){
  L.clefs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 16 && L.clefs.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 6) || (L.arps || []).some(g => Math.abs(g.x - x) < 8) || (L.accels || []).some(g => Math.abs(g.x - x) < 10) || (L.warps || []).some(w => Math.abs(w.x - x) < 5 || Math.abs(w.ex - x) < 4) || (L.pedals || []).some(g => Math.abs(g.x - x) < 4)) continue;
    const g = groundAt(x); if(g < 4) continue; let flat = true; for(let k = 1; k < 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 3 && f.x < x + 20).length; if(near < 1) continue;
    L.clefs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function placeBises(si){
  L.bises = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ' && tileAt(x, y - 3) === ' ') return y; return -1; }; // 천장 아래 첫 바닥(위 3칸 빈 곳)
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 16 && L.bises.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 6) || (L.arps || []).some(g => Math.abs(g.x - x) < 8) || (L.accels || []).some(g => Math.abs(g.x - x) < 10) || (L.warps || []).some(w => Math.abs(w.x - x) < 5 || Math.abs(w.ex - x) < 4) || (L.pedals || []).some(g => Math.abs(g.x - x) < 4) || (L.clefs || []).some(g => Math.abs(g.x - x) < 5)) continue;
    const g = groundAt(x); if(g < 4) continue; let flat = true; for(let k = 1; k < 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 26).length; if(near < 1) continue;
    L.bises.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepBises(dt){
  if(st.bisT > 0){ st.bisT -= dt; if(st.bisT <= 0){ st.bisT = 0; texts.push({x:P.x, y:P.y - 2, s:'앙코르가 끝났어요', c:'#D0457A', t:.8}); } }
  if(!L.bises || P.dead > 0) return;
  for(const g of L.bises){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.bisT = BIS_T; sfx('lamp'); burst(g.x, g.y, ['#FF7AAE', '#FFD0E2', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#FF7AAE', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'앙코르! 조각이 두 배', c:'#D0457A', t:1}); save.stats.bises = (save.stats.bises || 0) + 1; if(save.stats.bises >= 8) grant('bis8'); if(!save.seenTip.bs && !st.weekly) tip('bs'); }
}
function drawBises(){
  if(st.bisT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.7); ctx.save(); ctx.fillStyle = '#D0457A'; ctx.globalAlpha = .75 + .25 * Math.sin(T * 8); ctx.font = `800 ${Math.round(S * .34)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('×2 ' + Math.ceil(st.bisT), px, py); ctx.restore(); }
  if(!L.bises || !L.bises.length) return; ctx.save();
  for(const g of L.bises){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(255,122,174,.4)'); gl.addColorStop(1, 'rgba(255,122,174,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,250,.95)'; ctx.strokeStyle = '#E0558E'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C0336E'; ctx.font = `italic 800 ${Math.round(S * .3)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('bis', sx, sy + S * .02); }
  ctx.restore();
}
// 스타카토 점: 닿으면 STC_T초 동안 활 긋기 대기가 STC_K배로 짧아져 짧게 끊어 연타해요
const STC_T = 8, STC_K = .55;
function placeStaccs(si){
  L.staccs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ' && tileAt(x, y - 3) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 24; x < L.w - 16 && L.staccs.length < max; x++){
    if(x - last < 44 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 6) || (L.arps || []).some(g => Math.abs(g.x - x) < 8) || (L.accels || []).some(g => Math.abs(g.x - x) < 8) || (L.warps || []).some(w => Math.abs(w.x - x) < 5 || Math.abs(w.ex - x) < 4) || (L.pedals || []).some(g => Math.abs(g.x - x) < 4) || (L.clefs || []).some(g => Math.abs(g.x - x) < 5) || (L.bises || []).some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 4) continue; let flat = true; for(let k = 1; k < 3; k++) if(groundAt(x + k) !== g) flat = false; if(!flat) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 22).length; if(near < 1) continue;
    L.staccs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepStaccs(dt){
  if(st.stcT > 0){ st.stcT -= dt; if(st.stcT <= 0){ st.stcT = 0; texts.push({x:P.x, y:P.y - 2, s:'스타카토가 끝났어요', c:'#2B2F5E', t:.8}); } }
  if(!L.staccs || P.dead > 0) return;
  for(const g of L.staccs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.stcT = STC_T; sfx('lamp'); burst(g.x, g.y, ['#3B4290', '#AEB4FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5A62C8', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'스타카토! 짧게 끊어 연타', c:'#6E76E0', t:1}); save.stats.staccs = (save.stats.staccs || 0) + 1; if(save.stats.staccs >= 8) grant('stc8'); if(!save.seenTip.sc && !st.weekly) tip('sc'); }
}
// 트레몰로 표지: 닿으면 TREM_T초 동안 앞쪽 적에게 TREM_GAP초마다 약한 E현 화살이 저절로 나가요
const TREM_T = 8, TREM_GAP = .4, TREM_RANGE = 12;
// 코다 표지: 닿으면 CODA_T초 동안 적을 CODA_N마리 쓰러뜨릴 때마다 체력 +1 (꽉 차 있으면 조각 +CODA_B)
const CODA_T = 12, CODA_N = 3, CODA_B = 2;
function placeCodas(si){
  L.codas = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 36; x < L.w - 16 && L.codas.length < max; x++){
    if(x - last < 48 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.trems || []).some(g => Math.abs(g.x - x) < 6) || (L.staccs || []).some(g => Math.abs(g.x - x) < 5) || (L.mboxes || []).some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 26).length; if(near < 2) continue;
    L.codas.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function codaKill(f){ st.codaN = (st.codaN || 0) + 1; save.stats.codaKills = (save.stats.codaKills || 0) + 1; if(st.codaN % CODA_N) return;
  if(P.hp < P.maxHp){ P.hp++; save.stats.codaHeals = (save.stats.codaHeals || 0) + 1; if(save.stats.codaHeals >= 10) grant('codaHeal10'); texts.push({x:P.x, y:P.y - 2.2, s:'𝄌 코다 ♥ +1', c:'#B0305A', t:.9}); }
  else { st.shards += CODA_B; save.shards += CODA_B; save.stats.shards += CODA_B; texts.push({x:P.x, y:P.y - 2.2, s:'𝄌 코다 조각 +' + CODA_B, c:'#B0305A', t:.9}); }
  burst(P.x, P.y - .8, ['#B0305A', '#FFC2D6', '#FFFFFF'], 10, 3); updateHud(); }
function stepCodas(dt){
  if(st.codaT > 0){ st.codaT -= dt; if(st.codaT <= 0){ st.codaT = 0; texts.push({x:P.x, y:P.y - 2, s:'코다가 끝났어요', c:'#7A1E3E', t:.8}); } }
  if(!L.codas || P.dead > 0) return;
  for(const g of L.codas){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.codaT = CODA_T; st.codaN = 0; sfx('lamp'); burst(g.x, g.y, ['#B0305A', '#FFC2D6', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#B0305A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'코다! 셋 지우면 ♥', c:'#B0305A', t:1}); save.stats.codas = (save.stats.codas || 0) + 1; if(save.stats.codas >= 8) grant('coda8'); if(!save.seenTip.cd && !st.weekly) tip('cd'); }
}
function drawCodas(){
  if(st.codaT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 3.6); ctx.save(); ctx.fillStyle = '#B0305A'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`𝄌 ${(st.codaN || 0) % CODA_N}/${CODA_N} · ${Math.ceil(st.codaT)}`, px, py); ctx.restore(); }
  if(!L.codas || !L.codas.length) return; ctx.save();
  for(const g of L.codas){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 3 + g.x) * S * .06; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .85); gl.addColorStop(0, 'rgba(176,48,90,.36)'); gl.addColorStop(1, 'rgba(176,48,90,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .85, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,250,.95)'; ctx.strokeStyle = '#B0305A'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5A1430'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.ellipse(sx, sy, S * .13, S * .2, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx - S * .28, sy); ctx.lineTo(sx + S * .28, sy); ctx.moveTo(sx, sy - S * .3); ctx.lineTo(sx, sy + S * .3); ctx.stroke(); }
  ctx.restore();
}
// 숨표 표지(’): 닿으면 BR_T초 동안 A현 공명 대기가 BR_K배로 짧아져요
const BR_T = 10, BR_K = .5;
function placeBreaths(si){
  L.breaths = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 38; x < L.w - 16 && L.breaths.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.vibs || []).some(g => Math.abs(g.x - x) < 6) || (L.sosts || []).some(g => Math.abs(g.x - x) < 5) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 5) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 5) || ['trems', 'accels', 'clefs', 'bises', 'staccs', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'fortes', 'octaves', 'glasses'].some(k => Array.isArray(L[k]) && L[k].some(g => g && Math.abs(g.x - x) < 3.5))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.breaths.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepBreaths(dt){
  if(st.brT > 0){ st.brT -= dt; if(st.brT <= 0){ st.brT = 0; texts.push({x:P.x, y:P.y - 2, s:'숨표가 끝났어요', c:'#1F7FA8', t:.8}); } }
  if(!L.breaths || P.dead > 0) return;
  for(const g of L.breaths){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.brT = BR_T; P.cd.A = 0; sfx('lamp'); burst(g.x, g.y, ['#3FA7D6', '#D4F0FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#3FA7D6', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'’ 숨표! 공명 빨리', c:'#1F7FA8', t:1}); save.stats.breaths = (save.stats.breaths || 0) + 1; if(save.stats.breaths >= 8) grant('breath8'); if(!save.seenTip.br && !st.weekly) tip('br'); }
}
function drawBreaths(){
  if(st.brT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.vbT > 0 ? 4.1 : 3.6)); ctx.save(); ctx.fillStyle = '#1F7FA8'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`’ A×2 · ${Math.ceil(st.brT)}`, px, py); ctx.restore(); }
  if(!L.breaths || !L.breaths.length) return; ctx.save();
  for(const g of L.breaths){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.2 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(63,167,214,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3FA7D6'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#1F5F80'; ctx.beginPath(); ctx.arc(sx + S * .02, sy - S * .12, S * .1, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1F5F80'; ctx.lineWidth = Math.max(2, S * .07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + S * .1, sy - S * .1); ctx.quadraticCurveTo(sx + S * .1, sy + S * .1, sx - S * .1, sy + S * .22); ctx.stroke();
    const k = (T * .8 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#8FD3F0'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 테누토 표지(–): 닿으면 TEN_T초 동안 G현 활질이 TEN_K배 멀리 닿아요
const TEN_T = 10, TEN_K = 1.6;
function placeTenutos(si){
  L.tenutos = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 42; x < L.w - 16 && L.tenutos.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 6) || (L.vibs || []).some(g => Math.abs(g.x - x) < 5) || (L.sosts || []).some(g => Math.abs(g.x - x) < 5) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 5) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 5)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.tenutos.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepTenutos(dt){
  if(st.tnT > 0){ st.tnT -= dt; if(st.tnT <= 0){ st.tnT = 0; texts.push({x:P.x, y:P.y - 2, s:'테누토가 끝났어요', c:'#B8741A', t:.8}); } }
  if(!L.tenutos || P.dead > 0) return;
  for(const g of L.tenutos){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.tnT = TEN_T; sfx('lamp'); burst(g.x, g.y, ['#E8A23A', '#FFE7B8', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E8A23A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'– 테누토! 활이 길게', c:'#B8741A', t:1}); save.stats.tenutos = (save.stats.tenutos || 0) + 1; if(save.stats.tenutos >= 8) grant('ten8'); if(!save.seenTip.tn && !st.weekly) tip('tn'); }
}
function drawTenutos(){
  if(st.tnT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.brT > 0 ? 4.5 : 3.6)); ctx.save(); ctx.fillStyle = '#B8741A'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`– G↔ · ${Math.ceil(st.tnT)}`, px, py); ctx.restore(); }
  if(!L.tenutos || !L.tenutos.length) return; ctx.save();
  for(const g of L.tenutos){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(232,162,58,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8A23A'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#6A3F08'; ctx.beginPath(); ctx.ellipse(sx, sy + S * .1, S * .15, S * .11, -.35, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6A3F08'; ctx.lineWidth = Math.max(2, S * .08); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx - S * .26, sy - S * .16); ctx.lineTo(sx + S * .26, sy - S * .16); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#F5C77A'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.moveTo(sx - S * (.3 + k * .4), sy - S * .16); ctx.lineTo(sx + S * (.3 + k * .4), sy - S * .16); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 악센트 표지(>): 닿으면 ACN_T초 동안 예고 중인(wind·aim·coil·fuse·mark·show 등) 적을 때리면 피해 +ACN_ADD
const ACN_T = 10, ACN_ADD = 1, ACN_STATES = ['wind', 'aim', 'coil', 'fuse', 'mark', 'show', 'tele', 'puff', 'swell', 'cres'];
function placeAcnts(si){
  L.acnts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 50; x < L.w - 16 && L.acnts.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 5) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 6) || (L.vibs || []).some(g => Math.abs(g.x - x) < 5) || (L.sosts || []).some(g => Math.abs(g.x - x) < 5) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 5) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 5) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.acnts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepAcnts(dt){
  if(st.acnT > 0){ st.acnT -= dt; if(st.acnT <= 0){ st.acnT = 0; texts.push({x:P.x, y:P.y - 2, s:'악센트가 끝났어요', c:'#D9480F', t:.8}); } }
  if(!L.acnts || P.dead > 0) return;
  for(const g of L.acnts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.acnT = ACN_T; sfx('lamp'); burst(g.x, g.y, ['#F76707', '#FFD8A8', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#F76707', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'> 악센트! 예고 때리기', c:'#D9480F', t:1}); save.stats.acnts = (save.stats.acnts || 0) + 1; if(save.stats.acnts >= 8) grant('acnt8'); if(!save.seenTip.ax && !st.weekly) tip('ax'); }
}
function drawAcnts(){
  if(st.acnT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#D9480F'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`> 예고 +1 · ${Math.ceil(st.acnT)}`, px, py); ctx.restore(); }
  if(!L.acnts || !L.acnts.length) return; ctx.save();
  for(const g of L.acnts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(247,103,7,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#F76707'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#7A2E05'; ctx.lineWidth = Math.max(3, S * .11); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(sx - S * .2, sy - S * .2); ctx.lineTo(sx + S * .22, sy); ctx.lineTo(sx - S * .2, sy + S * .2); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FFC078'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 투티 표지(tutti): 닿으면 TUT_T초 동안 적을 쓰러뜨릴 때마다 둘레 TUT_R칸 안 다른 적에게 1 피해(연쇄는 안 돼요)
const TUT_T = 10, TUT_R = 3; let tutBusy = false;
function tuttiKill(f){ if(tutBusy) return; tutBusy = true; let n = 0; for(const o of foes){ if(o === f || o.dead || Math.hypot(o.x - f.x, (o.y - o.h / 2) - (f.y - f.h / 2)) > TUT_R) continue; damage(o, 1, Math.sign(o.x - f.x) * 3); n++; save.stats.tuttiHits = (save.stats.tuttiHits || 0) + 1; if(save.stats.tuttiHits >= 40) grant('tuttiHit40'); } tutBusy = false; rings.push({x:f.x, y:f.y - f.h / 2, r:.4, R:TUT_R, c:'#2F9E44', l:.4, max:.4}); if(n) texts.push({x:f.x, y:f.y - 1.9, s:'tutti! ×' + n, c:'#2F9E44', t:.7}); }
function placeTuttis(si){
  L.tuttis = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 54; x < L.w - 16 && L.tuttis.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.acnts || []).some(g => Math.abs(g.x - x) < 6) || (L.breaths || []).some(g => Math.abs(g.x - x) < 5) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 6) || (L.vibs || []).some(g => Math.abs(g.x - x) < 5) || (L.sosts || []).some(g => Math.abs(g.x - x) < 5) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 5) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 5) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.tuttis.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepTuttis(dt){
  if(st.tutT > 0){ st.tutT -= dt; if(st.tutT <= 0){ st.tutT = 0; texts.push({x:P.x, y:P.y - 2, s:'투티가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.tuttis || P.dead > 0) return;
  for(const g of L.tuttis){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.tutT = TUT_T; sfx('lamp'); burst(g.x, g.y, ['#2F9E44', '#B2F2BB', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#2F9E44', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'tutti! 쓰러뜨리면 둘레도 쿵', c:'#2B8A3E', t:1}); save.stats.tuttis = (save.stats.tuttis || 0) + 1; if(save.stats.tuttis >= 8) grant('tutti8'); if(!save.seenTip.tu && !st.weekly) tip('tu'); }
}
function drawTuttis(){
  if(st.tutT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#2B8A3E'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`tutti 쿵 · ${Math.ceil(st.tutT)}`, px, py); ctx.restore(); }
  if(!L.tuttis || !L.tuttis.length) return; ctx.save();
  for(const g of L.tuttis){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(47,158,68,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2F9E44'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#1B5E20'; ctx.font = `italic 800 ${Math.round(S * .27)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('tutti', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#8CE99A'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 린포르찬도 표지(rf.): 닿으면 RF_T초 동안 3번째 활질(마무리 베기) 피해 +RF_B·더 멀리 밀쳐요
const RF_T = 10, RF_B = 1;
function placeRinfs(si){
  L.rinfs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 36; x < L.w - 16 && L.rinfs.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 3) || (L.acnts || []).some(g => Math.abs(g.x - x) < 3) || (L.breaths || []).some(g => Math.abs(g.x - x) < 3) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 3) || (L.vibs || []).some(g => Math.abs(g.x - x) < 3) || (L.sosts || []).some(g => Math.abs(g.x - x) < 3) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 3) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 3) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.rinfs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepRinfs(dt){
  if(st.rfT > 0){ st.rfT -= dt; if(st.rfT <= 0){ st.rfT = 0; texts.push({x:P.x, y:P.y - 2, s:'린포르찬도가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.rinfs || P.dead > 0) return;
  for(const g of L.rinfs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.rfT = RF_T; sfx('lamp'); burst(g.x, g.y, ['#E8590C', '#FFD8A8', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E8590C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'rf.! 세 번째 활질이 더 세게', c:'#D9480F', t:1}); save.stats.rinfs = (save.stats.rinfs || 0) + 1; if(save.stats.rinfs >= 8) grant('rinf8'); if(!save.seenTip.rf && !st.weekly) tip('rf'); }
}
function drawRinfs(){
  if(st.rfT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#D9480F'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`rf. 3타 +${RF_B} · ${Math.ceil(st.rfT)}`, px, py); ctx.restore(); }
  if(!L.rinfs || !L.rinfs.length) return; ctx.save();
  for(const g of L.rinfs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(232,89,12,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#A33B06'; ctx.font = `italic 800 ${Math.round(S * .32)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('rf.', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FFC078'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 마르텔라토 표지(mart.): 닿으면 MT_T초 동안 떨어져 착지할 때마다 둘레 MT_R칸 땅 위 적에게 1 피해(쿵)
const MT_T = 10, MT_R = 1.8;
function martStomp(){ let n = 0; for(const f of foes){ if(f.dead || Math.abs(f.x - P.x) > MT_R + f.w / 2 || Math.abs(f.y - P.y) > 1.2) continue; damage(f, 1, Math.sign(f.x - P.x) * 5 || 5); n++; save.stats.martHits = (save.stats.martHits || 0) + 1; if(save.stats.martHits >= 30) grant('martHit30'); } rings.push({x:P.x, y:P.y - .2, r:.3, R:MT_R, c:'#5C7CFA', l:.35, max:.35}); burst(P.x, P.y, ['#91A7FF', '#FFFFFF'], 8, 3); if(n){ shake = Math.max(shake, .12); texts.push({x:P.x, y:P.y - 2.1, s:'쿵! ×' + n, c:'#3B5BDB', t:.6}); } }
function placeMarts(si){
  L.marts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && L.marts.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 6) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 3) || (L.acnts || []).some(g => Math.abs(g.x - x) < 3) || (L.breaths || []).some(g => Math.abs(g.x - x) < 3) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 3) || (L.vibs || []).some(g => Math.abs(g.x - x) < 3) || (L.sosts || []).some(g => Math.abs(g.x - x) < 3) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 3) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 3) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.marts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepMarts(dt){
  if(st.mtT > 0){ st.mtT -= dt; if(st.mtT <= 0){ st.mtT = 0; texts.push({x:P.x, y:P.y - 2, s:'마르텔라토가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.marts || P.dead > 0) return;
  for(const g of L.marts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.mtT = MT_T; sfx('lamp'); burst(g.x, g.y, ['#5C7CFA', '#DBE4FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5C7CFA', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'mart.! 착지하면 쿵', c:'#3B5BDB', t:1}); save.stats.marts = (save.stats.marts || 0) + 1; if(save.stats.marts >= 8) grant('mart8'); if(!save.seenTip.mh && !st.weekly) tip('mh'); }
}
function drawMarts(){
  if(st.mtT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#3B5BDB'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`mart. 착지 쿵 · ${Math.ceil(st.mtT)}`, px, py); ctx.restore(); }
  if(!L.marts || !L.marts.length) return; ctx.save();
  for(const g of L.marts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(92,124,250,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5C7CFA'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#364FC7'; ctx.font = `italic 800 ${Math.round(S * .22)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('mart.', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#91A7FF'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 페산테 표지(pes.): 닿으면 PS_T초 동안 활로 벤 적(보스 빼고)이 PS_STUN초 휘청해요
const PS_T = 10, PS_STUN = 1.2;
function placePess(si){
  L.pess = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && L.pess.length < max; x++){
    if(x - last < 30 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 4) || (L.marts || []).some(g => Math.abs(g.x - x) < 4) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 3) || (L.acnts || []).some(g => Math.abs(g.x - x) < 3) || (L.breaths || []).some(g => Math.abs(g.x - x) < 3) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 3) || (L.vibs || []).some(g => Math.abs(g.x - x) < 3) || (L.sosts || []).some(g => Math.abs(g.x - x) < 3) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 3) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 3) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.pess.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepPess(dt){
  if(st.psT > 0){ st.psT -= dt; if(st.psT <= 0){ st.psT = 0; texts.push({x:P.x, y:P.y - 2, s:'페산테가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.pess || P.dead > 0) return;
  for(const g of L.pess){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.psT = PS_T; sfx('lamp'); burst(g.x, g.y, ['#868E96', '#E9ECEF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#495057', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'pesante! 벤 적이 휘청', c:'#495057', t:1}); save.stats.pess = (save.stats.pess || 0) + 1; if(save.stats.pess >= 8) grant('pes8'); if(!save.seenTip.ps && !st.weekly) tip('ps'); }
}
function drawPess(){
  if(st.psT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#495057'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`pes. 휘청 · ${Math.ceil(st.psT)}`, px, py); ctx.restore(); }
  if(!L.pess || !L.pess.length) return; ctx.save();
  for(const g of L.pess){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(73,80,87,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#495057'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#212529'; ctx.font = `italic 800 ${Math.round(S * .22)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('pes.', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ADB5BD'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 스피카토 표지(spicc.): 닿으면 SPC_T초 동안 공중에서 활로 적을 베면 1 더 아프고 통 튀어 올라요(다시 두 번 뛰기도 돼요)
const SPC_T = 10, SPC_B = 1, SPC_V = 13;
function placeSpics(si){
  L.spics = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 28; x < L.w - 16 && L.spics.length < max; x++){
    if(x - last < 26 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.pess || []).some(g => Math.abs(g.x - x) < 3) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 3) || (L.marts || []).some(g => Math.abs(g.x - x) < 3) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 3) || (L.acnts || []).some(g => Math.abs(g.x - x) < 3) || (L.breaths || []).some(g => Math.abs(g.x - x) < 3) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 3) || (L.vibs || []).some(g => Math.abs(g.x - x) < 3) || (L.sosts || []).some(g => Math.abs(g.x - x) < 3) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 3) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 3) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.spics.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepSpics(dt){
  if(st.spcT > 0){ st.spcT -= dt; if(st.spcT <= 0){ st.spcT = 0; texts.push({x:P.x, y:P.y - 2, s:'스피카토가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.spics || P.dead > 0) return;
  for(const g of L.spics){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.spcT = SPC_T; sfx('lamp'); burst(g.x, g.y, ['#F783AC', '#FFDEEB', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#D6336C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'spiccato! 공중에서 베면 통!', c:'#D6336C', t:1}); save.stats.spics = (save.stats.spics || 0) + 1; if(save.stats.spics >= 8) grant('spic8'); if(!save.seenTip.sp && !st.weekly) tip('sp'); }
}
function drawSpics(){
  if(st.spcT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#D6336C'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`spicc. 공중 통 · ${Math.ceil(st.spcT)}`, px, py); ctx.restore(); }
  if(!L.spics || !L.spics.length) return; ctx.save();
  for(const g of L.spics){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(214,51,108,.13)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#D6336C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#A61E4D'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('spicc.', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FCC2D7'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 포르타멘토 표지(port.): 닿으면 PT_T초 동안 활질마다 앞으로 PT_D칸 스르륵 미끄러져 들어가며 베어요(벽에선 멈춰요)
const PT_T = 10, PT_D = 1.4;
function portLunge(){ const vx0 = P.vx; P.vx = P.face; let moved = 0, hitW = false; for(let i = 0; i < 7; i++){ P.x += P.face * PT_D / 7; moved += PT_D / 7; if(collideX(P, .6, 1.3)){ hitW = true; break; } } P.vx = hitW ? 0 : vx0; for(let i = 0; i < 4; i++) burst(P.x - P.face * i * .3, P.y - .6, ['#99E9F2', '#0C8599'], 1, 1); return moved; }
function placePorts(si){
  L.ports = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 22; x < L.w - 16 && L.ports.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.spics || []).some(g => Math.abs(g.x - x) < 2) || (L.pess || []).some(g => Math.abs(g.x - x) < 2) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 2) || (L.marts || []).some(g => Math.abs(g.x - x) < 2) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 2) || (L.acnts || []).some(g => Math.abs(g.x - x) < 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 2) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 2) || (L.vibs || []).some(g => Math.abs(g.x - x) < 2) || (L.sosts || []).some(g => Math.abs(g.x - x) < 2) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 2) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 2) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 2)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.ports.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepPorts(dt){
  if(st.ptT > 0){ st.ptT -= dt; if(st.ptT <= 0){ st.ptT = 0; texts.push({x:P.x, y:P.y - 2, s:'포르타멘토가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.ports || P.dead > 0) return;
  for(const g of L.ports){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.ptT = PT_T; sfx('lamp'); burst(g.x, g.y, ['#66D9E8', '#C5F6FA', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#0C8599', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'portamento! 베면서 스르륵', c:'#0C8599', t:1}); save.stats.ports = (save.stats.ports || 0) + 1; if(save.stats.ports >= 8) grant('port8'); if(!save.seenTip.pt && !st.weekly) tip('pt'); }
}
function drawPorts(){
  if(st.ptT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#0C8599'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`port. 스르륵 · ${Math.ceil(st.ptT)}`, px, py); ctx.restore(); }
  if(!L.ports || !L.ports.length) return; ctx.save();
  for(const g of L.ports){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(12,133,153,.13)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0C8599'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#0B7285'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('port.', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 아타카 표지(attacca): 닿으면 ATC_T초 동안 적을 쓰러뜨릴 때마다 A현 음파(P.cd.A)·E현 화살(P.cd.E) 대기가 곧바로 풀려요 — 쉬지 않고 다음 적으로
const ATC_T = 10;
function attaccaKill(f){ const a = P.cd.A > 0, e = P.cd.E > 0; P.cd.A = 0; P.cd.E = 0; if(!a && !e) return; save.stats.attaccaResets = (save.stats.attaccaResets || 0) + 1; if(save.stats.attaccaResets >= 30) grant('attacca30'); texts.push({x:P.x, y:P.y - 2.2, s:'attacca! ↻', c:'#5F3DC4', t:.7}); rings.push({x:P.x, y:P.y - .7, r:.3, R:1.1, c:'#7950F2', l:.3, max:.3}); }
function placeAtcs(si){
  L.atcs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 26; x < L.w - 16 && L.atcs.length < max; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.spics || []).some(g => Math.abs(g.x - x) < 2) || (L.ports || []).some(g => Math.abs(g.x - x) < 3) || (L.pess || []).some(g => Math.abs(g.x - x) < 2) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 2) || (L.marts || []).some(g => Math.abs(g.x - x) < 2) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 2) || (L.acnts || []).some(g => Math.abs(g.x - x) < 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 2) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 2) || (L.vibs || []).some(g => Math.abs(g.x - x) < 2) || (L.sosts || []).some(g => Math.abs(g.x - x) < 2) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 2) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 2) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 2)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.atcs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepAtcs(dt){
  if(st.atcT > 0){ st.atcT -= dt; if(st.atcT <= 0){ st.atcT = 0; texts.push({x:P.x, y:P.y - 2, s:'아타카가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.atcs || P.dead > 0) return;
  for(const g of L.atcs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.atcT = ATC_T; sfx('lamp'); burst(g.x, g.y, ['#B197FC', '#E5DBFF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5F3DC4', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'attacca! 쓰러뜨리면 바로 다음', c:'#5F3DC4', t:1}); save.stats.attaccas = (save.stats.attaccas || 0) + 1; if(save.stats.attaccas >= 8) grant('attacca8'); if(!save.seenTip.at && !st.weekly) tip('at'); }
}
function drawAtcs(){
  if(st.atcT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#5F3DC4'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`attacca ↻ · ${Math.ceil(st.atcT)}`, px, py); ctx.restore(); }
  if(!L.atcs || !L.atcs.length) return; ctx.save();
  for(const g of L.atcs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(95,61,196,.13)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5F3DC4'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#4C2FA8'; ctx.font = `italic 800 ${Math.round(S * .17)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('attacca', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#B197FC'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 포르테피아노 표지(fp): 닿으면 FP_T초 동안 아직 한 번도 안 맞은 적에게 주는 첫 피해 +FP_B — 쎄게 치고 바로 다음 적으로
const FP_T = 10, FP_B = 1;
function placeFps(si){
  L.fps = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 24; x < L.w - 16 && L.fps.length < max; x++){
    if(x - last < 16 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.spics || []).some(g => Math.abs(g.x - x) < 2) || (L.ports || []).some(g => Math.abs(g.x - x) < 2) || (L.atcs || []).some(g => Math.abs(g.x - x) < 2) || (L.pess || []).some(g => Math.abs(g.x - x) < 2) || (L.rinfs || []).some(g => Math.abs(g.x - x) < 2) || (L.marts || []).some(g => Math.abs(g.x - x) < 2) || (L.tuttis || []).some(g => Math.abs(g.x - x) < 2) || (L.acnts || []).some(g => Math.abs(g.x - x) < 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 2) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 2) || (L.vibs || []).some(g => Math.abs(g.x - x) < 2) || (L.sosts || []).some(g => Math.abs(g.x - x) < 2) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 2) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 2) || (L.cadenzas || []).some(g => Math.abs(g.x - x) < 2)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.fps.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepFps(dt){
  if(st.fpT > 0){ st.fpT -= dt; if(st.fpT <= 0){ st.fpT = 0; texts.push({x:P.x, y:P.y - 2, s:'포르테피아노가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.fps || P.dead > 0) return;
  for(const g of L.fps){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.fpT = FP_T; sfx('lamp'); burst(g.x, g.y, ['#FF8787', '#FFE3E3', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#C92A2A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'fp! 처음 한 방 +1', c:'#C92A2A', t:1}); save.stats.fps = (save.stats.fps || 0) + 1; if(save.stats.fps >= 8) grant('fp8'); if(!save.seenTip.fp && !st.weekly) tip('fp'); }
}
function drawFps(){
  if(st.fpT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#C92A2A'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`fp 첫 한 방 +1 · ${Math.ceil(st.fpT)}`, px, py); ctx.restore(); }
  if(!L.fps || !L.fps.length) return; ctx.save();
  for(const g of L.fps){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(201,42,42,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C92A2A'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#A61E1E'; ctx.font = `italic 800 ${Math.round(S * .26)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('fp', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#FFA8A8'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 그라베 표지(grave): 닿으면 GRV_T초 동안 땅에 서서 거의 멈춘 채(|vx|<GRV_STILL) 활로 베면 피해 +GRV_B — 스피카토(공중)의 반대
const GRV_T = 10, GRV_B = 1, GRV_STILL = 1.5;
function grvOn(){ return st.grvT > 0 && P.onG && Math.abs(P.vx) < GRV_STILL && P.dead <= 0; }
function placeGrvs(si){
  L.grvs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 16 && L.grvs.length < max; x++){
    if(x - last < 16 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps'].some(k => (L[k] || []).some(g => Math.abs(g.x - x) < 2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.grvs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepGrvs(dt){
  if(st.grvT > 0){ st.grvT -= dt; if(st.grvT <= 0){ st.grvT = 0; texts.push({x:P.x, y:P.y - 2, s:'그라베가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.grvs || P.dead > 0) return;
  for(const g of L.grvs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.grvT = GRV_T; sfx('lamp'); burst(g.x, g.y, ['#C08552', '#F3E3D3', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#8B5A2B', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'grave! 버티고 베면 +1', c:'#8B5A2B', t:1}); save.stats.grvs = (save.stats.grvs || 0) + 1; if(save.stats.grvs >= 8) grant('grv8'); if(!save.seenTip.gv && !st.weekly) tip('gv'); }
}
function drawGrvs(){
  if(st.grvT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#8B5A2B'; ctx.globalAlpha = grvOn() ? .95 : .55; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`grave 버티고 베기 +1 · ${Math.ceil(st.grvT)}`, px, py); ctx.restore(); }
  if(!L.grvs || !L.grvs.length) return; ctx.save();
  for(const g of L.grvs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(139,90,43,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#6B4220'; ctx.font = `italic 800 ${Math.round(S * .2)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('grave', sx, sy + S * .02);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#D9B38C'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 마르카토 표지(marc. ^): 닿으면 MRQ_T초 동안 E현 화살(가운데 화살)이 피해 +MRQ_B — 화살을 또렷하게 찍어요
const MRQ_T = 10, MRQ_B = 1;
function placeMrqs(si){
  L.mrqs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 22; x < L.w - 16 && L.mrqs.length < max; x++){
    if(x - last < 16 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs'].some(k => (L[k] || []).some(g => Math.abs(g.x - x) < 2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.mrqs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepMrqs(dt){
  if(st.mrqT > 0){ st.mrqT -= dt; if(st.mrqT <= 0){ st.mrqT = 0; texts.push({x:P.x, y:P.y - 2, s:'마르카토가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.mrqs || P.dead > 0) return;
  for(const g of L.mrqs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.mrqT = MRQ_T; sfx('lamp'); burst(g.x, g.y, ['#74C0FC', '#E7F5FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#1971C2', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'marc.! 화살 +1', c:'#1971C2', t:1}); save.stats.mrqs = (save.stats.mrqs || 0) + 1; if(save.stats.mrqs >= 8) grant('mrq8'); if(!save.seenTip.mq && !st.weekly) tip('mq'); }
}
function drawMrqs(){
  if(st.mrqT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#1971C2'; ctx.globalAlpha = .9; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`^ 화살 +1 · ${Math.ceil(st.mrqT)}`, px, py); ctx.restore(); }
  if(!L.mrqs || !L.mrqs.length) return; ctx.save();
  for(const g of L.mrqs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(25,113,194,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1971C2'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#1864AB'; ctx.font = `italic 800 ${Math.round(S * .2)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('marc.', sx, sy + S * .1); ctx.font = `800 ${Math.round(S * .24)}px serif`; ctx.fillText('^', sx, sy - S * .16);
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#A5D8FF'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 모렌도 표지(morendo): 닿으면 MRD_T초 동안 이미 다친 적(체력이 덜 찬 적)에게 G현 활질 피해 +MRD_B — 잦아들 듯 마무리해요
const MRD_T = 10, MRD_B = 1;
function placeMrds(si){
  L.mrds = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 24; x < L.w - 16 && L.mrds.length < max; x++){
    if(x - last < 16 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs'].some(k => (L[k] || []).some(g => Math.abs(g.x - x) < 2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.mrds.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepMrds(dt){
  if(st.mrdT > 0){ st.mrdT -= dt; if(st.mrdT <= 0){ st.mrdT = 0; texts.push({x:P.x, y:P.y - 2, s:'모렌도가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.mrds || P.dead > 0) return;
  for(const g of L.mrds){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.mrdT = MRD_T; sfx('lamp'); burst(g.x, g.y, ['#DA77F2', '#F8F0FC', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#862E9C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'morendo! 다친 적 +1', c:'#862E9C', t:1}); save.stats.mrds = (save.stats.mrds || 0) + 1; if(save.stats.mrds >= 8) grant('mrd8'); if(!save.seenTip.mo && !st.weekly) tip('mo'); }
}
function drawMrds(){
  if(st.mrdT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#862E9C'; ctx.globalAlpha = .9; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`mor. 다친 적 +1 · ${Math.ceil(st.mrdT)}`, px, py); ctx.restore(); }
  if(!L.mrds || !L.mrds.length) return; ctx.save();
  for(const g of L.mrds){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(134,46,156,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#862E9C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#862E9C'; ctx.font = `italic 800 ${Math.round(S * .18)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('mor.', sx, sy + S * .12); ctx.strokeStyle = '#862E9C'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.beginPath(); ctx.moveTo(sx - S * .28, sy - S * .22); ctx.lineTo(sx + S * .28, sy - S * .12); ctx.lineTo(sx - S * .28, sy - S * .02); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#E599F7'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 아지타토 표지(agitato): 닿으면 AGT_T초 동안 달리면서(가로 속도 AGT_V 넘게) 그은 G현 활질 피해 +AGT_B — 그라베(멈춰 서서 긋기)의 반대
const AGT_T = 10, AGT_V = 5, AGT_B = 1;
function agtOn(){ return st.agtT > 0 && Math.abs(P.vx) > AGT_V && P.dead <= 0; }
function placeAgts(si){
  L.agts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 16 && L.agts.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.agts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepAgts(dt){
  if(st.agtT > 0){ st.agtT -= dt; if(st.agtT <= 0){ st.agtT = 0; texts.push({x:P.x, y:P.y - 2, s:'아지타토가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.agts || P.dead > 0) return;
  for(const g of L.agts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.agtT = AGT_T; sfx('lamp'); burst(g.x, g.y, ['#FF8787', '#FFE3E3', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E03131', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'agitato! 달리며 그어요', c:'#E03131', t:1}); save.stats.agts = (save.stats.agts || 0) + 1; if(save.stats.agts >= 8) grant('agt8'); if(!save.seenTip.gt && !st.weekly) tip('gt'); }
}
// 마에스토소 표지(maestoso): 닿으면 MST_T초 동안 체력이 가득할 때 그은 G현 활질 피해 +MST_B — 한 대도 안 맞고 당당하게
const MST_T = 10, MST_B = 1;
function mstOn(){ return st.mstT > 0 && P.hp >= P.maxHp && P.dead <= 0; }
function placeMsts(si){
  L.msts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 24; x < L.w - 16 && L.msts.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.msts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepMsts(dt){
  if(st.mstT > 0){ st.mstT -= dt; if(st.mstT <= 0){ st.mstT = 0; texts.push({x:P.x, y:P.y - 2, s:'마에스토소가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.msts || P.dead > 0) return;
  for(const g of L.msts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.mstT = MST_T; sfx('lamp'); burst(g.x, g.y, ['#FFD43B', '#FFF3BF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#B8860B', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'maestoso! 당당하게 그어요', c:'#B8860B', t:1}); save.stats.msts = (save.stats.msts || 0) + 1; if(save.stats.msts >= 8) grant('mst8'); if(!save.seenTip.ms && !st.weekly) tip('ms'); }
}
function drawMsts(){
  if(st.mstT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#B8860B'; ctx.globalAlpha = P.hp >= P.maxHp ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`maestoso 가득한 체력 +1${P.hp >= P.maxHp ? '' : ' (체력을 채워요)'} · ${Math.ceil(st.mstT)}`, px, py); ctx.restore(); }
  if(!L.msts || !L.msts.length) return; ctx.save();
  for(const g of L.msts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(255,212,59,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#B8860B'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#B8860B'; ctx.font = `italic 800 ${Math.round(S * .17)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('maest.', sx, sy + S * .14);
    ctx.fillStyle = '#FAB005'; ctx.beginPath(); ctx.moveTo(sx - S * .2, sy - S * .02); ctx.lineTo(sx - S * .2, sy - S * .2); ctx.lineTo(sx - S * .1, sy - S * .1); ctx.lineTo(sx, sy - S * .24); ctx.lineTo(sx + S * .1, sy - S * .1); ctx.lineTo(sx + S * .2, sy - S * .2); ctx.lineTo(sx + S * .2, sy - S * .02); ctx.closePath(); ctx.fill();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FFD43B'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 푸리오소 표지(furioso): 닿으면 FUR_T초 동안 체력이 절반 아래일 때 그은 G현 활질 피해 +FUR_B — 마에스토소의 반대
const FUR_T = 10, FUR_B = 1;
function furOn(){ return st.furT > 0 && P.hp > 0 && P.hp <= P.maxHp / 2 && P.dead <= 0; }
function placeFurs(si){
  L.furs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 28; x < L.w - 16 && L.furs.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.furs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepFurs(dt){
  if(st.furT > 0){ st.furT -= dt; if(st.furT <= 0){ st.furT = 0; texts.push({x:P.x, y:P.y - 2, s:'푸리오소가 끝났어요', c:'#C92A2A', t:.8}); } }
  if(!L.furs || P.dead > 0) return;
  for(const g of L.furs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.furT = FUR_T; sfx('lamp'); burst(g.x, g.y, ['#FA5252', '#FFC9C9', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#C92A2A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'furioso! 몰린 순간 거세게', c:'#C92A2A', t:1}); save.stats.furs = (save.stats.furs || 0) + 1; if(save.stats.furs >= 8) grant('fur8'); if(!save.seenTip.fu && !st.weekly) tip('fu'); }
}
function drawFurs(){
  if(st.furT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#C92A2A'; ctx.globalAlpha = furOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`furioso 절반 아래 체력 +1${furOn() ? '' : ' (체력이 절반 넘어요)'} · ${Math.ceil(st.furT)}`, px, py); ctx.restore(); }
  if(!L.furs || !L.furs.length) return; ctx.save();
  for(const g of L.furs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(250,82,82,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C92A2A'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#C92A2A'; ctx.font = `italic 800 ${Math.round(S * .17)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('furioso', sx, sy + S * .14);
    ctx.fillStyle = '#FA5252'; ctx.beginPath(); ctx.moveTo(sx, sy - S * .3); ctx.quadraticCurveTo(sx + S * .2, sy - S * .1, sx + S * .1, sy + S * .02); ctx.quadraticCurveTo(sx, sy - S * .04, sx - S * .1, sy + S * .02); ctx.quadraticCurveTo(sx - S * .2, sy - S * .1, sx, sy - S * .3); ctx.fill(); ctx.fillStyle = '#FFD8A8'; ctx.beginPath(); ctx.arc(sx, sy - S * .06, S * .05, 0, TAU); ctx.fill();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FF8787'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 지오코소 표지(giocoso): 닿으면 GIO_T초 동안 뛰었다 착지한 뒤 GIO_W초 안에 그은 G현 활질 피해 +GIO_B — 땅에 붙어 멈춘 그라베의 반대, 통통 뛰며 장난스럽게
const GIO_T = 10, GIO_B = 1, GIO_W = .6;
function gioOn(){ return st.gioT > 0 && P.onG && (st.gioL || 0) > 0 && P.dead <= 0; }
function placeGios(si){
  L.gios = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 32; x < L.w - 16 && L.gios.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.gios.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepGios(dt){
  if(st.gioT > 0){ st.gioT -= dt; if(st.gioT <= 0){ st.gioT = 0; texts.push({x:P.x, y:P.y - 2, s:'지오코소가 끝났어요', c:'#E8590C', t:.8}); } }
  if(st.gioL > 0) st.gioL = Math.max(0, st.gioL - dt); if(P.onG && st.gioG === false) st.gioL = GIO_W; st.gioG = !!P.onG;
  if(!L.gios || P.dead > 0) return;
  for(const g of L.gios){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.gioT = GIO_T; sfx('lamp'); burst(g.x, g.y, ['#FD7E14', '#FFE8CC', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E8590C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'giocoso! 뛰어내리며 장난스럽게', c:'#E8590C', t:1}); save.stats.gios = (save.stats.gios || 0) + 1; if(save.stats.gios >= 8) grant('gio8'); if(!save.seenTip.gi && !st.weekly) tip('gi'); }
}
function drawGios(){
  if(st.gioT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#E8590C'; ctx.globalAlpha = gioOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`giocoso 착지 직후 +1${gioOn() ? '' : ' (뛰었다 내려서요)'} · ${Math.ceil(st.gioT)}`, px, py); ctx.restore(); }
  if(!L.gios || !L.gios.length) return; ctx.save();
  for(const g of L.gios){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(253,126,20,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#E8590C'; ctx.font = `italic 800 ${Math.round(S * .17)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('giocoso', sx, sy + S * .2);
    const hop = Math.abs(Math.sin(T * 4 + g.x)) * S * .14; ctx.fillStyle = '#FD7E14'; ctx.beginPath(); ctx.ellipse(sx - S * .04, sy - S * .02 - hop, S * .09, S * .07, -.4, 0, TAU); ctx.fill(); ctx.fillRect(sx + S * .03, sy - S * .3 - hop, Math.max(1, S * .035), S * .28); ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(1, S * .03); ctx.beginPath(); ctx.moveTo(sx - S * .14, sy + S * .08); ctx.lineTo(sx + S * .14, sy + S * .08); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FFA94D'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 솔로 표지(solo): 닿으면 SOLO_T초 동안 내 곁(가로 SOLO_R칸·높이 4칸) 안 적이 딱 하나일 때 그은 G현 활질 피해 +SOLO_B — 둘레로 번지는 투티의 반대, 하나씩 떼어 내 맞붙기
const SOLO_T = 10, SOLO_B = 1, SOLO_R = 6;
function soloN(){ let n = 0; for(const f of foes) if(!f.dead && Math.abs(f.x - P.x) < SOLO_R && Math.abs(f.y - P.y) < 4) n++; return n; }
function soloOn(){ return st.solT > 0 && P.dead <= 0 && soloN() === 1; }
// 트란퀼로 표지(tranquillo): 닿으면 TRQ_T초 동안, 마지막으로 맞은 지 TRQ_Q초가 지났으면 G현 활질 피해 +TRQ_B — 돌로레(방금 맞음)의 반대
const TRQ_T = 10, TRQ_B = 1, TRQ_Q = 4;
function trqOn(){ return st.trqT > 0 && (st.trqQ ?? TRQ_Q) >= TRQ_Q && P.dead <= 0; }
// 돌로레 표지(con dolore): 닿으면 DLR_T초 동안, 맞은 뒤 DLR_W초 안에 그은 G현 활질 피해 +DLR_B — 아픔을 곧장 되갚는 장치(낮은 체력 furioso·가득 maestoso와 달리 '방금 맞음')
const DLR_T = 10, DLR_B = 1, DLR_W = 2;
function dlrOn(){ return st.dlrT > 0 && (st.dlrL || 0) > 0 && P.dead <= 0; }
function placeSolos(si){
  L.solos = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 36; x < L.w - 16 && L.solos.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.solos.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepSolos(dt){
  if(st.solT > 0){ st.solT -= dt; if(st.solT <= 0){ st.solT = 0; texts.push({x:P.x, y:P.y - 2, s:'솔로가 끝났어요', c:'#0B7285', t:.8}); } }
  if(!L.solos || P.dead > 0) return;
  for(const g of L.solos){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.solT = SOLO_T; sfx('lamp'); burst(g.x, g.y, ['#15AABF', '#C5F6FA', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#0B7285', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'solo! 하나씩 맞붙어요', c:'#0B7285', t:1}); save.stats.solos = (save.stats.solos || 0) + 1; if(save.stats.solos >= 8) grant('solo8'); if(!save.seenTip.sl && !st.weekly) tip('sl'); }
}
function drawSolos(){
  if(st.solT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#0B7285'; ctx.globalAlpha = soloOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`solo 곁에 적 하나 +1${soloOn() ? '' : ` (곁 적 ${soloN()})`} · ${Math.ceil(st.solT)}`, px, py); ctx.restore(); }
  if(!L.solos || !L.solos.length) return; ctx.save();
  for(const g of L.solos){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(21,170,191,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0B7285'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#0B7285'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('solo', sx, sy + S * .2);
    ctx.fillStyle = '#15AABF'; ctx.beginPath(); ctx.arc(sx, sy - S * .12, S * .1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx - S * .15, sy + S * .07); ctx.quadraticCurveTo(sx, sy - S * .1, sx + S * .15, sy + S * .07); ctx.closePath(); ctx.fill();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#66D9E8'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
function placeDlrs(si){
  L.dlrs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 40; x < L.w - 16 && L.dlrs.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.dlrs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepDlrs(dt){
  if(st.dlrL > 0) st.dlrL = Math.max(0, st.dlrL - dt);
  if(st.dlrT > 0){ st.dlrT -= dt; if(st.dlrT <= 0){ st.dlrT = 0; texts.push({x:P.x, y:P.y - 2, s:'돌로레가 끝났어요', c:'#862E9C', t:.8}); } }
  if(!L.dlrs || P.dead > 0) return;
  for(const g of L.dlrs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.dlrT = DLR_T; sfx('lamp'); burst(g.x, g.y, ['#AE3EC9', '#F3D9FA', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#862E9C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'con dolore! 맞은 뒤 2초 +1', c:'#862E9C', t:1}); save.stats.dlrs = (save.stats.dlrs || 0) + 1; if(save.stats.dlrs >= 8) grant('dlr8'); if(!save.seenTip.dr && !st.weekly) tip('dr'); }
}
function drawDlrs(){
  if(st.dlrT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#862E9C'; ctx.globalAlpha = dlrOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`dolore 맞은 뒤 2초 +1${dlrOn() ? ` (${st.dlrL.toFixed(1)}초)` : ''} · ${Math.ceil(st.dlrT)}`, px, py); ctx.restore(); }
  if(!L.dlrs || !L.dlrs.length) return; ctx.save();
  for(const g of L.dlrs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(174,62,201,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#862E9C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#862E9C'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('dolore', sx, sy + S * .2);
    ctx.fillStyle = '#AE3EC9'; ctx.beginPath(); ctx.moveTo(sx, sy - S * .3); ctx.quadraticCurveTo(sx + S * .14, sy - S * .08, sx, sy + S * .02); ctx.quadraticCurveTo(sx - S * .14, sy - S * .08, sx, sy - S * .3); ctx.fill();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#E599F7'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
function placeTrqs(si){
  L.trqs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 44; x < L.w - 16 && L.trqs.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.trqs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepTrqs(dt){
  st.trqQ = (st.trqQ ?? TRQ_Q) + dt;
  if(st.trqT > 0){ st.trqT -= dt; if(st.trqT <= 0){ st.trqT = 0; texts.push({x:P.x, y:P.y - 2, s:'트란퀼로가 끝났어요', c:'#0B7285', t:.8}); } }
  if(!L.trqs || P.dead > 0) return;
  for(const g of L.trqs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.trqT = TRQ_T; sfx('lamp'); burst(g.x, g.y, ['#3BC9DB', '#C5F6FA', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#0B7285', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'tranquillo! 4초 안 맞으면 +1', c:'#0B7285', t:1}); save.stats.trqs = (save.stats.trqs || 0) + 1; if(save.stats.trqs >= 8) grant('trq8'); if(!save.seenTip.tq && !st.weekly) tip('tq'); }
}
function drawTrqs(){
  if(st.trqT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#0B7285'; ctx.globalAlpha = trqOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`tranquillo 안 맞고 4초 +1${trqOn() ? '' : ` (${Math.max(0, TRQ_Q - st.trqQ).toFixed(1)}초)`} · ${Math.ceil(st.trqT)}`, px, py); ctx.restore(); }
  if(!L.trqs || !L.trqs.length) return; ctx.save();
  for(const g of L.trqs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(59,201,219,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0B7285'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#0B7285'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('tranq.', sx, sy + S * .2);
    ctx.strokeStyle = '#1098AD'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 아니마토 표지(animato): 닿으면 ANM_T초 동안, 적을 쓰러뜨린 뒤 ANM_W초 안에 그은 G현 활질 피해 +ANM_B — 처치 기세를 이어 가요
const ANM_T = 10, ANM_B = 1, ANM_W = 2;
function anmOn(){ return st.anmT > 0 && st.anmL > 0 && P.dead <= 0; }
function placeAnms(si){
  L.anms = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 48; x < L.w - 16 && L.anms.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.anms.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepAnms(dt){
  if(st.anmL > 0) st.anmL = Math.max(0, st.anmL - dt);
  if(st.anmT > 0){ st.anmT -= dt; if(st.anmT <= 0){ st.anmT = 0; texts.push({x:P.x, y:P.y - 2, s:'아니마토가 끝났어요', c:'#E8590C', t:.8}); } }
  if(!L.anms || P.dead > 0) return;
  for(const g of L.anms){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.anmT = ANM_T; sfx('lamp'); burst(g.x, g.y, ['#FF922B', '#FFE8CC', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E8590C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'animato! 처치 뒤 2초 +1', c:'#E8590C', t:1}); save.stats.anms = (save.stats.anms || 0) + 1; if(save.stats.anms >= 8) grant('anm8'); if(!save.seenTip.an && !st.weekly) tip('an'); }
}
function drawAnms(){
  if(st.anmT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#E8590C'; ctx.globalAlpha = anmOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`animato 처치 뒤 2초 +1${anmOn() ? ` (${st.anmL.toFixed(1)}초)` : ''} · ${Math.ceil(st.anmT)}`, px, py); ctx.restore(); }
  if(!L.anms || !L.anms.length) return; ctx.save();
  for(const g of L.anms){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(255,146,43,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E8590C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#E8590C'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('anim.', sx, sy + S * .2);
    ctx.strokeStyle = '#FD7E14'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 디비지 표지(divisi): 닿으면 DVS_T초 동안 내 곁(가로 SOLO_R칸·높이 4칸) 안 적이 DVS_N마리 넘을 때 그은 G현 활질 피해 +DVS_B — 솔로(딱 하나)의 반대, 둘러싸였을 때 힘을 나눠 받아요
const DVS_T = 10, DVS_B = 1, DVS_N = 3;
function dvsOn(){ return st.dvsT > 0 && P.dead <= 0 && soloN() >= DVS_N; }
function placeDvss(si){
  L.dvss = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 52; x < L.w - 16 && L.dvss.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.dvss.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepDvss(dt){
  if(st.dvsT > 0){ st.dvsT -= dt; if(st.dvsT <= 0){ st.dvsT = 0; texts.push({x:P.x, y:P.y - 2, s:'디비지가 끝났어요', c:'#5F3DC4', t:.8}); } }
  if(!L.dvss || P.dead > 0) return;
  for(const g of L.dvss){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.dvsT = DVS_T; sfx('lamp'); burst(g.x, g.y, ['#9775FA', '#E5DBFF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5F3DC4', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'divisi! 곁 적 셋 넘으면 +1', c:'#5F3DC4', t:1}); save.stats.dvss = (save.stats.dvss || 0) + 1; if(save.stats.dvss >= 8) grant('dvs8'); if(!save.seenTip.dv && !st.weekly) tip('dv'); }
}
function drawDvss(){
  if(st.dvsT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#5F3DC4'; ctx.globalAlpha = dvsOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`divisi 곁 적 3+ 일 때 +1${dvsOn() ? ` (${soloN()}마리)` : ''} · ${Math.ceil(st.dvsT)}`, px, py); ctx.restore(); }
  if(!L.dvss || !L.dvss.length) return; ctx.save();
  for(const g of L.dvss){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(151,117,250,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5F3DC4'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#5F3DC4'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('div.', sx, sy + S * .2);
    ctx.strokeStyle = '#7950F2'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 바투타 표지(battuta): 닿으면 BTA_T초 동안 BTA_P초마다 울리는 박의 처음 BTA_W초 안에 그은 G현 활질 피해 +BTA_B — 시간 주기로 켜지는 첫 장치(잉크 달걀 타이머처럼)
const BTA_T = 10, BTA_B = 1, BTA_P = 2, BTA_W = .7;
function btaOn(){ return st.btaT > 0 && P.dead <= 0 && (T % BTA_P) < BTA_W; }
function placeBtas(si){
  L.btas = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 56; x < L.w - 16 && L.btas.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.btas.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepBtas(dt){
  if(st.btaT > 0){ st.btaT -= dt; if(st.btaT <= 0){ st.btaT = 0; texts.push({x:P.x, y:P.y - 2, s:'바투타가 끝났어요', c:'#C2255C', t:.8}); } }
  if(!L.btas || P.dead > 0) return;
  for(const g of L.btas){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.btaT = BTA_T; sfx('lamp'); burst(g.x, g.y, ['#F06595', '#FFDEEB', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#C2255C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'battuta! 박이 울릴 때 +1', c:'#C2255C', t:1}); save.stats.btas = (save.stats.btas || 0) + 1; if(save.stats.btas >= 8) grant('bta8'); if(!save.seenTip.bt && !st.weekly) tip('bt'); }
}
function drawBtas(){
  if(st.btaT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#C2255C'; ctx.globalAlpha = btaOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`battuta 박마다 +1${btaOn() ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.btaT)}`, px, py); ctx.restore(); }
  if(!L.btas || !L.btas.length) return; ctx.save();
  for(const g of L.btas){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(240,101,149,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C2255C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#C2255C'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('batt.', sx, sy + S * .2);
    ctx.strokeStyle = '#E64980'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 세궤 표지(segue): 닿으면 SEG_T초 동안 A현 음파나 E현 화살을 쓴 뒤 SEG_W초 안에 이어 그은 G현 활질 피해 +SEG_B — 다른 현에서 활로 끊김 없이 이어 가는 첫 장치
const SEG_T = 10, SEG_B = 1, SEG_W = 1.5;
function segOn(){ return st.segT > 0 && P.dead <= 0 && (st.segL || 0) > 0; }
function placeSegs(si){
  L.segs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 60; x < L.w - 16 && L.segs.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss', 'btas'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.segs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepSegs(dt){
  if(st.segL > 0) st.segL = Math.max(0, st.segL - dt);
  if(st.segT > 0){ st.segT -= dt; if(st.segT <= 0){ st.segT = 0; texts.push({x:P.x, y:P.y - 2, s:'세궤가 끝났어요', c:'#087F5B', t:.8}); } }
  if(!L.segs || P.dead > 0) return;
  for(const g of L.segs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.segT = SEG_T; sfx('lamp'); burst(g.x, g.y, ['#38D9A9', '#C3FAE8', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#087F5B', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'segue! 음파·화살 뒤 활질 +1', c:'#087F5B', t:1}); save.stats.segs = (save.stats.segs || 0) + 1; if(save.stats.segs >= 8) grant('seg8'); if(!save.seenTip.sg && !st.weekly) tip('sg'); }
}
function drawSegs(){
  if(st.segT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.btaT > 0 ? 14.5 : st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#087F5B'; ctx.globalAlpha = segOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`segue 다른 현 뒤 +1${segOn() ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.segT)}`, px, py); ctx.restore(); }
  if(!L.segs || !L.segs.length) return; ctx.save();
  for(const g of L.segs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(56,217,169,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#087F5B'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#087F5B'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('segue', sx, sy + S * .2);
    ctx.strokeStyle = '#0CA678'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#99E9F2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 포르찬도 표지(forzando): 닿으면 FZD_T초 동안 이어 긋기의 첫 활질(1타)만 피해 +FZD_B — 세 번째 마무리 베기(린포르찬도)의 반대, 짧게 끊어 첫 박에 힘을 실어요
const FZD_T = 10, FZD_B = 1;
function fzdOn(){ return st.fzdT > 0 && P.dead <= 0 && P.combo === 1; }
function placeFzds(si){
  L.fzds = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 64; x < L.w - 16 && L.fzds.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss', 'btas', 'segs'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.fzds.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepFzds(dt){
  if(st.fzdT > 0){ st.fzdT -= dt; if(st.fzdT <= 0){ st.fzdT = 0; texts.push({x:P.x, y:P.y - 2, s:'포르찬도가 끝났어요', c:'#D9480F', t:.8}); } }
  if(!L.fzds || P.dead > 0) return;
  for(const g of L.fzds){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.fzdT = FZD_T; sfx('lamp'); burst(g.x, g.y, ['#FFA94D', '#FFE8CC', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#D9480F', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'fz! 첫 활질 +1', c:'#D9480F', t:1}); save.stats.fzds = (save.stats.fzds || 0) + 1; if(save.stats.fzds >= 8) grant('fzd8'); if(!save.seenTip.fz && !st.weekly) tip('fz'); }
}
function drawFzds(){
  if(st.fzdT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.segT > 0 ? 14.9 : st.btaT > 0 ? 14.5 : st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#D9480F'; ctx.globalAlpha = fzdOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`fz 첫 활질 +1${(st.fzdT > 0 && !(P.comboT > 0)) ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.fzdT)}`, px, py); ctx.restore(); }
  if(!L.fzds || !L.fzds.length) return; ctx.save();
  for(const g of L.fzds){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(255,169,77,.14)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#D9480F'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#D9480F'; ctx.font = `italic 800 ${Math.round(S * .19)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('fz', sx, sy + S * .2);
    ctx.strokeStyle = '#F76707'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FFD8A8'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 술 폰티첼로 표지(sul ponticello): 닿으면 PNT_T초 동안 적에게 바짝 붙어(가로 PNT_R칸 안) 그은 G현 활질 피해 +PNT_B — 테누토(멀리 닿기)의 반대, 브리지 가까이 긁듯 붙어서 그어요
const PNT_T = 10, PNT_B = 1, PNT_R = 1.3;
function pntOn(){ return st.pntT > 0 && P.dead <= 0 && foes.some(f => !f.dead && Math.abs(f.x - P.x) <= PNT_R && Math.abs(f.y - P.y) < 1.6); }
function placePnts(si){
  L.pnts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 68; x < L.w - 16 && L.pnts.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss', 'btas', 'segs', 'fzds'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.pnts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepPnts(dt){
  if(st.pntT > 0){ st.pntT -= dt; if(st.pntT <= 0){ st.pntT = 0; texts.push({x:P.x, y:P.y - 2, s:'폰티첼로가 끝났어요', c:'#5C940D', t:.8}); } }
  if(!L.pnts || P.dead > 0) return;
  for(const g of L.pnts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.pntT = PNT_T; sfx('lamp'); burst(g.x, g.y, ['#A9E34B', '#E9FAC8', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#5C940D', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'sul pont.! 붙어서 활질 +1', c:'#5C940D', t:1}); save.stats.pnts = (save.stats.pnts || 0) + 1; if(save.stats.pnts >= 8) grant('pnt8'); if(!save.seenTip.po && !st.weekly) tip('po'); }
}
function drawPnts(){
  if(st.pntT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.fzdT > 0 ? 15.3 : st.segT > 0 ? 14.9 : st.btaT > 0 ? 14.5 : st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#5C940D'; ctx.globalAlpha = pntOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`sul pont. 바짝 붙어 +1${pntOn() ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.pntT)}`, px, py); ctx.restore(); }
  if(!L.pnts || !L.pnts.length) return; ctx.save();
  for(const g of L.pnts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(169,227,75,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5C940D'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#5C940D'; ctx.font = `italic 800 ${Math.round(S * .16)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('pont.', sx, sy + S * .2);
    ctx.strokeStyle = '#74B816'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#D8F5A2'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 레트로그레이드 표지(retrograde): 닿으면 RTG_T초 동안 지나온 쪽(왼쪽)을 보고 그은 G현 활질 피해 +RTG_B — 앞으로 달려가는 대신 뒤돌아 쫓아오는 적을 베어요
const RTG_T = 10, RTG_B = 1;
function rtgOn(){ return st.rtgT > 0 && P.dead <= 0 && P.face < 0; }
function placeRtgs(si){
  L.rtgs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 72; x < L.w - 16 && L.rtgs.length < max; x++){
    if(x - last < 18 || (L.pnts || []).some(t => Math.abs(t.x - x) < 6) || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss', 'btas', 'segs', 'fzds'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.rtgs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepRtgs(dt){
  if(st.rtgT > 0){ st.rtgT -= dt; if(st.rtgT <= 0){ st.rtgT = 0; texts.push({x:P.x, y:P.y - 2, s:'레트로그레이드가 끝났어요', c:'#862E9C', t:.8}); } }
  if(!L.rtgs || P.dead > 0) return;
  for(const g of L.rtgs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.rtgT = RTG_T; sfx('lamp'); burst(g.x, g.y, ['#DA77F2', '#F8F0FC', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#862E9C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'retro.! 뒤돌아 활질 +1', c:'#862E9C', t:1}); save.stats.rtgs = (save.stats.rtgs || 0) + 1; if(save.stats.rtgs >= 8) grant('rtg8'); if(!save.seenTip.rg && !st.weekly) tip('rg'); }
}
function drawRtgs(){
  if(st.rtgT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.pntT > 0 ? 15.7 : st.fzdT > 0 ? 15.3 : st.segT > 0 ? 14.9 : st.btaT > 0 ? 14.5 : st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#862E9C'; ctx.globalAlpha = rtgOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`retro. ← 뒤돌아 +1${rtgOn() ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.rtgT)}`, px, py); ctx.restore(); }
  if(!L.rtgs || !L.rtgs.length) return; ctx.save();
  for(const g of L.rtgs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(218,119,242,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#862E9C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#862E9C'; ctx.font = `italic 800 ${Math.round(S * .16)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('retro.', sx, sy + S * .2);
    ctx.strokeStyle = '#AE3EC9'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#EEBEFA'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 아 푼타 표지(a punta d'arco): 닿으면 PUN_T초 동안, 곁 가로 PNT_R칸 안에 적이 하나도 없을 때 그은 G현 활질 피해 +PUN_B — 활 끝으로 닿을락 말락 거리를 두고 베어요(술 폰티첼로의 반대)
const PUN_T = 10, PUN_B = 1;
function punOn(){ return st.punT > 0 && P.dead <= 0 && !foes.some(f => !f.dead && Math.abs(f.x - P.x) <= PNT_R && Math.abs(f.y - P.y) < 1.6); }
function placePuns(si){
  L.puns = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && L.puns.length < max; x++){
    if(x - last < 18 || (L.pnts || []).some(t => Math.abs(t.x - x) < 3) || (L.rtgs || []).some(t => Math.abs(t.x - x) < 3) || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses', 'dols', 'agts', 'msts', 'furs', 'gios', 'solos', 'dlrs', 'trqs', 'anms', 'dvss', 'btas', 'segs', 'fzds'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2.2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.puns.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepPuns(dt){
  if(st.punT > 0){ st.punT -= dt; if(st.punT <= 0){ st.punT = 0; texts.push({x:P.x, y:P.y - 2, s:'아 푼타가 끝났어요', c:'#C2255C', t:.8}); } }
  if(!L.puns || P.dead > 0) return;
  for(const g of L.puns){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.punT = PUN_T; sfx('lamp'); burst(g.x, g.y, ['#F783AC', '#FFF0F6', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#C2255C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'a punta! 활 끝 활질 +1', c:'#C2255C', t:1}); save.stats.puns = (save.stats.puns || 0) + 1; if(save.stats.puns >= 8) grant('pun8'); if(!save.seenTip.pu && !st.weekly) tip('pu'); }
}
function drawPuns(){
  if(st.punT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.rtgT > 0 ? 16.1 : st.pntT > 0 ? 15.7 : st.fzdT > 0 ? 15.3 : st.segT > 0 ? 14.9 : st.btaT > 0 ? 14.5 : st.dvsT > 0 ? 14.1 : st.anmT > 0 ? 13.7 : st.trqT > 0 ? 13.3 : st.dlrT > 0 ? 12.9 : st.solT > 0 ? 12.5 : st.gioT > 0 ? 12.1 : st.furT > 0 ? 11.7 : st.mstT > 0 ? 11.3 : st.agtT > 0 ? 10.9 : st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#C2255C'; ctx.globalAlpha = punOn() ? .95 : .45; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`a punta ↔ 거리 두고 +1${punOn() ? ' ● 지금!' : ' ○'} · ${Math.ceil(st.punT)}`, px, py); ctx.restore(); }
  if(!L.puns || !L.puns.length) return; ctx.save();
  for(const g of L.puns){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(247,131,172,.16)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C2255C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#C2255C'; ctx.font = `italic 800 ${Math.round(S * .16)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('punta', sx, sy + S * .2);
    ctx.strokeStyle = '#E64980'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; for(const dy of [-.2, -.05]){ ctx.beginPath(); ctx.moveTo(sx - S * .22, sy + S * dy); ctx.quadraticCurveTo(sx - S * .11, sy + S * (dy - .08), sx, sy + S * dy); ctx.quadraticCurveTo(sx + S * .11, sy + S * (dy + .08), sx + S * .22, sy + S * dy); ctx.stroke(); }
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FCC2D7'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawAgts(){
  if(st.agtT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.dolT > 0 ? 10.5 : st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#E03131'; ctx.globalAlpha = .9; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`agitato 달리며 긋기 +1 · ${Math.ceil(st.agtT)}`, px, py); ctx.restore(); }
  if(!L.agts || !L.agts.length) return; ctx.save();
  for(const g of L.agts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(224,49,49,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E03131'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#E03131'; ctx.font = `italic 800 ${Math.round(S * .18)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('agit.', sx, sy + S * .12); ctx.strokeStyle = '#FF8787'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.moveTo(sx - S * .2, sy - S * .14); for(let i = 1; i <= 4; i++) ctx.lineTo(sx - S * .2 + i * S * .1, sy - S * .14 + (i % 2 ? -1 : 1) * S * .07); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FF8787'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 돌체 표지(dolce): 닿으면 DOL_T초 동안 G현 활질이 적에게 맞을 때마다 체력 +1(DOL_CD초에 한 번, 다쳤을 때만) — 부드럽게 숨 고르며 싸워요
const DOL_T = 10, DOL_CD = 2;
function placeDols(si){
  L.dols = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 26; x < L.w - 16 && L.dols.length < max; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 2) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || ['spics', 'ports', 'atcs', 'fps', 'grvs', 'mrqs', 'mrds', 'sosts', 'codas', 'vibs', 'breaths', 'tenutos', 'cadenzas', 'acnts', 'tuttis', 'rinfs', 'marts', 'pess', 'staccs', 'trems', 'clefs', 'bises', 'accels', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'benches', 'chords', 'warps', 'octaves', 'fortes', 'glasses'].some(k => (L[k] || []).some(g => Math.abs((g.x ?? g.x0 ?? -99) - x) < 2))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.dols.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepDols(dt){
  if(st.dolCd > 0) st.dolCd -= dt;
  if(st.dolT > 0){ st.dolT -= dt; if(st.dolT <= 0){ st.dolT = 0; texts.push({x:P.x, y:P.y - 2, s:'돌체가 끝났어요', c:'#2B8A3E', t:.8}); } }
  if(!L.dols || P.dead > 0) return;
  for(const g of L.dols){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.dolT = DOL_T; sfx('lamp'); burst(g.x, g.y, ['#FFA8C5', '#FFF0F6', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#D6336C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'dolce! 활질마다 숨 고르기', c:'#D6336C', t:1}); save.stats.dols = (save.stats.dols || 0) + 1; if(save.stats.dols >= 8) grant('dol8'); if(!save.seenTip.dl && !st.weekly) tip('dl'); }
}
function drawDols(){
  if(st.dolT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.mrdT > 0 ? 10.1 : st.mrqT > 0 ? 9.7 : st.grvT > 0 ? 9.3 : st.fpT > 0 ? 8.9 : st.atcT > 0 ? 8.5 : st.ptT > 0 ? 8.1 : st.spcT > 0 ? 7.7 : st.psT > 0 ? 7.3 : st.mtT > 0 ? 6.9 : st.rfT > 0 ? 6.5 : st.tutT > 0 ? 6.1 : st.acnT > 0 ? 5.7 : st.czT > 0 ? 5.3 : st.tnT > 0 ? 4.9 : 3.6)); ctx.save(); ctx.fillStyle = '#D6336C'; ctx.globalAlpha = .9; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`dolce 활질 회복 · ${Math.ceil(st.dolT)}`, px, py); ctx.restore(); }
  if(!L.dols || !L.dols.length) return; ctx.save();
  for(const g of L.dols){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(214,51,108,.12)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#D6336C'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#D6336C'; ctx.font = `italic 800 ${Math.round(S * .18)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('dolce', sx, sy + S * .1); ctx.fillStyle = '#FFA8C5'; ctx.beginPath(); ctx.arc(sx - S * .06, sy - S * .2, S * .07, 0, TAU); ctx.arc(sx + S * .06, sy - S * .2, S * .07, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx - S * .13, sy - S * .18); ctx.lineTo(sx, sy - S * .05); ctx.lineTo(sx + S * .13, sy - S * .18); ctx.fill();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = '#FFA8C5'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 - k * .2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 카덴차 표지(𝄒): 닿으면 CZ_T초 동안 E현 고음 화살 재사용이 CZ_K배로 짧아져요
const CZ_T = 8, CZ_K = .5;
function placeCadenzas(si){
  L.cadenzas = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 46; x < L.w - 16 && L.cadenzas.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.breaths || []).some(g => Math.abs(g.x - x) < 5) || (L.tenutos || []).some(g => Math.abs(g.x - x) < 6) || (L.vibs || []).some(g => Math.abs(g.x - x) < 5) || (L.sosts || []).some(g => Math.abs(g.x - x) < 5) || (L.warps || []).some(g => Math.abs(g.x - x) < 5 || Math.abs(g.ex - x) < 4) || (L.chords || []).some(g => g && Math.abs(g.x - x) < 5) || (L.benches || []).some(g => g && Math.abs(g.x - x) < 4) || (L.codas || []).some(g => Math.abs(g.x - x) < 5)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.cadenzas.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepCadenzas(dt){
  if(st.czT > 0){ st.czT -= dt; if(st.czT <= 0){ st.czT = 0; texts.push({x:P.x, y:P.y - 2, s:'카덴차가 끝났어요', c:'#C2185B', t:.8}); } }
  if(!L.cadenzas || P.dead > 0) return;
  for(const g of L.cadenzas){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.czT = CZ_T; sfx('lamp'); burst(g.x, g.y, ['#E0559A', '#FFD0E6', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#E0559A', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'𝄒 카덴차! 화살 빨리', c:'#C2185B', t:1}); save.stats.cadenzas = (save.stats.cadenzas || 0) + 1; if(save.stats.cadenzas >= 8) grant('cad8'); if(!save.seenTip.cz && !st.weekly) tip('cz'); }
}
function drawCadenzas(){
  if(st.czT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.tnT > 0 ? 4.9 : st.brT > 0 ? 4.5 : 3.6)); ctx.save(); ctx.fillStyle = '#C2185B'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`𝄒 E×2 · ${Math.ceil(st.czT)}`, px, py); ctx.restore(); }
  if(!L.cadenzas || !L.cadenzas.length) return; ctx.save();
  for(const g of L.cadenzas){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .08; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(224,85,154,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0559A'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#6A1238'; ctx.beginPath(); ctx.ellipse(sx, sy + S * .1, S * .15, S * .11, -.35, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6A1238'; ctx.lineWidth = Math.max(2, S * .08); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx - S * .28, sy - S * .16); for(let q = 1; q <= 6; q++) ctx.lineTo(sx - S * .28 + q * S * .093, sy - S * .16 + (q % 2 ? -1 : 1) * S * .07); ctx.stroke();
    const k = (T * .7 + g.x) % 1; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#F5A7CB'; ctx.lineWidth = Math.max(1, S * .04); ctx.beginPath(); ctx.arc(sx, sy, S * (.5 + k * .3), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.restore();
}
// 비브라토 표지(〰): 닿으면 VB_T초 동안 A현 공명이 VB_K배 넓게 퍼져요
const VB_T = 10, VB_K = 1.6;
function placeVibs(si){
  L.vibs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 34; x < L.w - 16 && L.vibs.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.codas || []).some(g => Math.abs(g.x - x) < 5) || (L.sosts || []).some(g => Math.abs(g.x - x) < 6) || (L.trems || []).some(g => Math.abs(g.x - x) < 5) || ['accels', 'clefs', 'bises', 'staccs', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'fortes', 'octaves', 'glasses'].some(k => Array.isArray(L[k]) && L[k].some(g => g && Math.abs(g.x - x) < 3.5))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.vibs.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepVibs(dt){
  if(st.vbT > 0){ st.vbT -= dt; if(st.vbT <= 0){ st.vbT = 0; texts.push({x:P.x, y:P.y - 2, s:'비브라토가 끝났어요', c:'#5A3FA0', t:.8}); } }
  if(!L.vibs || P.dead > 0) return;
  for(const g of L.vibs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.vbT = VB_T; sfx('lamp'); burst(g.x, g.y, ['#7A5AD0', '#E2D6FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#7A5AD0', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'〰 비브라토! 공명이 넓게', c:'#7A5AD0', t:1}); save.stats.vibratos = (save.stats.vibratos || 0) + 1; if(save.stats.vibratos >= 8) grant('vib8'); if(!save.seenTip.vb && !st.weekly) tip('vb'); }
}
function drawVibs(){
  if(st.vbT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 3.6); ctx.save(); ctx.fillStyle = '#7A5AD0'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`〰 ${Math.ceil(st.vbT)}`, px, py); ctx.restore(); }
  if(!L.vibs || !L.vibs.length) return; ctx.save();
  for(const g of L.vibs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.5 + g.x) * S * .1; if(sx < -S * 2 || sx > W + S * 2) continue;
    ctx.fillStyle = 'rgba(122,90,208,.18)'; ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7A5AD0'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, sy, S * .5, 0, TAU); ctx.stroke();
    ctx.lineWidth = Math.max(2, S * .08); ctx.lineCap = 'round'; ctx.beginPath(); for(let k = 0; k <= 16; k++){ const xx = sx - S * .32 + k * S * .04, yy = sy + Math.sin(k * .9 + T * 6) * S * .1; if(k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}
// 소스테누토 표지: 닿으면 SOS_T초 동안 공중에서 한 번 더 뛸 수 있어요(두 번 뛰기가 있으면 세 번)
const SOS_T = 10, SOS_V = 16;
function placeSosts(si){
  L.sosts = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && L.sosts.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.codas || []).some(g => Math.abs(g.x - x) < 6) || (L.trems || []).some(g => Math.abs(g.x - x) < 5) || ['accels', 'clefs', 'bises', 'staccs', 'arps', 'pedals', 'snares', 'mboxes', 'tris', 'fortes', 'octaves', 'glasses'].some(k => Array.isArray(L[k]) && L[k].some(g => g && Math.abs(g.x - x) < 3.5))) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    L.sosts.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function stepSosts(dt){
  if(st.sosT > 0){ st.sosT -= dt; if(st.sosT <= 0){ st.sosT = 0; texts.push({x:P.x, y:P.y - 2, s:'소스테누토가 끝났어요', c:'#1F5560', t:.8}); } }
  if(!L.sosts || P.dead > 0) return;
  for(const g of L.sosts){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.sosT = SOS_T; sfx('lamp'); burst(g.x, g.y, ['#2E7D8C', '#BFEFF5', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#2E7D8C', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'Sos.! 공중에서 한 번 더', c:'#2E7D8C', t:1}); save.stats.sosts = (save.stats.sosts || 0) + 1; if(save.stats.sosts >= 8) grant('sost8'); if(!save.seenTip.so && !st.weekly) tip('so'); }
}
function drawSosts(){
  if(st.sosT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 3.2); ctx.save(); ctx.fillStyle = '#2E7D8C'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .28)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`Sos. ↑ ${Math.ceil(st.sosT)}`, px, py); ctx.restore(); }
  if(!L.sosts || !L.sosts.length) return; ctx.save();
  for(const g of L.sosts){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.5 + g.x) * S * .1; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .85); gl.addColorStop(0, 'rgba(46,125,140,.34)'); gl.addColorStop(1, 'rgba(46,125,140,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .85, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(244,253,255,.95)'; ctx.strokeStyle = '#2E7D8C'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1F5560'; ctx.font = `800 ${Math.round(S * .26)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Sos.', sx, sy - S * .04);
    ctx.strokeStyle = '#2E7D8C'; ctx.lineWidth = Math.max(1, S * .035); for(const k of [-1, 1]){ ctx.beginPath(); ctx.moveTo(sx + k * S * .12, sy + S * .22); ctx.lineTo(sx + k * S * .12, sy + S * .3); ctx.stroke(); } }
  ctx.restore();
}
function placeTrems(si){
  L.trems = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 4; y < ROWS; y++) if(solidCh(tileAt(x, y)) && tileAt(x, y - 1) === ' ' && tileAt(x, y - 2) === ' ') return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 16 && L.trems.length < max; x++){
    if(x - last < 46 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.staccs || []).some(g => Math.abs(g.x - x) < 6) || (L.arps || []).some(g => Math.abs(g.x - x) < 6) || (L.fortes || []).some(g => Math.abs(g.x - x) < 5) || (L.glasses || []).some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 4) continue; if(groundAt(x + 1) !== g) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 24).length; if(near < 1) continue;
    L.trems.push({x:x + .5, y:g - 1.5, used:false}); last = x;
  }
}
function tremTarget(){
  const ox = P.x + P.face * .4, oy = P.y - .85; let tg = null, bd = TREM_RANGE;
  for(const f of foes){ if(f.dead || (f.k === 'g' && !ghostSolid(f))) continue; const dx = f.x - ox, dy = f.y - f.h / 2 - oy; if(Math.sign(dx) !== P.face && Math.abs(dx) > .4) continue; const d = Math.hypot(dx, dy); if(d < bd && Math.abs(dy) < 6){ bd = d; tg = f; } }
  return tg;
}
function stepTrems(dt){
  if(st.tremT > 0){ st.tremT -= dt; st.tremCd = (st.tremCd || 0) - dt;
    if(P.dead <= 0 && st.tremCd <= 0){ const tg = tremTarget(); if(tg){ st.tremCd = TREM_GAP; const ox = P.x + P.face * .4, oy = P.y - .85, d = Math.hypot(tg.x - ox, tg.y - tg.h / 2 - oy) || 1;
      shots.push({x:ox, y:oy, vx:(tg.x - ox) / d * 22, vy:(tg.y - tg.h / 2 - oy) / d * 22, life:.65, dmg:1, from:P.x, mine:true, trem:true}); burst(ox, oy, ['#9FF0E4', '#18A497'], 3, 1.5);
      save.stats.tremShots = (save.stats.tremShots || 0) + 1; if(save.stats.tremShots >= 200) grant('trem200'); } }
    if(st.tremT <= 0){ st.tremT = 0; texts.push({x:P.x, y:P.y - 2, s:'트레몰로가 끝났어요', c:'#0E6E66', t:.8}); } }
  if(!L.trems || P.dead > 0) return;
  for(const g of L.trems){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.tremT = TREM_T; st.tremCd = 0; sfx('lamp'); burst(g.x, g.y, ['#18A497', '#9FF0E4', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#18A497', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'트레몰로! 화살이 저절로', c:'#18A497', t:1}); save.stats.trems = (save.stats.trems || 0) + 1; if(save.stats.trems >= 8) grant('trem8'); if(!save.seenTip.tm && !st.weekly) tip('tm'); }
}
function drawTrems(){
  if(st.tremT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.stcT > 0 ? 3.15 : 2.7) - (st.bisT > 0 ? .45 : 0)); ctx.save(); ctx.fillStyle = '#18A497'; ctx.globalAlpha = .8 + .2 * Math.sin(T * 14); ctx.font = `800 ${Math.round(S * .3)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('≋ ' + Math.ceil(st.tremT), px, py); ctx.restore(); }
  if(!L.trems || !L.trems.length) return; ctx.save();
  for(const g of L.trems){ if(g.used) continue; const [sx0, sy] = world2screen(g.x, g.y), sx = sx0 + Math.sin(T * 30 + g.x) * S * .03; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .85); gl.addColorStop(0, 'rgba(24,164,151,.38)'); gl.addColorStop(1, 'rgba(24,164,151,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .85, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(244,255,253,.95)'; ctx.strokeStyle = '#18A497'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0E4F49'; ctx.beginPath(); ctx.ellipse(sx - S * .07, sy + S * .2, S * .12, S * .09, -.4, 0, TAU); ctx.fill(); ctx.fillRect(sx + S * .03, sy - S * .26, Math.max(1.5, S * .04), S * .46);
    ctx.strokeStyle = '#0E4F49'; ctx.lineWidth = Math.max(1.5, S * .045); ctx.beginPath(); for(let k = 0; k < 3; k++){ const yy = sy - S * .16 + k * S * .1; ctx.moveTo(sx - S * .1, yy + S * .05); ctx.lineTo(sx + S * .17, yy - S * .05); } ctx.stroke(); }
  ctx.restore();
}
function drawStaccs(){
  if(st.stcT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - (st.bisT > 0 ? 3.15 : 2.7)); ctx.save(); ctx.fillStyle = '#6E76E0'; ctx.globalAlpha = .8 + .2 * Math.sin(T * 12); ctx.font = `800 ${Math.round(S * .3)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('• • • ' + Math.ceil(st.stcT), px, py); ctx.restore(); }
  if(!L.staccs || !L.staccs.length) return; ctx.save();
  for(const g of L.staccs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.abs(Math.sin(T * 5 + g.x)) * -S * .14; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .85); gl.addColorStop(0, 'rgba(90,98,200,.38)'); gl.addColorStop(1, 'rgba(90,98,200,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .85, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(246,247,255,.95)'; ctx.strokeStyle = '#5A62C8'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B2F5E'; ctx.beginPath(); ctx.ellipse(sx - S * .06, sy + S * .1, S * .13, S * .1, -.4, 0, TAU); ctx.fill(); ctx.fillRect(sx + S * .05, sy - S * .24, Math.max(1.5, S * .04), S * .34);
    ctx.beginPath(); ctx.arc(sx - S * .06, sy - S * .16, S * .055, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function stepClefs(dt){
  if(st.clefT > 0){ st.clefT -= dt; if(st.clefT <= 0){ st.clefT = 0; texts.push({x:P.x, y:P.y - 2, s:'자석이 풀렸어요', c:'#C99A00', t:.8}); } }
  if(!L.clefs || P.dead > 0) return;
  for(const g of L.clefs){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.clefT = CLEF_T; sfx('lamp'); burst(g.x, g.y, ['#FFD23F', '#FFF0B0', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#FFD23F', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'음자리표 자석! 조각이 빨려 와요', c:'#C99A00', t:1}); save.stats.clefs = (save.stats.clefs || 0) + 1; if(save.stats.clefs >= 8) grant('clef8'); if(!save.seenTip.cl && !st.weekly) tip('cl'); }
}
function drawClefs(){
  if(st.clefT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - .8); ctx.save(); ctx.strokeStyle = '#FFD23F'; ctx.lineWidth = Math.max(1.2, S * .04); ctx.setLineDash([S * .12, S * .18]); ctx.lineDashOffset = -T * S; ctx.globalAlpha = .3 + .15 * Math.sin(T * 6); ctx.beginPath(); ctx.arc(px, py, CLEF_R * S, 0, TAU); ctx.stroke(); ctx.restore(); }
  if(!L.clefs || !L.clefs.length) return; ctx.save();
  for(const g of L.clefs){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.2 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(255,210,63,.42)'); gl.addColorStop(1, 'rgba(255,210,63,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,252,238,.95)'; ctx.strokeStyle = '#E0B400'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#B08A00'; ctx.font = `700 ${Math.round(S * .55)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('𝄞', sx, sy + S * .03); }
  ctx.restore();
}
// 8va 옥타브 기호: 닿으면 OCT_T초 동안 한 옥타브 높이 뛰어요(점프 힘 ×OCT_K)
const TRILL_LEN = 5.5, TRILL_WARN = .75, TRILL_T = .45, TRILL_CD = 3; // 트릴 벌: 내려와 떨다가 옆으로 붕붕 음파 줄을 그어요. 뛰어 넘어요
const CRESC_T = 2.6, CRESC_MAX = 3, CRESC_HP = 3; // 크레센도 달팽이: 2.6초마다 한 단계, 단계마다 체력 +3, 3단계면 닿을 때 2 피해
const MUTE_R = 3.4, MUTE_WARN = 1, MUTE_T = 3, MUTE_CD = 4; // 약음기 나방: 둘레에 회색 고리를 그리다 가루를 뿜어요. 고리 안이면 3초 동안 G·A·E현이 막혀요(뛰기는 돼요)
const muteDist = f => Math.hypot(P.x - f.x, (P.y - .6) - (f.y - .35));
const OCT_T = 8, OCT_K = 1.2;
const octK = () => st.octT > 0 ? OCT_K : 1;
function placeOctaves(si){
  L.octaves = []; if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99;
  for(let x = 26; x < L.w - 16 && L.octaves.length < (si >= 3 ? 2 : 1); x++){
    if(x - last < 48 || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || (L.glasses || []).some(g => Math.abs(g.x - x) < 8) || (L.fortes || []).some(g => Math.abs(g.x - x) < 10)) continue;
    const g = groundAt(x); if(g < 6 || groundAt(x + 1) !== g) continue; let clear = true; for(let y = g - 5; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    const near = foes.filter(f => !f.dead && f.x > x + 2 && f.x < x + 16).length; if(near < 1) continue;
    L.octaves.push({x:x + .5, y:g - 1.6, used:false}); last = x;
  }
}
function stepOctaves(dt){
  if(st.octT > 0){ st.octT -= dt; if(st.octT <= 0) st.octT = 0; }
  if(st.muteT > 0){ st.muteT -= dt; if(st.muteT <= 0) st.muteT = 0; }
  if(!L.octaves || P.dead > 0) return;
  for(const g of L.octaves){ if(g.used || Math.abs(g.x - P.x) > .8 || Math.abs(g.y - (P.y - .7)) > 1.1) continue;
    g.used = true; st.octT = OCT_T; sfx('lamp'); burst(g.x, g.y, ['#7C5CFF', '#C9B8FF', '#FFFFFF'], 18, 4); rings.push({x:g.x, y:g.y, r:.5, c:'#7C5CFF', l:.6, max:.6});
    texts.push({x:g.x, y:g.y - 1, s:'8va! 한 옥타브 높이', c:'#7C5CFF', t:1}); save.stats.octaves = (save.stats.octaves || 0) + 1; if(save.stats.octaves >= 10) grant('octave10'); if(!save.seenTip.ov && !st.weekly) tip('ov'); }
}
function drawOctaves(){
  if(st.muteT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.2); ctx.save(); ctx.font = `800 ${Math.round(S * .3)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#D1D1D6'; ctx.globalAlpha = .6 + .3 * Math.sin(T * 12); ctx.fillText('🔇 ' + st.muteT.toFixed(1), px, py); ctx.restore(); }
  if(st.octT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.5); ctx.save(); ctx.font = `italic 800 ${Math.round(S * .34)}px serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#7C5CFF'; ctx.globalAlpha = st.octT < 2 ? .4 + .4 * Math.sin(T * 14) : .85; ctx.fillText('8va', px, py); ctx.restore(); }
  if(!L.octaves || !L.octaves.length) return; ctx.save();
  for(const g of L.octaves){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.2 + g.x) * S * .14; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(124,92,255,.38)'); gl.addColorStop(1, 'rgba(124,92,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(248,246,255,.92)'; ctx.strokeStyle = '#7C5CFF'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.setLineDash([S * .08, S * .06]); ctx.beginPath(); ctx.moveTo(sx + S * .5, sy - S * .48); ctx.lineTo(sx + S * .78, sy - S * .48); ctx.lineTo(sx + S * .78, sy - S * .25); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#5B3FE0'; ctx.font = `italic 800 ${Math.round(S * .32)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('8va', sx, sy + S * .02); }
  ctx.restore();
}
// 조옮김 포털: 땅의 보라 포털에 들어가면 앞쪽 높은 발판의 출구로 휙! 처음 나오면 조각 +WARP_B
const WARP_B = 4;
function placeWarps(si){
  L.warps = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 18; x < L.w - 40 && L.warps.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 38) || L.gates.some(g => Math.abs(g.x - x) < 4) || L.lamps.some(l => Math.abs(l.x - x) < 3) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || [])].some(g => Math.abs(g.x - x) < 6)) continue;
    const g = groundAt(x); if(g < 6 || groundAt(x + 1) !== g) continue; let clear = true; for(let y = g - 3; y < g; y++) if(tileAt(x, y) !== ' ') clear = false; if(!clear) continue;
    let ex = null;
    for(let x2 = x + 8; x2 < x + 36 && !ex; x2++){ if(L.gates.some(q => Math.abs(q.x - x2) < 3)) continue; for(let y2 = 3; y2 <= g - 3; y2++){ const gr = c => c === '#' || c === '='; if(!gr(tileAt(x2, y2)) || !gr(tileAt(x2 + 1, y2)) || !gr(tileAt(x2 - 1, y2))) continue; let ok = true; for(let yy = y2 - 3; yy < y2; yy++) if(tileAt(x2, yy) !== ' ' || tileAt(x2 + 1, yy) !== ' ') ok = false; if(ok){ ex = [x2 + 1, y2]; break; } } }
    if(!ex) continue; L.warps.push({x:x + .5, y:g, ex:ex[0], ey:ex[1], used:false, cd:0}); last = x;
  }
}
const CHORD_B = 6, CHORD_KEYS = ['도', '미', '솔'], CHORD_F = [523, 659, 784], CHORD_PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// 화음 건반: 바닥 건반 셋(도·미·솔)을 머리 위 숫자 순서대로 밟으면 화음이 울리고 조각 +6, 체력 +1
function placeChords(si){
  L.chords = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 30 && L.chords.length < max; x++){
    if(x - last < 45 || (L.bossAt && x > L.bossAt - 30) || L.gates.some(g => g.x > x - 3 && g.x < x + 11) || L.lamps.some(l => l.x > x - 2 && l.x < x + 10) || items.some(i => i.k !== 'n' && i.x > x - 1 && i.x < x + 9) || (L.ices || []).some(c => x + 8 > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || []), ...(L.warps || [])].some(g => g.x > x - 4 && g.x < x + 12) || (L.rsp || []).some(r => x + 8 > r.x0 - 3 && x < r.x1 + 3) || (L.pads || []).some(q => x + 8 > q.x0 - 2 && x < q.x1 + 2) || (L.harps || []).some(h => x + 8 > h.x0 - 2 && x < h.x1 + 2) || (L.beats || []).some(h => x + 8 > h.x0 - 2 && x < h.x1 + 2) || (L.crumbs || []).some(c => x + 8 > c.x0 - 2 && x < c.x1 + 2) || L.pipes.some(pp => pp.x > x - 3 && pp.x < x + 11)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = 0; dx < 8 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') { ok = false; break; } for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok) continue;
    L.chords.push({keys:[0, 1, 2].map(i => ({x:x + 1.5 + i * 2.5, n:i})), g, order:CHORD_PERM[(x * 7 + si * 3) % 6], step:0, lastK:-1, done:false, flash:0}); last = x;
  }
}
function stepChords(dt){
  if(!L.chords || P.dead > 0) return;
  for(const c of L.chords){ c.flash = Math.max(0, c.flash - dt); if(c.done) continue;
    const ki = P.onG && Math.abs(P.y - c.g) < .2 ? c.keys.findIndex(k => Math.abs(P.x - k.x) < .6) : -1;
    if(ki < 0){ c.lastK = -1; continue; } if(ki === c.lastK) continue; c.lastK = ki; const k = c.keys[ki];
    if(!save.seenTip.ch && !st.weekly) tip('ch');
    if(actx && save.set.sfx) tone(CHORD_F[k.n], .25, 'triangle', .07);
    if(ki === c.order[c.step]){ c.step++; rings.push({x:k.x, y:c.g - .2, r:.2, R:1.1, c:'#FFC94D', l:.3, max:.3});
      if(c.step >= 3){ c.done = true; c.flash = 1; st.shards += CHORD_B; save.shards += CHORD_B; save.stats.shards += CHORD_B; P.hp = Math.min(P.maxHp, P.hp + 1); updateHud();
        save.stats.chords = (save.stats.chords || 0) + 1; if(save.stats.chords >= 8) grant('chord8'); if(!save.seenTip.ch) save.seenTip.ch = 1;
        texts.push({x:c.keys[1].x, y:c.g - 2.4, s:'화음 완성! +' + CHORD_B, c:'#E0A800', t:1.1}); burst(c.keys[1].x, c.g - 1, ['#FFC94D', '#FFFFFF', COL.A], 26, 5); sfx('relic');
        if(actx && save.set.sfx) CHORD_F.forEach((f, i) => tone(f, .7, 'sine', .05, i * .06)); } }
    else { c.step = ki === c.order[0] ? 1 : 0; save.stats.chordMiss = (save.stats.chordMiss || 0) + 1; texts.push({x:k.x, y:c.g - 1.8, s:c.step ? '처음부터 · 1' : '음이 틀렸어요', c:'#8A8FA0', t:.7}); } }
}
function drawChords(){
  if(!L.chords || !L.chords.length) return; ctx.save();
  for(const c of L.chords){ for(let i = 0; i < 3; i++){ const k = c.keys[i], [sx, sy] = world2screen(k.x, c.g); if(sx < -S * 2 || sx > W + S * 2) continue;
      const pos = c.order.indexOf(i), lit = c.done || pos < c.step, w = S * .9, h = S * .18;
      ctx.fillStyle = lit ? '#FFE08A' : '#FFFFFF'; ctx.strokeStyle = lit ? '#E0A800' : 'rgba(40,40,60,.55)'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - h, w, h, S * .05); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2A2440'; ctx.fillRect(sx + w / 2 - S * .02, sy - h, S * .04, h * .7);
      ctx.font = `800 ${Math.round(S * .26)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = lit ? '#A87800' : '#55607A'; ctx.fillText(CHORD_KEYS[i], sx, sy - h - S * .28);
      if(!c.done){ const by = sy - h - S * .8 + Math.sin(T * 3 + i) * S * .05, next = pos === c.step; ctx.fillStyle = lit ? 'rgba(224,168,0,.35)' : next ? '#FFC94D' : 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(sx, by, S * .2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0A800'; ctx.lineWidth = Math.max(1, S * .03); ctx.stroke(); ctx.fillStyle = lit ? '#FFFFFF' : '#7A5600'; ctx.font = `800 ${Math.round(S * .24)}px Pretendard, sans-serif`; ctx.fillText(String(pos + 1), sx, by + 1); }
      else if(c.flash > 0){ ctx.globalAlpha = c.flash; ctx.fillStyle = '#FFC94D'; ctx.font = `800 ${Math.round(S * .4)}px serif`; ctx.fillText('♪', sx, sy - S * 1.2 - (1 - c.flash) * S); ctx.globalAlpha = 1; } } }
  ctx.restore();
}
// 쉼표 의자: 적이 없는 평지의 의자에 1.5초 가만히 서 있으면 쉬어 가며 체력 +1(꽉 차 있으면 조각 +3). 의자마다 한 번
const BENCH_T = 1.5, BENCH_B = 3;
function placeBenches(si){
  L.benches = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 30; x < L.w - 30 && L.benches.length < max; x++){
    if(x - last < 50 || (L.bossAt && x > L.bossAt - 30) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x + 3 > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || []), ...(L.warps || [])].some(g => Math.abs(g.x - x) < 5) || (L.chords || []).some(c => x > c.keys[0].x - 4 && x < c.keys[2].x + 4) || (L.rsp || []).some(r => x + 3 > r.x0 - 3 && x < r.x1 + 3) || (L.pads || []).some(q => x + 3 > q.x0 - 2 && x < q.x1 + 2) || (L.harps || []).some(h => x + 3 > h.x0 - 2 && x < h.x1 + 2) || (L.beats || []).some(h => x + 3 > h.x0 - 2 && x < h.x1 + 2) || (L.crumbs || []).some(c => x + 3 > c.x0 - 2 && x < c.x1 + 2) || L.pipes.some(pp => Math.abs(pp.x - x) < 4)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = -1; dx < 3 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') ok = false; for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || foes.some(f => !f.dead && Math.abs(f.x - x) < 6)) continue;
    L.benches.push({x:x + 1, g, sit:0, used:false, flash:0}); last = x;
  }
}
function stepBenches(dt){
  if(!L.benches || P.dead > 0) return;
  for(const b of L.benches){ b.flash = Math.max(0, b.flash - dt); if(b.used) continue;
    const on = P.onG && Math.abs(P.y - b.g) < .2 && Math.abs(P.x - b.x) < .9 && Math.abs(P.vx) < .6;
    if(!on){ b.sit = Math.max(0, b.sit - dt * 2); continue; }
    if(!save.seenTip.bn && !st.weekly) tip('bn');
    b.sit += dt; if(b.sit < BENCH_T) continue;
    b.used = true; b.flash = 1.2; const full = P.hp >= P.maxHp; save.stats.benches = (save.stats.benches || 0) + 1; if(save.stats.benches >= 8) grant('bench8');
    if(full){ st.shards += BENCH_B; save.shards += BENCH_B; save.stats.shards += BENCH_B; save.stats.benchFull = (save.stats.benchFull || 0) + 1; texts.push({x:b.x, y:b.g - 2.2, s:'푹 쉬었어요 · 조각 +' + BENCH_B, c:'#8FB0FF', t:1.1}); }
    else { P.hp = Math.min(P.maxHp, P.hp + 1); save.stats.benchHeal = (save.stats.benchHeal || 0) + 1; if(save.stats.benchHeal >= 5) grant('benchHeal5'); texts.push({x:b.x, y:b.g - 2.2, s:'쉼표 · 체력 +1', c:'#8FB0FF', t:1.1}); }
    updateHud(); sfx('relic'); burst(b.x, b.g - 1, ['#9DB8FF', '#FFFFFF'], 18, 3); if(actx && save.set.sfx){ tone(523, .5, 'sine', .05); tone(392, .7, 'sine', .04, .2); } }
}
// 트라이앵글: 적이 모인 길목 앞 땅에 서 있어요. 닿으면 '땡—' 울려 둘레 TRI_R 안 적 모두에게 2 피해. 7초 뒤 다시 울릴 수 있어요
const TRI_R = 5.5, TRI_DMG = 2, TRI_CD = 7;
const SFZ_NEAR = 2.6, SFZ_WARN = .8, SFZ_R = 2.2; // 스포르찬도 폭탄벌레: 가까우면 0.8초 부풀다 반지름 2.2로 쾅 터져요(자기도 사라져요)
const TIE_T = 3, TIE_FAST = 1; // 붙임줄 쌍둥이: 짝을 잃고 3초면 다시 불러요, 1초 안에 둘 다면 동시 타격
function placeTris(si){
  L.tris = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 26; x < L.w - 30 && L.tris.length < max; x++){
    if(x - last < 46 || (L.bossAt && x > L.bossAt - 30) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || []), ...(L.warps || []), ...(L.benches || [])].some(g => Math.abs(g.x - x) < 4) || (L.chords || []).some(c => x > c.keys[0].x - 4 && x < c.keys[2].x + 4) || (L.rsp || []).some(r => x + 2 > r.x0 - 2 && x < r.x1 + 2)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = 0; dx < 2 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') ok = false; for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || foes.some(f => !f.dead && Math.abs(f.x - x) < 2)) continue;
    if(!foes.some(f => !f.dead && f.x > x + 2 && f.x < x + 16)) continue;
    L.tris.push({x:x + .5, g, cd:0, flash:0, n:0}); last = x;
  }
}
function stepTris(dt){
  if(!L.tris || P.dead > 0) return;
  for(const k of L.tris){ k.flash = Math.max(0, k.flash - dt); if(k.cd > 0){ k.cd -= dt; continue; }
    if(Math.abs(P.x - k.x) > .8 || P.y < k.g - 2.6 || P.y > k.g + .3) continue;
    if(!save.seenTip.tg && !st.weekly) tip('tg');
    k.cd = TRI_CD; k.flash = .8; k.n++; save.stats.triRings = (save.stats.triRings || 0) + 1;
    rings.push({x:k.x, y:k.g - 1.4, r:.3, R:TRI_R, c:'#7FD3FF', l:.55, max:.55, big:true}); shake = Math.max(shake, .14); sfx('wave');
    if(actx && save.set.sfx){ tone(440, 1.1, 'sine', .06); tone(880, .8, 'sine', .025, .05); }
    let n = 0, kills = 0;
    for(const f of foes){ if(f.dead) continue; if(Math.hypot(f.x - k.x, f.y - f.h / 2 - (k.g - 1.4)) > TRI_R + .4) continue; const hp0 = f.hp; damage(f, TRI_DMG, 0); if(f.hp < hp0 || f.dead){ n++; if(f.dead) kills++; texts.push({x:f.x, y:f.y - 1.3, s:'땡—', c:'#7FD3FF', t:.6}); } }
    if(n){ save.stats.triHits = (save.stats.triHits || 0) + n; if(save.stats.triHits >= 30) grant('tri30'); if(n >= 3) grant('tri3'); if(kills) save.stats.triKills = (save.stats.triKills || 0) + kills; }
    texts.push({x:k.x, y:k.g - 3, s:n ? `트라이앵글 울림 · ${n}마리` : '트라이앵글 울림', c:'#7FD3FF', t:1}); burst(k.x, k.g - 1.6, ['#BDE8FF', '#FFFFFF'], 14, 4); }
}
// 오르골 상자: 닿으면 태엽이 감겨 MBOX_T초 동안 노래해요. 그동안 쓰러뜨린 적마다 조각 +MBOX_B (상자마다 한 번)
const MBOX_T = 8, MBOX_B = 2;
function placeMboxes(si){
  L.mboxes = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 20; x < L.w - 24 && L.mboxes.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 24) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || []), ...(L.warps || []), ...(L.benches || []), ...(L.tris || [])].some(g => Math.abs(g.x - x) < 3) || (L.chords || []).some(c => x > c.keys[0].x - 3 && x < c.keys[2].x + 3) || (L.rsp || []).some(r => x + 2 > r.x0 - 3 && x < r.x1 + 3) || (L.pads || []).some(q => x + 2 > q.x0 - 2 && x < q.x1 + 2) || (L.harps || []).some(h => x + 2 > h.x0 - 2 && x < h.x1 + 2) || (L.beats || []).some(h => x + 2 > h.x0 - 2 && x < h.x1 + 2) || (L.crumbs || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2) || L.pipes.some(pp => Math.abs(pp.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = 0; dx < 2 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') ok = false; for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    if(!foes.some(f => !f.dead && f.x > x + 2 && f.x < x + 32)) continue;
    L.mboxes.push({x:x + .5, g, used:false, flash:0}); last = x;
  }
}
function stepMboxes(dt){
  if(st.mboxT > 0){ st.mboxT -= dt; if(st.mboxT <= 0){ st.mboxT = 0; if(st.mboxN) texts.push({x:P.x, y:P.y - 2.2, s:`오르골 끝 · ${st.mboxN}마리`, c:'#E8A33C', t:1}); } }
  if(!L.mboxes || P.dead > 0) return;
  for(const b of L.mboxes){ b.flash = Math.max(0, b.flash - dt); if(b.used) continue;
    if(Math.abs(P.x - b.x) > .8 || P.y < b.g - 2.4 || P.y > b.g + .3) continue;
    if(!save.seenTip.mb && !st.weekly) tip('mb');
    b.used = true; b.flash = MBOX_T; st.mboxT = MBOX_T; st.mboxN = 0; save.stats.mboxes = (save.stats.mboxes || 0) + 1; sfx('lamp');
    if(actx && save.set.sfx){ [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .035, i * .12)); }
    rings.push({x:b.x, y:b.g - .8, r:.3, R:2.2, c:'#E8A33C', l:.5, max:.5}); burst(b.x, b.g - 1, ['#FFD58A', '#FFFFFF'], 14, 4);
    texts.push({x:b.x, y:b.g - 2.6, s:'오르골이 노래해요 · 8초', c:'#E8A33C', t:1.1}); }
}
function mboxKill(f){ st.mboxN = (st.mboxN || 0) + 1; st.shards += MBOX_B; save.shards += MBOX_B; save.stats.shards += MBOX_B; updateHud();
  save.stats.mboxKills = (save.stats.mboxKills || 0) + 1; if(save.stats.mboxKills >= 30) grant('mbox30'); if(st.mboxN >= 5) grant('mbox5');
  texts.push({x:f.x, y:f.y - 1.9, s:'♪ +' + MBOX_B, c:'#E8A33C', t:.8}); }
// 서스테인 페달: 밟으면 SUS_T초 동안 G현 활질이 0.3초 뒤 같은 자리에서 한 번 더 울려요(메아리 활질, 피해 SUS_DMG)
const SUS_T = 8, SUS_DMG = 1, SUS_DELAY = .3;
function placePedals(si){
  L.pedals = []; L.susQ = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 14; x < L.w - 30 && L.pedals.length < max; x++){
    if(x - last < 44 || (L.bossAt && x > L.bossAt - 26) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.snares || []).some(d => Math.abs(d.x - x) < 6) || (L.ices || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = -1; dx < 2 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') ok = false; for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || foes.some(f => !f.dead && Math.abs(f.x - x) < 3)) continue;
    if(!foes.some(f => !f.dead && f.x > x + 3 && f.x < x + 30)) continue;
    L.pedals.push({x:x + .5, g, used:false, flash:0}); last = x;
  }
}
function stepPedals(dt){
  if(st.susT > 0){ st.susT -= dt; if(st.susT <= 0){ st.susT = 0; texts.push({x:P.x, y:P.y - 2.2, s:'페달 뗌', c:'#7A5CFF', t:.8}); } }
  if(L.pedals) for(const p of L.pedals){ if(p.flash > 0) p.flash -= dt; if(p.used || P.dead > 0) continue;
    if(P.onG && Math.abs(P.x - p.x) < .8 && Math.abs(P.y - p.g) < .3){ p.used = true; p.flash = .4; st.susT = SUS_T; save.stats.pedals = (save.stats.pedals || 0) + 1; if(save.stats.pedals >= 8) grant('pedal8'); sfx('lamp');
      texts.push({x:p.x, y:p.g - 2, s:'Ped. 울림 8초', c:'#7A5CFF', t:1}); rings.push({x:p.x, y:p.g - .3, r:.2, R:1.6, c:'#7A5CFF', l:.4, max:.4}); if(!save.seenTip.pe && !st.weekly) tip('pe'); } }
  if(L.susQ && L.susQ.length){ for(const q of L.susQ) q.t -= dt; const due = L.susQ.filter(q => q.t <= 0); L.susQ = L.susQ.filter(q => q.t > 0);
    for(const q of due){ const b = q.box; fx.push({slash:true, x:(b.x0 + b.x1) / 2, y:b.y1 - .85, face:q.face, t:.2, max:.2, combo:2});
      for(const f of foes){ if(f.dead) continue; if(f.x + f.w / 2 > b.x0 && f.x - f.w / 2 < b.x1 && f.y > b.y0 && f.y - f.h < b.y1){ damage(f, SUS_DMG, q.face * 3); save.stats.susHits = (save.stats.susHits || 0) + 1; if(f.dead){ save.stats.susKills = (save.stats.susKills || 0) + 1; if(save.stats.susKills >= 30) grant('susKill30'); } } } } }
}
function drawPedals(){
  if(!L.pedals || !L.pedals.length) return; ctx.save();
  for(const p of L.pedals){ const [sx, sy] = world2screen(p.x, p.g); if(sx < -S * 2 || sx > W + S * 2) continue; const dn = p.used ? S * .06 : 0;
    ctx.fillStyle = '#3A3550'; ctx.fillRect(sx - S * .45, sy - S * .14, S * .9, S * .14);
    ctx.fillStyle = p.used ? '#9C93B8' : '#D8C27A'; ctx.beginPath(); ctx.roundRect(sx - S * .32, sy - S * .3 + dn, S * .64, S * .16, S * .05); ctx.fill();
    ctx.fillStyle = p.used ? '#7A7390' : '#B89A3E'; ctx.fillRect(sx - S * .05, sy - S * .14, S * .1, S * .02 + dn);
    if(!p.used){ ctx.fillStyle = '#7A5CFF'; ctx.font = `italic 800 ${S * .32}px serif`; ctx.textAlign = 'center'; ctx.fillText('Ped.', sx, sy - S * .55 + Math.sin(T * 3) * S * .05); } }
  if(st.susT > 0){ const [px, py] = world2screen(P.x, P.y); ctx.fillStyle = '#7A5CFF'; ctx.font = `italic 800 ${S * .28}px serif`; ctx.textAlign = 'center'; ctx.fillText('Ped. ' + Math.ceil(st.susT), px, py - S * 2.1); }
  ctx.restore(); }
// 작은북: G현 활·A현 공명으로 칠 때마다 조각 +SNARE_B, SNARE_N번이면 퍽 터지며 +SNARE_FIN
const SNARE_N = 5, SNARE_B = 1, SNARE_FIN = 4, SNARE_FAST = 2.5;
function placeSnares(si){
  L.snares = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  let last = -99; const max = si >= 3 ? 2 : 1;
  for(let x = 18; x < L.w - 24 && L.snares.length < max; x++){
    if(x - last < 40 || (L.bossAt && x > L.bossAt - 24) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2) || [...(L.glasses || []), ...(L.fortes || []), ...(L.octaves || []), ...(L.warps || []), ...(L.benches || []), ...(L.tris || []), ...(L.mboxes || []), ...(L.bells || [])].some(g => Math.abs(g.x - x) < 4) || (L.chords || []).some(c => x > c.keys[0].x - 3 && x < c.keys[2].x + 3) || (L.rsp || []).some(r => x + 2 > r.x0 - 3 && x < r.x1 + 3) || (L.pads || []).some(q => x + 2 > q.x0 - 2 && x < q.x1 + 2) || (L.harps || []).some(h => x + 2 > h.x0 - 2 && x < h.x1 + 2) || (L.beats || []).some(h => x + 2 > h.x0 - 2 && x < h.x1 + 2) || (L.crumbs || []).some(c => x + 2 > c.x0 - 2 && x < c.x1 + 2) || L.pipes.some(pp => Math.abs(pp.x - x) < 3)) continue;
    const g = groundAt(x); if(g < 6) continue; let ok = true;
    for(let dx = -1; dx < 3 && ok; dx++){ if(groundAt(x + dx) !== g || tileAt(x + dx, g) === '=') ok = false; for(let y = g - 3; y < g; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || foes.some(f => !f.dead && Math.abs(f.x - x) < 5)) continue;
    L.snares.push({x:x + 1, g, hp:SNARE_N, cd:0, flash:0, broke:false, t0:0}); last = x;
  }
}
function snareHit(d){ if(d.broke || d.cd > 0) return false; d.cd = .14; d.flash = .25; d.hp--; if(d.hp === SNARE_N - 1) d.t0 = T;
  if(!save.seenTip.sn && !st.weekly) tip('sn');
  const add = d.hp <= 0 ? SNARE_B + SNARE_FIN : SNARE_B; st.shards += add; save.shards += add; save.stats.shards += add; updateHud(); save.stats.snareHits = (save.stats.snareHits || 0) + 1;
  if(actx && save.set.sfx){ tone(d.hp <= 0 ? 180 : 260 + (SNARE_N - d.hp) * 30, .08, 'square', .05); }
  burst(d.x, d.g - .8, ['#FFFFFF', '#FF6B6B'], d.hp <= 0 ? 20 : 6, d.hp <= 0 ? 5 : 3); texts.push({x:d.x, y:d.g - 1.6, s:d.hp <= 0 ? '퍽! +' + add : '둥 +' + add, c:'#E0453B', t:.6});
  if(d.hp <= 0){ d.broke = true; shake = Math.max(shake, .18); rings.push({x:d.x, y:d.g - .7, r:.3, R:1.8, c:'#FF6B6B', l:.4, max:.4}); save.stats.snares = (save.stats.snares || 0) + 1; if(save.stats.snares >= 8) grant('snare8');
    if(T - d.t0 <= SNARE_FAST){ save.stats.snareFast = (save.stats.snareFast || 0) + 1; grant('snareFast'); texts.push({x:d.x, y:d.g - 2.3, s:'드럼 롤!', c:'#E0453B', t:.9}); } }
  return true; }
function stepSnares(dt){ if(!L.snares) return; for(const d of L.snares){ if(d.cd > 0) d.cd -= dt; if(d.flash > 0) d.flash -= dt; } }
function drawSnares(){
  if(!L.snares || !L.snares.length) return; ctx.save();
  for(const d of L.snares){ if(d.broke) continue; const [sx, sy] = world2screen(d.x, d.g); if(sx < -S * 2 || sx > W + S * 2) continue;
    const sq = d.flash > 0 ? d.flash * 4 : 0, w = S * .95, h = S * .55 - sq, top = sy - h;
    ctx.fillStyle = '#F2EDE4'; ctx.fillRect(sx - w / 2, top, w, h); ctx.fillStyle = '#E0453B'; ctx.fillRect(sx - w / 2, top, w, S * .09); ctx.fillRect(sx - w / 2, sy - S * .09, w, S * .09);
    ctx.strokeStyle = '#B8A88E'; ctx.lineWidth = Math.max(1.5, S * .035); ctx.beginPath(); for(let i = 0; i < 4; i++){ const x0 = sx - w / 2 + w * (i / 4), x1 = x0 + w / 4; ctx.moveTo(x0, top + S * .09); ctx.lineTo(x1, sy - S * .09); } ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(sx, top, w / 2, S * .1, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#C9BFAF'; ctx.stroke();
    ctx.fillStyle = '#E0453B'; for(let i = 0; i < SNARE_N; i++){ ctx.globalAlpha = i < d.hp ? 1 : .2; ctx.beginPath(); ctx.arc(sx - S * .32 + i * S * .16, top - S * .32, S * .055, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawMboxes(){
  if(!L.mboxes || !L.mboxes.length) return; ctx.save();
  for(const b of L.mboxes){ const [sx, sy] = world2screen(b.x, b.g); if(sx < -S * 2 || sx > W + S * 2) continue;
    const on = b.flash > 0, w = S * .9, h = S * .55;
    ctx.fillStyle = b.used && !on ? 'rgba(150,130,110,.6)' : '#B9783F'; ctx.fillRect(sx - w / 2, sy - h, w, h);
    ctx.fillStyle = b.used && !on ? 'rgba(200,180,150,.6)' : '#E8C07A'; ctx.fillRect(sx - w / 2, sy - h * .62, w, h * .14);
    ctx.save(); ctx.translate(sx - w / 2, sy - h); ctx.rotate(b.used ? -1.1 : -.12); ctx.fillStyle = b.used && !on ? 'rgba(150,130,110,.6)' : '#9C6232'; ctx.fillRect(0, -S * .14, w, S * .14); ctx.restore();
    ctx.strokeStyle = '#6B4423'; ctx.lineWidth = Math.max(2, S * .06); ctx.beginPath(); const kx = sx + w / 2 + S * .12, ky = sy - h * .5, a = on ? T * 6 : 0; ctx.moveTo(sx + w / 2, ky); ctx.lineTo(kx, ky); ctx.moveTo(kx + Math.cos(a) * S * .14, ky + Math.sin(a) * S * .14); ctx.lineTo(kx - Math.cos(a) * S * .14, ky - Math.sin(a) * S * .14); ctx.stroke();
    if(!b.used){ ctx.globalAlpha = .45 + .25 * Math.sin(T * 3 + b.x); ctx.strokeStyle = '#E8A33C'; ctx.lineWidth = Math.max(2, S * .05); ctx.beginPath(); ctx.arc(sx, sy - S * .5, S * .75, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    if(on){ ctx.font = `800 ${Math.round(S * .42)}px serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#E8A33C';
      for(let i = 0; i < 3; i++){ const ph = (T * .8 + i / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.fillText(i % 2 ? '♫' : '♪', sx + Math.sin(ph * 6 + i) * S * .35, sy - h - S * .3 - ph * S * 1.4); } ctx.globalAlpha = 1; } }
  if(st.mboxT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.9); ctx.font = `800 ${Math.round(S * .32)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#E8A33C'; ctx.fillText(`♪ ${Math.ceil(st.mboxT)}`, px, py); }
  ctx.restore();
}
function drawTris(){
  if(!L.tris || !L.tris.length) return; ctx.save();
  for(const k of L.tris){ const [sx, sy] = world2screen(k.x, k.g); if(sx < -S * 2 || sx > W + S * 2) continue;
    const ready = k.cd <= 0, vib = k.flash > 0 ? Math.sin(T * 60) * S * .04 * k.flash : 0;
    ctx.strokeStyle = '#8A94A8'; ctx.lineWidth = Math.max(2, S * .06); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - S * 2.3); ctx.lineTo(sx - S * .25, sy - S * 2.3); ctx.stroke(); ctx.fillStyle = '#6B7488'; ctx.fillRect(sx - S * .3, sy - S * .1, S * .6, S * .1);
    ctx.strokeStyle = ready ? '#C9D6EA' : 'rgba(150,160,190,.6)'; ctx.lineWidth = Math.max(3, S * .1); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const cx = sx - S * .25 + vib, top = sy - S * 2.2, h = S * .95; ctx.beginPath(); ctx.moveTo(cx + S * .08, top + h); ctx.lineTo(cx - S * .5, top + h); ctx.lineTo(cx - S * .21, top); ctx.lineTo(cx + S * .14, top + h * .7); ctx.stroke();
    if(ready){ ctx.globalAlpha = .45 + .25 * Math.sin(T * 3 + k.x); ctx.strokeStyle = '#7FD3FF'; ctx.lineWidth = Math.max(2, S * .05); ctx.beginPath(); ctx.arc(sx - S * .45, sy - S * 1.75, S * .7, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    else { ctx.strokeStyle = '#7FD3FF'; ctx.lineWidth = Math.max(2, S * .06); ctx.beginPath(); ctx.arc(sx, sy - S * 2.5, S * .22, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k.cd / TRI_CD)); ctx.stroke(); } }
  ctx.restore();
}
function drawBenches(){
  if(!L.benches || !L.benches.length) return; ctx.save();
  for(const b of L.benches){ const [sx, sy] = world2screen(b.x, b.g); if(sx < -S * 2 || sx > W + S * 2) continue;
    const w = S * 1.3, col = b.used ? 'rgba(150,160,190,.55)' : '#D9A066';
    ctx.fillStyle = col; ctx.fillRect(sx - w / 2, sy - S * .5, w, S * .1); ctx.fillRect(sx - w / 2 + S * .08, sy - S * .5, S * .08, S * .5); ctx.fillRect(sx + w / 2 - S * .16, sy - S * .5, S * .08, S * .5); ctx.fillRect(sx - w / 2, sy - S * .95, w, S * .08); ctx.fillRect(sx - w / 2 + S * .08, sy - S * .95, S * .07, S * .45); ctx.fillRect(sx + w / 2 - S * .15, sy - S * .95, S * .07, S * .45);
    if(!b.used){ const by = sy - S * 1.55 + Math.sin(T * 2.4 + b.x) * S * .06; ctx.font = `800 ${Math.round(S * .5)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8FB0FF'; ctx.globalAlpha = .85; ctx.font = `800 ${Math.round(S * .34)}px Pretendard, sans-serif`; ctx.fillText('Zz', sx, by); ctx.globalAlpha = 1;
      if(b.sit > 0){ ctx.strokeStyle = '#8FB0FF'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.arc(sx, by, S * .38, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, b.sit / BENCH_T)); ctx.stroke(); } }
    else if(b.flash > 0){ ctx.globalAlpha = Math.min(1, b.flash); ctx.font = `800 ${Math.round(S * .36)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#8FB0FF'; ctx.fillText('Zz', sx + S * .3, sy - S * 1.3 - (1.2 - b.flash) * S * .6); ctx.globalAlpha = 1; } }
  ctx.restore();
}
function stepWarps(dt){
  if(!L.warps || P.dead > 0) return;
  for(const w of L.warps){ if(w.cd > 0){ w.cd -= dt; continue; } if(Math.abs(P.x - w.x) > .55 || Math.abs(P.y - w.y) > .6) continue;
    burst(w.x, w.y - .8, ['#B07CFF', '#FFFFFF'], 16, 4); P.x = w.ex; P.y = w.ey; P.vx = 0; P.vy = 0; P.inv = Math.max(P.inv || 0, .6); w.cd = 1.2; sfx('lamp'); rings.push({x:w.ex, y:w.ey - .8, r:.3, R:1.6, c:'#B07CFF', l:.45, max:.45}); burst(w.ex, w.ey - .8, ['#B07CFF', '#FFFFFF'], 16, 4);
    save.stats.warps = (save.stats.warps || 0) + 1; if(save.stats.warps >= 10) grant('warp10');
    if(!w.used){ w.used = true; st.shards += WARP_B; save.shards += WARP_B; save.stats.shards += WARP_B; texts.push({x:w.ex, y:w.ey - 1.6, s:'조옮김! +' + WARP_B, c:'#9A5CFF', t:1}); updateHud(); save.warpSt = save.warpSt || {}; save.warpSt[st.si] = 1; if(Object.keys(save.warpSt).length >= 3) grant('warpAll'); }
    if(!save.seenTip.wp && !st.weekly) tip('wp'); }
}
function drawWarps(){
  if(!L.warps || !L.warps.length) return; ctx.save();
  for(const w of L.warps){ for(const [x, y, out] of [[w.x, w.y, false], [w.ex, w.ey, true]]){ const [sx, sy] = world2screen(x, y - .9); if(sx < -S * 2 || sx > W + S * 2) continue;
      const pulse = 1 + Math.sin(T * 3 + x) * .06, rw = S * .38 * pulse, rh = S * .8 * pulse;
      const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * 1.1); gl.addColorStop(0, out ? 'rgba(176,124,255,.25)' : 'rgba(176,124,255,.45)'); gl.addColorStop(1, 'rgba(176,124,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * 1.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = out ? 'rgba(154,92,255,.55)' : '#9A5CFF'; ctx.lineWidth = Math.max(2, S * .07); ctx.beginPath(); ctx.ellipse(sx, sy, rw, rh, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = out ? 'rgba(240,232,255,.35)' : 'rgba(240,232,255,.7)'; ctx.beginPath(); ctx.ellipse(sx, sy, rw * .78, rh * .82, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7A3FE0'; ctx.font = `800 ${Math.round(S * .36)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(out ? '♮' : '♯', sx, sy + Math.sin(T * 4 + x) * S * .05);
      if(!out && !w.used){ ctx.fillStyle = '#FFC94D'; ctx.font = `800 ${Math.round(S * .26)}px Pretendard, sans-serif`; ctx.fillText('↗', sx + rw + S * .2, sy - rh * .6); } } }
  ctx.restore();
}
function drawFortes(){
  if(st.forteN > 0 && st.forteT > 0 && P.dead <= 0){ const [px, py] = world2screen(P.x, P.y - 2.1); ctx.save(); ctx.font = `700 ${Math.round(S * .42)}px serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#FF7A45'; ctx.globalAlpha = .7 + .3 * Math.sin(T * 8); ctx.fillText('f'.repeat(st.forteN), px, py); ctx.restore(); }
  if(!L.fortes || !L.fortes.length) return; ctx.save();
  for(const g of L.fortes){ if(g.used) continue; const [sx, sy0] = world2screen(g.x, g.y), sy = sy0 + Math.sin(T * 2.4 + g.x) * S * .12; if(sx < -S * 2 || sx > W + S * 2) continue;
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, S * .9); gl.addColorStop(0, 'rgba(255,122,69,.4)'); gl.addColorStop(1, 'rgba(255,122,69,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, S * .9, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,248,240,.92)'; ctx.strokeStyle = '#FF7A45'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.beginPath(); ctx.arc(sx, sy, S * .38, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E2552A'; ctx.font = `italic 800 ${Math.round(S * .44)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ff', sx, sy + S * .02); }
  ctx.restore();
}
// 토카타 대포: 땅에 놓인 작은 대포가 왼쪽으로 음표 탄을 쏴요. 날아오는 탄을 G현(활)으로 되받아치면 대포가 부서져요
const CAN_CD = 2.6, CAN_V = 4.2, CAN_RANGE = 15;
function placeCannons(si){
  L.cannons = []; if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => (L.bossAt && x > L.bossAt - 16) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => Math.abs(i.x - x) < 2) || (L.ices || []).some(c => x > c.x0 - 3 && x < c.x1 + 3) || (L.glasses || []).some(g => Math.abs(g.x - x) < 6) || (L.bells || []).some(b => Math.abs(b.x - x) < 6) || (L.pads || []).some(q => x > q.x0 - 3 && x < q.x1 + 3) || (L.zips || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.rsp || []).some(q => x > q.x0 - 2 && x < q.x1 + 10) || (L.lifts || []).some(q => x > q.a - 2 && x < q.b + 12) || (L.harps || []).some(q => x > q.x0 - 2 && x < q.x1 + 10) || (L.pends || []).some(q => Math.abs(q.x - x) < 9);
  let last = -99;
  for(let x = 24; x < L.w - 14 && L.cannons.length < 2; x++){
    if(x - last < 36 || busy(x)) continue; const g = groundAt(x); if(g < 4) continue;
    let ok = true; for(let k = 1; k <= 7; k++) if(groundAt(x - k) !== g) ok = false; if(!ok) continue; // 앞(왼쪽) 7칸이 평지여야 탄이 땅을 따라 날아와요
    for(let k = 0; k <= 7 && ok; k++) for(let y = g - 2; y < g; y++) if(tileAt(x - k, y) !== ' ') ok = false; if(!ok) continue;
    L.cannons.push({x:x + .5, y:g, cd:1.2, broken:false, recoil:0}); last = x;
  }
}
function stepCannons(dt){
  if(!L.cannons || !L.cannons.length) return; const k = st.slowT > 0 ? ADAGIO_K : 1;
  for(const c of L.cannons){ if(c.broken) continue; c.recoil = Math.max(0, c.recoil - dt * 3);
    const dx = c.x - P.x; if(P.dead > 0 || dx < 1 || dx > CAN_RANGE) continue;
    if(!save.seenTip.cn && !st.weekly && dx < 11) tip('cn');
    c.cd -= dt * k; if(c.cd > 0) continue; c.cd = CAN_CD; c.recoil = 1; sfx('switch');
    shots.push({x:c.x - .7, y:c.y - .55, vx:-CAN_V, vy:0, life:5, dmg:1, foe:true, note:true, cannon:c}); rings.push({x:c.x - .7, y:c.y - .55, r:.2, R:.7, c:'#B98AFF', l:.25, max:.25});
  }
}
function parryShots(box){ // 활질로 대포 탄을 되받아쳐요
  let n = 0;
  for(const s of shots){ if(s.mine || !s.cannon || s.life <= 0) continue; if(s.x > box.x0 - .35 && s.x < box.x1 + .35 && s.y > box.y0 && s.y < box.y1){
    s.mine = true; s.vx = CAN_V * 2.2 * P.face; s.vy = 0; s.life = 3; s.from = P.x; s.dmg = 3 + save.up.bow; n++; sfx('clang'); burst(s.x, s.y, ['#FFE08A', '#FFFFFF'], 10, 3);
    texts.push({x:s.x, y:s.y - .8, s:'되받아치기!', c:'#FFD27A', t:.7}); save.stats.parries = (save.stats.parries || 0) + 1; if(save.stats.parries >= 10) grant('parry10'); } }
  return n > 0;
}
function cannonShot(s){ // 되받아친 탄이 대포에 맞으면 부서져요
  if(!s.cannon || !L.cannons) return false; const c = s.cannon; if(c.broken || Math.abs(s.x - c.x) > .7 || Math.abs(s.y - (c.y - .5)) > .8) return false;
  c.broken = true; shake = Math.max(shake, .35); sfx('kill'); burst(c.x, c.y - .5, ['#6B5B95', '#FFD27A', '#FFFFFF'], 24, 6); rings.push({x:c.x, y:c.y - .5, r:.3, R:2.2, c:'#FFD27A', l:.45, max:.45});
  texts.push({x:c.x, y:c.y - 1.8, s:'대포 잠잠!', c:'#FFD27A', t:1}); save.stats.cannonBreak = (save.stats.cannonBreak || 0) + 1; if(save.stats.cannonBreak >= 5) grant('cannon5');
  st.shards += 3; save.shards += 3; save.stats.shards += 3; updateHud(); return true;
}
function drawCannons(){
  if(!L.cannons || !L.cannons.length) return; ctx.save();
  for(const c of L.cannons){ const [sx, sy] = world2screen(c.x, c.y); if(sx < -S * 2 || sx > W + S * 2) continue;
    if(c.broken){ ctx.fillStyle = 'rgba(80,70,110,.55)'; ctx.beginPath(); ctx.ellipse(sx, sy - S * .1, S * .5, S * .14, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6B5B95'; ctx.fillRect(sx - S * .4, sy - S * .2, S * .2, S * .12); ctx.fillRect(sx + S * .1, sy - S * .24, S * .26, S * .1); continue; }
    const rc = c.recoil * S * .12, warn = c.cd < .5 && Math.abs(c.x - P.x) <= CAN_RANGE && c.x > P.x + 1;
    ctx.fillStyle = '#4A3F6B'; ctx.beginPath(); ctx.arc(sx + S * .1, sy - S * .22, S * .2, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(sx + rc, sy - S * .55); ctx.fillStyle = warn ? '#8E6BD8' : '#6B5B95'; roundRect(-S * .75, -S * .2, S * 1.05, S * .4, S * .12); ctx.fill();
    ctx.fillStyle = '#FFD27A'; ctx.fillRect(-S * .78, -S * .23, S * .1, S * .46); ctx.fillRect(-S * .2, -S * .2, S * .06, S * .4);
    if(warn){ ctx.fillStyle = `rgba(255,210,122,${.5 + .5 * Math.sin(T * 30)})`; ctx.beginPath(); ctx.arc(-S * .85, 0, S * .1, 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.fillStyle = '#FFE08A'; ctx.font = `900 ${S * .32}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♪', sx + S * .12, sy - S * .92 + Math.sin(T * 3 + c.x) * S * .05); }
  ctx.restore();
}
function onIce(){ if(!L.ices || !P.onG) return null; for(const ic of L.ices) if(P.x > ic.x0 && P.x < ic.x1 && Math.abs(P.y - ic.y) < .2) return ic; return null; }
function stepIces(mv){
  if(!L.ices || !L.ices.length || P.dead > 0) return;
  for(const ic of L.ices){
    const inside = P.x > ic.x0 - .2 && P.x < ic.x1 + .2 && P.y > ic.y - 3 && P.y < ic.y + .3;
    if(inside){ if(!ic.in){ ic.in = true; ic.from = P.x < (ic.x0 + ic.x1) / 2 ? -1 : 1; ic.hp0 = P.hp; ic.noKey = true; } if(mv && onIce() === ic && P.x > ic.x0 + 1 && P.x < ic.x1 - 1) ic.noKey = false; if(!save.seenTip.ic && !st.weekly) tip('ic'); }
    else if(ic.in){ ic.in = false; const out = P.x >= ic.x1 ? 1 : P.x <= ic.x0 ? -1 : 0;
      if(out && out === -ic.from && P.hp >= ic.hp0){ save.stats.iceRuns = (save.stats.iceRuns || 0) + 1; if(save.stats.iceRuns >= 15) grant('ice15'); texts.push({x:P.x, y:P.y - 2, s:ic.noKey ? '손 떼고 주르륵!' : '레가토!', c:'#7FD3FF', t:.8}); if(ic.noKey) grant('iceSlide'); } }
  }
}
function drawIces(){
  if(!L.ices || !L.ices.length) return; ctx.save();
  for(const ic of L.ices){ const [x0, y0] = world2screen(ic.x0, ic.y), w = (ic.x1 - ic.x0) * S; if(x0 > W + S * 2 || x0 + w < -S * 2) continue;
    const gr = ctx.createLinearGradient(0, y0 - S * .08, 0, y0 + S * .22); gr.addColorStop(0, 'rgba(225,246,255,.95)'); gr.addColorStop(1, 'rgba(140,205,245,.75)');
    ctx.fillStyle = gr; roundRect(x0, y0 - S * .08, w, S * .3, S * .08); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, S * .04); ctx.stroke();
    const sh = (T * .6) % 1; ctx.fillStyle = 'rgba(255,255,255,.75)'; for(let k = 0; k < 3; k++){ const sx = x0 + ((sh + k / 3) % 1) * w; ctx.beginPath(); ctx.moveTo(sx, y0 - S * .04); ctx.lineTo(sx + S * .35, y0 - S * .04); ctx.lineTo(sx + S * .2, y0 + S * .12); ctx.lineTo(sx - S * .15, y0 + S * .12); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(80,150,210,.75)'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + S * .3, y0 + S * .55); ctx.quadraticCurveTo(x0 + w / 2, y0 + S * .2, x0 + w - S * .3, y0 + S * .55); ctx.stroke(); }
  ctx.restore();
}
function placeRSpikes(si){
  L.rsp = []; L.rspT = 0; if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => (L.pads || []).some(p => x > p.x0 - 3 && x < p.x1 + 3) || (L.zips || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.bells || []).some(b => Math.abs(b.x - x) < 6) || (L.beats || []).some(b => x > b.x0 - 3 && x < b.x1 + 3) || (L.crumbs || []).some(c => x > c.x0 - 3 && x < c.x1 + 3) || L.gates.some(g => Math.abs(g.x - x) < 5) || L.lamps.some(l => Math.abs(l.x - x) < 4) || (L.bossAt && x > L.bossAt - 14) || items.some(i => Math.abs(i.x - x) < 1.5);
  let last = -99;
  for(let x = 14; x < L.w - 14 && L.rsp.length < 2; x++){
    if(x - last < 30) continue; const g = groundAt(x); if(g < 4) continue; let ok = true;
    for(let k = -1; k <= RSP_W; k++){ const xx = x + k; if(groundAt(xx) !== g || busy(xx)){ ok = false; break; } for(let y = g - 2; y < g; y++) if(solidCh(tileAt(xx, y)) || tileAt(xx, y) === '^'){ ok = false; break; } if(!ok) break; }
    if(!ok) continue; L.rsp.push({x0:x, x1:x + RSP_W, y:g, in:false, hit:false}); last = x;
  }
}
function rspUp(r, tx){ const grp = Math.floor((tx - r.x0) / 2) % 2, half = Math.floor(L.rspT / RSP_T) % 2; return grp === half; }
function rspWarn(r, tx){ const left = RSP_T - (L.rspT % RSP_T); return !rspUp(r, tx) && left < .3; }
function stepRSpikes(dt){
  if(!L.rsp || !L.rsp.length) return; L.rspT += dt; if(P.dead > 0) return;
  for(const r of L.rsp){
    const inside = P.x > r.x0 && P.x < r.x1;
    if(inside){ if(!r.in){ r.in = true; r.hit = false; } if(!save.seenTip.rs && !st.weekly) tip('rs');
      const tx = Math.floor(P.x); if(P.onG && Math.abs(P.y - r.y) < .25 && rspUp(r, tx)){ r.hit = true; hurtP(1, tx + .5); } }
    else if(r.in){ r.in = false; if(P.x >= r.x1 && !r.hit){ save.stats.rspRuns = (save.stats.rspRuns || 0) + 1; if(save.stats.rspRuns >= 15) grant('rsp15'); texts.push({x:P.x, y:P.y - 2, s:'박자 맞춰 통과!', c:'#9FB4FF', t:.8}); } }
  }
}
function drawRSpikes(){
  if(!L.rsp || !L.rsp.length) return; ctx.save();
  for(const r of L.rsp){ const [x0, y0] = world2screen(r.x0, r.y); if(x0 > W + S * 2 || x0 + RSP_W * S < -S * 2) continue;
    ctx.fillStyle = '#3A3F5A'; roundRect(x0 - S * .05, y0 - S * .14, RSP_W * S + S * .1, S * .16, S * .05); ctx.fill();
    for(let k = 0; k < RSP_W; k++){ const tx = r.x0 + k, up = rspUp(r, tx), wn = rspWarn(r, tx), h = up ? .62 : wn ? .2 : .08, sx = x0 + k * S;
      ctx.fillStyle = up ? '#DDE3F2' : wn ? '#FF8A80' : '#8A90A8';
      for(let j = 0; j < 3; j++){ const cx = sx + S * (.18 + j * .32); ctx.beginPath(); ctx.moveTo(cx - S * .13, y0 - S * .12); ctx.lineTo(cx, y0 - S * (.12 + h)); ctx.lineTo(cx + S * .13, y0 - S * .12); ctx.closePath(); ctx.fill(); }
      if(up){ ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(sx + S * .17, y0 - S * (.12 + h * .8), S * .025, S * h * .5); } }
    ctx.fillStyle = 'rgba(159,180,255,.85)'; ctx.font = `800 ${S * .32}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♩ ♩', x0 + RSP_W * S / 2, y0 + S * .5); }
  ctx.restore();
}
function ringBell(b){
  if(b.cd > 0) return false; b.cd = BELL_CD; b.ring = 1; let n = 0;
  for(const f of foes){ if(f.dead || Math.hypot(f.x - b.x, (f.y - f.h / 2) - (b.y - 1.6)) > BELL_R) continue; f.bellT = BELL_T; n++; }
  rings.push({x:b.x, y:b.y - 1.6, r:.3, R:BELL_R, c:'#FFD27A', l:.6, max:.6, big:true}); rings.push({x:b.x, y:b.y - 1.6, r:.2, R:BELL_R * .6, c:'#FFFFFF', l:.4, max:.4});
  if(actx && save.set.sfx){ tone(1046, 1.2, 'sine', .06); tone(1568, 1, 'sine', .03, actx.currentTime + .02); tone(523, 1.4, 'triangle', .03); }
  shake = Math.max(shake, .1); burst(b.x, b.y - 1.6, ['#FFE3A0', '#FFFFFF', '#FFB020'], 16, 4);
  save.stats.bellRings = (save.stats.bellRings || 0) + 1; if(n){ save.stats.bellStuns = (save.stats.bellStuns || 0) + n; if(save.stats.bellStuns >= 25) grant('bell25'); texts.push({x:b.x, y:b.y - 3, s:n >= 3 ? `딩—! ${n}마리 얼음` : '딩—!', c:'#E0A020', t:1}); }
  if(!save.seenTip.bl && !st.weekly) tip('bl'); return true;
}
function stepBells(dt){ if(!L.bells) return; for(const b of L.bells){ if(b.cd > 0) b.cd -= dt; if(b.ring > 0) b.ring = Math.max(0, b.ring - dt * .6); } }
function drawBells(){
  if(!L.bells || !L.bells.length) return; ctx.save();
  for(const b of L.bells){ const [x, y] = world2screen(b.x, b.y); if(x < -S * 2 || x > W + S * 2) continue; const ready = !(b.cd > 0);
    ctx.fillStyle = '#5A3A1E'; roundRect(x - S * .06, y - S * 2.1, S * .12, S * 2.1, S * .04); ctx.fill(); roundRect(x - S * .45, y - S * 2.15, S * .9, S * .12, S * .05); ctx.fill();
    if(ready) glow(x, y - S * 1.6, S * 1.1, 'rgba(255,210,122,' + (.25 + Math.sin(T * 3) * .08) + ')');
    ctx.save(); ctx.translate(x, y - S * 2.05); ctx.rotate(Math.sin(T * 18) * .5 * b.ring); ctx.globalAlpha = ready ? 1 : .55;
    const g = ctx.createLinearGradient(-S * .35, 0, S * .35, 0); g.addColorStop(0, '#C98A1E'); g.addColorStop(.45, '#FFE08A'); g.addColorStop(1, '#B07418'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-S * .12, S * .08); ctx.quadraticCurveTo(-S * .3, S * .2, -S * .34, S * .62); ctx.lineTo(S * .34, S * .62); ctx.quadraticCurveTo(S * .3, S * .2, S * .12, S * .08); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8A5A12'; ctx.beginPath(); ctx.arc(0, S * .66, S * .07, 0, TAU); ctx.fill(); ctx.restore();
    if(!ready){ ctx.globalAlpha = .7; ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - S * 1.7, S * .5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - b.cd / BELL_CD)); ctx.stroke(); ctx.globalAlpha = 1; } }
  for(const f of foes){ if(f.dead || !(f.bellT > 0)) continue; const [fx2, fy2] = world2screen(f.x, f.y - f.h / 2); ctx.globalAlpha = Math.min(1, f.bellT) * .8; ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(fx2, fy2, S * (f.w * .6 + .3), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#E0A020'; ctx.font = `800 ${S * .4}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♪', fx2, fy2 - S * (f.h * .5 + .5) + Math.sin(T * 4) * S * .08); }
  ctx.globalAlpha = 1; ctx.restore();
}
// 현 줄타기: 넓은 구덩이 위에 비스듬히 매인 현. 공중에서 손이 닿으면 매달려 주르륵 미끄러져 건너요. 뛰면 언제든 놓아요
const ZIP_V = 9.5;
function placeZips(si){
  L.zips = []; if(si < 2 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 1 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  const used = x => (L.beatZ || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.harps || []).some(h => x > h.x0 - 3 && x < h.x1 + 3) || (L.pads || []).some(p => x > p.x0 - 2 && x < p.x1 + 2) || (L.crumbs || []).some(c => x > c.x0 - 3 && x < c.x1 + 3) || L.gates.some(g => Math.abs(g.x - x) < 6) || (L.bubs || []).some(b => Math.abs(b.x - x) < 3);
  let last = -99;
  for(let x = 8; x < L.w - 10 && L.zips.length < 2; x++){
    if(x - last < 26 || (L.bossAt && x > L.bossAt - 10) || used(x)) continue; const g = groundAt(x - 1); if(g < 6 || !pit(x, g)) continue;
    let w = 0; while(w < 15 && pit(x + w, g)) w++; if(w < 4) continue;
    if(w >= 15){ w = 10; const gd = groundAt(x + w); if(gd <= g || gd - g > 6 || tileAt(x + w, gd - 1) === '^') continue; } // 낮은 땅으로 내려가는 긴 비탈: 10칸 내리막 줄
    const g2 = groundAt(x + w); if(g2 < g - 1 || g2 > g + 6 || used(x + w)) continue;
    const x0 = x - .6, y0 = g - 3.3, x1 = x + w + .6, y1 = g2 - 1.7; let clear = true;
    for(let k = 0; k <= 20 && clear; k++){ const xx = x0 + (x1 - x0) * k / 20, yy = y0 + (y1 - y0) * k / 20; for(let y = Math.floor(yy - 1); y <= Math.floor(yy + 1.4); y++) if(tileAt(Math.floor(xx), y) !== ' ' && !(k === 0 || k === 20)){ clear = false; break; } }
    if(!clear) continue;
    L.zips.push({x0, y0, x1, y1, g, g2, t:0, n:L.zips.length}); last = x + w; x += w;
  }
}
const zipY = (z, x) => { const k = clamp((x - z.x0) / (z.x1 - z.x0), 0, 1); return z.y0 + (z.y1 - z.y0) * k + Math.sin(k * Math.PI) * .35; };
function stepZips(dt){
  if(P.zipCd > 0) P.zipCd -= dt; if(!L.zips || !L.zips.length) return;
  for(const z of L.zips) z.t = Math.max(0, z.t - dt);
  if(P.zip){ const z = P.zip;
    if(P.vy < -3 || Math.abs(P.y - 1.35 - zipY(z, P.x)) > 1.2){ P.zip = null; P.zipCd = .35; if(P.vy < -3){ save.stats.zipHops = (save.stats.zipHops || 0) + 1; } return; } // 뛰어서 놓기
    P.x = Math.min(z.x1 - .3, P.x + ZIP_V * dt); P.vx = ZIP_V * .8; P.vy = 0; P.y = zipY(z, P.x) + 1.35; P.onG = false; P.coyote = 0; P.jumps = 1; P.face = 1; z.t = .3;
    if(Math.random() < dt * 30) burst(P.x, P.y - 1.4, ['#FFE3A0', '#FFFFFF'], 1, 1.5);
    if(P.x >= z.x1 - .35){ P.zip = null; P.zipCd = .5; P.vy = -8; P.vx = 7; P.jumps = 1; save.stats.zips = (save.stats.zips || 0) + 1; if(save.stats.zips >= 15) grant('zip15');
      if(actx && save.set.sfx) tone(784, .14, 'triangle', .05); burst(P.x, P.y - 1.4, ['#FFE3A0', '#FFFFFF', '#FFB020'], 12, 4); }
    return; }
  if(P.onG || P.zipCd > 0 || P.dead > 0) return;
  for(const z of L.zips){ if(P.x < z.x0 + .2 || P.x > z.x1 - 1.2) continue;
    if(Math.abs(P.y - 1.3 - zipY(z, P.x)) < .55){ P.zip = z; z.t = .5; P.vy = 0; sfx('land'); vib(12);
      if(actx && save.set.sfx){ tone(392, .5, 'sine', .04); tone(523, .5, 'sine', .03, actx.currentTime + .08); }
      if(!save.seenTip.Z && !st.weekly) tip('Z'); break; } }
}
function drawZips(){
  if(!L.zips || !L.zips.length) return; ctx.save(); ctx.lineCap = 'round';
  for(const z of L.zips){ const [ax, ay] = world2screen(z.x0, z.y0), [bx, by] = world2screen(z.x1, z.y1); if(bx < -S * 2 || ax > W + S * 2) continue;
    const [, gy1] = world2screen(z.x0, z.g), [, gy2] = world2screen(z.x1, z.g2);
    for(const [px, top, bot] of [[ax, ay, gy1], [bx, by, gy2]]){ ctx.fillStyle = '#8A5A30'; roundRect(px - S * .09, top - S * .15, S * .18, bot - top + S * .15, S * .06); ctx.fill(); ctx.fillStyle = '#FFE3A0'; ctx.beginPath(); ctx.arc(px, top - S * .12, S * .13, 0, TAU); ctx.fill(); ctx.fillStyle = '#B07A3E'; ctx.beginPath(); ctx.arc(px, top - S * .12, S * .05, 0, TAU); ctx.fill(); }
    const pts = []; for(let k = 0; k <= 16; k++){ const xx = z.x0 + (z.x1 - z.x0) * k / 16; pts.push(world2screen(xx, zipY(z, xx))); }
    const vib2 = z.t > 0 ? Math.sin(T * 60) * S * .05 * z.t : 0;
    for(const [w, c] of [[S * .18, 'rgba(255,214,140,' + (.18 + z.t * .6) + ')'], [S * .06, '#FFD27A'], [S * .02, '#FFFFFF']]){ ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => { const o = i && i < 16 ? vib2 * Math.sin(i * 1.3) : 0; i ? ctx.lineTo(x, y + o) : ctx.moveTo(x, y); }); ctx.stroke(); }
    // 손잡이 표시: 아래쪽을 향한 작은 화살표 셋이 흘러가요
    if(!P.zip) for(let i = 0; i < 3; i++){ const k = (T * .5 + i / 3) % 1, xx = z.x0 + (z.x1 - z.x0) * (.1 + k * .8), [sx, sy] = world2screen(xx, zipY(z, xx)); ctx.globalAlpha = Math.sin(k * Math.PI) * .8; ctx.fillStyle = '#FFE3A0'; ctx.beginPath(); ctx.moveTo(sx + S * .12, sy); ctx.lineTo(sx - S * .06, sy - S * .1); ctx.lineTo(sx - S * .06, sy + S * .1); ctx.fill(); }
    ctx.globalAlpha = 1; }
  if(P.zip){ const [hx, hy] = world2screen(P.x, P.y - 1.35); ctx.fillStyle = '#FFE3A0'; ctx.beginPath(); ctx.arc(hx, hy, S * .1, 0, TAU); ctx.fill(); }
  ctx.restore();
}
// 부서지는 건반 다리: 구덩이 위 건반은 밟고 0.5초 뒤 무너져요(3초 뒤 다시 생김). 멈추지 말고 건너요
const CRUMB_T = .5, CRUMB_BACK = 3;
function placeCrumbs(si){
  L.crumbs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 1 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  const used = x => (L.beatZ || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.harps || []).some(h => x > h.x0 - 3 && x < h.x1 + 3) || (L.pads || []).some(p => x > p.x0 - 2 && x < p.x1 + 2) || L.gates.some(g => Math.abs(g.x - x) < 6);
  let last = -99;
  for(let x = 8; x < L.w - 8 && L.crumbs.length < 2; x++){
    if(x - last < 20 || (L.bossAt && x > L.bossAt - 8) || used(x)) continue; const g = groundAt(x - 1); if(g < 6 || !pit(x, g)) continue;
    let w = 0; while(w < 11 && pit(x + w, g)) w++; const g2 = groundAt(x + w); if(w < 3 || w > 9 || g2 < g - 3 || g2 > g + 1 || used(x + w)) continue;
    let clear = true; for(let dx = 0; dx < w && clear; dx++) for(let y = g - 3; y <= g; y++){ const c = tileAt(x + dx, y); if(c !== ' '){ clear = false; break; } } if(!clear) continue;
    L.crumbs.push({x0:x, x1:x + w, y:g, on:false, done:false, tiles:Array.from({length:w}, (_, i) => ({x:x + i, s:-1, down:0}))}); last = x + w; x += w;
  }
  // 2스테이지부터: 공중 발판(=) 줄 몇 개도 건반 다리로 바뀌어요. 다시 생기니 길이 막히진 않아요
  if(si < 2) return;
  const busy = x => used(x) || (L.bossAt && x > L.bossAt - 10) || L.lamps.some(l => Math.abs(l.x - x) < 3);
  for(let y = 3; y < ROWS - 1 && L.crumbs.length < 3; y++) for(let x = 6; x < L.w - 6 && L.crumbs.length < 3; x++){
    if(tileAt(x, y) !== '=' || tileAt(x - 1, y) === '=') continue; let w = 0; while(tileAt(x + w, y) === '=') w++;
    if(w < 3 || w > 8 || busy(x) || busy(x + w) || L.crumbs.some(b => Math.abs(b.x0 - x) < 16)){ x += w; continue; }
    if(hash(x * 3 + si, y) > .7){ x += w; continue; }
    for(let i = 0; i < w; i++) L.g[y][x + i] = ' ';
    L.crumbs.push({x0:x, x1:x + w, y, on:false, done:false, tiles:Array.from({length:w}, (_, i) => ({x:x + i, s:-1, down:0}))}); x += w;
  }
}
function crumbSolid(x, y){ if(!L.crumbs) return false; for(const b of L.crumbs){ if(b.y !== y || x < b.x0 || x >= b.x1) continue; const t = b.tiles[x - b.x0]; return t.down <= 0; } return false; }
function stepCrumbs(dt){
  if(!L.crumbs || !L.crumbs.length) return;
  for(const b of L.crumbs){
    const onB = P.dead <= 0 && P.onG && Math.abs(P.y - b.y) < .05 && P.x > b.x0 - .3 && P.x < b.x1 + .3;
    for(const t of b.tiles){
      if(t.down > 0){ t.down -= dt; if(t.down <= 0){ t.down = 0; t.s = -1; burst(t.x + .5, b.y, ['#FFFFFF', '#CFD6E6'], 4, 2); } continue; }
      if(t.s >= 0){ t.s += dt; if(t.s >= CRUMB_T){ t.down = CRUMB_BACK; t.s = -1; burst(t.x + .5, b.y + .2, ['#FFFFFF', '#2B2F3A', '#CFD6E6'], 8, 4); if(actx && save.set.sfx) tone(330 - (t.x - b.x0) * 20, .12, 'square', .025); } continue; }
      if(onB && P.x > t.x - .3 && P.x < t.x + 1.3){ t.s = 0; if(actx && save.set.sfx) tone(523 + (t.x - b.x0) * 60, .09, 'triangle', .04); if(!save.seenTip.cb && !st.weekly) tip('cb'); }
    }
    if(onB && P.x > b.x0 && P.x < b.x1) b.on = true;
    if(b.on && P.dead > 0) b.on = false;
    if(b.on && P.onG && !onB){ b.on = false; if(!b.done && b.tiles.every(t => t.s >= 0 || t.down > 0)){ b.done = true; save.stats.crumbCross = (save.stats.crumbCross || 0) + 1; if(save.stats.crumbCross >= 15) grant('crumb15'); burst(P.x, P.y - .3, ['#FFFFFF', '#9DB0FF', '#FFD27A'], 12, 4); texts.push({x:P.x, y:P.y - 1.6, s:'건반 다리 건넜어요!', c:'#FFFFFF', t:1}); } }
  }
}
function drawCrumbs(){
  if(!L.crumbs || !L.crumbs.length) return; ctx.save();
  for(const b of L.crumbs){ const [ax] = world2screen(b.x0, b.y), [bx] = world2screen(b.x1, b.y); if(bx < -S || ax > W + S) continue;
    for(const t of b.tiles){ const [sx, sy] = world2screen(t.x, b.y);
      if(t.down > 0){ if(t.down < .6){ ctx.globalAlpha = (.6 - t.down) / .6 * .5; ctx.strokeStyle = '#FFFFFF'; ctx.setLineDash([4, 3]); ctx.strokeRect(sx + 2, sy, S - 4, S * .32); ctx.setLineDash([]); ctx.globalAlpha = 1; } continue; }
      const sh = t.s >= 0 ? Math.sin(T * 60 + t.x) * S * .04 * (1 + t.s * 3) : 0, dy = t.s >= 0 ? t.s * S * .12 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(sx + 2 + sh, sy + S * .3 + dy, S - 4, S * .06);
      ctx.fillStyle = t.s >= 0 ? '#FFF1F0' : '#FAFBFF'; roundRect(sx + 1.5 + sh, sy + dy, S - 3, S * .32, S * .05); ctx.fill(); ctx.strokeStyle = '#B9C0D0'; ctx.lineWidth = 1; ctx.stroke();
      if((t.x - b.x0) % 3 !== 2){ ctx.fillStyle = '#2B2F3A'; roundRect(sx + S * .62 + sh, sy + dy - 1, S * .32, S * .18, S * .03); ctx.fill(); }
      if(t.s >= 0){ ctx.strokeStyle = 'rgba(224,53,43,' + Math.min(1, t.s * 2.4) + ')'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx + S * .3 + sh, sy + dy); ctx.lineTo(sx + S * .42 + sh, sy + S * .16 + dy); ctx.lineTo(sx + S * .34 + sh, sy + S * .3 + dy); ctx.stroke(); } }
    if(!b.done){ const [mx, my] = world2screen((b.x0 + b.x1) / 2, b.y - .6); ctx.globalAlpha = .55 + Math.sin(T * 3) * .2; ctx.fillStyle = '#FFFFFF'; ctx.font = `800 ${Math.round(S * .42)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('♪', mx, my); ctx.globalAlpha = 1; } }
  ctx.restore();
}
function drawPads(){
  if(!L.pads || !L.pads.length) return; ctx.save();
  for(const p of L.pads){ const [ax, ay] = world2screen(p.x0, p.y), [bx] = world2screen(p.x1, p.y); if(bx < -S || ax > W + S) continue; const w = bx - ax;
    glow(ax + w / 2, ay, S * 1.3, `rgba(255,190,80,${.22 + p.t})`); ctx.fillStyle = '#3A2A10'; roundRect(ax + 2, ay - S * .12, w - 4, S * .18, S * .08); ctx.fill();
    for(let i = 0; i < 4; i++){ const k = ((T * 2.2 + i / 4) % 1), cx = ax + S * .3 + k * (w - S * .6); ctx.globalAlpha = Math.sin(k * Math.PI); ctx.strokeStyle = '#FFC24A'; ctx.lineWidth = S * .07; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - S * .1, ay - S * .1); ctx.lineTo(cx + S * .02, ay - S * .03); ctx.lineTo(cx - S * .1, ay + S * .04); ctx.stroke(); }
    ctx.globalAlpha = 1; }
  if(P.padT > 0){ const [px, py] = world2screen(P.x, P.y - .7); ctx.globalAlpha = Math.min(1, P.padT) * .7; ctx.strokeStyle = '#FFC24A'; ctx.lineWidth = 2; for(let i = 0; i < 3; i++){ const yy = py - S * .3 + i * S * .3; ctx.beginPath(); ctx.moveTo(px - P.face * S * (.5 + i * .1), yy); ctx.lineTo(px - P.face * S * (1.1 + i * .2), yy); ctx.stroke(); } ctx.globalAlpha = 1; }
  ctx.restore();
}
function echoAt(t){ const H = L.echoH; if(!H.length) return null; if(t <= H[0][0]) return H[0]; let lo = 0, hi = H.length - 1; while(hi - lo > 1){ const m = (lo + hi) >> 1; if(H[m][0] <= t) lo = m; else hi = m; } const a = H[lo], b = H[hi], k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0; return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
function echoGone(e, how){
  e.st = 'fade'; e.t = .6; burst(e.x, e.y, ['#B9A6FF', '#6A4FD8', '#FFFFFF'], 16, 4); rings.push({x:e.x, y:e.y, r:.3, R:1.4, c:'#8A6BFF', l:.4, max:.4});
  if(how === 'hit') return;
  save.stats.echoBeat = (save.stats.echoBeat || 0) + 1; if(save.stats.echoBeat >= 10) grant('echo10');
  if(how === 'pop'){ save.stats.echoPop = (save.stats.echoPop || 0) + 1; texts.push({x:e.x, y:e.y - 1.2, s:'메아리를 흩었어요!', c:COL.A, t:.9}); }
  else texts.push({x:P.x, y:P.y - 2, s:'메아리를 떨쳤어요!', c:'#B9A6FF', t:.9});
}
function stepEchoes(dt){
  if(!L.echoes || !L.echoes.length) return; L.echoClock += dt; const H = L.echoH, c = L.echoClock;
  if(L.echoes.some(e => e.st === 'chase') && P.dead <= 0){ H.push([c, P.x, P.y - .65]); while(H.length > 2 && H[1][0] < c - ECHO_LAG - .5) H.shift(); } else H.length = 0;
  for(const e of L.echoes){
    if(e.st === 'wait'){ if(P.dead <= 0 && P.x > e.x + 2 && P.x < e.x + 12){ e.st = 'chase'; e.t = ECHO_LIFE; e.t0 = c; H.length = 0; H.push([c, P.x, P.y - .65]); const g = echoAt(c); e.x = g[1]; e.y = g[2]; e.sx = e.x; e.sy = e.y;
        save.stats.echoes = (save.stats.echoes || 0) + 1; burst(e.x, e.y, ['#B9A6FF', '#6A4FD8'], 12, 3); sfx('wave'); if(!save.seenTip.sh && !st.weekly) tip('sh'); } continue; }
    if(e.st === 'fade'){ e.t -= dt; if(e.t <= 0) e.st = 'done'; continue; }
    if(e.st !== 'chase') continue;
    e.t -= dt; const lagT = c - ECHO_LAG; if(lagT >= e.t0){ const g = echoAt(lagT); if(g){ e.x = g[1]; e.y = g[2]; } }
    else { const k = (c - e.t0) / ECHO_LAG; e.y = e.sy - Math.sin(k * Math.PI) * .25; }
    if(P.dead <= 0 && !(P.inv > 0) && lagT > e.t0 + .2 && Math.hypot(P.x - e.x, (P.y - .65) - e.y) < .8){ hurtP(1, e.x); echoGone(e, 'hit'); continue; }
    if(e.t <= 0) echoGone(e, 'survive');
  }
}
function drawEchoes(){
  if(!L.echoes || !L.echoes.length) return; ctx.save();
  for(const e of L.echoes){ if(e.st === 'done') continue;
    if(e.st === 'wait'){ const [sx, sy] = world2screen(e.x + .5, e.gy); if(sx < -S * 2 || sx > W + S * 2) continue; ctx.globalAlpha = .35 + Math.sin(T * 3 + e.n) * .15; ctx.fillStyle = '#6A4FD8'; ctx.beginPath(); ctx.ellipse(sx, sy, S * .55, S * .14, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; continue; }
    const [sx, sy] = world2screen(e.x, e.y); if(sx < -S * 3 || sx > W + S * 3) continue; const a = e.st === 'fade' ? Math.max(0, e.t / .6) : Math.min(1, (ECHO_LIFE - e.t) * 2) * (e.t < 2 && Math.sin(T * 20) > 0 ? .5 : 1);
    if(e.st === 'chase'){ for(let i = 3; i >= 1; i--){ const g = echoAt(L.echoClock - ECHO_LAG - i * .08); if(!g) continue; const [gx, gy] = world2screen(g[1], g[2]); ctx.globalAlpha = a * .12 * (4 - i); ctx.fillStyle = '#6A4FD8'; ctx.beginPath(); ctx.arc(gx, gy, S * .42, 0, Math.PI * 2); ctx.fill(); } }
    ctx.globalAlpha = a * .5; glow(sx, sy, S * 1.1, 'rgba(138,107,255,.45)'); ctx.globalAlpha = a * .85; ctx.fillStyle = '#4A36A8';
    ctx.beginPath(); ctx.ellipse(sx, sy - S * .05, S * .4, S * .5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx - S * .4, sy); for(let i = 0; i <= 4; i++) ctx.lineTo(sx - S * .4 + i * S * .2, sy + S * .55 + (i % 2 ? -S * .12 : 0) + Math.sin(T * 8 + i) * S * .04); ctx.lineTo(sx + S * .4, sy); ctx.fill();
    ctx.globalAlpha = a; ctx.fillStyle = '#E6DEFF'; ctx.beginPath(); ctx.arc(sx - S * .14, sy - S * .1, S * .07, 0, Math.PI * 2); ctx.arc(sx + S * .14, sy - S * .1, S * .07, 0, Math.PI * 2); ctx.fill();
    if(e.st === 'chase'){ const k = e.t / ECHO_LIFE; ctx.strokeStyle = 'rgba(185,166,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sy - S * .05, S * .62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); } }
  ctx.globalAlpha = 1; ctx.restore();
}
function placeBubbles(si){
  L.bubs = []; if(si < 1 || STAGES[si].bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const pit = (x, g) => { const gg = groundAt(x); return gg === -1 || gg > g + 1 || (gg >= g && tileAt(x, gg - 1) === '^'); };
  const used = x => (L.beatZ || []).some(z => x > z.x0 - 3 && x < z.x1 + 3) || (L.harps || []).some(h => x > h.x0 - 3 && x < h.x1 + 3);
  let last = -99, n = 0;
  for(let x = 8; x < L.w - 8 && n < 3; x++){
    if(x - last < 18 || (L.bossAt && x > L.bossAt - 6) || used(x)) continue; const g = groundAt(x - 1); if(g < 6 || !pit(x, g)) continue;
    let w = 0; while(w < 13 && pit(x + w, g)) w++; const g2 = groundAt(x + w); if(w < 3 || w > 12 || g2 < 0 || used(x + w)) continue;
    let clear = true; for(let dx = 0; dx < w && clear; dx++) for(let y = g - 5; y < g; y++){ const c = tileAt(x + dx, y); if(solidCh(c) || (c && 'gdae='.includes(c) && c !== ' ')){ clear = false; break; } } if(!clear) continue;
    const pts = w >= 7 ? [[x + w * .33, g - 2.6], [x + w * .7, g - 3.6]] : [[x + w / 2, g - 2.8]];
    for(const [bx, by] of pts) L.bubs.push({x:bx, y:by, t:0, ph:bx * .7, n:L.bubs.length});
    n++; last = x + w; x += w;
  }
  // 높은 턱 앞: 땅이 한 번에 3칸 넘게 솟는 곳 앞에도 하나
  for(let x = 8; x < L.w - 8 && n < 3; x++){
    if(L.bubs.some(b => Math.abs(b.x - x) < 18) || (L.bossAt && x > L.bossAt - 6) || used(x)) continue; const g = groundAt(x), g2 = groundAt(x + 1); if(g < 6 || g2 < 0 || g - g2 < 3 || g - g2 > 6) continue;
    let clear = true; for(let dx = -2; dx <= 0 && clear; dx++) for(let y = g - 5; y < g; y++){ const c = tileAt(x + dx, y); if(solidCh(c) || (c && 'gdae='.includes(c) && c !== ' ')){ clear = false; break; } } if(!clear) continue;
    L.bubs.push({x:x - .3, y:g - 2.7, t:0, ph:x * .7, n:L.bubs.length}); n++;
  }
}
function stepBubbles(dt){
  if(!L.bubs || !L.bubs.length) return;
  if(P.onG) P.bubChain = 0;
  for(const b of L.bubs){ if(b.t > 0){ b.t -= dt; continue; } b.ph += dt;
    const by = b.y + Math.sin(b.ph * 2.2) * .18;
    if(P.dead <= 0 && !P.onG && Math.abs(P.x - b.x) < .85 && Math.abs((P.y - .65) - by) < 1.05){
      b.t = BUB_BACK; P.vy = -15.5; P.jumps = 1; P.coyote = 0; P.squash = .18; P.bubChain = (P.bubChain || 0) + 1;
      if(actx && save.set.sfx){ const f = HARP_NOTES[(b.n + P.bubChain) % HARP_NOTES.length] * 2; tone(f, .18, 'sine', .06); tone(f * 1.5, .12, 'triangle', .025); }
      rings.push({x:b.x, y:by, r:.3, R:1.6, c:'#9FE7FF', l:.35, max:.35}); burst(b.x, by, ['#BFF1FF', '#FFFFFF', '#FFC3E8'], 12, 4); vib(12);
      save.stats.bubbles = (save.stats.bubbles || 0) + 1; if(save.stats.bubbles >= 25) grant('bubble25');
      if(P.bubChain === 2){ save.stats.bubChain = (save.stats.bubChain || 0) + 1; texts.push({x:b.x, y:by - 1, s:'방울 두 번 연속!', c:'#9FE7FF', t:.9}); if(save.stats.bubChain >= 5) grant('bubChain5'); }
      if(!save.seenTip.U && !st.weekly) tip('U'); }
  }
}
function drawBubbles(){
  if(!L.bubs || !L.bubs.length) return; ctx.save();
  for(const b of L.bubs){ const by = b.y + Math.sin(b.ph * 2.2) * .18, [sx, sy] = world2screen(b.x, by); if(sx < -S * 2 || sx > W + S * 2) continue; const R = S * .5;
    if(b.t > 0){ const k = 1 - b.t / BUB_BACK; ctx.strokeStyle = 'rgba(120,210,255,.45)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(sx, sy, R * (.3 + .7 * k), 0, TAU); ctx.stroke(); ctx.setLineDash([]); continue; }
    const wob = 1 + Math.sin(b.ph * 5) * .04;
    glow(sx, sy, R * 2.2, 'rgba(140,220,255,.25)');
    const gr = ctx.createRadialGradient(sx - R * .3, sy - R * .35, R * .1, sx, sy, R); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.55, 'rgba(180,235,255,.35)'); gr.addColorStop(1, 'rgba(255,170,230,.55)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, R * wob, R / wob, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(sx, sy, R * .7, -2.5, -1.7); ctx.stroke();
    ctx.fillStyle = 'rgba(40,120,170,.75)'; ctx.font = `800 ${Math.round(S * .42)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', sx + S * .02, sy + S * .03); }
  ctx.restore();
}
function stepHarps(dt, py0){
  if(!L.harps) return;
  for(const h of L.harps){ h.sag *= Math.pow(.02, dt); h.ph += dt * 40;
    if(P.dead <= 0 && P.vy > 0 && P.x > h.x0 && P.x < h.x1 && py0 <= h.y + .05 && P.y >= h.y - .05){
      P.y = h.y; P.vy = -21; P.onG = false; P.coyote = 0; P.jumps = 1; P.squash = .2; h.sag = .55; h.hx = P.x;
      if(actx && save.set.sfx){ const f = HARP_NOTES[(h.n * 2 + Math.floor(P.x)) % HARP_NOTES.length]; violin(f, .6, .07); tone(f * 2, .4, 'sine', .03); }
      rings.push({x:P.x, y:h.y, r:.2, R:1.4, c:'#FFE3A0', l:.35, max:.35}); burst(P.x, h.y, ['#FFE3A0', '#FFFFFF'], 8, 3); vib(14);
      save.stats.twangs = (save.stats.twangs || 0) + 1; if(save.stats.twangs >= 30) grant('twang30'); if(!save.seenTip.H && !st.weekly) tip('H'); }
  }
}
function drawHarps(){
  if(!L.harps) return;
  for(const h of L.harps){ const [ax, ay] = world2screen(h.x0, h.y), [bx] = world2screen(h.x1, h.y); if(bx < -S * 2 || ax > W + S * 2) continue;
    const hx = world2screen(h.hx || (h.x0 + h.x1) / 2, h.y)[0], sag = h.sag * S * Math.sin(h.ph) * .9 + h.sag * S * .6;
    ctx.save(); ctx.lineCap = 'round';
    for(const [px, dir] of [[ax, 1], [bx, -1]]){ ctx.fillStyle = '#8A5A30'; roundRect(px - S * .1, ay - S * .5, S * .2, S * .7, S * .06); ctx.fill(); ctx.fillStyle = '#FFE3A0'; ctx.beginPath(); ctx.arc(px, ay - S * .45, S * .1, 0, TAU); ctx.fill(); }
    glow((ax + bx) / 2, ay, S * 1.2, 'rgba(255,227,160,' + (.15 + h.sag * .5) + ')');
    for(const [w, c] of [[S * .16, 'rgba(255,214,140,.25)'], [S * .06, '#FFE3A0'], [S * .02, '#FFFFFF']]){ ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(hx, ay + sag * 2, bx, ay); ctx.stroke(); }
    ctx.restore(); }
}
// 음표 고리 줄: 2스테이지부터 평평한 땅 위에 고리 5개가 무지개처럼 떠 있어요. 첫 고리를 지나고 3초 안에 다 지나면 보너스
const RING_N = 5, RING_T = 3;
function placeRings(si){
  L.rings = []; if(si < 1) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => L.lamps.some(l => Math.abs(l.x - x) < 4) || items.some(i => i.k !== 'n' && Math.abs(i.x - x) < 7) || (L.bossAt && x > L.bossAt - 14) || L.gates.some(g => Math.abs(g.x - x) < 7) || (L.pends && L.pends.some(p => Math.abs(p.x - x) < 8)) || foes.some(f => Math.abs(f.x - x) < 4);
  let last = -99, k = 0; const off = Math.floor(hash(si * 7 + 3, 11) * 12);
  for(let x = 14 + off; x < L.w - 14 && k < 2; x++){
    if(x - last < 34) continue; const g = groundAt(x); if(g < 7) continue; let ok = true;
    for(let dx = 0; dx <= 6 && ok; dx++){ if(groundAt(x + dx) !== g) ok = false; for(let y = g - 6; y < g && ok; y++) if(tileAt(x + dx, y) !== ' ') ok = false; }
    if(!ok || busy(x + 3)) continue;
    const hs = [1.8, 3.2, 3.7, 3.2, 1.8];
    for(let i = 0; i < RING_N; i++) items.push({k:'O', x:x + 1 + i * 1.2, y:g - hs[i], set:k, idx:i});
    L.rings.push({t:0, n:0, done:false, fail:false, x:x + 3.4, y:g - 4.3}); last = x; k++;
  }
}
function takeRing(it){
  const rs = L.rings[it.set]; it.got = true; if(!rs || rs.fail || rs.done) return;
  if(rs.n === 0) rs.t = RING_T; rs.n++;
  if(actx && save.set.sfx){ const f = [784, 880, 988, 1175, 1319][Math.min(4, rs.n - 1)]; tone(f, .22, 'triangle', .06); tone(f * 2, .14, 'sine', .02, actx.currentTime + .02); }
  burst(it.x, it.y, ['#FFE08A', '#FFFFFF', '#FFC94D'], 8, 2.5);
  if(rs.n >= RING_N){ rs.done = true; const b = 6; st.shards += b; save.shards += b; save.stats.shards += b; st.ringSets = (st.ringSets || 0) + 1;
    save.stats.ringSets = (save.stats.ringSets || 0) + 1; if(save.stats.ringSets >= 10) grant('ring10');
    sfx('sheet'); shake = .15; burst(rs.x, rs.y, ['#FFE08A', '#FF9FB0', '#9FD8FF', '#C9F5D5', '#FFFFFF'], 36, 6); texts.push({x:rs.x, y:rs.y - .6, s:'고리 완주! +' + b, c:'#FFC94D', t:1.3}); updateHud(); }
  else texts.push({x:it.x, y:it.y - .7, s:rs.n + '/' + RING_N, c:'#FFE08A', t:.6});
}
function stepRings(dt){
  if(!L.rings) return;
  for(let k = 0; k < L.rings.length; k++){ const rs = L.rings[k]; if(rs.done || rs.fail || rs.n === 0) continue; rs.t -= dt;
    if(rs.t <= 0){ rs.fail = true; for(const it of items) if(it.k === 'O' && it.set === k && !it.got){ it.got = true; burst(it.x, it.y, ['rgba(255,255,255,.6)'], 5, 1.5); }
      texts.push({x:rs.x, y:rs.y - .6, s:'아깝다!', c:'#C8D0DC', t:.9}); } }
}
function drawRing(it, sx, sy){
  const rs = L.rings[it.set], on = rs && rs.n > 0 && !rs.fail, nextI = rs ? rs.n : 0, p = T * 4 + it.idx * .6;
  const r = S * (.42 + Math.sin(p) * .03), hue = [48, 350, 200, 140, 280][it.idx];
  glow(sx, sy, S * 1.1, `hsla(${hue},95%,70%,${on ? .55 : .3})`);
  ctx.save(); ctx.translate(sx, sy); ctx.scale(.62, 1);
  ctx.strokeStyle = `hsl(${hue},90%,${on ? 72 : 66}%)`; ctx.lineWidth = Math.max(2.5, S * .1); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, S * .03); ctx.beginPath(); ctx.arc(0, 0, r, -2.4, -1.2); ctx.stroke(); ctx.restore();
  if(on && it.idx === nextI){ const f = Math.max(0, rs.t / RING_T); ctx.strokeStyle = f < .35 ? '#FF6B6B' : '#FFFFFF'; ctx.lineWidth = Math.max(2, S * .06); ctx.beginPath(); ctx.arc(sx, sy, S * .62, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); }
}
// 메트로놈 진자: 3스테이지부터 평평한 땅 위 천장 없는 곳에 걸려 박자에 맞춰 흔들려요. A 공명으로 잠깐 멈춰요
function placePendulums(si){
  L.pends = []; const D = STAGES[si]; if(si < 2 || D.bonus) return;
  const groundAt = x => { for(let y = 2; y < ROWS; y++) if(solidCh(tileAt(x, y))) return y; return -1; };
  const busy = x => L.lamps.some(l => Math.abs(l.x - x) < 5) || items.some(i => (i.k === 'X' || i.k === 'R' || i.k === 'S') && Math.abs(i.x - x) < 6) || (L.bossAt && x > L.bossAt - 24) || L.gates.some(g => Math.abs(g.x - x) < 6);
  let last = -99, n = 0;
  for(let x = 24; x < L.w - 20 && n < 3; x++){
    if(x - last < 38) continue; const g = groundAt(x); if(g < 7) continue; let ok = true;
    for(let dx = -3; dx <= 3 && ok; dx++){ if(groundAt(x + dx) !== g) ok = false; for(let y = g - 7; y < g && ok; y++){ const c = tileAt(x + dx, y); if(c !== ' ') ok = false; } }
    if(!ok || busy(x)) continue;
    L.pends.push({x:x + .5, y:g - 5.3, len:3.75, per:2.4, ph:(n * 1.3) % (2 * Math.PI), a:0, stop:0, side:0, hitT:0}); last = x; n++;
  }
}
function pendBob(p){ return [p.x + Math.sin(p.a) * p.len, p.y + Math.cos(p.a) * p.len]; }
function stepPends(dt){
  if(!L.pends) return;
  for(const p of L.pends){
    if(p.stop > 0) p.stop -= dt; else { p.t = (p.t || 0) + dt; const a = 1.05 * Math.sin(p.t * TAU / p.per + p.ph); if(Math.sign(a - p.a) !== Math.sign(p.va || 0) && p.va && Math.abs(p.x - P.x) < 14){ sfx('tick'); } p.va = a - p.a; p.a = a; }
    if(p.hitT > 0) p.hitT -= dt;
    const [bx, by] = pendBob(p);
    if(P.dead <= 0 && Math.hypot(bx - P.x, by - (P.y - .7)) < .95){ if(P.inv <= 0){ p.hitT = 1; hurtP(1, bx); } }
    const sd = Math.sign(P.x - p.x); if(p.side < 0 && sd > 0 && Math.abs(P.y - (p.y + p.len + 1.3)) < 1.6){ if(p.hitT <= 0 && P.dead <= 0){ save.stats.pendPass = (save.stats.pendPass || 0) + 1; if(save.stats.pendPass >= 20) grant('pend20'); } } p.side = sd;
  }
}
function drawPends(){
  if(!L.pends) return;
  for(const p of L.pends){ const [ax, ay] = world2screen(p.x, p.y); if(ax < -S * 6 || ax > W + S * 6) continue; const [bx, by] = world2screen(...pendBob(p));
    ctx.save(); ctx.lineCap = 'round';
    // 흔들린 자취
    if(p.stop <= 0){ ctx.strokeStyle = 'rgba(255,214,140,.22)'; ctx.lineWidth = S * .5; ctx.beginPath(); ctx.arc(ax, ay, p.len * S, Math.PI / 2 - 1.05, Math.PI / 2 + 1.05); ctx.stroke(); }
    ctx.strokeStyle = '#6B4A2A'; ctx.lineWidth = S * .12; ctx.beginPath(); ctx.moveTo(ax - S * .5, ay - S * .25); ctx.lineTo(ax + S * .5, ay - S * .25); ctx.stroke();
    ctx.strokeStyle = p.stop > 0 ? '#8FE3A6' : '#D9B26A'; ctx.lineWidth = S * .09; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#B8863B'; ctx.beginPath(); ctx.arc(ax, ay, S * .16, 0, TAU); ctx.fill();
    ctx.translate(bx, by); ctx.rotate(-p.a); const g = ctx.createLinearGradient(-S * .4, 0, S * .4, 0); g.addColorStop(0, '#C98A2E'); g.addColorStop(.5, '#FFE3A0'); g.addColorStop(1, '#B07320'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-S * .26, -S * .32); ctx.lineTo(S * .26, -S * .32); ctx.lineTo(S * .42, S * .3); ctx.lineTo(-S * .42, S * .3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.stop > 0 ? COL.A : '#FF5A5F'; ctx.beginPath(); ctx.arc(0, 0, S * .08, 0, TAU); ctx.fill();
    ctx.restore(); if(p.stop > 0) glow(bx, by, S * .9, 'rgba(52,199,89,.28)'); }
}
const JELLY_R = 2.3;
const CANON_D = .5, CANON_VY = 12, CANON_VX = 6; // 카논 개구리: 내가 뛰면 0.5초 뒤 똑같이 내 쪽으로 뛰어요(돌림노래)
const HOP_CD = 1.5, HOP_WARN = .45, HOP_VY = 13, HOP_VX = 6.5; // 스타카토 메뚜기
function spawn(k, x, y){
  if(k === 'e'){ const pair = []; for(const o of [-.55, .55]){ const f = {k, x:x + o, y, hx:x + o, hy:y, vx:(o < 0 ? -1 : 1) * .9, vy:0, hp:3, w:.7, h:.6, sp:.9, max:3, flash:0, t:Math.random() * 5, state:'walk', st:0, shell:false, shellT:0, face:-1, dead:false, tieT:0}; foes.push(f); pair.push(f); } pair[0].mate = pair[1]; pair[1].mate = pair[0]; pair[0].lead = true; return; }
  const B = {'%':{hp:3, w:1, h:1, sp:0}, '$':{hp:4, w:1.2, h:.9, sp:0}, '@':{hp:3, w:1.1, h:.8, sp:0}, '0':{hp:3, w:1.1, h:.9, sp:0}, '9':{hp:3, w:1.1, h:.8, sp:0}, '8':{hp:3, w:1, h:.8, sp:0}, '7':{hp:3, w:.9, h:1.3, sp:0}, '6':{hp:3, w:.9, h:1, sp:0}, '5':{hp:3, w:1.1, h:.9, sp:0}, '4':{hp:3, w:.9, h:.8, sp:0}, '3':{hp:3, w:1.1, h:.9, sp:0}, '2':{hp:3, w:.9, h:.8, sp:0}, '1':{hp:3, w:.9, h:1.1, sp:0}, B:{hp:3, w:.8, h:1, sp:0}, C:{hp:3, w:.8, h:1, sp:0}, E:{hp:3, w:1, h:.8, sp:0}, S:{hp:3, w:.9, h:.9, sp:0}, M:{hp:3, w:1, h:.8, sp:0}, G:{hp:3, w:1.1, h:1, sp:0}, J:{hp:3, w:.9, h:.7, sp:0}, V:{hp:3, w:1, h:.7, sp:0}, U:{hp:3, w:.9, h:.7, sp:0}, K:{hp:3, w:.9, h:.8, sp:0}, Z:{hp:3, w:.9, h:.8, sp:0}, O:{hp:3, w:.9, h:.9, sp:0}, H:{hp:3, w:.8, h:.9, sp:0}, X:{hp:3, w:.9, h:1, sp:0}, A:{hp:3, w:1, h:.8, sp:0}, L:{hp:3, w:.9, h:.9, sp:0}, I:{hp:3, w:.9, h:.6, sp:.5}, F:{hp:3, w:.8, h:.8, sp:.5}, T:{hp:3, w:.9, h:.7, sp:.5}, P:{hp:3, w:.9, h:.6, sp:0}, N:{hp:3, w:.8, h:.8, sp:0}, Y:{hp:3, w:.9, h:.7, sp:.5}, W:{hp:3, w:.8, h:.6, sp:0, fly:true}, R:{hp:3, w:.8, h:.7, sp:.6}, Q:{hp:3, w:.9, h:.5, sp:.8}, i:{hp:3, w:.8, h:.6, sp:1.2}, x:{hp:4, w:.9, h:.7, sp:.6}, l:{hp:3, w:.8, h:.7, sp:0, fly:true}, y:{hp:4, w:.8, h:.7, sp:0, fly:true}, c:{hp:3, w:.8, h:.6, sp:1.1}, s:{hp:4, w:.8, h:.6, sp:1.4}, w:{hp:8, w:1.2, h:.9, sp:2}, b:{hp:2, w:.7, h:.5, sp:2.4, fly:true}, o:{hp:6, w:.8, h:.9, sp:.8, fly:true}, t:{hp:6, w:1, h:.8, sp:.9}, k:{hp:7, w:1.1, h:.9, sp:.6}, r:{hp:3, w:.8, h:.6, sp:0, fly:true}, p:{hp:3, w:.8, h:.6, sp:1.6, fly:true}, u:{hp:4, w:.9, h:.9, sp:.5, fly:true}, q:{hp:6, w:1, h:.8, sp:.9}, m:{hp:4, w:.9, h:.8, sp:0}, h:{hp:5, w:.9, h:.9, sp:1.7}, v:{hp:3, w:.8, h:.7, sp:1.6, fly:true}, n:{hp:5, w:.9, h:1.1, sp:0}, g:{hp:4, w:.9, h:1, sp:1.1, fly:true}, j:{hp:4, w:.9, h:.7, sp:.7}, z:{hp:3, w:.8, h:.8, sp:0, fly:true}, a:{hp:3, w:1, h:.7, sp:0, fly:true}, f:{hp:3, w:.8, h:.7, sp:0, fly:true}, d:{hp:3, w:.7, h:.6, sp:0, fly:true}}[k];
  if(k === 'r'){ let top = y - 1, n = 0; while(top > 0 && n < 9 && !solidCh(tileAt(Math.floor(x), top - 1))){ top--; n++; } const hy = Math.max(top + 1.6, y - 3.2); foes.push({k, x, y:hy, hx:x, hy, ay:top, gy:y, vx:0, vy:0, ...B, max:B.hp, flash:0, t:Math.random() * 5, state:'hang', st:0, shell:false, shellT:0, face:-1, dead:false}); return; }
  foes.push({k, x, y: B.fly ? y - 2 : y, hx:x, hy: B.fly ? y - 2 : y, vx:B.sp * (Math.random() < .5 ? -1 : 1), vy:0, ...B, max:B.hp, flash:0, t:Math.random() * 5, state:'walk', st:0, shell:k === 't', shellT:0, face:-1, dead:false});
}

/* ───────── 입력 ───────── */
const STRKEY = {KeyA:'G', KeyS:'D', KeyD:'A', KeyF:'E', KeyJ:'G', KeyK:'D', KeyL:'A', KeyI:'E', Space:'D', ArrowUp:'D', KeyW:'D'};
addEventListener('keydown', e => {
  if(e.repeat) { if(STRKEY[e.code] || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); return; }
  keys[e.code] = true;
  if(e.code === 'Escape' || e.code === 'KeyP'){ if(state === 'play') pause(); else if(state === 'pause') resume(); return; }
  if(state !== 'play') return;
  const s = STRKEY[e.code]; if(s){ e.preventDefault(); press(s); }
  if(e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; const s = STRKEY[e.code]; if(s === 'D') releaseJump(); });
function bindHold(el, on, off){
  const d = e => { e.preventDefault(); audio(); on(); el.classList.add('on'); }, u = e => { e.preventDefault(); off && off(); el.classList.remove('on'); };
  el.addEventListener('pointerdown', d); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
}
bindHold($('padL'), () => btn.L = true, () => btn.L = false);
bindHold($('padR'), () => btn.R = true, () => btn.R = false);
for(const s of 'GDAE') bindHold($('str' + s), () => { if(s === 'D') btn.D = true; if(state === 'play') press(s); }, () => { if(s === 'D'){ btn.D = false; releaseJump(); } });
const has = a => save.abil.includes(a) || (st && st.def.abil.includes(a) && st.def.relic !== a && a !== 'DJ');
function canDJ(){ return save.abil.includes('DJ'); }

function press(s){
  if(P.dead > 0) return;
  if(s !== 'D' && !has(s)){ toast(`${s}현은 아직 잠들어 있어요`); sfx('wrong'); return; }
  if(s !== 'D' && st.muteT > 0){ sfx('wrong'); texts.push({x:P.x, y:P.y - 2, s:'약음기! 현이 막혔어요', c:'#D1D1D6', t:.5}); save.stats.muteBlocked = (save.stats.muteBlocked || 0) + 1; return; }
  sfx('str', s); flashBtn(s);
  rings.push({x:P.x, y:P.y - .8, r:.2, c:COL[s], l:.6, max:.6, thin:true});
  // 메아리 발판 깨우기
  const ek = s.toLowerCase(); if(hasEchoNear(ek)){ if(L.echo[ek] <= 0){ sfx('echo', s); save.stats.echoes++; if(save.stats.echoes >= 50) grant('echo50'); } L.echo[ek] = 3 + (save.up.echo || 0); }
  // 울림문
  for(const g of L.gates){ if(g.solved || Math.abs(g.x + .5 - P.x) > 4 || Math.abs(g.y - P.y) > 4) continue;
    if(g.seq[g.prog] === s){ g.prog++; if(g.prog >= g.seq.length){ g.solved = true; sfx('gate'); shake = .3; save.stats.gates++; if(save.stats.gates >= 10) grant('gate10'); toast('울림문이 열렸어요'); for(let k = 0; k < 3; k++) burst(g.x + .5, g.y - k + .5, g.seq.map(q => COL[q]), 14, 5); } }
    else { if(g.prog) sfx('wrong'); g.prog = g.seq[0] === s ? 1 : 0; }
    updateGateHint();
  }
  if(s !== 'D') tacetNoise();
  if(s !== 'D') callAnswer(s);
  if(s !== 'D') battPress();
  if(s !== 'D') beaverPress();
  if(s === 'D') jump();
  else if(s === 'G') slash();
  else if(s === 'A') wave();
  else if(s === 'E') arrow();
}
function hasEchoNear(ek){ const x0 = Math.floor(P.x - 12), x1 = Math.ceil(P.x + 12); for(let y = 0; y < ROWS; y++) for(let x = x0; x <= x1; x++) if(tileAt(x, y) === ek) return true; return false; }
function flashBtn(s){ const el = $('str' + s); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 140); }
function jump(){
  P.buf = .13;
}
function doJump(){
  if(P.onG || P.coyote > 0){ P.vy = -20 * octK(); P.onG = false; P.coyote = 0; P.jumps = 1; P.buf = 0; sfx('jump'); P.squash = .15; return true; }
  if(canDJ() && P.jumps < 2){ P.vy = -17 * octK(); P.jumps = 2; P.buf = 0; sfx('jump'); burst(P.x, P.y - .2, ['#FFD27A', '#FFFFFF'], 12, 3); rings.push({x:P.x, y:P.y, r:.3, c:COL.D, l:.4, max:.4}); return true; }
  if(st.sosT > 0 && P.jumps >= 1 && P.jumps < (canDJ() ? 3 : 2)){ P.vy = -SOS_V * octK(); P.jumps++; P.buf = 0; sfx('jump'); burst(P.x, P.y - .2, ['#2E7D8C', '#BFEFF5', '#FFFFFF'], 12, 3); rings.push({x:P.x, y:P.y, r:.3, c:'#2E7D8C', l:.4, max:.4}); save.stats.sosJumps = (save.stats.sosJumps || 0) + 1; if(save.stats.sosJumps >= 30) grant('sosJump30'); texts.push({x:P.x, y:P.y - 1.9, s:'Sos. 한 번 더!', c:'#2E7D8C', t:.5}); return true; }
  return false;
}
function releaseJump(){ if(P && P.vy < -6 && !(P.bloomT > 0)) P.vy *= .5; }
function slash(){
  if(P.cd.G > 0) return;
  P.combo = P.comboT > 0 ? (P.combo % 3) + 1 : 1; P.comboT = .45; P.cd.G = .24 * (st.stcT > 0 ? STC_K : 1); P.atkT = .22;
  if(st.stcT > 0){ save.stats.stcSlashes = (save.stats.stcSlashes || 0) + 1; if(save.stats.stcSlashes >= 150) grant('stc150'); }
  const ptOn = st.ptT > 0 && P.dead <= 0; if(ptOn) portLunge();
  const rfOn = P.combo === 3 && st.rfT > 0, spOn = st.spcT > 0 && !P.onG, gvOn = grvOn(), agOn = agtOn(), msOn = mstOn(), fuOn = furOn(), giOn = gioOn(), soOn = soloOn(), drOn = dlrOn(), tqOn = trqOn(), anOn = anmOn(), dvOn = dvsOn(), btOn = btaOn(), sgOn = segOn(), fzOn = fzdOn(), poOn = pntOn(), rgOn = rtgOn(), puOn = punOn(), dmg = 2 + save.up.bow + (P.combo === 3 ? 1 : 0) + (rfOn ? RF_B : 0) + (spOn ? SPC_B : 0) + (gvOn ? GRV_B : 0) + (agOn ? AGT_B : 0) + (msOn ? MST_B : 0) + (fuOn ? FUR_B : 0) + (giOn ? GIO_B : 0) + (soOn ? SOLO_B : 0) + (drOn ? DLR_B : 0) + (tqOn ? TRQ_B : 0) + (anOn ? ANM_B : 0) + (dvOn ? DVS_B : 0) + (btOn ? BTA_B : 0) + (sgOn ? SEG_B : 0) + (fzOn ? FZD_B : 0) + (poOn ? PNT_B : 0) + (rgOn ? RTG_B : 0) + (puOn ? PUN_B : 0), reach0 = 1.9, reach = st.tnT > 0 ? reach0 * TEN_K : reach0;
  const hx = P.x + P.face * .3, box = {x0:Math.min(hx, hx + P.face * reach), x1:Math.max(hx, hx + P.face * reach), y0:P.y - 1.7, y1:P.y + .1};
  fx.push({slash:true, x:P.x + P.face * .5, y:P.y - .75, face:P.face, t:.2, max:.2, combo:P.combo});
  let hit = false;
  for(const f of foes){ if(f.dead) continue; if(f.x + f.w / 2 > box.x0 && f.x - f.w / 2 < box.x1 && f.y > box.y0 && f.y - f.h < box.y1){ hit = true; if(st.tnT > 0 && (P.face > 0 ? f.x - f.w / 2 >= hx + reach0 : f.x + f.w / 2 <= hx - reach0)){ save.stats.tenFar = (save.stats.tenFar || 0) + 1; if(save.stats.tenFar >= 40) grant('tenFar40'); } if(rfOn){ save.stats.rfHits = (save.stats.rfHits || 0) + 1; if(save.stats.rfHits >= 40) grant('rfHit40'); } if(st.dolT > 0 && !(st.dolCd > 0) && P.hp < P.maxHp && P.dead <= 0){ P.hp = Math.min(P.maxHp, P.hp + 1); st.dolCd = DOL_CD; save.stats.dolHeals = (save.stats.dolHeals || 0) + 1; if(save.stats.dolHeals >= 20) grant('dolHeal20'); texts.push({x:P.x, y:P.y - 2.2, s:'dolce +1 ♥', c:'#D6336C', t:.6}); updateHud(); } const mdOn = st.mrdT > 0 && f.hp < f.max; if(mdOn){ save.stats.mrdHits = (save.stats.mrdHits || 0) + 1; if(save.stats.mrdHits >= 30) grant('mrdHit30'); texts.push({x:f.x, y:f.y - 1.6, s:'mor.', c:'#862E9C', t:.4}); } damage(f, dmg + (mdOn ? MRD_B : 0), P.face * (P.combo === 3 ? (rfOn ? 10 : 7) : 4)); if(st.psT > 0 && !f.dead){ f.stun = Math.max(f.stun || 0, PS_STUN); save.stats.pesHits = (save.stats.pesHits || 0) + 1; if(save.stats.pesHits >= 30) grant('pesHit30'); texts.push({x:f.x, y:f.y - 1.8, s:'휘청', c:'#495057', t:.5}); } if(rfOn && f.dead){ save.stats.rfKills = (save.stats.rfKills || 0) + 1; } if(f.dead && st.stcT > 0){ save.stats.stcKills = (save.stats.stcKills || 0) + 1; if(save.stats.stcKills >= 30) grant('stcKill30'); } } }
  if(ptOn && hit){ save.stats.portHits = (save.stats.portHits || 0) + 1; if(save.stats.portHits >= 30) grant('portHit30'); }
  if(puOn && hit){ save.stats.punHits = (save.stats.punHits || 0) + 1; if(save.stats.punHits >= 30) grant('punHit30'); texts.push({x:P.x + P.face * 1.6, y:P.y - 7.6, s:'punta', c:'#C2255C', t:.4}); }
  if(rgOn && hit){ save.stats.rtgHits = (save.stats.rtgHits || 0) + 1; if(save.stats.rtgHits >= 30) grant('rtgHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 7.2, s:'retro.', c:'#862E9C', t:.4}); }
  if(poOn && hit){ save.stats.pntHits = (save.stats.pntHits || 0) + 1; if(save.stats.pntHits >= 30) grant('pntHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 6.8, s:'pont.', c:'#5C940D', t:.4}); }
  if(fzOn && hit){ save.stats.fzdHits = (save.stats.fzdHits || 0) + 1; if(save.stats.fzdHits >= 30) grant('fzdHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 6.4, s:'fz', c:'#D9480F', t:.4}); }
  if(sgOn && hit){ save.stats.segHits = (save.stats.segHits || 0) + 1; if(save.stats.segHits >= 30) grant('segHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 6, s:'segue', c:'#087F5B', t:.4}); }
  if(btOn && hit){ save.stats.btaHits = (save.stats.btaHits || 0) + 1; if(save.stats.btaHits >= 30) grant('btaHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 5.6, s:'battuta', c:'#C2255C', t:.4}); }
  if(dvOn && hit){ save.stats.dvsHits = (save.stats.dvsHits || 0) + 1; if(save.stats.dvsHits >= 30) grant('dvsHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 5.2, s:'divisi', c:'#5F3DC4', t:.4}); }
  if(anOn && hit){ save.stats.anmHits = (save.stats.anmHits || 0) + 1; if(save.stats.anmHits >= 30) grant('anmHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 4.8, s:'animato', c:'#E8590C', t:.4}); }
  if(tqOn && hit){ save.stats.trqHits = (save.stats.trqHits || 0) + 1; if(save.stats.trqHits >= 30) grant('trqHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 4.4, s:'tranquillo', c:'#0B7285', t:.4}); }
  if(drOn && hit){ save.stats.dlrHits = (save.stats.dlrHits || 0) + 1; if(save.stats.dlrHits >= 30) grant('dlrHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 4, s:'dolore', c:'#862E9C', t:.4}); }
  if(soOn && hit){ save.stats.soloHits = (save.stats.soloHits || 0) + 1; if(save.stats.soloHits >= 30) grant('soloHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 3.6, s:'solo', c:'#0B7285', t:.4}); }
  if(giOn && hit){ save.stats.gioHits = (save.stats.gioHits || 0) + 1; if(save.stats.gioHits >= 30) grant('gioHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 3.2, s:'giocoso', c:'#E8590C', t:.4}); }
  if(fuOn && hit){ save.stats.furHits = (save.stats.furHits || 0) + 1; if(save.stats.furHits >= 30) grant('furHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 2.8, s:'furioso', c:'#C92A2A', t:.4}); }
  if(msOn && hit){ save.stats.mstHits = (save.stats.mstHits || 0) + 1; if(save.stats.mstHits >= 30) grant('mstHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 2.4, s:'maest.', c:'#B8860B', t:.4}); }
  if(agOn && hit){ save.stats.agtHits = (save.stats.agtHits || 0) + 1; if(save.stats.agtHits >= 30) grant('agtHit30'); texts.push({x:P.x + P.face * .8, y:P.y - 2, s:'agit.', c:'#E03131', t:.4}); }
  if(gvOn && hit){ save.stats.grvHits = (save.stats.grvHits || 0) + 1; if(save.stats.grvHits >= 30) grant('grvHit30'); rings.push({x:P.x + P.face * .6, y:P.y, r:.3, R:1.1, c:'#8B5A2B', l:.3, max:.3}); texts.push({x:P.x, y:P.y - 2, s:'쿵!', c:'#8B5A2B', t:.5}); }
  if(spOn && hit){ P.vy = Math.min(P.vy, -SPC_V); P.jumps = 1; save.stats.spicHits = (save.stats.spicHits || 0) + 1; if(save.stats.spicHits >= 30) grant('spicHit30'); rings.push({x:P.x, y:P.y, r:.3, R:1.2, c:'#D6336C', l:.3, max:.3}); texts.push({x:P.x, y:P.y - 2, s:'통!', c:'#D6336C', t:.5}); }
  if(boss) hit = bossHit(box, dmg, 'G') || hit;
  if(L.bells) for(const b of L.bells) if(b.x > box.x0 - .3 && b.x < box.x1 + .3 && b.y - 2.4 < box.y1 && b.y > box.y0) hit = ringBell(b) || hit;
  if(L.snares) for(const d of L.snares) if(d.x > box.x0 - .5 && d.x < box.x1 + .5 && d.g - 1.2 < box.y1 && d.g > box.y0) hit = snareHit(d) || hit;
  if(st.susT > 0 && L.susQ) L.susQ.push({t:SUS_DELAY, box:{...box}, face:P.face});
  for(const f of foes){ const o = f.ob; if(o && o.x > box.x0 - .4 && o.x < box.x1 + .4 && o.y > box.y0 - .4 && o.y < box.y1 + .4){ oblEnd(f, 'slash'); hit = true; } }
  hit = parryShots(box) || hit;
  if(P.combo === 3 && save.up.fin){ // 마무리 울림: 3번째 활질이 앞으로 음파를 밀어내요
    const r2 = 3.6, b2 = {x0:Math.min(hx, hx + P.face * r2), x1:Math.max(hx, hx + P.face * r2), y0:P.y - 1.9, y1:P.y + .2};
    rings.push({x:P.x + P.face * 1.6, y:P.y - .7, r:.2, R:1.8, c:COL.G, l:.3, max:.3}); fx.push({slash:true, x:P.x + P.face * 1.8, y:P.y - .75, face:P.face, t:.25, max:.25, combo:3});
    for(const f of foes){ if(f.dead) continue; if(f.x + f.w / 2 > b2.x0 && f.x - f.w / 2 < b2.x1 && f.y > b2.y0 && f.y - f.h < b2.y1){ hit = true; damage(f, 2, P.face * 9); } }
    if(boss) hit = bossHit(b2, 2, 'G') || hit; sfx('wave');
  }
  if(hit && rfOn){ rings.push({x:P.x + P.face * 1.2, y:P.y - .8, r:.3, R:1.4, c:'#E8590C', l:.3, max:.3}); texts.push({x:P.x + P.face * 1.2, y:P.y - 2.1, s:'rf.!', c:'#D9480F', t:.5}); }
  if(hit){ P.vx -= P.face * 1.5; }
}
function wave(){
  if(P.cd.A > 0){ return; }
  if(st.segT > 0) st.segL = SEG_W;
  P.cd.A = 1.3 * (st.brT > 0 ? BR_K : 1); if(st.brT > 0){ save.stats.breathWaves = (save.stats.breathWaves || 0) + 1; if(save.stats.breathWaves >= 40) grant('breath40'); } const R0 = 2.6 + save.up.wave * .5, R = st.vbT > 0 ? R0 * VB_K : R0; if(st.vbT > 0) save.stats.vibWaves = (save.stats.vibWaves || 0) + 1;
  rings.push({x:P.x, y:P.y - .7, r:.3, R, c:COL.A, l:.45, max:.45, big:true}); sfx('wave'); shake = Math.max(shake, .12);
  for(const f of foes){ if(f.dead) continue; const d = Math.hypot(f.x - P.x, f.y - f.h / 2 - P.y + .7); if(d < R + .4){ if(d >= R0 + .4){ save.stats.vibHits = (save.stats.vibHits || 0) + 1; if(save.stats.vibHits >= 40) grant('vibHit40'); } if(f.ppBy) ppPop(f); if(f.k === 'u'){ save.stats.jellyPop = (save.stats.jellyPop || 0) + 1; if(save.stats.jellyPop >= 5) grant('jelly5'); texts.push({x:f.x, y:f.y - 1.4, s:'톡! 터졌어요', c:COL.A, t:.9}); damage(f, f.hp, 0); continue; } if(f.k === 'm' && !(f.stun > 0)){ f.stun = 2.4; f.state = 'up'; f.st = 2.4; f.threw = true; texts.push({x:f.x, y:f.y - 1.2, s:'뿅! 끌려 나왔어요', c:COL.A, t:.9}); burst(f.x, f.y - .2, ['#B08A5A', '#FFE6A8'], 10, 4); continue; } if(f.k === 'h' && !(f.stun > 0)){ f.stun = 2.4; texts.push({x:f.x, y:f.y - 1.2, s:'퉁! 멈췄어요', c:COL.A, t:.9}); } if(f.k === 'q' && !(f.stun > 0)){ f.stun = 2.2; f.stunHit = true; texts.push({x:f.x, y:f.y - 1.2, s:'가시가 풀렸어요!', c:COL.A, t:.9}); } if(f.k === 'k' && !(f.stun > 0)){ f.stun = 2.6; f.state = 'stun'; save.stats.toads = (save.stats.toads || 0) + 1; if(save.stats.toads >= 5) grant('toad5'); texts.push({x:f.x, y:f.y - 1.2, s:'뒤집혔어요!', c:COL.A, t:.9}); quakes = quakes.filter(q => Math.abs(q.x - f.x) > 3); } if(f.shell){ f.shell = false; f.shellT = 5; save.stats.shells++; if(save.stats.shells >= 20) grant('shell20'); texts.push({x:f.x, y:f.y - 1.2, s:'껍질 깨짐!', c:COL.A, t:.9}); burst(f.x, f.y - .4, ['#C9F5D5', '#34C759'], 12, 4); } damage(f, 3, Math.sign(f.x - P.x) * 5); } }
  for(let y = Math.floor(P.y - R - 1); y <= Math.ceil(P.y + R); y++) for(let x = Math.floor(P.x - R - 1); x <= Math.ceil(P.x + R); x++){
    if(tileAt(x, y) === 'C' && Math.hypot(x + .5 - P.x, y + .5 - (P.y - .7)) < R + 1){ L.g[y][x] = ' '; burst(x + .5, y + .5, ['#B8F5C8', '#34C759', '#FFFFFF'], 10, 5); fx.push({shardC:true, x:x + .5, y:y + .5, t:.6, max:.6}); sfx('crystal'); }
  }
  if(L.echoes) for(const e of L.echoes) if(e.st === 'chase' && Math.hypot(e.x - P.x, e.y - (P.y - .7)) < R + .6) echoGone(e, 'pop');
  if(L.pends) for(const p of L.pends){ const [bx, by] = pendBob(p); if(Math.hypot(bx - P.x, by - (P.y - .7)) < R + 1.2 && !(p.stop > 0)){ p.stop = 2.6; save.stats.pendStop = (save.stats.pendStop || 0) + 1; if(save.stats.pendStop >= 10) grant('pend10'); texts.push({x:bx, y:by - 1, s:'진자 멈춤!', c:COL.A, t:.9}); burst(bx, by, ['#C9F5D5', '#FFE3A0'], 10, 4); } }
  for(const it of items) if(it.k === 'Q' && it.hid && Math.hypot(it.x - P.x, it.y - (P.y - .7)) < R + 1.2){ it.hid = false; it.rev = 1; sfx('sheet'); burst(it.x, it.y, ['#C9F5D5', '#FFE08A', '#FFFFFF'], 18, 4); texts.push({x:it.x, y:it.y - 1, s:'숨은 울림 상자!', c:COL.A, t:1.1}); }
  if(L.bells) for(const b of L.bells) if(Math.hypot(b.x - P.x, (b.y - 1.6) - (P.y - .7)) < R + .8) ringBell(b);
  if(L.snares) for(const d of L.snares) if(Math.hypot(d.x - P.x, (d.g - .6) - (P.y - .7)) < R + .8) snareHit(d);
  if(boss) bossWave(R);
}
function arrow(){
  if(P.cd.E > 0) return;
  if(st.segT > 0) st.segL = SEG_W;
  P.cd.E = Math.max(.22, .5 - save.up.arrow * .09) * (st.czT > 0 ? CZ_K : 1); if(st.czT > 0){ save.stats.cadShots = (save.stats.cadShots || 0) + 1; if(save.stats.cadShots >= 60) grant('cadShot60'); }
  const ox = P.x + P.face * .4, oy = P.y - .85;
  // 고음은 멀리 닿아요: 앞쪽 가장 가까운 과녁(스위치·적·보스 눈)을 따라가요
  let tg = null, bd = 30;
  const cand = items.filter(i => i.k === 'S' && !i.lit).map(i => ({x:i.x, y:i.y, sw:i})).concat(foes.filter(f => !f.dead).map(f => ({x:f.x, y:f.y - f.h / 2, f})));
  if(boss && boss.eye > .5) cand.push({x:boss.ex, y:boss.ey, boss:true});
  for(const c of cand){ const dx = c.x - ox, dy = c.y - oy; if(Math.sign(dx) !== P.face && Math.abs(dx) > .4) continue; const d = Math.hypot(dx, dy); if(d < bd && d < (c.boss ? 30 : 12) && Math.abs(dy) < 7.5){ bd = d; tg = c; } }
  let vx = P.face * 22, vy = 0; if(tg){ const d = Math.hypot(tg.x - ox, tg.y - oy) || 1; vx = (tg.x - ox) / d * 22; vy = (tg.y - oy) / d * 22; }
  const mrqOn = st.mrqT > 0; shots.push({x:ox, y:oy, vx, vy, life:tg && tg.boss ? 1.5 : .65, dmg:2 + save.up.arrow + (mrqOn ? MRQ_B : 0), from:P.x, mine:true, mrq:mrqOn});
  if(st.arpT > 0){ for(const a of [-ARP_A, ARP_A]){ const c = Math.cos(a), sn = Math.sin(a); shots.push({x:ox, y:oy, vx:vx * c - vy * sn, vy:vx * sn + vy * c, life:.6, dmg:Math.max(1, 1 + save.up.arrow), from:P.x, mine:true, arp:true}); } save.stats.arpShots = (save.stats.arpShots || 0) + 1; if(save.stats.arpShots >= 40) grant('arp40'); }
  sfx('arrow'); burst(ox, oy, ['#BFE0FF', '#2F9BFF'], 5, 2);
}
const GHOST_EARLY = .35; // 나타난 뒤 이 안에 맞히면 정박 일격
function ghostSolid(f){ return (Math.floor(T / BEAT_T) % 2) === (f.grp ?? (f.grp = Math.floor(f.hx) % 2)); }
function damage(f, d, kx){
  if(subHidden(f)){ d += 1; f.sneak = true; save.stats.subSneak = (save.stats.subSneak || 0) + 1; texts.push({x:f.x, y:f.y - 1.3, s:'찾았다! 기습', c:'#3FA34D', t:.6}); f.state = 'idle'; f.cd = Math.max(f.cd || 0, 1); }
  if(f.ppBy){ const g = f.ppBy; if(!g.dead && g.ward === f){ f.flash = .06; if(!f.toldPP || T - f.toldPP > .7){ f.toldPP = T; texts.push({x:f.x, y:f.y - 1.3, s:'pp 거품이 막아요', c:'#E0559A', t:.6}); sfx('clang'); } save.stats.ppBlocked = (save.stats.ppBlocked || 0) + 1; return; } f.ppBy = null; }
  if(f.k === 'g' && !ghostSolid(f)){ if(!f.toldRest || T - f.toldRest > .8){ f.toldRest = T; texts.push({x:f.x, y:f.y - 1.3, s:'𝄽 쉼표라 스르륵', c:'#B9A7FF', t:.6}); save.stats.restWhiffs = (save.stats.restWhiffs || 0) + 1; } return; }
  if(f.k === 'j' && f.state === 'hop' && !f.onG){ d += 1; save.stats.hopAir = (save.stats.hopAir || 0) + 1; if(save.stats.hopAir >= 12) grant('hopAir12'); texts.push({x:f.x, y:f.y - 1.3, s:'스타카토!', c:'#9BE15D', t:.6}); }
  if(f.k === 'g' && T - f.solidAt < GHOST_EARLY){ d += 1; save.stats.restOn = (save.stats.restOn || 0) + 1; if(save.stats.restOn >= 15) grant('restOn15'); texts.push({x:f.x, y:f.y - 1.5, s:'정박!', c:'#FFD27A', t:.6}); }
  if(f.k === 'm' && f.state !== 'up' && !(f.stun > 0)){ if(!f.toldHide || T - f.toldHide > 1){ f.toldHide = T; texts.push({x:f.x, y:f.y - 1, s:'쏙! 숨었어요', c:'#C9A06A', t:.6}); } return; }
  if(f.k === 'm') f.hitUp = true;
  if(f.k === 'q' && !(f.stun > 0) && Math.sign(kx || 0) === -f.face){ // 고슴도치: 앞을 보고 있으면 가시 방패가 막아요
    f.flash = .08; sfx('clang'); texts.push({x:f.x, y:f.y - 1.2, s:'탱! 뒤로 돌아가요', c:'#FFD27A', t:.6}); burst(f.x + f.face * .5, f.y - .4, ['#FFE6A8', '#C9A06A'], 6, 3);
    if(Math.abs(P.x - f.x) < 2) P.vx = Math.sign(P.x - f.x) * 6; f.blocks = (f.blocks || 0) + 1; return; }
  if(f.k === 'q' && Math.sign(kx || 0) === f.face && !(f.stun > 0)) f.back = true;
  if(st.fpT > 0 && !f.fpTouched){ d += FP_B; save.stats.fpHits = (save.stats.fpHits || 0) + 1; if(save.stats.fpHits >= 30) grant('fpHit30'); texts.push({x:f.x, y:f.y - 1.9, s:'fp!', c:'#C92A2A', t:.6}); }
  f.fpTouched = 1;
  if(st.acnT > 0 && ACN_STATES.includes(f.state)){ d += ACN_ADD; save.stats.acntHits = (save.stats.acntHits || 0) + 1; if(save.stats.acntHits >= 30) grant('acntHit30'); texts.push({x:f.x, y:f.y - 1.6, s:'> 악센트!', c:'#D9480F', t:.6}); }
  if(st.forteN > 0 && st.forteT > 0 && kx !== undefined){ d += FORTE_ADD; st.forteN--; f.forteHit = true; save.stats.forteHits = (save.stats.forteHits || 0) + 1; if(save.stats.forteHits >= 20) grant('forte20'); texts.push({x:f.x, y:f.y - 1.7, s:'𝆑𝆑 포르테!', c:'#FF7A45', t:.6}); burst(f.x, f.y - .5, ['#FF7A45', '#FFD27A'], 8, 3.5); }
  if(f.k === '$') boarHit(f);
  f.hp -= d; f.flash = .14; f.vx += kx || 0; if(f.k !== 'b' && f.k !== 'o') f.vy = -4;
  texts.push({x:f.x, y:f.y - f.h - .2, s:String(d), c:'#FFF3C4', t:.7}); sfx('hit'); shake = Math.max(shake, .1); vib(10);
  burst(f.x, f.y - f.h / 2, ['#FFE6A8', '#FFFFFF'], 10, 4);
  if(f.hp <= 0){ f.dead = true; sfx('kill'); save.stats.kills++; st.anmL = ANM_W; if(st.mboxT > 0) mboxKill(f); if(st.codaT > 0) codaKill(f); if(st.tutT > 0) tuttiKill(f); if(st.atcT > 0) attaccaKill(f); if(st.accT > 0){ save.stats.accKills = (save.stats.accKills || 0) + 1; if(save.stats.accKills >= 20) grant('accKill20'); } if(st.octT > 0 && !P.onG){ save.stats.octAir = (save.stats.octAir || 0) + 1; if(save.stats.octAir >= 15) grant('octAir15'); } if(st.slowT > 0){ save.stats.adagioKills = (save.stats.adagioKills || 0) + 1; if(save.stats.adagioKills >= 30) grant('adagio30'); } if(save.stats.kills >= 100) grant('kill100'); if(save.stats.kills >= 500) grant('kill500');
    if(f.k === 'n'){ save.stats.dacapos = (save.stats.dacapos || 0) + 1; if(!f.revived){ save.stats.dcQuick = (save.stats.dcQuick || 0) + 1; if(save.stats.dcQuick >= 5) grant('dacapo5'); texts.push({x:f.x, y:f.y - 1.6, s:'다시는 안 돼요!', c:COL.A, t:.9}); } }
    else if(L.graves && !f.dc && f.k !== 'e' && !(f.y > ROWS)) { L.graves.push({k:f.k, x:f.hx ?? f.x, y:f.k === 'b' || f.k === 'l' || f.k === 'o' || f.k === 'y' || f.k === 'u' || f.k === 'v' || f.k === 'g' || f.k === 'p' ? (f.hy ?? f.y) + 2 : f.y, t:T}); if(L.graves.length > 12) L.graves.shift(); }
    if(f.k === 'v'){ save.stats.forks = (save.stats.forks || 0) + 1; if(save.stats.forks >= 8) grant('fork8'); if(!f.drops){ save.stats.forkQuick = (save.stats.forkQuick || 0) + 1; if(save.stats.forkQuick >= 3) grant('forkQuick'); } }
    if(f.k === 'e'){ const m = f.mate; if(m && !m.dead){ m.tieT = TIE_T; m.tieAt = T; texts.push({x:m.x, y:m.y - 1.4, s:'붙임줄! ' + TIE_T + '초 안에', c:'#7A8CFF', t:.9}); }
      else if(m && m.dead){ f.tieT = 0; save.stats.ties = (save.stats.ties || 0) + 1; if(save.stats.ties >= 10) grant('tie10'); const fast = T - (f.tieAt || T) <= TIE_FAST; if(fast){ save.stats.tieFast = (save.stats.tieFast || 0) + 1; if(save.stats.tieFast >= 5) grant('tieFast5'); } texts.push({x:f.x, y:f.y - 1.4, s:fast ? '한 번에 끊었어요!' : '붙임줄 끊기!', c:'#7A8CFF', t:.9}); burst(f.x, f.y - .4, ['#B8C2FF', '#FFFFFF'], 12, 4); } }
    if(f.k === 'i'){ save.stats.sfzs = (save.stats.sfzs || 0) + 1; if(save.stats.sfzs >= 10) grant('sfz10'); if(f.state === 'fuse'){ save.stats.sfzDefuse = (save.stats.sfzDefuse || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'불씨 끔!', c:'#FF7A1A', t:.7}); } }
    if(f.k === 'x'){ save.stats.canons = (save.stats.canons || 0) + 1; if(save.stats.canons >= 10) grant('canon10'); if(f.state === 'leap' && !f.onG){ save.stats.canonAir = (save.stats.canonAir || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'공중 정지!', c:'#2E9C9A', t:.7}); } }
    if(f.k === 'l'){ save.stats.moths = (save.stats.moths || 0) + 1; if(save.stats.moths >= 10) grant('moth10'); if(f.state === 'tele'){ save.stats.muteCut = (save.stats.muteCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'가루 멈춤!', c:'#D1D1D6', t:.7}); } }
    if(f.k === 'y'){ save.stats.trills = (save.stats.trills || 0) + 1; if(save.stats.trills >= 10) grant('trill10'); if(f.state === 'tele' || f.state === 'buzz'){ save.stats.trillCut = (save.stats.trillCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'트릴 끊기!', c:'#E0A800', t:.7}); } }
    if(f.k === 'W'){ save.stats.dbats = (save.stats.dbats || 0) + 1; if(save.stats.dbats >= 10) grant('dbat10'); if(f.state === 'aim'){ save.stats.dbowCut = (save.stats.dbowCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'활 멈춤!', c:'#7A5CFF', t:.7}); } }
    if(f.k === '4'){ save.stats.swallows = (save.stats.swallows || 0) + 1; if(save.stats.swallows >= 10) grant('swallow10'); if(f.state === 'wind' || f.state === 'swoop'){ save.stats.swallowCut = (save.stats.swallowCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'맴돌기를 멈췄어요!', c:'#1C7ED6', t:.7}); } }
    if(f.k === '3'){ save.stats.motos = (save.stats.motos || 0) + 1; if(save.stats.motos >= 10) grant('moto10'); if(f.state === 'wind' || f.state === 'crouch'){ save.stats.motoCut = (save.stats.motoCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'웅크림을 풀었어요!', c:'#E8590C', t:.7}); } }
    if(f.k === '2'){ save.stats.legs = (save.stats.legs || 0) + 1; if(save.stats.legs >= 10) grant('leg10'); if(f.state === 'wind' || f.state === 'flap'){ save.stats.legCut = (save.stats.legCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'날갯짓을 멈췄어요!', c:'#AE3EC9', t:.7}); } }
    if(f.k === '%'){ save.stats.magpies = (save.stats.magpies || 0) + 1; if(save.stats.magpies >= 10) grant('magpie10'); if(f.state === 'wind' || f.state === 'gleam'){ save.stats.magpieCut = (save.stats.magpieCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'까치가 날아가요', c:'#E67700', t:.7}); } }
    if(f.k === '$'){ save.stats.boars = (save.stats.boars || 0) + 1; if(save.stats.boars >= 10) grant('boar10'); if(f.state === 'wind' || f.state === 'snort'){ save.stats.boarCut = (save.stats.boarCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'멧돼지가 꼬리를 내려요', c:'#C92A2A', t:.7}); } }
    if(f.k === '@'){ save.stats.foxes = (save.stats.foxes || 0) + 1; if(save.stats.foxes >= 10) grant('fox10'); if(f.state === 'wind' || f.state === 'howl'){ save.stats.foxCut = (save.stats.foxCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'여우가 숲으로 쏙!', c:'#E8590C', t:.7}); } }
    if(f.k === '0'){ save.stats.beavers = (save.stats.beavers || 0) + 1; if(save.stats.beavers >= 10) grant('beaver10'); if(f.state === 'wind' || f.state === 'gnaw'){ save.stats.beaverCut = (save.stats.beaverCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'비버가 물로 첨벙!', c:'#9C36B5', t:.7}); } }
    if(f.k === '9'){ save.stats.badgers = (save.stats.badgers || 0) + 1; if(save.stats.badgers >= 10) grant('badger10'); if(f.state === 'wind' || f.state === 'growl'){ save.stats.badgerCut = (save.stats.badgerCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'오소리가 굴로 쏙!', c:'#495057', t:.7}); } }
    if(f.k === '8'){ save.stats.frogs = (save.stats.frogs || 0) + 1; if(save.stats.frogs >= 10) grant('frog10'); if(f.state === 'wind' || f.state === 'crouch'){ save.stats.frogCut = (save.stats.frogCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'개구리가 폴짝 달아났어요!', c:'#2B8A3E', t:.7}); } }
    if(f.k === '7'){ save.stats.cranes = (save.stats.cranes || 0) + 1; if(save.stats.cranes >= 10) grant('crane10'); if(f.state === 'wind' || f.state === 'peck'){ save.stats.craneCut = (save.stats.craneCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'두루미가 날아갔어요!', c:'#C92A2A', t:.7}); } }
    if(f.k === '6'){ save.stats.pengs = (save.stats.pengs || 0) + 1; if(save.stats.pengs >= 10) grant('peng10'); if(f.state === 'wind' || f.state === 'huddle'){ save.stats.pengCut = (save.stats.pengCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'무리가 흩어졌어요!', c:'#1C7ED6', t:.7}); } }
    if(f.k === '5'){ save.stats.rams = (save.stats.rams || 0) + 1; if(save.stats.rams >= 10) grant('ram10'); if(f.state === 'wind' || f.state === 'butt'){ save.stats.ramCut = (save.stats.ramCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'뿔을 내렸어요!', c:'#E8590C', t:.7}); } }
    if(f.k === '1'){ save.stats.lacs = (save.stats.lacs || 0) + 1; if(save.stats.lacs >= 10) grant('lac10'); if(f.state === 'wind' || f.state === 'weep'){ save.stats.lacCut = (save.stats.lacCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'눈물을 그쳤어요!', c:'#1971C2', t:.7}); } }
    if(f.k === 'B'){ save.stats.batts = (save.stats.batts || 0) + 1; if(save.stats.batts >= 10) grant('batt10'); if(f.state === 'wind' || f.state === 'beat'){ save.stats.battCut = (save.stats.battCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'박자를 끊었어요!', c:'#1971C2', t:.7}); } }
    if(f.k === 'C'){ save.stats.calls = (save.stats.calls || 0) + 1; if(save.stats.calls >= 10) grant('call10'); if(f.state === 'wind' || f.state === 'call'){ save.stats.callCut = (save.stats.callCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'부르기를 끊었어요!', c:'#E8590C', t:.7}); } }
    if(f.k === 'E'){ save.stats.tacets = (save.stats.tacets || 0) + 1; if(save.stats.tacets >= 10) grant('tacet10'); if(f.state === 'wind' || f.state === 'hush'){ save.stats.tacetCut = (save.stats.tacetCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'쉼표를 깼어요!', c:'#2B8A3E', t:.7}); } }
    if(f.k === 'S'){ save.stats.sottos = (save.stats.sottos || 0) + 1; if(save.stats.sottos >= 10) grant('sotto10'); if(f.state === 'wind' || f.state === 'blast'){ save.stats.sottoCut = (save.stats.sottoCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'목소리를 끊었어요!', c:'#5F3DC4', t:.7}); } }
    if(f.k === 'M'){ save.stats.rubatos = (save.stats.rubatos || 0) + 1; if(save.stats.rubatos >= 10) grant('rubato10'); if(f.state === 'wind' || f.state === 'tongue'){ save.stats.rubatoCut = (save.stats.rubatoCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'혀를 끊었어요!', c:'#C2255C', t:.7}); } }
    if(f.k === 'G'){ save.stats.clusters = (save.stats.clusters || 0) + 1; if(save.stats.clusters >= 10) grant('cluster10'); if(f.state === 'wind' || f.state === 'clus'){ save.stats.clusterCut = (save.stats.clusterCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'클러스터 끊음!', c:'#495057', t:.7}); } f.clC = null; }
    if(f.k === 'J'){ save.stats.hems = (save.stats.hems || 0) + 1; if(save.stats.hems >= 10) grant('hem10'); if(f.state === 'wind' || f.state === 'hop'){ save.stats.hemCut = (save.stats.hemCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'헤미올라 끊음!', c:'#5C940D', t:.7}); } }
    if(f.k === 'V'){ save.stats.voltas = (save.stats.voltas || 0) + 1; if(save.stats.voltas >= 10) grant('volta10'); if(f.state === 'wind' || f.state === 'volta'){ save.stats.voltaCut = (save.stats.voltaCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'볼타 끊김!', c:'#E8590C', t:.7}); } }
    if(f.k === 'U'){ save.stats.strettos = (save.stats.strettos || 0) + 1; if(save.stats.strettos >= 10) grant('stretto10'); if(f.state === 'wind' || f.state === 'str'){ save.stats.strCut = (save.stats.strCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'그림자 끊김!', c:'#7048E8', t:.7}); } f.srQ = null; }
    if(f.k === 'K'){ save.stats.harms = (save.stats.harms || 0) + 1; if(save.stats.harms >= 10) grant('harm10'); if(f.state === 'wind' || f.state === 'harm'){ save.stats.harmCut = (save.stats.harmCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'배음 멈춤!', c:'#0CA678', t:.7}); } }
    if(f.k === 'Z'){ save.stats.dims = (save.stats.dims || 0) + 1; if(save.stats.dims >= 10) grant('dim10'); if(f.state === 'wind' || f.state === 'dim'){ save.stats.dimCut = (save.stats.dimCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'고리 멈춤!', c:'#7048E8', t:.7}); } }
    if(f.k === 'O'){ save.stats.obls = (save.stats.obls || 0) + 1; if(save.stats.obls >= 10) grant('obl10'); if(f.ob) oblEnd(f, 'slash'); if(f.state === 'wind'){ save.stats.oblCut = (save.stats.oblCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.9, s:'방울 멈춤!', c:'#D6336C', t:.7}); } }
    if(f.k === 'X'){ save.stats.lions = (save.stats.lions || 0) + 1; if(save.stats.lions >= 10) grant('lion10'); if(f.state === 'wind'){ save.stats.ffCut = (save.stats.ffCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'함성 꿀꺽!', c:'#E8590C', t:.7}); } }
    if(f.k === 'H'){ save.stats.inverts = (save.stats.inverts || 0) + 1; if(save.stats.inverts >= 10) grant('invert10'); if(f.state === 'wind'){ save.stats.invCut = (save.stats.invCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'거울 깨짐!', c:'#4C6EF5', t:.7}); } }
    if(f.k === 'A'){ save.stats.legatos = (save.stats.legatos || 0) + 1; if(save.stats.legatos >= 10) grant('legato10'); if(f.state === 'wind' || f.state === 'slur'){ save.stats.legCut = (save.stats.legCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'이음줄 끊김!', c:'#C2408A', t:.7}); } }
    if(f.k === 'L'){ save.stats.ferms = (save.stats.ferms || 0) + 1; if(save.stats.ferms >= 10) grant('ferm10'); if(f.state === 'wind' || f.state === 'stare'){ save.stats.fermCut = (save.stats.fermCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'눈 감김!', c:'#7A5CB8', t:.7}); } }
    if(f.k === 'I'){ save.stats.osts = (save.stats.osts || 0) + 1; if(save.stats.osts >= 10) grant('ost10'); if(f.state === 'wind' || f.state === 'ost'){ save.stats.ostCut = (save.stats.ostCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'되풀이 끊음!', c:'#C0782A', t:.7}); } }
    if(f.k === 'F'){ save.stats.rtns = (save.stats.rtns || 0) + 1; if(save.stats.rtns >= 10) grant('rtn10'); if(f.state === 'wind'){ save.stats.rtnCut = (save.stats.rtnCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'노래 끊음!', c:'#E0559A', t:.7}); } }
    if(f.k === 'T'){ save.stats.ricDucks = (save.stats.ricDucks || 0) + 1; if(save.stats.ricDucks >= 10) grant('ricDuck10'); if(f.state === 'wind'){ save.stats.ricCut = (save.stats.ricCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'돌 떨어뜨림!', c:'#2F9BFF', t:.7}); } }
    if(f.k === 'P'){ save.stats.subitos = (save.stats.subitos || 0) + 1; if(save.stats.subitos >= 10) grant('subito10'); if(f.state === 'show'){ save.stats.subCut = (save.stats.subCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'혀 묶음!', c:'#3FA34D', t:.7}); } }
    if(f.k === 'N'){ save.stats.marcs = (save.stats.marcs || 0) + 1; if(save.stats.marcs >= 10) grant('marc10'); if(f.state === 'mark'){ save.stats.marcCut = (save.stats.marcCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'표시 지움!', c:'#2E8C46', t:.7}); } }
    if(f.k === 'Y'){ save.stats.hedges = (save.stats.hedges || 0) + 1; if(save.stats.hedges >= 10) grant('hedge10'); if(f.state === 'swell'){ save.stats.crescCut = (save.stats.crescCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'크레셴도 끊김!', c:'#8A5A2B', t:.7}); } }
    if(f.k === 'R'){ save.stats.squirrels = (save.stats.squirrels || 0) + 1; if(save.stats.squirrels >= 10) grant('squirrel10'); if(f.state === 'wind'){ save.stats.acornCut = (save.stats.acornCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'던지기 끊기!', c:'#B5651D', t:.7}); } }
    if(f.k === 'Q'){ save.stats.glisses = (save.stats.glisses || 0) + 1; if(save.stats.glisses >= 10) grant('gliss10'); if(f.state === 'coil'){ save.stats.glissCut = (save.stats.glissCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.3, s:'미끄럼 끊기!', c:'#8A5CFF', t:.6}); } }
    if(f.k === 'd'){ save.stats.trips = (save.stats.trips || 0) + 1; if(save.stats.trips >= 10) grant('trip10'); if(f.state === 'aim'){ save.stats.tripCut = (save.stats.tripCut || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'반짝 끝!', c:'#E8B400', t:.7}); } }
    if(f.k === 'f'){ save.stats.pps = (save.stats.pps || 0) + 1; if(save.stats.pps >= 10) grant('pp10'); if(f.ward && !f.ward.dead){ save.stats.ppFree = (save.stats.ppFree || 0) + 1; f.ward.ppBy = null; texts.push({x:f.ward.x, y:f.ward.y - 1.4, s:'거품 사라짐!', c:'#E0559A', t:.7}); } f.ward = null; }
    if(f.k === 'a'){ save.stats.rits = (save.stats.rits || 0) + 1; if(save.stats.rits >= 10) grant('rit10'); if(P.ritNear){ save.stats.ritFree = (save.stats.ritFree || 0) + 1; if(save.stats.ritFree >= 5) grant('ritFree5'); texts.push({x:f.x, y:f.y - 1.4, s:'a tempo!', c:'#5A7BB5', t:.7}); } }
    if(f.k === 'z'){ const calm = foes.filter(o => !o.dead && o.tempo && Math.abs(o.x - f.x) < TEMPO_R).length; save.stats.conductors = (save.stats.conductors || 0) + 1; if(save.stats.conductors >= 8) grant('conductor8'); if(calm >= 3) grant('tempoCalm'); texts.push({x:f.x, y:f.y - 1.4, s:calm ? '제 박자로!' : '지휘 끝', c:'#FFB347', t:.8}); }
    if(f.k === 'c'){ save.stats.crescs = (save.stats.crescs || 0) + 1; if(save.stats.crescs >= 10) grant('cresc10'); if(!f.lv){ save.stats.crescPiano = (save.stats.crescPiano || 0) + 1; if(save.stats.crescPiano >= 8) grant('crescP8'); texts.push({x:f.x, y:f.y - 1.4, s:'피아노일 때!', c:'#E0457B', t:.7}); } }
    if(f.k === 'j'){ save.stats.hoppers = (save.stats.hoppers || 0) + 1; if(save.stats.hoppers >= 10) grant('hopper10'); }
    if(f.k === 'g'){ save.stats.ghosts = (save.stats.ghosts || 0) + 1; if(save.stats.ghosts >= 8) grant('ghost8'); }
    if(f.k === 'u'){ save.stats.jellies = (save.stats.jellies || 0) + 1; }
    if(f.k === 'h'){ save.stats.bouncers = (save.stats.bouncers || 0) + 1; if(save.stats.bouncers >= 8) grant('drum8'); }
    if(f.k === 'm'){ save.stats.moles = (save.stats.moles || 0) + 1; if(save.stats.moles >= 8) grant('mole8'); }
    if(f.k === 'r'){ save.stats.spiders = (save.stats.spiders || 0) + 1; if(save.stats.spiders >= 5) grant('spider5'); }
    if(f.k === 'p'){ save.stats.birds = (save.stats.birds || 0) + 1; if(f.state === 'stuck'){ save.stats.birdStuck = (save.stats.birdStuck || 0) + 1; if(save.stats.birdStuck >= 5) grant('beak5'); } }
    if(f.k === 'q'){ save.stats.hedges = (save.stats.hedges || 0) + 1; if(save.stats.hedges >= 5) grant('hedge5'); if(f.back && !f.stunHit) { save.stats.hedgeBack = (save.stats.hedgeBack || 0) + 1; if(save.stats.hedgeBack >= 3) grant('hedgeBack'); } }
    if(save.up.mend){ st.mendK = (st.mendK || 0) + 1; if(st.mendK >= MEND_N){ st.mendK = 0; mendHeal(); } }
    st.kills.push(st.t); st.kills = st.kills.filter(t => st.t - t < 2); if(st.kills.length >= 3) grant('trio');
    burst(f.x, f.y - f.h / 2, [COL.G, COL.D, COL.A, COL.E], 22, 6); const n = 2 + Math.floor(Math.random() * 3); for(let i = 0; i < n; i++) items.push({k:'n', x:f.x + (Math.random() - .5), y:f.y - .6, vy:-6 - Math.random() * 3, vx:(Math.random() - .5) * 4, drop:true}); }
}
// 회복의 선율(현 기술): 8마리마다 체력 +1, 꽉 차 있으면 울림 조각 +5
const MEND_N = 8;
function mendHeal(){
  if(P.dead > 0) return;
  if(P.hp < P.maxHp){ P.hp++; save.stats.mends = (save.stats.mends || 0) + 1; if(save.stats.mends >= 10) grant('mend10'); texts.push({x:P.x, y:P.y - 2, s:'♥ 회복의 선율 +1', c:'#7DE89A', t:1.1}); }
  else { st.shards += 5; save.shards += 5; save.stats.shards += 5; texts.push({x:P.x, y:P.y - 2, s:'♪ 울림 조각 +5', c:'#7DE89A', t:1}); }
  rings.push({x:P.x, y:P.y - .7, r:.3, R:1.6, c:'#7DE89A', l:.45, max:.45}); burst(P.x, P.y - .8, ['#7DE89A', '#FFFFFF', '#C9F5D5'], 14, 3);
  if(actx && save.set.sfx){ harm(659.25, .5, .05); harm(880, .6, .04, null, actx.currentTime + .1); }
  updateHud(); persist();
}
const WARD_CD = 12;
const GLIDE_VY = 2.4, GLIDE_LONG = 10; // 늘임표 활공: 공중에서 D현을 누르고 있으면 천천히 내려와요
const jumpHeld = () => btn.D || Object.keys(STRKEY).some(k => STRKEY[k] === 'D' && keys[k]);
function hurtP(d, from, noWard){
  if(P.inv > 0 || P.dead > 0) return;
  if(save.up.ward && !st.weekly && !noWard && !(st.wardT > 0)){ st.wardT = WARD_CD; P.inv = .8; P.vx = (P.x < from ? -1 : 1) * 4; // 쉼표 방패: 한 번 막아 줘요
    texts.push({x:P.x, y:P.y - 2.2, s:'𝄽 막았어요!', c:'#7FB8FF', t:.9}); rings.push({x:P.x, y:P.y - .7, r:.4, R:1.6, c:'#7FB8FF', l:.4, max:.4}); burst(P.x, P.y - .7, ['#CFE4FF', '#7FB8FF', '#FFFFFF'], 12, 4); sfx('land'); vib(20);
    save.stats.wardBlocks = (save.stats.wardBlocks || 0) + 1; if(save.stats.wardBlocks >= 20) grant('ward20'); return; }
  P.hp -= d; P.inv = 1.1; st.hits++; st.dlrL = DLR_W; st.trqQ = 0; if(st.invT > 0) st.invHurt = true; if(boss) st.bossHit++;
  P.vx = (P.x < from ? -1 : 1) * 8; P.vy = -8; shake = .35; sfx('hurt'); vib(40); hurtFlash = .3;
  texts.push({x:P.x, y:P.y - 2, s:'-' + d, c:'#FF6B6B', t:.8});
  if(P.hp <= 0) die();
  updateHud();
}
let hurtFlash = 0;
function die(){
  P.dead = 1.4; st.deaths++; save.stats.deaths++; sfx('die'); burst(P.x, P.y - .7, ['#FFB020', '#FFFFFF', '#0B0F18'], 30, 6);
  if(st.weekly){ setTimeout(() => { if(state === 'play') endStage(false); }, 1300); }
}
function respawn(){
  P.zip = null; P.x = P.spawn[0]; P.y = P.spawn[1]; P.vx = 0; P.vy = 0; P.hp = P.maxHp; P.inv = 1.5; P.dead = 0;
  for(const s of P.scarf){ s.x = s.px = P.x; s.y = s.py = P.y - 1.1; }
  if(boss && !boss.dead){ boss.hp = Math.min(boss.max, boss.hp + boss.max * .15); boss.phaseT = 2; } // 다시 도전: 보스가 조금 회복해요
  updateHud();
}

/* ───────── 물리 ───────── */
function collideX(o, w, h){
  const y0 = Math.floor(o.y - h + .02), y1 = Math.floor(o.y - .02);
  if(o.vx > 0){ const x = Math.floor(o.x + w / 2); for(let y = y0; y <= y1; y++) if(solidCh(tileAt(x, y))){ o.x = x - w / 2 - .001; o.vx = 0; return true; } }
  else if(o.vx < 0){ const x = Math.floor(o.x - w / 2); for(let y = y0; y <= y1; y++) if(solidCh(tileAt(x, y))){ o.x = x + 1 + w / 2 + .001; o.vx = 0; return true; } }
  return false;
}
function collideY(o, w, h, prevY){
  const x0 = Math.floor(o.x - w / 2 + .02), x1 = Math.floor(o.x + w / 2 - .02); o.onG = false;
  if(o.vy >= 0){ const y = Math.floor(o.y); for(let x = x0; x <= x1; x++){ const ch = tileAt(x, y); if(solidCh(ch) || ((ch === '=' || echoOn(ch) || (ch === ' ' && crumbSolid(x, y))) && prevY <= y + .001)){ o.y = y; o.vy = 0; o.onG = true; return; } } }
  else { const y = Math.floor(o.y - h); for(let x = x0; x <= x1; x++) if(solidCh(tileAt(x, y))){ o.y = y + 1 + h; o.vy = 0; return; } }
}
function stepPlayer(dt){
  if(P.dead > 0){ P.dead -= dt; if(P.dead <= 0 && !st.weekly) respawn(); return; }
  const mv = ((keys.ArrowLeft || btn.L ? -1 : 0) + (keys.ArrowRight || btn.R ? 1 : 0)) * (st.invT > 0 ? -1 : 1);
  if(mv) P.face = mv;
  const ice = onIce(), acc = (P.onG ? 75 : 48) * (P.padT > 0 ? 1.4 : 1) * (ice ? ICE_ACC : 1), max = 7.6 * (P.padT > 0 ? 1.7 : 1) * (P.ritNear ? RIT_K : 1) * (st.accT > 0 ? ACC_K : 1);
  if(mv) P.vx = clamp(P.vx + mv * acc * dt, -max, max); else { const fr = (ice ? ICE_FR : P.onG ? 60 : 18) * dt; P.vx = Math.abs(P.vx) < fr ? 0 : P.vx - Math.sign(P.vx) * fr; }
  if(Math.abs(P.vx) > max) P.vx -= Math.sign(P.vx) * 40 * dt;
  P.vy = Math.min(22, P.vy + 60 * dt);
  if(save.up.glide && !P.onG && !P.zip && P.vy > GLIDE_VY && jumpHeld()){ P.vy = GLIDE_VY; if(!P.glideOn){ P.glideOn = true; P.glideX0 = P.x; if(!save.seenTip.gl && !st.weekly) tip('gl'); }
    save.stats.glideT = (save.stats.glideT || 0) + dt; if(save.stats.glideT >= 60) grant('glide60'); }
  else if(P.glideOn && (P.onG || P.dead > 0 || !jumpHeld())){ P.glideOn = false; if(!(P.dead > 0) && Math.abs(P.x - P.glideX0) >= GLIDE_LONG){ save.stats.glideLong = (save.stats.glideLong || 0) + 1; grant('glideLong'); texts.push({x:P.x, y:P.y - 1.6, s:'𝄐 긴 활공!', c:COL.D, t:.9}); } }
  if(st.wardT > 0) st.wardT -= dt;
  if(P.buf > 0){ if(!doJump()) P.buf -= dt; }
  P.x += P.vx * dt; collideX(P, .6, 1.3);
  const wasG = P.onG, py = P.y; P.y += P.vy * dt; collideY(P, .6, 1.3, py); stepHarps(dt, py); stepBeats(dt, py); stepLifts(dt, py); stepBubbles(dt); stepEchoes(dt); stepPads(dt); stepCrumbs(dt); stepZips(dt); stepBells(dt); stepRSpikes(dt); stepIces(mv);
  if(P.onG && tileAt(Math.floor(P.x), Math.floor(P.y) - 1) === 'J'){ // 공명 꽃: 밟으면 높이 튀어 올라요(공중에서 2단 뛰기 가능)
    P.vy = -28; P.onG = false; P.coyote = 0; P.jumps = 1; P.bloomT = .5; P.squash = .2; sfx('bloom'); vib(18);
    const bx = Math.floor(P.x) + .5, by = Math.floor(P.y) - 1; L.bloom[bx + ',' + by] = 1; burst(bx, by, ['#E7B3FF', '#FFFFFF', '#FFC3D8'], 16, 5); rings.push({x:bx, y:by, r:.4, c:'#C86BFF', l:.5, max:.5});
    save.stats.blooms = (save.stats.blooms || 0) + 1; if(save.stats.blooms >= 30) grant('bloom30');
  }
  P.bloomT = Math.max(0, (P.bloomT || 0) - dt);
  P.inWind = false;
  for(const pp of L.pipes){ // 숨 쉬는 오르간 관: 2.2초 내뿜고 1초 쉬어요
    const c = (st.t + pp.ph) % 3.2, was = pp.on; pp.on = c < 2.2 ? 1 : 0; pp.warn = c > 2.9; if(pp.on && !was && Math.abs(pp.x + .5 - P.x) < 14) sfx('wind');
    if(pp.on && Math.abs(P.x - (pp.x + .5)) < .85 && P.y <= pp.y + .05 && P.y > pp.top - .2){
      P.inWind = true; P.vy = Math.max(-9.5, P.vy - 135 * dt); P.onG = false; P.coyote = 0; if(P.jumps > 1) P.jumps = 1; P.bloomT = .2;
      if(Math.random() < dt * 10) burst(P.x + (Math.random() - .5) * .6, P.y, ['rgba(255,240,200,.85)'], 1, 2);
    }
  }
  if(P.inWind){ save.stats.windT = (save.stats.windT || 0) + dt; if(save.stats.windT >= 60) grant('wind60'); }
  for(const k in L.bloom){ L.bloom[k] -= dt * 2.5; if(L.bloom[k] <= 0) delete L.bloom[k]; }
  if(P.onG){ P.coyote = .1; P.jumps = 0; if(!wasG){ P.land = .15; sfx('land'); burst(P.x, P.y, ['rgba(255,255,255,.6)'], 5, 1.5); if(st.mtT > 0) martStomp(); } const fx0 = Math.floor(P.x); if(tileAt(fx0, Math.floor(P.y)) !== '=' && !echoOn(tileAt(fx0, Math.floor(P.y))) && !crumbSolid(fx0, Math.floor(P.y))) P.safe = [P.x, P.y]; }
  else P.coyote -= dt;
  if(mv && P.onG) P.run += dt * 13; else P.run *= .85;
  for(const k in P.cd) P.cd[k] = Math.max(0, P.cd[k] - dt);
  P.comboT -= dt; P.atkT -= dt; P.inv -= dt; P.land -= dt;
  // 가시·구덩이
  const fx0 = Math.floor(P.x), fy = Math.floor(P.y - .3);
  if(tileAt(fx0, fy) === '^' && P.y - fy > .45){ thorn(); }
  if(P.y > ROWS + 2){ fall(); }
  // 등불·물건
  for(const lp of L.lamps) if(!lp.lit && Math.abs(lp.x - P.x) < 1 && Math.abs(lp.y - P.y) < 2){ lp.lit = true; P.spawn = [lp.x, lp.y]; P.hp = P.maxHp; sfx('lamp'); burst(lp.x, lp.y - 1.6, ['#FFE08A', '#FFFFFF'], 20, 4); toast('조율 등불을 밝혔어요 · 체력이 차요'); updateHud(); }
  for(const it of items){ if(it.got && it.k !== '*') continue; const dx = it.x - P.x, dy = it.y - (P.y - .65);
    if(it.k === 'n' && Math.hypot(dx, dy) < (st.clefT > 0 ? CLEF_R : 2.4) && !it.drop){ const sp = st.clefT > 0 ? 12 : 8; it.x -= dx * dt * sp; it.y -= dy * dt * sp; }
    if(Math.abs(dx) < .7 && Math.abs(dy) < 1.1) take(it); }
  // 보스 방 입장
  if(L.bossAt !== undefined && !boss && P.x > L.bossAt + 1.5) startBoss();
  // 꼬리 목도리
  const sc = P.scarf; sc[0].x = P.x - P.face * .12; sc[0].y = P.y - 1.15;
  for(let i = 1; i < sc.length; i++){ const s = sc[i], vx = (s.x - s.px) * .88, vy = (s.y - s.py) * .88; s.px = s.x; s.py = s.y; s.x += vx - P.face * .004 - .002 + Math.sin(T * 3 + i) * .002; s.y += vy + .004 + Math.sin(T * 7 + i * .8) * .003;
    const p = sc[i - 1], dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1, k = (d - .16) / d; s.x -= dx * k; s.y -= dy * k; }
}
function thorn(){ if(P.inv > 0 && P.hp > 0){ P.vy = -12; return; } hurtP(1, P.x - P.face, true); if(P.hp > 0){ P.x = P.safe[0]; P.y = P.safe[1]; P.vx = 0; P.vy = 0; } }
function fall(){ if(P.dead > 0) return; P.inv = 0; hurtP(1, P.x, true); if(P.hp > 0) setTimeout(() => tip('fall'), 400); if(P.hp > 0){ P.x = P.safe[0] - P.face * .3; P.y = P.safe[1]; P.vx = 0; P.vy = 0; P.inv = 1.2; } else { P.y = P.safe[1]; } }
function take(it){
  if(it.k === 'n' && st.clefT > 0){ save.stats.clefShards = (save.stats.clefShards || 0) + 1; if(save.stats.clefShards >= 60) grant('clef60'); }
  if(it.k === 'n' && st.bisT > 0){ st.shards++; save.shards++; save.stats.shards++; save.stats.bisShards = (save.stats.bisShards || 0) + 1; if(save.stats.bisShards >= 60) grant('bis60'); }
  if(it.k === 'n'){ it.got = true; st.shards++; save.shards++; save.stats.shards++; if(save.stats.shards >= 500) grant('shard500'); sfx('shard'); burst(it.x, it.y, ['#FFE08A'], 4, 1.5); }
  else if(it.k === '*'){ if(it.taken) return; it.taken = true; it.got = true; st.sheets.push(it.id); sfx('sheet'); toast('잃어버린 악보를 찾았어요'); burst(it.x, it.y, ['#FFFFFF', '#FFE08A', '#FFB020'], 30, 5); }
  else if(it.k === 'h'){ it.got = true; P.hp = P.maxHp; sfx('lamp'); updateHud(); }
  else if(it.k === 'Q'){ if(it.hid) return; it.got = true; st.shards += 5; save.shards += 5; save.stats.shards += 5; P.hp = Math.min(P.maxHp, P.hp + 1); st.secrets = (st.secrets || 0) + 1;
    save.stats.secrets = (save.stats.secrets || 0) + 1; if(save.stats.secrets >= 10) grant('secret10'); sfx('relic'); shake = .25; burst(it.x, it.y, [COL.A, '#FFE08A', '#FFFFFF'], 34, 6); toast('숨은 울림 상자 · 울림 조각 +5, 체력 +1'); updateHud(); }
  else if(it.k === 'R'){ it.got = true; if(!save.abil.includes(it.abil)) save.abil.push(it.abil); persist(); sfx('relic'); shake = .5; vib([30, 40, 60]);
    burst(it.x, it.y, [COL.G, COL.D, COL.A, COL.E, '#FFFFFF'], 50, 7);
    const msg = {A:['A현 · 공명', '수정 벽과 딱정벌레 껍질을 깨요. 초록 메아리 발판도 깨워요.'], DJ:['D현의 메아리', '공중에서 한 번 더 뛰어요.'], E:['E현 · 화살', '가까운 과녁을 따라가는 고음 화살. 먼 스위치를 맞혀 룬 문을 열어요.']}[it.abil];
    relicCard(msg[0], msg[1], it.abil); if(save.abil.includes('E') && save.abil.includes('A')) grant('all4'); updateStrings(); }
  else if(it.k === 'O') takeRing(it);
  else if(it.k === 'X'){ if(!st.done) endStage(true); }
}
function relicCard(t, d, a){ const el = $('relic'); $('relicT').textContent = t; $('relicD').textContent = d; el.style.setProperty('--c', COL[a === 'DJ' ? 'D' : a]); el.classList.add('on'); clearTimeout(relicCard.t); relicCard.t = setTimeout(() => el.classList.remove('on'), 3600); }

/* ───────── 적 ───────── */
function stepFoes(dt){
  P.ritNear = false;
  for(const f of foes){
    if(f.dead) continue; f.t += dt; f.flash -= dt;
    if(f.bellT > 0){ f.bellT -= dt; continue; } // 울림 종에 얼어붙어 꼼짝 못 해요(닿아도 안 아파요)
    const dx = P.x - f.x, adx = Math.abs(dx);
    if(f.shellT > 0){ f.shellT -= dt; if(f.shellT <= 0) f.shell = true; }
    if(f.sp0 == null) f.sp0 = f.sp; f.tempo = tempoNear(f); f.sp = f.sp0 * (f.tempo ? TEMPO_K : 1);
    if(f.fly){
      if(f.k === 'l'){ // 약음기 나방: 팔랑팔랑 떠 있다가 가까우면 회색 고리를 그리고 가루를 뿜어요. 고리 안이면 3초 동안 G·A·E현이 막혀요
        if(f.stun > 0){ f.stun -= dt; if(f.state === 'tele') f.state = 'walk'; }
        f.face = Math.sign(dx) || 1; f.cd = (f.cd ?? 1.5) - dt;
        if(f.state === 'walk'){ f.x = f.hx + Math.sin(f.t * .7) * 1.6; f.y = f.hy + Math.sin(f.t * 2.6) * .35;
          if(f.cd <= 0 && !(f.stun > 0) && muteDist(f) < MUTE_R + 1.2 && P.dead <= 0){ f.state = 'tele'; f.st = MUTE_WARN; f.inR = muteDist(f) < MUTE_R + .2; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; f.y = f.hy + Math.sin(f.t * 9) * .12; if(muteDist(f) < MUTE_R + .2) f.inR = true;
          if(f.st <= 0){ f.state = 'walk'; f.cd = MUTE_CD; rings.push({x:f.x, y:f.y - .35, r:.4, R:MUTE_R, c:'#AEAEB2', l:.35, max:.35}); burst(f.x, f.y - .35, ['#C7C7CC', '#8E8E93', '#FFFFFF'], 16, 4);
            if(P.dead <= 0 && muteDist(f) < MUTE_R){ st.muteT = MUTE_T; save.stats.muted = (save.stats.muted || 0) + 1; texts.push({x:P.x, y:P.y - 2, s:'쉿! 현이 3초 막혀요', c:'#D1D1D6', t:.9}); }
            else if(f.inR && P.dead <= 0){ save.stats.muteDodge = (save.stats.muteDodge || 0) + 1; if(save.stats.muteDodge >= 15) grant('muteDodge15'); texts.push({x:P.x, y:P.y - 1.9, s:'가루 피하기!', c:'#D1D1D6', t:.7}); } } }
        if(!save.seenTip.mt && adx < 9 && !st.weekly) tip('mt');
      } else       if(f.k === 'y'){ // 트릴 벌: 둥실 떠 있다가 가까우면 가슴 높이로 내려와 떨고, 좌우로 긴 음파 줄을 그어요. 뛰어서 넘어요
        if(f.stun > 0){ f.stun -= dt; f.state = 'walk'; }
        f.face = Math.sign(dx) || 1; f.cd = (f.cd ?? 1) - dt;
        if(f.state === 'walk'){ f.x = f.hx + Math.sin(f.t * .9) * 1.4; f.y += (f.hy + Math.sin(f.t * 3) * .3 - f.y) * Math.min(1, dt * 3);
          if(f.cd <= 0 && adx < TRILL_LEN - .5 && P.y - f.hy > -.5 && P.y - f.hy < 5 && P.dead <= 0){ f.state = 'tele'; f.st = TRILL_WARN; f.by = clamp(P.y - .75, f.hy - .5, f.hy + 4.2); f.hitP = false; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; f.y += (f.by + .4 - f.y) * Math.min(1, dt * 8); f.x += Math.sin(f.t * 70) * .02; if(f.st <= 0){ f.state = 'buzz'; f.st = TRILL_T; f.inR = Math.abs(P.x - f.x) < TRILL_LEN; if(actx && save.set.sfx && adx < 12){ tone(988, .08, 'square', .04); tone(1175, .08, 'square', .04, .08); } } }
        else if(f.state === 'buzz'){ f.st -= dt;
          if(P.dead <= 0 && Math.abs(P.x - f.x) < TRILL_LEN && P.y - 1.3 < f.by && P.y > f.by){ if(P.inv <= 0){ f.hitP = true; hurtP(1, f.x); } }
          if(f.st <= 0){ f.state = 'rise'; f.cd = TRILL_CD; if(!f.hitP && f.inR && Math.abs(P.x - f.x) < TRILL_LEN){ save.stats.trillJump = (save.stats.trillJump || 0) + 1; if(save.stats.trillJump >= 15) grant('trill15'); texts.push({x:P.x, y:P.y - 1.9, s:'음파 넘기!', c:'#E0A800', t:.7}); } } }
        else if(f.state === 'rise'){ f.y += (f.hy - f.y) * Math.min(1, dt * 2.5); if(Math.abs(f.y - f.hy) < .15) f.state = 'walk'; }
        if(!save.seenTip.tr && adx < 9 && !st.weekly) tip('tr');
      } else if(f.k === 'W'){ // 다운보우 박쥐: 내 머리 위로 따라와 떨다가(예고) 아래로 침을 툭
        f.y = f.hy + Math.sin(f.t * 3) * .25; if(f.stun > 0) f.stun -= dt; if(f.cd > 0) f.cd -= dt;
        if(f.state === 'aim'){ f.st -= dt; if(f.st <= 0 && !(f.stun > 0)){ f.state = 'walk'; f.cd = DBOW_CD; f.dbHit = false; const ft = Math.max(.15, (P.y - .6 - f.y) / DBOW_V); shots.push({x:f.x, y:f.y + .1, vx:Math.max(-3, Math.min(3, (P.x - f.x) / ft)), vy:DBOW_V, life:2.5, dmg:1, foe:true, dbow:f}); if(actx && save.set.sfx) tone(392, .08, 'square', .04); } }
        else if(!(f.stun > 0)){ const tx = Math.max(f.hx - DBOW_LEASH, Math.min(f.hx + DBOW_LEASH, P.x)); if(adx < 12) f.x += Math.sign(tx - f.x) * Math.min(Math.abs(tx - f.x), DBOW_SP * dt); if(adx < 12 && P.dead <= 0){ const ty = P.y - 3.6; if(tileAt(Math.floor(f.x), Math.floor(ty)) === ' ' && tileAt(Math.floor(f.x), Math.floor(ty) - 1) === ' ') f.hy += Math.sign(ty - f.hy) * Math.min(Math.abs(ty - f.hy), 2 * dt); } f.face = Math.sign(dx) || 1;
          if(!(f.cd > 0) && Math.abs(P.x - f.x) < .9 && P.y > f.y + 1 && P.y - f.y < 9 && P.dead <= 0){ f.state = 'aim'; f.st = DBOW_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1, s:'⊓', c:'#7A5CFF', t:.5}); } }
        if(!save.seenTip.db && adx < 10 && !st.weekly) tip('db');
      } else if(f.k === 'd'){ // 셋잇단 반딧불: 둥실 떠 있다 가까우면 반짝(예고) → 부채꼴 음표 세 발
        f.y = f.hy + Math.sin(f.t * 2.6) * .4; f.x = f.hx + Math.sin(f.t * .8) * 1.4; f.face = Math.sign(dx) || 1; if(f.stun > 0) f.stun -= dt; if(f.cd > 0) f.cd -= dt;
        if(f.tripChk > 0){ f.tripChk -= dt; if(f.tripChk <= 0 && !f.tripHit && P.dead <= 0 && adx < 12){ save.stats.tripDodge = (save.stats.tripDodge || 0) + 1; if(save.stats.tripDodge >= 15) grant('tripDodge15'); texts.push({x:P.x, y:P.y - 2, s:'셋 다 피함!', c:'#E8B400', t:.6}); } }
        if(f.state === 'aim'){ f.st -= dt; if(f.st <= 0 && !(f.stun > 0)){ f.state = 'walk'; f.cd = TRIP_CD; f.tripHit = false; f.tripChk = 2.2; for(const o of [-TRIP_A, 0, TRIP_A]){ const a = f.aim + o; shots.push({x:f.x, y:f.y - .4, vx:Math.cos(a) * TRIP_V, vy:Math.sin(a) * TRIP_V, life:2.2, dmg:1, foe:true, trip:f}); } sfx('warn'); } }
        else if(!(f.cd > 0) && !(f.stun > 0) && adx < 7.5 && Math.abs(P.y - f.y) < 5 && P.dead <= 0){ f.state = 'aim'; f.st = TRIP_WARN; f.aim = Math.atan2((P.y - .7) - (f.y - .4), P.x - f.x); }
        if(!save.seenTip.tp && adx < 10 && !st.weekly) tip('tp');
      } else if(f.k === 'f'){ // 피아니시모 방패 요정: 둥실 떠서 가까운 적 하나에 분홍 거품을 씌워요
        f.y = f.hy + Math.sin(f.t * 2.2) * .35; f.x = f.hx + Math.sin(f.t * .7) * 1.2; f.face = Math.sign(dx) || 1; if(f.stun > 0) f.stun -= dt; if(f.ppCd > 0) f.ppCd -= dt;
        if(f.ward && (f.ward.dead || Math.abs(f.ward.x - f.x) > PP_R + 3)){ if(!f.ward.dead) f.ward.ppBy = null; f.ward = null; }
        if(!f.ward && !(f.ppCd > 0)){ let best = null, bd = PP_R; for(const o of foes){ if(o.dead || o === f || 'nzaf'.includes(o.k) || o.ppBy) continue; const dd = Math.hypot(o.x - f.x, o.y - f.y); if(dd < bd){ bd = dd; best = o; } }
          if(best){ f.ward = best; best.ppBy = f; texts.push({x:best.x, y:best.y - 1.4, s:'pp', c:'#E0559A', t:.6}); save.stats.ppWards = (save.stats.ppWards || 0) + 1; } }
        if(!save.seenTip.pf && adx < 10 && !st.weekly) tip('pf');
      } else if(f.k === 'a'){ // 리타르단도 구름: 둥실 떠서 둘레 RIT_R칸 안의 나를 느리게 해요
        f.y = f.hy + Math.sin(f.t * 1.6) * .3; f.x = f.hx + Math.sin(f.t * .5) * 1; f.face = Math.sign(dx) || 1; if(f.stun > 0) f.stun -= dt;
        if(P.dead <= 0 && Math.hypot(P.x - f.x, (P.y - .7) - (f.y - .3)) < RIT_R){ P.ritNear = true; save.stats.ritT = (save.stats.ritT || 0) + dt; }
        if(!save.seenTip.rt && adx < 10 && !st.weekly) tip('rt');
      } else if(f.k === 'z'){ // 템포 지휘봉 요정: 제자리에서 둥실, 지휘봉을 흔들어요
        f.y = f.hy + Math.sin(f.t * 2) * .35; f.x = f.hx + Math.sin(f.t * .8) * 1.2; f.face = Math.sign(dx) || 1; if(f.stun > 0) f.stun -= dt;
        if(!save.seenTip.tz && adx < 10 && !st.weekly) tip('tz');
      } else if(f.k === 'r'){ // 현 거미: 실에 매달려 흔들리다가 아래로 지나가면 툭 떨어져요
        if(f.state === 'hang'){ f.y = f.hy + Math.sin(f.t * 2.2) * .3; if(adx < 2.2 && P.y > f.y + .3 && P.dead <= 0){ f.state = 'tele'; f.st = .28; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; f.x = f.hx + Math.sin(f.t * 60) * .05; if(f.st <= 0){ f.state = 'drop'; f.x = f.hx; } }
        else if(f.state === 'drop'){ f.y += 16 * dt; if(f.y >= f.gy - .2){ f.y = f.gy - .2; f.state = 'rest'; f.st = .7; rings.push({x:f.x, y:f.y, r:.2, R:1, c:'#B9A6FF', l:.25, max:.25}); } }
        else if(f.state === 'rest'){ f.st -= dt; if(f.st <= 0) f.state = 'climb'; }
        else if(f.state === 'climb'){ f.y -= 3.2 * dt; if(f.y <= f.hy){ f.y = f.hy; f.state = 'hang'; } }
        f.face = Math.sign(dx) || -1;
      } else if(f.k === 'p'){ // 부리 찌르레기: 높이 맴돌다 겨누면(부리 번쩍) 곧게 내리꽂혀요. 땅에 꽂히면 잠깐 못 움직여요
        if(f.state === 'walk'){ f.x += f.vx * dt; f.y = f.hy - .6 + Math.sin(f.t * 2.4) * .4; if(Math.abs(f.x - f.hx) > 3.5) f.vx = -f.vx; f.st -= dt;
          if(f.st <= 0 && adx < 5 && P.y > f.y + 1 && P.y - f.y < 8 && P.dead <= 0){ f.state = 'tele'; f.st = .5; f.tx = P.x; f.ty = P.y - .3; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; f.tx = lerp(f.tx, P.x, dt * 2); if(f.st <= 0){ const ddx = f.tx - f.x, ddy = f.ty - f.y, d = Math.hypot(ddx, ddy) || 1; f.dvx = ddx / d * 15; f.dvy = ddy / d * 15; f.state = 'dive'; f.st = 1.1; } }
        else if(f.state === 'dive'){ f.st -= dt; f.x += f.dvx * dt; f.y += f.dvy * dt;
          if(solidCh(tileAt(Math.floor(f.x), Math.floor(f.y))) || f.st <= 0){ if(solidCh(tileAt(Math.floor(f.x), Math.floor(f.y)))) f.y = Math.floor(f.y) - .05; f.state = 'stuck'; f.st = 1.4; f.stun = 1.4; rings.push({x:f.x, y:f.y, r:.2, R:1.1, c:'#FFD27A', l:.25, max:.25}); burst(f.x, f.y, ['#E8D6B0', '#FFFFFF'], 8, 3); } }
        else if(f.state === 'stuck'){ f.st -= dt; f.stun = f.st; f.x += Math.sin(f.t * 40) * .004; if(f.st <= 0){ f.state = 'back'; f.stun = 0; } }
        else if(f.state === 'back'){ f.x = lerp(f.x, f.hx, dt * 1.6); f.y = lerp(f.y, f.hy - .6, dt * 1.6); if(Math.abs(f.y - (f.hy - .6)) < .25){ f.state = 'walk'; f.st = 1.2; } }
        f.face = f.state === 'walk' ? (Math.sign(f.vx) || -1) : (Math.sign((f.tx || P.x) - f.x) || -1);
        if(!save.seenTip.p && adx < 9 && !st.weekly) tip('p');
      } else if(f.k === 'u'){ // 울림 해파리: 둥실 떠다니다 몸이 빛나면 둥근 음파를 내뿜어요. A 공명이면 톡 터져요
        f.x = f.hx + Math.sin(f.t * .7) * 1.2; f.y = f.hy + Math.sin(f.t * 1.3) * .6; f.face = Math.sign(dx) || -1;
        const pd = Math.hypot(P.x - f.x, P.y - .7 - (f.y - .45));
        if(f.state === 'walk'){ f.st += dt; if(f.st > 2.4 && pd < 8 && P.dead <= 0){ f.state = 'tele'; f.st = .6; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; if(f.st <= 0){ f.state = 'walk'; f.st = 0; rings.push({x:f.x, y:f.y - .45, r:.3, R:JELLY_R, c:'#7FE0FF', l:.4, max:.4, big:true}); burst(f.x, f.y - .45, ['#BFF3FF', '#FFFFFF'], 10, 3);
          if(pd < JELLY_R + .2 && P.dead <= 0) hurtP(1, f.x); else if(pd < JELLY_R + 2.2){ save.stats.jellyDodge = (save.stats.jellyDodge || 0) + 1; } } }
        if(!save.seenTip.u && Math.abs(dx) < 9 && !st.weekly) tip('u');
      } else if(f.k === 'g'){ // 쉼표 유령: 박자에 맞춰 나타났다(단단) 사라졌다(쉼표) 해요. 사라졌을 땐 맞지도 않고 다치게도 안 해요
        const sol = ghostSolid(f); if(sol && !f.wasSolid) f.solidAt = T; f.wasSolid = sol;
        const want = Math.sign(P.x - f.x) || 1, near = adx < 10 && P.dead <= 0; f.vx += ((near ? want : (Math.abs(f.x - f.hx) > 4 ? Math.sign(f.hx - f.x) : Math.sign(f.vx) || 1)) * f.sp - f.vx) * Math.min(1, dt * 2);
        f.x += f.vx * dt * (sol ? 1 : .6); const ty = near ? Math.min(f.hy, P.y - 1.2) : f.hy; f.y += (ty + Math.sin(f.t * 2.2) * .3 - f.y) * Math.min(1, dt * 1.5); f.face = Math.sign(f.vx) || -1;
        if(!save.seenTip.gh && adx < 9 && !st.weekly) tip('gh');
      } else if(f.k === 'v'){ // 소리굽쇠 나비: 높이 오가다 바로 위에 오면 굽쇠를 울려 불협 음표를 떨어뜨려요. 화살 한 방이면 떨어져요
        f.x += f.vx * dt; f.y = f.hy - 1.4 + Math.sin(f.t * 2.6) * .35; if(Math.abs(f.x - f.hx) > 4.5) f.vx = -f.vx; f.face = Math.sign(f.vx) || -1; f.st -= dt;
        if(f.state === 'walk' && f.st <= 0 && adx < 1.6 && P.y > f.y + 1 && P.y - f.y < 9 && P.dead <= 0){ f.state = 'tele'; f.st = .45; sfx('warn'); }
        else if(f.state === 'tele'){ f.vx *= .9; if(f.st <= 0){ f.state = 'walk'; f.st = 2.2; f.vx = (Math.sign(f.vx) || 1) * f.sp; shots.push({x:f.x, y:f.y + .2, vx:0, vy:6.5, life:2.4, dmg:1, foe:true, note:true}); f.drops = (f.drops || 0) + 1; if(actx && save.set.sfx){ tone(880, .25, 'sine', .04); tone(932, .25, 'sine', .03); } } }
        if(!save.seenTip.v && adx < 9 && !st.weekly) tip('v');
      } else if(f.k === 'b'){ // 박쥐: 사인파로 날다가 내리꽂혀요
        if(f.state === 'walk'){ f.x += f.vx * dt; f.y = f.hy + Math.sin(f.t * 3) * .8; if(Math.abs(f.x - f.hx) > 3) f.vx = -f.vx; if(adx < 6 && Math.abs(P.y - f.y) < 6 && P.dead <= 0){ f.state = 'swoop'; f.st = 0; f.tx = P.x; f.ty = P.y - .6; } }
        else { f.st += dt; const k = Math.min(1, f.st / .9); f.x = lerp(f.x, f.tx, dt * 3); f.y = lerp(f.y, f.ty, dt * 3); if(f.st > 1.4){ f.state = 'back'; } }
        if(f.state === 'back'){ f.x = lerp(f.x, f.hx, dt * 2); f.y = lerp(f.y, f.hy, dt * 2); if(Math.abs(f.y - f.hy) < .2) f.state = 'walk'; }
        f.face = Math.sign(f.vx) || -1;
      } else { // 정령: 떠다니며 느린 불협 구슬
        f.y = f.hy + Math.sin(f.t * 1.6) * .4; f.face = Math.sign(dx) || 1;
        f.st += dt; if(f.st > 2.6 && adx < 9 && P.dead <= 0){ f.st = 0; const d = Math.hypot(dx, P.y - .7 - f.y) || 1; shots.push({x:f.x, y:f.y - .4, vx:dx / d * 5.5, vy:(P.y - .7 - f.y) / d * 5.5, life:3, dmg:1, foe:true}); sfx('warn'); }
      }
    } else {
      f.vy = Math.min(20, f.vy + 50 * dt);
      if(f.k === 'w'){ // 늑대: 눈이 빛나면 돌진
        if(f.state === 'walk' && adx < 7 && Math.abs(P.y - f.y) < 1.5 && P.dead <= 0){ f.state = 'tele'; f.st = .55; f.face = Math.sign(dx); f.vx = 0; sfx('warn'); }
        else if(f.state === 'tele'){ f.st -= dt; f.vx = 0; if(f.st <= 0){ f.state = 'dash'; f.st = .7; f.vx = f.face * 11; } }
        else if(f.state === 'dash'){ f.st -= dt; if(f.st <= 0){ f.state = 'rest'; f.st = .8; f.vx = 0; } }
        else if(f.state === 'rest'){ f.st -= dt; f.vx *= .9; if(f.st <= 0) f.state = 'walk'; }
        if(f.state === 'walk'){ f.vx = Math.sign(f.vx || 1) * f.sp; }
      } else if(f.k === 'k'){ // 북 두꺼비: 배를 부풀렸다가 땅을 울려요. A 공명으로 뒤집혀요
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'walk'){ f.vx = Math.sign(f.vx || 1) * f.sp; f.st += dt; if(f.st > 2.6 && adx < 11 && Math.abs(P.y - f.y) < 5 && P.dead <= 0 && f.onG){ f.state = 'puff'; f.st = 0; f.vx = 0; f.face = Math.sign(dx) || f.face; sfx('warn'); } }
        else if(f.state === 'puff'){ f.vx = 0; f.st += dt; if(f.st > .7){ f.state = 'walk'; f.st = 0; for(const dir of [-1, 1]) quakes.push({x:f.x + dir * .6, y:f.y, dir, life:1.5, max:1.5}); rings.push({x:f.x, y:f.y - .2, r:.3, R:1.8, c:'#FF9F43', l:.35, max:.35}); shake = Math.max(shake, .15); sfx('timp'); } }
      } else if(f.k === 'n'){ // 다 카포 꽃: 제자리에서 피어 5초마다 근처 무덤 하나를 다시 일으켜요(되살린 적은 다시 못 살려요)
        f.vx = 0; f.face = Math.sign(dx) || -1; if(f.stun > 0){ f.stun -= dt; f.state = 'walk'; }
        else if(f.state === 'walk'){ f.st += dt; const gv = (L.graves || []).find(g => Math.abs(g.x - f.x) < DC_R && T - g.t > .8); if(f.st >= DC_CD && gv){ f.state = 'tele'; f.st = DC_T; f.gv = gv; sfx('warn'); } }
        else if(f.state === 'tele'){ f.st -= dt; if(f.st <= 0){ const gv = f.gv; f.state = 'walk'; f.st = 0; if(gv && L.graves.includes(gv)){ L.graves.splice(L.graves.indexOf(gv), 1); spawn(gv.k, gv.x, gv.y); const nf = foes[foes.length - 1]; nf.dc = true; nf.hp = Math.max(1, Math.ceil(nf.max / 2)); f.revived = (f.revived || 0) + 1; save.stats.dcRevives = (save.stats.dcRevives || 0) + 1;
          rings.push({x:gv.x, y:gv.y - .5, r:.2, R:1.4, c:'#7CFFB2', l:.45, max:.45}); burst(gv.x, gv.y - .5, ['#7CFFB2', '#FFFFFF'], 14, 4); texts.push({x:gv.x, y:gv.y - 1.6, s:'𝄊 D.C.', c:'#3DD68C', t:.9}); } } }
        if(!save.seenTip.dc && adx < 10 && !st.weekly) tip('dc');
      } else if(f.k === 'm'){ // 음표 두더지: 땅속에 숨어 있다가 가까이 오면 고개를 내밀고 음표를 던져요. 숨었을 땐 안 맞아요
        f.vx = 0;
        if(f.stun > 0){ f.stun -= dt; f.state = 'up'; f.st = Math.max(f.st, .3); }
        else if(f.state === 'walk' || f.state === 'hide'){ f.state = 'hide'; f.st -= dt; if(f.st <= 0 && adx < 6.5 && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'peek'; f.st = .55; sfx('warn'); } }
        else if(f.state === 'peek'){ f.st -= dt; if(Math.random() < dt * 20) burst(f.x + (Math.random() - .5) * .8, f.y - .05, ['#B08A5A', '#8A6A44'], 1, 2); if(f.st <= 0){ f.state = 'up'; f.st = 1.6; f.threw = false; } }
        else if(f.state === 'up'){ f.st -= dt; f.face = Math.sign(dx) || f.face;
          if(!f.threw && f.st < 1.15 && P.dead <= 0){ f.threw = true; const tx = P.x - f.x, ty = P.y - .7 - (f.y - .7), d = Math.hypot(tx, ty) || 1; shots.push({x:f.x, y:f.y - .7, vx:tx / d * 6.5, vy:ty / d * 6.5, life:2.4, dmg:1, foe:true}); sfx('warn'); }
          if(f.st <= 0){ f.state = 'hide'; f.st = 1.8; if(!f.hitUp) { save.stats.moleDodge = (save.stats.moleDodge || 0) + 1; } f.hitUp = false; } }
        if(!save.seenTip.m && adx < 9 && !st.weekly) tip('m');
      } else if(f.k === 'h'){ // 통통 북공: 제자리에서 높이 튀며 오가요. 튈 때 밑으로 빠져나가거나 A현 공명으로 멈춰요
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.onG) f.vy = 0; }
        else { f.vx = Math.sign(f.vx || -f.face || 1) * f.sp; if(f.onG && f.vy >= 0){ const ax = Math.floor(f.x + Math.sign(f.vx) * 1.4), ay = Math.floor(f.y + .1), ch = tileAt(ax, ay); if(!(solidCh(ch) || ch === '=') || tileAt(ax, ay - 1) === '^' || solidCh(tileAt(ax, ay - 1))) f.vx = -f.vx; f.vy = -16; f.sq = .18; if(adx < 10 && actx && save.set.sfx) tone(150 + (f.x * 37 % 5) * 20, .12, 'sine', .05); burst(f.x, f.y, ['rgba(255,255,255,.6)'], 3, 1.5); } }
        f.sq = Math.max(0, (f.sq || 0) - dt);
        if(P.dead <= 0 && f.y < P.y - 1.5 && Math.abs(f.x - P.x) < .45){ if(!f.under){ f.under = true; save.stats.bounceUnder = (save.stats.bounceUnder || 0) + 1; if(save.stats.bounceUnder >= 10) grant('under10'); texts.push({x:P.x, y:P.y - 1.8, s:'쏙 빠져나왔어요', c:'#FFB0C8', t:.7}); } }
        else if(Math.abs(f.x - P.x) > 1.6) f.under = false;
        if(!save.seenTip.hb && adx < 9 && !st.weekly) tip('hb');
      } else if(f.k === 'Q'){ // 글리산도 뱀: 기다가 몸을 말고(예고) → 내 쪽으로 미끄러지듯 쭉 돌진
        if(f.cd > 0) f.cd -= dt;
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'coil'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'slide'; f.st = GLISS_T; f.gHp = P.hp; f.gOver = false; sfx('crystal'); } }
        else if(f.state === 'slide'){ f.vx = f.gdir * GLISS_V; f.st -= dt; if(P.dead <= 0 && Math.abs(P.x - f.x) < 1 && P.y < f.y - .6) f.gOver = true; if(Math.random() < dt * 30) burst(f.x - f.gdir * .4, f.y - .1, ['#B48CFF', '#FFFFFF'], 1, 1.5);
          if(f.st <= 0){ f.state = 'walk'; f.cd = GLISS_CD; f.vx = f.gdir * f.sp; if(f.gOver && P.hp >= f.gHp && P.dead <= 0){ save.stats.glissJump = (save.stats.glissJump || 0) + 1; if(save.stats.glissJump >= 15) grant('glissJump15'); texts.push({x:P.x, y:P.y - 2, s:'글리산도 넘기!', c:'#8A5CFF', t:.7}); } } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < GLISS_NEAR && adx > 1.2 && Math.abs(P.y - f.y) < 1.6 && P.dead <= 0){ f.state = 'coil'; f.st = GLISS_WARN; f.gdir = Math.sign(dx) || 1; f.face = f.gdir; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.1, s:'gliss.', c:'#8A5CFF', t:.6}); } }
        if(!save.seenTip.gs && adx < 9 && !st.weekly) tip('gs');
      } else if(f.k === 'P'){ // 수비토 카멜레온: 숨어 있다 가까우면 갑자기 나타나(예고) → 혀를 쭉. 뛰어넘으면 피해요
        f.vx = 0; if(f.cd > 0) f.cd -= dt; if(f.tgT > 0) f.tgT -= dt; if(!f.state || f.state === 'walk') f.state = 'hide';
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0 && f.state === 'show') f.state = 'idle'; }
        else if(f.state === 'show'){ f.st -= dt; if(f.st <= 0){ f.state = 'idle'; f.cd = SUB_CD; f.tgT = SUB_T; sfx('clang');
            const ax = (P.x - f.x) * f.face, inY = Math.abs((P.y - .4) - (f.y - .4)) < .75;
            if(P.dead <= 0 && ax > -.4 && ax < SUB_LEN && inY){ if(P.inv <= 0){ hurtP(1, f.x); save.stats.subHits = (save.stats.subHits || 0) + 1; } }
            else if(P.dead <= 0 && Math.abs(P.x - f.x) < SUB_LEN + 1.5){ save.stats.subDodge = (save.stats.subDodge || 0) + 1; if(save.stats.subDodge >= 15) grant('subDodge15'); texts.push({x:P.x, y:P.y - 1.9, s:'혀 피했어요!', c:'#3FA34D', t:.6}); } } }
        else if(f.state === 'idle'){ if(!(f.cd > 0) && adx > SUB_HIDE) f.state = 'hide'; else if(!(f.cd > 0) && adx < SUB_NEAR + 1 && Math.abs(P.y - f.y) < 2 && P.dead <= 0){ f.state = 'show'; f.st = SUB_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.3, s:'sub.!', c:'#3FA34D', t:.5}); } }
        else if(f.state === 'hide'){ if(adx < SUB_NEAR && Math.abs(P.y - f.y) < 2 && P.dead <= 0){ f.state = 'show'; f.st = SUB_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); burst(f.x, f.y - .4, ['#3FA34D', '#C8F2A0'], 8, 3); texts.push({x:f.x, y:f.y - 1.3, s:'sub.!', c:'#3FA34D', t:.5}); } }
        if(!save.seenTip.sb && f.state !== 'hide' && adx < 9 && !st.weekly) tip('sb');
      } else if(f.k === 'N'){ // 마르카토 덩굴: 제자리에서 내 발밑에 ^ 표시 → 가시가 솟아요
        f.vx = 0; if(f.cd > 0) f.cd -= dt; if(f.spT > 0) f.spT -= dt;
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0 && f.state !== 'mark') f.state = 'idle'; }
        else if(f.state === 'mark'){ f.st -= dt; if(MAR_WARN - f.st < MAR_FOLLOW && P.dead <= 0){ f.mx = P.x; f.mg = marGround(P.x); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = MAR_CD; f.spT = .35; burst(f.mx, f.mg - .4, ['#2E8C46', '#A8E07A', '#FFFFFF'], 14, 4); sfx('clang'); shake = Math.max(shake, .12);
            const inX = Math.abs(P.x - f.mx) < MAR_R + .25, inY = P.y > f.mg - MAR_H - .2 && P.y < f.mg + .6;
            if(P.dead <= 0 && inX && inY){ if(P.inv <= 0){ hurtP(1, f.mx); save.stats.marcHits = (save.stats.marcHits || 0) + 1; } }
            else if(P.dead <= 0 && Math.abs(P.x - f.mx) < 4){ save.stats.marcDodge = (save.stats.marcDodge || 0) + 1; if(save.stats.marcDodge >= 15) grant('marcDodge15'); texts.push({x:P.x, y:P.y - 1.9, s:'가시 비켰어요!', c:'#2E8C46', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < MAR_NEAR && Math.abs(P.y - f.y) < 5 && P.dead <= 0){ f.state = 'mark'; f.st = MAR_WARN; f.mx = P.x; f.mg = marGround(P.x); sfx('warn'); texts.push({x:f.x, y:f.y - 1.5, s:'^ marc.', c:'#2E8C46', t:.6}); } }
        if(!save.seenTip.mc && adx < 9 && !st.weekly) tip('mc');
      } else if(f.k === 'Y'){ // 크레셴도 고슴도치: 점점 부풀다(예고) → 가시 다섯 개를 분수처럼 위로
        if(f.cd > 0) f.cd -= dt;
        if(f.crChk > 0){ f.crChk -= dt; if(f.crChk <= 0 && !f.crHit && f.crNear && P.dead <= 0){ save.stats.crescDodge = (save.stats.crescDodge || 0) + 1; if(save.stats.crescDodge >= 15) grant('crescDodge15'); texts.push({x:P.x, y:P.y - 2, s:'가시 비 피하기!', c:'#8A5A2B', t:.6}); } }
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'swell'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'walk'; f.cd = CRESC_CD; f.vx = f.face * f.sp; f.crHit = false; f.crChk = 2.4; f.crNear = Math.abs(P.x - f.x) < 8 && P.dead <= 0;
            for(let i = 0; i < CRESC_N; i++){ const a = -Math.PI * (.85 - .7 * i / (CRESC_N - 1)); shots.push({x:f.x, y:f.y - .8, vx:Math.cos(a) * CRESC_V, vy:Math.sin(a) * CRESC_V, g:CRESC_G, life:2.6, dmg:1, foe:true, cresc:f}); }
            burst(f.x, f.y - .6, ['#8A5A2B', '#E8C08A', '#FFFFFF'], 12, 3.5); if(actx && save.set.sfx){ tone(523, .06, 'triangle', .05); tone(659, .06, 'triangle', .05, .06); tone(784, .1, 'triangle', .05, .12); } } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < CRESC_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'swell'; f.st = CRESC_WARN; f.face = Math.sign(dx) || 1; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.4, s:'cresc. <', c:'#8A5A2B', t:.7}); } }
        if(!save.seenTip.hg && adx < 9 && !st.weekly) tip('hg');
      } else if(f.k === 'S'){ // 소토 보체 부엉이: 'sotto voce' 예고 → 내 쪽으로 벌어지는 소리 쐐기(곁은 머리 위만, 멀수록 땅까지)
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'blast'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'blast'; f.st = SV_T; f.svHit = false; save.stats.sottoCasts = (save.stats.sottoCasts || 0) + 1; sfx('wave'); } }
        else if(f.state === 'blast'){ f.st -= dt; if(!f.svHit && sottoHitP(f)){ f.svHit = true; save.stats.sottoHits = (save.stats.sottoHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'우우웅!', c:'#5F3DC4', t:.6}); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = SV_CD; if(!f.svHit && f.svNear && P.dead <= 0){ save.stats.sottoDodge = (save.stats.sottoDodge || 0) + 1; if(save.stats.sottoDodge >= 15) grant('sottoDodge15'); texts.push({x:P.x, y:P.y - 2, s:'소리를 피했어요!', c:'#2B8A3E', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < SV_NEAR && adx > .8 && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.sv = Math.sign(dx) || 1; f.face = f.sv; f.state = 'wind'; f.st = SV_WARN; f.svNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'sotto voce', c:'#5F3DC4', t:.7}); } }
        if(!save.seenTip.sv && adx < 9 && !st.weekly) tip('sv');
      } else if(f.k === '4'){ // 볼란테 제비: 'volante' 예고 → 1.4초 높이 맴돌기, 끝날 때 곁에서 공중이면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'swoop'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'swoop'; f.vl = VL_T; save.stats.swallowCasts = (save.stats.swallowCasts || 0) + 1; } }
        else if(f.state === 'swoop'){ f.vl -= dt; if(Math.random() < dt * 4) burst(f.x, f.y - 1.4, ['#A5D8FF', '#FFFFFF'], 2, 1.2);
          if(f.vl <= 0){ f.state = 'idle'; f.cd = VL_CD; burst(f.x, f.y - .9, ['#1C7ED6', '#A5D8FF', '#FFFFFF'], 10, 4); if(swallowIn(f) && P.dead <= 0){ if(!P.onG){ save.stats.swallowHits = (save.stats.swallowHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'공중에서 낚아챘어요', c:'#1C7ED6', t:.7}); burst(P.x, P.y - .6, ['#4DABF7', '#FFFFFF'], 10, 3); } else { save.stats.swallowLow = (save.stats.swallowLow || 0) + 1; if(save.stats.swallowLow >= 15) grant('swallowLow15'); texts.push({x:P.x, y:P.y - 2, s:'낮게 엎드려 피했어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < VL_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = VL_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'volante', c:'#1C7ED6', t:.7}); } }
        if(!save.seenTip.sw && adx < 9 && !st.weekly) tip('sw');
      } else if(f.k === '3'){ // 콘 모토 치타: 'con moto' 예고 → 1.6초 웅크림, 끝날 때 곁에서 달리고 있지 않으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'crouch'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'crouch'; f.cm = CM_T; save.stats.motoCasts = (save.stats.motoCasts || 0) + 1; } }
        else if(f.state === 'crouch'){ f.cm -= dt; if(Math.random() < dt * 4) burst(f.x, f.y - .2, ['#FFD8A8', '#FFE8CC'], 2, 1.2);
          if(f.cm <= 0){ f.state = 'idle'; f.cd = CM_CD; burst(f.x, f.y - .5, ['#FD7E14', '#FFE8CC', '#FFFFFF'], 10, 4); if(motoIn(f) && P.dead <= 0){ if(Math.abs(P.vx) < CM_V){ save.stats.motoHits = (save.stats.motoHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'멈춰 있다 할퀴었어요', c:'#E8590C', t:.7}); burst(P.x, P.y - .6, ['#FD7E14', '#FFFFFF'], 10, 3); } else { save.stats.motoRun = (save.stats.motoRun || 0) + 1; if(save.stats.motoRun >= 15) grant('motoRun15'); texts.push({x:P.x, y:P.y - 2, s:'달려서 피했어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < CM_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = CM_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'con moto', c:'#E8590C', t:.7}); } }
        if(!save.seenTip.cm && adx < 9 && !st.weekly) tip('cm');
      } else if(f.k === '2'){ // 레지에로 나비: 'leggiero' 예고 → 1.4초 날갯짓, 끝날 때 땅에 서 있으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'flap'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'flap'; f.lg = LG_T; save.stats.legCasts = (save.stats.legCasts || 0) + 1; } }
        else if(f.state === 'flap'){ f.lg -= dt; if(Math.random() < dt * 5) burst(f.x, f.y - .9, ['#E599F7', '#F3D9FA'], 2, 1.5);
          if(f.lg <= 0){ f.state = 'idle'; f.cd = LG_CD; burst(f.x, f.y - .4, ['#CC5DE8', '#F3D9FA', '#FFFFFF'], 10, 4); if(legIn(f) && P.dead <= 0){ if(P.onG){ save.stats.legHits = (save.stats.legHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'바람에 휩쓸렸어요', c:'#AE3EC9', t:.7}); burst(P.x, P.y - .6, ['#E599F7', '#FFFFFF'], 10, 3); } else { save.stats.legAir = (save.stats.legAir || 0) + 1; if(save.stats.legAir >= 15) grant('legAir15'); texts.push({x:P.x, y:P.y - 2, s:'사뿐히 피했어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < LG_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = LG_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'leggiero', c:'#AE3EC9', t:.7}); } }
        if(!save.seenTip.lz && adx < 9 && !st.weekly) tip('lz');
      } else if(f.k === '%'){ // 브릴란테 까치: 'brillante' 예고 → 내 양옆에 반짝이 둘, 2초 안에 못 닿으면 쪼임
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'gleam'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'gleam'; f.bi = BI_T; f.biGot = false; f.bri = magpieSpots(); save.stats.magpieCasts = (save.stats.magpieCasts || 0) + 1; } }
        else if(f.state === 'gleam'){ f.bi -= dt; f.face = Math.sign(P.x - f.x) || 1; magpieTouch(f);
          if(f.bi <= 0){ f.state = 'idle'; f.cd = BI_CD; if(magpieIn(f) && P.dead <= 0){ if(!f.biGot){ save.stats.magpieHits = (save.stats.magpieHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'까치에게 쪼였어요', c:'#C92A2A', t:.7}); burst(P.x, P.y - 1, ['#343A40', '#FFFFFF'], 10, 3); } else { save.stats.magpieGrab = (save.stats.magpieGrab || 0) + 1; if(save.stats.magpieGrab >= 15) grant('magpieGrab15'); texts.push({x:P.x, y:P.y - 2, s:'반짝이를 지켰어요!', c:'#2B8A3E', t:.6}); } } f.biGot = false; f.bri = null; } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < BI_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = BI_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'brillante ✦', c:'#E67700', t:.7}); } }
        if(!save.seenTip.mg && adx < 9 && !st.weekly) tip('mg');
      } else if(f.k === '$'){ // 콘 푸오코 멧돼지: 'con fuoco' 예고 → 1.8초 씩씩, 그동안 한 대도 못 맞히면 들이받음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'snort'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'snort'; f.cf = CF_T; f.cfHit = false; save.stats.boarCasts = (save.stats.boarCasts || 0) + 1; } }
        else if(f.state === 'snort'){ f.cf -= dt; f.face = Math.sign(P.x - f.x) || 1; if(Math.random() < dt * 6) burst(f.x + f.face * .7, f.y - .5, ['#FF8787', '#FFE066'], 2, 1.5);
          if(f.cf <= 0){ f.state = 'idle'; f.cd = CF_CD; burst(f.x, f.y - .6, ['#C92A2A', '#FFE066', '#FFFFFF'], 12, 4); if(boarIn(f) && P.dead <= 0){ if(!f.cfHit){ save.stats.boarHits = (save.stats.boarHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'멧돼지에게 들이받혔어요', c:'#C92A2A', t:.7}); burst(P.x, P.y - 1, ['#FF8787', '#FFFFFF'], 10, 3); } else { save.stats.boarCalm = (save.stats.boarCalm || 0) + 1; if(save.stats.boarCalm >= 15) grant('boarCalm15'); texts.push({x:P.x, y:P.y - 2, s:'기세를 꺾었어요!', c:'#2B8A3E', t:.6}); } } f.cfHit = false; } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < CF_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = CF_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'con fuoco', c:'#C92A2A', t:.7}); } }
        if(!save.seenTip.fc && adx < 9 && !st.weekly) tip('fc');
      } else if(f.k === '@'){ // 페르덴도시 여우: 'perdendosi' 예고 → 1.6초 캥캥, 끝날 때 여우에게서 달아나고 있지 않으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'howl'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'howl'; f.pd = PD_T; save.stats.foxCasts = (save.stats.foxCasts || 0) + 1; } }
        else if(f.state === 'howl'){ f.pd -= dt; f.face = Math.sign(P.x - f.x) || 1; if(Math.random() < dt * 5) burst(f.x + (Math.random() - .5) * 1.4, f.y - .9, ['#FFC078', '#FFFFFF'], 2, 1.5);
          if(f.pd <= 0){ f.state = 'idle'; f.cd = PD_CD; burst(f.x, f.y - .6, ['#E8590C', '#F8F9FA', '#FFFFFF'], 12, 4); if(foxIn(f) && P.dead <= 0){ if(!foxFlee(f)){ save.stats.foxHits = (save.stats.foxHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'여우가 덥석 물었어요', c:'#E8590C', t:.7}); burst(P.x, P.y - 1, ['#FFA94D', '#FFFFFF'], 10, 3); } else { save.stats.foxFlee = (save.stats.foxFlee || 0) + 1; if(save.stats.foxFlee >= 15) grant('foxFlee15'); texts.push({x:P.x, y:P.y - 2, s:'멀리 달아났어요!', c:'#2B8A3E', t:.6}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < PD_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = PD_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'perdendosi', c:'#E8590C', t:.7}); } }
        if(!save.seenTip.pv && adx < 9 && !st.weekly) tip('pv');
      } else if(f.k === '0'){ // 트레몰로 비버: 'tremolo' 예고 → 1.8초 이 갈기, 그동안 G·A·E현을 3번 넘게 켜지 않으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'gnaw'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'gnaw'; f.bvT = BV_T; f.bvN = 0; save.stats.beaverCasts = (save.stats.beaverCasts || 0) + 1; } }
        else if(f.state === 'gnaw'){ f.bvT -= dt; f.face = Math.sign(P.x - f.x) || 1; if(Math.random() < dt * 6) burst(f.x + f.face * .5, f.y - .5, ['#E9D8A6', '#FFFFFF'], 2, 1.5);
          if(f.bvT <= 0){ f.state = 'idle'; f.cd = BV_CD; burst(f.x, f.y - .6, ['#9C36B5', '#F3D9FA', '#FFFFFF'], 12, 4); if(beaverIn(f) && P.dead <= 0){ if((f.bvN || 0) < BV_N){ save.stats.beaverHits = (save.stats.beaverHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'비버 꼬리에 철썩', c:'#9C36B5', t:.7}); burst(P.x, P.y - 1, ['#D0BFFF', '#FFFFFF'], 10, 3); } else { save.stats.beaverTrem = (save.stats.beaverTrem || 0) + 1; if(save.stats.beaverTrem >= 15) grant('beaverTrem15'); texts.push({x:P.x, y:P.y - 2, s:'떨림으로 맞받았어요!', c:'#2B8A3E', t:.6}); } } f.bvN = 0; } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < BV_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = BV_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'tremolo', c:'#9C36B5', t:.7}); } }
        if(!save.seenTip.bv && adx < 9 && !st.weekly) tip('bv');
      } else if(f.k === '9'){ // 아우다체 오소리: 'audace' 예고 → 1.6초 으르렁, 끝날 때 오소리 쪽으로 달려들고 있지 않으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'growl'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'growl'; f.au = AU_T; save.stats.badgerCasts = (save.stats.badgerCasts || 0) + 1; } }
        else if(f.state === 'growl'){ f.au -= dt; f.face = Math.sign(P.x - f.x) || 1; if(Math.random() < dt * 5) burst(f.x + (Math.random() - .5) * 1.4, f.y - .3, ['#CED4DA', '#FFFFFF'], 2, 1.5);
          if(f.au <= 0){ f.state = 'idle'; f.cd = AU_CD; burst(f.x, f.y - .6, ['#495057', '#F8F9FA', '#FFFFFF'], 12, 4); if(badgerIn(f) && P.dead <= 0){ if(!badgerDare(f)){ save.stats.badgerHits = (save.stats.badgerHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'오소리가 덤벼들었어요', c:'#495057', t:.7}); burst(P.x, P.y - 1, ['#ADB5BD', '#FFFFFF'], 10, 3); } else { save.stats.badgerDare = (save.stats.badgerDare || 0) + 1; if(save.stats.badgerDare >= 15) grant('badgerDare15'); texts.push({x:P.x, y:P.y - 2, s:'겁 없이 돌진!', c:'#2B8A3E', t:.6}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < AU_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = AU_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'audace', c:'#495057', t:.7}); } }
        if(!save.seenTip.au && adx < 9 && !st.weekly) tip('au');
      } else if(f.k === '8'){ // 살탄도 개구리: 'saltando' 예고 → 1.8초 웅크림, 끝날 때 처음과 같은 쪽이면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'crouch'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'crouch'; f.sa = SA_T; save.stats.frogCasts = (save.stats.frogCasts || 0) + 1; } }
        else if(f.state === 'crouch'){ f.sa -= dt; if(Math.random() < dt * 5) burst(f.x + (Math.random() - .5) * 1.4, f.y - .3, ['#D3F9D8', '#FFFFFF'], 2, 1.5);
          if(f.sa <= 0){ f.state = 'idle'; f.cd = SA_CD; burst(f.x, f.y - .6, ['#2B8A3E', '#8CE99A', '#FFFFFF'], 12, 4); if(frogIn(f) && P.dead <= 0){ if(!frogCross(f)){ save.stats.frogHits = (save.stats.frogHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'개구리가 덮쳤어요', c:'#2B8A3E', t:.7}); burst(P.x, P.y - 1, ['#8CE99A', '#FFFFFF'], 10, 3); } else { save.stats.frogCross = (save.stats.frogCross || 0) + 1; if(save.stats.frogCross >= 15) grant('frogCross15'); texts.push({x:P.x, y:P.y - 2, s:'훌쩍 넘어갔어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < SA_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.side0 = Math.sign(P.x - f.x) || 1; f.state = 'wind'; f.st = SA_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'saltando', c:'#2B8A3E', t:.7}); } }
        if(!save.seenTip.sa && adx < 9 && !st.weekly) tip('sa');
      } else if(f.k === '7'){ // 모데라토 두루미: 'moderato' 예고 → 1.6초 부리 겨누기, 끝날 때 가로 3~6칸이 아니면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'peck'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'peck'; f.md = MD_T; save.stats.craneCasts = (save.stats.craneCasts || 0) + 1; } }
        else if(f.state === 'peck'){ f.md -= dt; if(Math.random() < dt * 5) burst(f.x + (Math.random() - .5) * 1.6, f.y - .6, ['#FFE3E3', '#FFFFFF'], 2, 1.5);
          if(f.md <= 0){ f.state = 'idle'; f.cd = MD_CD; burst(f.x, f.y - .6, ['#C92A2A', '#A5D8FF', '#FFFFFF'], 12, 4); if(craneIn(f) && P.dead <= 0){ if(!craneMid(f)){ save.stats.craneHits = (save.stats.craneHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'부리에 쪼였어요', c:'#C92A2A', t:.7}); burst(P.x, P.y - 1, ['#FFA8A8', '#FFFFFF'], 10, 3); } else { save.stats.craneKeep = (save.stats.craneKeep || 0) + 1; if(save.stats.craneKeep >= 15) grant('craneKeep15'); texts.push({x:P.x, y:P.y - 2, s:'알맞게 비켜 섰어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < MD_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = MD_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'moderato', c:'#C92A2A', t:.7}); } }
        if(!save.seenTip.md && adx < 9 && !st.weekly) tip('md');
      } else if(f.k === '6'){ // 스트레토 펭귄: 'stretto' 예고 → 1.6초 날개 퍼덕이기, 끝날 때 2칸 안으로 붙어 있지 않으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'huddle'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'huddle'; f.pg = PG_T; save.stats.pengCasts = (save.stats.pengCasts || 0) + 1; } }
        else if(f.state === 'huddle'){ f.pg -= dt; if(Math.random() < dt * 5) burst(f.x + (Math.random() - .5) * 1.6, f.y - .6, ['#A5D8FF', '#FFFFFF'], 2, 1.5);
          if(f.pg <= 0){ f.state = 'idle'; f.cd = PG_CD; burst(f.x, f.y - .6, ['#1C7ED6', '#A5D8FF', '#FFFFFF'], 12, 4); if(pengIn(f) && P.dead <= 0){ if(!pengHug(f)){ save.stats.pengHits = (save.stats.pengHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'날갯짓에 밀려났어요', c:'#1C7ED6', t:.7}); burst(P.x, P.y - 1, ['#74C0FC', '#FFFFFF'], 10, 3); } else { save.stats.pengHug = (save.stats.pengHug || 0) + 1; if(save.stats.pengHug >= 15) grant('pengHug15'); texts.push({x:P.x, y:P.y - 2, s:'꼭 붙어 버텼어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < PG_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = PG_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'stretto', c:'#1C7ED6', t:.7}); } }
        if(!save.seenTip.pg && adx < 9 && !st.weekly) tip('pg');
      } else if(f.k === '5'){ // 리솔루토 숫양: 'risoluto' 예고 → 1.4초 머리 낮추기, 끝날 때 숫양 쪽을 안 보고 있으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'butt'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'butt'; f.rs = RS_T; save.stats.ramCasts = (save.stats.ramCasts || 0) + 1; } }
        else if(f.state === 'butt'){ f.rs -= dt; if(Math.random() < dt * 5) burst(f.x - f.face * .5, f.y - .1, ['#CED4DA', '#F1F3F5'], 2, 1);
          if(f.rs <= 0){ f.state = 'idle'; f.cd = RS_CD; burst(f.x + f.face * .7, f.y - .6, ['#E8590C', '#FFD8A8', '#FFFFFF'], 10, 4); if(ramIn(f) && P.dead <= 0){ if(!lacLook(f)){ save.stats.ramHits = (save.stats.ramHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'등 뒤로 들이받혔어요', c:'#E8590C', t:.7}); burst(P.x, P.y - 1, ['#FFA94D', '#FFFFFF'], 10, 3); } else { save.stats.ramFace = (save.stats.ramFace || 0) + 1; if(save.stats.ramFace >= 15) grant('ramFace15'); texts.push({x:P.x, y:P.y - 2, s:'맞서서 버텼어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < RS_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = RS_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'risoluto', c:'#E8590C', t:.7}); } }
        if(!save.seenTip.rr && adx < 9 && !st.weekly) tip('rr');
      } else if(f.k === '1'){ // 라크리모소 사슴: 'lacrimoso' 예고 → 1.6초 울다가 끝날 때 사슴 쪽을 보고 있으면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'weep'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'weep'; f.lc = LC_T; save.stats.lacCasts = (save.stats.lacCasts || 0) + 1; } }
        else if(f.state === 'weep'){ f.lc -= dt; if(Math.random() < dt * 6) burst(f.x + .3, f.y - 1.4, ['#74C0FC', '#D0EBFF'], 2, 1.2);
          if(f.lc <= 0){ f.state = 'idle'; f.cd = LC_CD; if(lacIn(f) && P.dead <= 0){ if(lacLook(f)){ save.stats.lacHits = (save.stats.lacHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'눈물이 튀었어요', c:'#1971C2', t:.7}); burst(P.x, P.y - 1, ['#74C0FC', '#D0EBFF', '#FFFFFF'], 10, 3); } else { save.stats.lacAway = (save.stats.lacAway || 0) + 1; if(save.stats.lacAway >= 15) grant('lacAway15'); texts.push({x:P.x, y:P.y - 2, s:'등 돌려 피했어요', c:'#2F9E44', t:.7}); } } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < LC_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = LC_WARN; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'lacrimoso', c:'#1971C2', t:.7}); } }
        if(!save.seenTip.lq && adx < 9 && !st.weekly) tip('lq');
      } else if(f.k === 'B'){ // 바투타 딱따구리: 'a battuta' 예고 → 똑·똑·딱 셋째 박에 맞춰 G·A·E현을 켜야 해요
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'beat'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'beat'; f.bt = 0; f.btK = 0; f.btDone = false; save.stats.battCasts = (save.stats.battCasts || 0) + 1; } }
        else if(f.state === 'beat'){ f.bt += dt; const k = Math.floor((f.bt + .001) / BT_BEAT); if(k > (f.btK || 0) && k <= 3){ f.btK = k; sfx(k === 3 ? 'warn' : 'tick'); texts.push({x:f.x, y:f.y - 2.2, s:k === 3 ? '딱!' : '똑', c:'#1971C2', t:.35}); }
          if(f.btDone || f.bt > BT_BEAT * 3 + BT_W){ f.state = 'idle'; f.cd = BT_CD; if(!f.btDone && f.btNear && battIn(f) && P.dead <= 0){ save.stats.battHits = (save.stats.battHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'박자를 놓쳤어요', c:'#1971C2', t:.7}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < BT_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = BT_WARN; f.btNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'a battuta', c:'#1971C2', t:.7}); } }
        if(!save.seenTip.bq && adx < 9 && !st.weekly) tip('bq');
      } else if(f.k === 'C'){ // 콜 앤 리스폰스 미어캣: 'call' 예고로 현 하나를 부르면 1.6초 안에 곁에서 그 현을 따라 켜야 해요
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'call'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'call'; f.st = CR_T; f.crDone = false; save.stats.callCasts = (save.stats.callCasts || 0) + 1; sfx('warn'); } }
        else if(f.state === 'call'){ f.st -= dt; if(f.st <= 0){ f.state = 'idle'; f.cd = CR_CD; if(!f.crDone && f.crNear && callIn(f) && P.dead <= 0){ save.stats.callHits = (save.stats.callHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'대답을 놓쳤어요', c:'#E8590C', t:.7}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < CR_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = CR_WARN; f.crS = callPick(); f.crNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:`call ♪ ${f.crS}`, c:'#E8590C', t:.7}); } }
        if(!save.seenTip.cq && adx < 9 && !st.weekly) tip('cq');
      } else if(f.k === 'E'){ // 타셋 나무늘보: 'tacet' 예고 → 1.8초 쉼표 구역, 그동안 G·A·E현을 켜면 맞음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'hush'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'hush'; f.st = TC_T; f.tcHit = false; save.stats.tacetCasts = (save.stats.tacetCasts || 0) + 1; sfx('warn'); } }
        else if(f.state === 'hush'){ f.st -= dt; if(f.st <= 0){ f.state = 'idle'; f.cd = TC_CD; if(!f.tcHit && f.tcNear && tacetIn(f) && P.dead <= 0){ save.stats.tacetQuiet = (save.stats.tacetQuiet || 0) + 1; if(save.stats.tacetQuiet >= 15) grant('tacetQuiet15'); texts.push({x:P.x, y:P.y - 2, s:'쉼표를 지켰어요!', c:'#2B8A3E', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < TC_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.face = Math.sign(dx) || 1; f.state = 'wind'; f.st = TC_WARN; f.tcNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'tacet 쉿…', c:'#2B8A3E', t:.7}); } }
        if(!save.seenTip.tc && adx < 9 && !st.weekly) tip('tc');
      } else if(f.k === 'M'){ // 루바토 카멜레온: 'rubato' 예고 → 낮은 혀가 처음엔 느리게, 끝엔 확 빨라지며 7칸 뻗음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'tongue'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'tongue'; f.st = RB_T; f.rbHit = false; save.stats.rubatoCasts = (save.stats.rubatoCasts || 0) + 1; sfx('wave'); } }
        else if(f.state === 'tongue'){ f.st -= dt; if(!f.rbHit && rubatoHitP(f)){ f.rbHit = true; save.stats.rubatoHits = (save.stats.rubatoHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'철썩!', c:'#C2255C', t:.6}); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = RB_CD; if(!f.rbHit && f.rbNear && P.dead <= 0){ save.stats.rubatoDodge = (save.stats.rubatoDodge || 0) + 1; if(save.stats.rubatoDodge >= 15) grant('rubatoDodge15'); texts.push({x:P.x, y:P.y - 2, s:'혀끝을 넘었어요!', c:'#2B8A3E', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < RB_NEAR && adx > 1 && Math.abs(P.y - f.y) < 2 && P.dead <= 0){ f.rs = Math.sign(dx) || 1; f.face = f.rs; f.state = 'wind'; f.st = RB_WARN; f.rbNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'rubato ≫', c:'#C2255C', t:.7}); } }
        if(!save.seenTip.rb && adx < 9 && !st.weekly) tip('rb');
      } else if(f.k === 'G'){ // 클러스터 고릴라: 'cluster' 예고 → 내 쪽 7칸 건반 기둥(빈자리 하나) → 솟음
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'clus'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'clus'; f.st = CL_T; f.clHit = false; save.stats.clusterCasts = (save.stats.clusterCasts || 0) + 1; sfx('clang'); shake = Math.max(shake, .2); for(const x of f.clC) burst(x, f.y - .2, ['#ADB5BD', '#FFFFFF'], 3, 4); } }
        else if(f.state === 'clus'){ f.st -= dt; if(!f.clHit && clusterHitP(f)){ f.clHit = true; save.stats.clusterHits = (save.stats.clusterHits || 0) + 1; hurtP(1, f.x); texts.push({x:P.x, y:P.y - 2, s:'쾅!', c:'#495057', t:.6}); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = CL_CD; if(!f.clHit && f.clNear && P.dead <= 0){ const gap = f.clG >= 0 && Math.abs(P.x - f.clC[f.clG]) < .6; save.stats.clusterDodge = (save.stats.clusterDodge || 0) + 1; if(gap){ save.stats.clusterGap = (save.stats.clusterGap || 0) + 1; if(save.stats.clusterGap >= 15) grant('clusterGap15'); } texts.push({x:P.x, y:P.y - 2, s:gap ? '빈 건반!' : '기둥 밖!', c:'#2B8A3E', t:.6}); } f.clC = null; } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < CL_NEAR && adx > 1 && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.cs = Math.sign(dx) || 1; f.face = f.cs; f.clC = clusterCols(f); if(f.clC.length >= 3){ f.clG = clusterGapPick(f); f.state = 'wind'; f.st = CL_WARN; f.clNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.9, s:'cluster ▦', c:'#495057', t:.7}); } else { f.clC = null; f.cd = 1; } } }
        if(!save.seenTip.gc && adx < 9 && !st.weekly) tip('gc');
      } else if(f.k === 'J'){ // 헤미올라 메뚜기: 'hemiola' 예고 → 착지 자리 셋으로 차례로 뛰어 쿵
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'hop'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; f.hopZ = 0; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.heS = hemSpots(f); if(!f.heS.length){ f.state = 'idle'; f.cd = 1; } else { f.state = 'hop'; f.hi = 0; f.hx0 = f.x; f.st = HE_HOP; f.heHit = false; save.stats.hemCasts = (save.stats.hemCasts || 0) + 1; sfx('jump'); } } }
        else if(f.state === 'hop'){ f.st -= dt; const k = Math.min(1, 1 - f.st / HE_HOP), tx = f.heS[f.hi]; f.x = f.hx0 + (tx - f.hx0) * k; f.hopZ = Math.sin(Math.PI * k) * HE_ARC;
          if(f.st <= 0){ f.x = tx; f.hopZ = 0; hemLand(f, tx); f.hi++; if(f.hi < f.heS.length){ f.hx0 = f.x; f.st = HE_HOP; sfx('jump'); } else { f.state = 'idle'; f.cd = HE_CD; if(!f.heHit && f.heNear && P.dead <= 0){ save.stats.hemDodge = (save.stats.hemDodge || 0) + 1; if(save.stats.hemDodge >= 15) grant('hemDodge15'); texts.push({x:P.x, y:P.y - 2, s:'셋 다 피함!', c:'#5C940D', t:.6}); } } } }
        else { f.state = 'idle'; f.hopZ = 0; if(!(f.cd > 0) && adx < HE_NEAR && adx > 1 && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.state = 'wind'; f.st = HE_WARN; f.hs = Math.sign(dx) || 1; f.face = f.hs; f.heNear = true; f.heS = hemSpots(f); sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'hemiola 3:2', c:'#5C940D', t:.7}); } }
        if(!save.seenTip.he && adx < 9 && !st.weekly) tip('he');
      } else if(f.k === 'V'){ // 볼타 사슴벌레: 'volta' 예고 → 가까운 1. 내리찍고 0.7초 뒤 먼 2. 내리찍기
        if(f.cd > 0) f.cd -= dt; f.vx = 0; if(f.vfT > 0) f.vfT -= dt;
        if(f.stun > 0 && f.state !== 'volta'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'volta'; f.st = VO_GAP + .05; f.voHit = false; save.stats.voltaCasts = (save.stats.voltaCasts || 0) + 1; voltaStrike(f, 1); } }
        else if(f.state === 'volta'){ f.st -= dt; if(f.st <= .05 && !f.vo2){ f.vo2 = true; voltaStrike(f, 2); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = VO_CD; f.vo2 = false; if(!f.voHit && f.voNear && P.dead <= 0){ save.stats.voltaDodge = (save.stats.voltaDodge || 0) + 1; if(save.stats.voltaDodge >= 15) grant('voltaDodge15'); texts.push({x:P.x, y:P.y - 2, s:'1.도 2.도 피함!', c:'#E8590C', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < VO_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.state = 'wind'; f.st = VO_WARN; f.vs = Math.sign(dx) || 1; f.face = f.vs; f.voNear = true; f.vo2 = false; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'volta', c:'#E8590C', t:.7}); } }
        if(!save.seenTip.vo && adx < 9 && !st.weekly) tip('vo');
      } else if(f.k === 'U'){ // 스트레토 거미: 'str. ↺' 예고 → 내 발자국을 0.9초 늦게 따라오는 그림자(3.2초)
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'str'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'str'; f.st = STR_T; f.srE = 0; f.srQ = [{t:0, x:P.x, y:P.y}]; f.srHit = false; save.stats.strCasts = (save.stats.strCasts || 0) + 1; sfx('wave'); } }
        else if(f.state === 'str'){ f.st -= dt; f.srE += dt; f.srQ.push({t:f.srE, x:P.x, y:P.y}); while(f.srQ.length > 2 && f.srQ[1].t < f.srE - STR_LAG - .2) f.srQ.shift();
          const sh = strShadow(f); if(!f.srHit && sh && f.srE > STR_LAG && P.dead <= 0 && !(P.inv > 0) && Math.abs(P.x - sh.x) < STR_HX && Math.abs(P.y - sh.y) < STR_HY){ f.srHit = true; save.stats.strHits = (save.stats.strHits || 0) + 1; hurtP(1, sh.x); texts.push({x:P.x, y:P.y - 2, s:'그림자에 잡힘!', c:'#7048E8', t:.6}); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = STR_CD; f.srQ = null; if(!f.srHit && f.srNear && P.dead <= 0){ save.stats.strDodge = (save.stats.strDodge || 0) + 1; if(save.stats.strDodge >= 15) grant('strDodge15'); texts.push({x:P.x, y:P.y - 2, s:'그림자 따돌림!', c:'#7048E8', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < STR_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.state = 'wind'; f.st = STR_WARN; f.face = Math.sign(dx) || 1; f.srNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'str. ↺', c:'#7048E8', t:.7}); } }
        if(!save.seenTip.sr && adx < 9 && !st.weekly) tip('sr');
      } else if(f.k === 'K'){ // 하모닉스 잠자리: 'harm. ◦' 예고 → 머리 높이 가로 배음 줄(뛰면 맞음)
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'harm'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'harm'; f.st = HM_T; f.hmHit = false; save.stats.harmCasts = (save.stats.harmCasts || 0) + 1; sfx('wave'); } }
        else if(f.state === 'harm'){ f.st -= dt;
          if(!f.hmHit && P.dead <= 0 && !(P.inv > 0) && harmHitP(f)){ f.hmHit = true; save.stats.harmHits = (save.stats.harmHits || 0) + 1; hurtP(1, f.x); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = HM_CD; if(!f.hmHit && f.hmNear && P.dead <= 0){ save.stats.harmDodge = (save.stats.harmDodge || 0) + 1; if(save.stats.harmDodge >= 15) grant('harmDodge15'); texts.push({x:P.x, y:P.y - 2, s:'낮게 피함!', c:'#0CA678', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < HM_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.state = 'wind'; f.st = HM_WARN; f.face = Math.sign(dx) || 1; f.hmy = f.y - HM_H; f.hmNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'harm. ◦', c:'#0CA678', t:.7}); } }
        if(!save.seenTip.hm && adx < 9 && !st.weekly) tip('hm');
      } else if(f.k === 'Z'){ // 디미누엔도 박쥐: 'dim. >' 예고 → 내 자리 둘레 고리가 가운데로 오므라듦
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0 && f.state !== 'dim'){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'dim'; f.st = DIM_T; f.dmHit = false; save.stats.dimCasts = (save.stats.dimCasts || 0) + 1; sfx('wave'); } }
        else if(f.state === 'dim'){ f.st -= dt; const r = dimR(f), d = Math.hypot(P.x - f.dmx, (P.y - .8) - f.dmy);
          if(!f.dmHit && P.dead <= 0 && !(P.inv > 0) && Math.abs(d - r) < DIM_BAND + .3){ f.dmHit = true; save.stats.dimHits = (save.stats.dimHits || 0) + 1; hurtP(1, f.dmx); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = DIM_CD; if(!f.dmHit && f.dmNear && P.dead <= 0){ save.stats.dimDodge = (save.stats.dimDodge || 0) + 1; if(save.stats.dimDodge >= 15) grant('dimDodge15'); texts.push({x:P.x, y:P.y - 2, s:'고리 피함!', c:'#7048E8', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && adx < DIM_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'wind'; f.st = DIM_WARN; f.face = Math.sign(dx) || 1; f.dmx = P.x; f.dmy = P.y - .8; f.dmNear = true; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'dim. >', c:'#7048E8', t:.7}); } }
        if(!save.seenTip.dm && adx < 9 && !st.weekly) tip('dm');
      } else if(f.k === 'O'){ // 오블리가토 해파리: 'obbl. ♫' 예고 → 나를 쫓아오는 음표 방울(3.2초)
        if(f.cd > 0) f.cd -= dt; f.vx = 0; if(f.ob) stepObl(f, dt);
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'idle'; f.cd = OB_CD; f.ob = {x:f.x, y:f.y - 1.4, t:OB_T}; save.stats.oblCasts = (save.stats.oblCasts || 0) + 1; sfx('wave'); } }
        else { f.state = 'idle'; if(!(f.cd > 0) && !f.ob && adx < OB_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'wind'; f.st = OB_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'obbl. ♫', c:'#D6336C', t:.7}); } }
        if(!save.seenTip.ob && adx < 9 && !st.weekly) tip('ob');
      } else if(f.k === 'X'){ // 포르티시모 사자: 'ff!' 예고 → 땅을 따라 양쪽으로 퍼지는 함성 고리
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'roar'; f.ffR = 0; f.ffHit = false; f.ffNear = P.dead <= 0 && adx < FF_LEN + 1 && Math.abs(P.y - f.y) < 3; sfx('wave'); shake = Math.max(shake, .15); } }
        else if(f.state === 'roar'){ f.ffR += FF_SPD * dt;
          if(!f.ffHit && P.dead <= 0 && P.onG && Math.abs(P.y - f.y) < 1.2 && Math.abs(adx - f.ffR) < FF_BAND + .3){ f.ffHit = true; save.stats.ffHits = (save.stats.ffHits || 0) + 1; hurtP(1, f.x); }
          if(f.ffR >= FF_LEN){ f.state = 'idle'; f.cd = FF_CD; if(!f.ffHit && f.ffNear && P.dead <= 0){ save.stats.ffDodge = (save.stats.ffDodge || 0) + 1; if(save.stats.ffDodge >= 15) grant('ffDodge15'); texts.push({x:P.x, y:P.y - 2, s:'함성 넘기!', c:'#E8590C', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && f.onG && adx < FF_NEAR && Math.abs(P.y - f.y) < 3 && P.dead <= 0){ f.state = 'wind'; f.st = FF_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.7, s:'ff!', c:'#E8590C', t:.7}); } }
        if(!save.seenTip.lr && adx < 9 && !st.weekly) tip('lr');
      } else if(f.k === 'H'){ // 전위 거울새: 'inv. ⇄' 예고 → 2.5초 동안 내 좌우가 뒤바뀌어요
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'idle'; f.cd = INV_CD; if(P.dead <= 0 && Math.abs(P.x - f.x) < INV_NEAR + 2 && !(st.invT > 0)){ st.invT = INV_T; st.invHurt = false; save.stats.invFlips = (save.stats.invFlips || 0) + 1; burst(P.x, P.y - 1, ['#91A7FF', '#FFFFFF'], 12, 3); texts.push({x:P.x, y:P.y - 2.2, s:'⇄ 좌우가 뒤바뀌었어요!', c:'#4C6EF5', t:.9}); if(actx && save.set.sfx) tone(523, .25, 'square', .04); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && f.onG && adx < INV_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0 && !(st.invT > 0)){ f.state = 'wind'; f.st = INV_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.6, s:'inv. ⇄', c:'#4C6EF5', t:.7}); } }
        if(!save.seenTip.iv && adx < 9 && !st.weekly) tip('iv');
      } else if(f.k === 'A'){ // 레가토 문어: 'legato ⌒' 예고 → 이음줄로 나를 끌어당겨요. 붙잡히면 찔려요
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'slur'; f.st = LEG_T; f.lgHit = false; f.lgNear = P.dead <= 0 && adx < LEG_NEAR + 1; save.stats.legSlurs = (save.stats.legSlurs || 0) + 1; if(actx && save.set.sfx) tone(262, .3, 'triangle', .05); } }
        else if(f.state === 'slur'){ f.st -= dt; const ddx = f.x - P.x, ad = Math.abs(ddx);
          if(P.dead > 0 || ad > LEG_BREAK || Math.abs(P.y - f.y) > 5){ if(P.dead <= 0) texts.push({x:P.x, y:P.y - 2, s:'줄이 끊겼어요!', c:'#C2408A', t:.6}); legEnd(f); }
          else { if(!(P.inv > 0) && ad > .3){ P.x += Math.sign(ddx) * LEG_PULL * dt; collideX(P, .6, 1.3); }
            if(ad < LEG_GRAB && Math.abs(P.y - f.y) < 1.6 && !(P.inv > 0) && !f.lgHit){ f.lgHit = true; save.stats.legHits = (save.stats.legHits || 0) + 1; texts.push({x:P.x, y:P.y - 2, s:'붙잡혔어요!', c:'#C2408A', t:.6}); burst(P.x, P.y - .8, ['#F08AC0', '#FFFFFF'], 10, 3); hurtP(1, f.x); legEnd(f); }
            else if(f.st <= 0) legEnd(f); } }
        else { f.state = 'idle'; if(!(f.cd > 0) && f.onG && adx < LEG_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'wind'; f.st = LEG_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.6, s:'legato ⌒', c:'#C2408A', t:.7}); } }
        if(!save.seenTip.lg && adx < 9 && !st.weekly) tip('lg');
      } else if(f.k === 'L'){ // 페르마타 올빼미: 'ferm.' 예고 → 눈을 크게 뜨고 지켜봐요. 그동안 움직이면 찔려요
        if(f.cd > 0) f.cd -= dt; f.vx = 0;
        if(f.stun > 0){ f.stun -= dt; if(f.stun <= 0) f.state = 'idle'; }
        else if(f.state === 'wind'){ f.st -= dt; if(f.st <= 0){ f.state = 'stare'; f.st = FERM_T; f.fmHit = false; f.fmNear = P.dead <= 0 && adx < FERM_NEAR + 1; if(actx && save.set.sfx) tone(330, .2, 'sine', .05); } }
        else if(f.state === 'stare'){ f.st -= dt; const inR = P.dead <= 0 && adx < FERM_NEAR + 1 && Math.abs(P.y - f.y) < 5;
          if(inR && !f.fmHit && Math.abs(P.vx) > FERM_MOVE && !(P.inv > 0)){ f.fmHit = true; save.stats.fermHits = (save.stats.fermHits || 0) + 1; texts.push({x:P.x, y:P.y - 2, s:'움직였어요!', c:'#7A5CB8', t:.6}); burst(P.x, P.y - .8, ['#B79CFF', '#FFFFFF'], 10, 3); hurtP(1, f); }
          if(f.st <= 0){ f.state = 'idle'; f.cd = FERM_CD; if(!f.fmHit && f.fmNear && P.dead <= 0){ save.stats.fermStill = (save.stats.fermStill || 0) + 1; if(save.stats.fermStill >= 15) grant('fermStill15'); texts.push({x:P.x, y:P.y - 2, s:'꼼짝 않고 버텼어요!', c:'#7A5CB8', t:.6}); } } }
        else { f.state = 'idle'; if(!(f.cd > 0) && f.onG && adx < FERM_NEAR && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'wind'; f.st = FERM_WARN; f.face = Math.sign(dx) || 1; sfx('warn'); texts.push({x:f.x, y:f.y - 1.6, s:'ferm. 𝄐', c:'#7A5CB8', t:.7}); } }
        if(!save.seenTip.fm && adx < 9 && !st.weekly) tip('fm');
      } else if(f.k === 'I'){ // 오스티나토 딱정벌레: 멈춰 더듬이를 떨고(예고) → 발목 높이 음표 셋을 박자 맞춰 굴려요
        if(f.cd > 0) f.cd -= dt;
        if(f.osChk > 0){ f.osChk -= dt; if(f.osChk <= 0 && !f.osHit && f.osNear && P.dead <= 0){ save.stats.ostDodge = (save.stats.ostDodge || 0) + 1; if(save.stats.ostDodge >= 15) grant('ostDodge15'); texts.push({x:P.x, y:P.y - 2, s:'셋 다 넘었어요!', c:'#C0782A', t:.6}); } }
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'wind'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'ost'; f.osN = 0; f.osT = 0; f.osHit = false; f.osNear = P.dead <= 0 && Math.abs(P.x - f.x) < OST_NEAR + 1; } }
        else if(f.state === 'ost'){ f.vx = 0; f.osT -= dt; if(f.osT <= 0){ shots.push({x:f.x + f.face * .5, y:f.y - .3, vx:f.face * OST_V, vy:0, life:2.2, dmg:1, foe:true, ost:f}); f.osN++; f.osT = OST_GAP; save.stats.ostShots = (save.stats.ostShots || 0) + 1; if(actx && save.set.sfx) tone(520 + f.osN * 130, .06, 'triangle', .05);
            if(f.osN >= OST_N){ f.state = 'walk'; f.cd = OST_CD; f.osChk = OST_CHK; f.vx = f.face * f.sp; } } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < OST_NEAR && adx > 1.5 && Math.abs(P.y - f.y) < 1.6 && P.dead <= 0){ f.state = 'wind'; f.st = OST_WARN; f.face = Math.sign(dx) || 1; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.3, s:'ost.', c:'#C0782A', t:.6}); } }
        if(!save.seenTip.os && adx < 9 && !st.weekly) tip('os');
      } else if(f.k === 'F'){ // 리토르넬로 앵무새: 멈춰 날개를 들고(예고) → 가슴 높이 음표를 던지면 갔다가 되돌아와요
        if(f.cd > 0) f.cd -= dt;
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'wind'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'hold'; f.cd = RTN_CD; f.rtHit = false;
            shots.push({x:f.x + f.face * .5, y:f.y - .7, vx:f.face * RTN_V, vy:0, life:RTN_OUT * 2 + 1, dmg:1, foe:true, rtn:f, age:0, rtnNear:P.dead <= 0 && Math.abs(P.x - f.x) < RTN_NEAR + 1}); save.stats.rtnShots = (save.stats.rtnShots || 0) + 1; if(actx && save.set.sfx) tone(880, .06, 'triangle', .05); } }
        else if(f.state === 'hold'){ f.vx = 0; if(!shots.some(s => s.rtn === f && s.life > 0)){ f.state = 'walk'; f.vx = f.face * f.sp; } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < RTN_NEAR && adx > 1.5 && Math.abs(P.y - f.y) < 1.6 && P.dead <= 0){ f.state = 'wind'; f.st = RTN_WARN; f.face = Math.sign(dx) || 1; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.4, s:'ritor.', c:'#E0559A', t:.6}); } }
        if(!save.seenTip.rn && adx < 9 && !st.weekly) tip('rn');
      } else if(f.k === 'T'){ // 리코셰 오리: 멈춰 날개를 펴고(예고) → 돌을 땅에 통통 튕겨 내 쪽으로
        if(f.cd > 0) f.cd -= dt;
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'wind'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'walk'; f.cd = RIC_CD; f.vx = f.face * f.sp; f.rcHit = false;
            shots.push({x:f.x + f.face * .5, y:f.y - .5, vx:f.face * RIC_VX, vy:-RIC_BV * .6, g:RIC_G, life:4, dmg:1, foe:true, ric:f, bn:RIC_BN}); save.stats.ricShots = (save.stats.ricShots || 0) + 1; if(actx && save.set.sfx) tone(660, .06, 'triangle', .05); } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < RIC_NEAR && adx > 1.5 && Math.abs(P.y - f.y) < 1.6 && P.dead <= 0){ f.state = 'wind'; f.st = RIC_WARN; f.face = Math.sign(dx) || 1; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.3, s:'ric.', c:'#2F9BFF', t:.6}); } }
        if(!save.seenTip.rc && adx < 9 && !st.weekly) tip('rc');
      } else if(f.k === 'R'){ // 피치카토 다람쥐: 멈춰 꼬리를 세우고(예고) → 내 자리로 도토리를 포물선으로 톡
        if(f.cd > 0) f.cd -= dt;
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'wind'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'walk'; f.cd = ACORN_CD; f.vx = f.face * f.sp; const x0 = f.x, y0 = f.y - .8, tx = P.x, ty = P.y - .3;
            shots.push({x:x0, y:y0, vx:(tx - x0) / ACORN_T, vy:(ty - y0 - .5 * ACORN_G * ACORN_T * ACORN_T) / ACORN_T, g:ACORN_G, life:ACORN_T + 1.5, dmg:1, foe:true, acorn:f}); f.acHit = false; if(actx && save.set.sfx) tone(784, .07, 'triangle', .05); } }
        else { f.state = 'walk'; f.vx = Math.sign(f.vx || 1) * f.sp; if(!(f.cd > 0) && f.onG && adx < ACORN_NEAR && adx > 1.5 && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'wind'; f.st = ACORN_WARN; f.face = Math.sign(dx) || 1; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.3, s:'pizz.', c:'#B5651D', t:.6}); } }
        if(!save.seenTip.pz && adx < 9 && !st.weekly) tip('pz');
      } else if(f.k === 'i'){ // 스포르찬도 폭탄벌레: 가까우면 멈춰 부풀다(빨간 고리) 쾅 터지고 사라져요
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0 && f.state !== 'fuse') f.state = 'walk'; }
        else if(f.state === 'fuse'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.dead = true; f.boomed = true; rings.push({x:f.x, y:f.y - .4, r:.3, R:SFZ_R, c:'#FF5A1F', l:.4, max:.4, big:true}); burst(f.x, f.y - .4, ['#FF7A1A', '#FFD27A', '#FFFFFF'], 22, 6); shake = Math.max(shake, .25); sfx('kill');
            const pd = Math.hypot(P.x - f.x, (P.y - .7) - (f.y - .4)); if(P.dead <= 0 && pd < SFZ_R + .3){ if(P.inv <= 0) hurtP(1, f.x); }
            else if(P.dead <= 0 && pd < SFZ_R + 2.5){ save.stats.sfzDodge = (save.stats.sfzDodge || 0) + 1; if(save.stats.sfzDodge >= 15) grant('sfzDodge15'); texts.push({x:P.x, y:P.y - 1.9, s:'쾅! 피했어요', c:'#FF7A1A', t:.6}); } } }
        else { f.vx = Math.sign(f.vx || 1) * f.sp; if(f.onG && adx < SFZ_NEAR && Math.abs(P.y - f.y) < 1.6 && P.dead <= 0){ f.state = 'fuse'; f.st = SFZ_WARN; f.vx = 0; sfx('warn'); texts.push({x:f.x, y:f.y - 1.3, s:'sfz!', c:'#FF5A1F', t:.6}); } }
        if(!save.seenTip.sz && adx < 9 && !st.weekly) tip('sz');
      } else if(f.k === 'x'){ // 카논 개구리: 내가 뛰면 0.5초 늦게 따라 뛰어 내 쪽으로 쿵 내려앉아요
        const pj = f.pOnG && !P.onG && P.vy < -3; f.pOnG = P.onG;
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0 && f.state !== 'leap') f.state = 'walk'; }
        else if(f.state === 'walk'){ f.vx = Math.sign(f.vx || 1) * f.sp; if(f.jq > 0){ f.jq -= dt; f.vx = 0; if(f.jq <= 0 && f.onG){ f.state = 'leap'; f.face = Math.sign(dx) || f.face; f.vy = -CANON_VY; f.vx = f.face * Math.min(CANON_VX, adx * 1.2 + 1); f.onG = false; f.st = 0; burst(f.x, f.y, ['#5BC0BE', '#FFFFFF'], 6, 2.5); if(actx && save.set.sfx && adx < 12) tone(523, .06, 'triangle', .05); } }
          else if(pj && f.onG && adx < 9 && Math.abs(P.y - f.y) < 5 && P.dead <= 0){ f.jq = CANON_D; f.face = Math.sign(dx) || f.face; texts.push({x:f.x, y:f.y - 1.2, s:'따라 할래!', c:'#2E9C9A', t:.5}); } }
        else if(f.state === 'leap'){ f.st += dt; if(f.onG && f.vy >= 0 && f.st > .12){ f.state = 'walk'; f.st = 0; f.vx = f.face * f.sp; rings.push({x:f.x, y:f.y - .1, r:.2, R:1.4, c:'#5BC0BE', l:.3, max:.3});
            if(P.dead <= 0 && P.onG && Math.abs(P.x - f.x) < 1.4 && Math.abs(P.y - f.y) < .8){ if(P.inv <= 0) hurtP(1, f.x); }
            else if(P.dead <= 0 && Math.abs(P.x - f.x) < 3.2 && Math.abs(P.y - f.y) < 3){ save.stats.canonDodge = (save.stats.canonDodge || 0) + 1; if(save.stats.canonDodge >= 15) grant('canonDodge15'); texts.push({x:P.x, y:P.y - 1.9, s:'돌림노래 피하기!', c:'#2E9C9A', t:.6}); } } }
        if(!save.seenTip.cf && adx < 9 && !st.weekly) tip('cf');
      } else if(f.k === 'j'){ // 스타카토 메뚜기: 가까우면 짧게 웅크렸다가 플레이어 쪽으로 톡 뛰어올라요. 공중에 뜬 동안 치면 더 아파요
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; if(f.stun <= 0) f.state = 'walk'; }
        else if(f.state === 'walk'){ f.vx = Math.sign(f.vx || 1) * f.sp; f.st += dt; if(f.st > HOP_CD && f.onG && adx < 8 && Math.abs(P.y - f.y) < 4 && P.dead <= 0){ f.state = 'crouch'; f.st = HOP_WARN; f.vx = 0; f.face = Math.sign(dx) || f.face; } }
        else if(f.state === 'crouch'){ f.vx = 0; f.st -= dt; if(f.st <= 0){ f.state = 'hop'; f.vy = -HOP_VY; f.vx = f.face * Math.min(HOP_VX, adx * 1.3 + 1); f.onG = false; f.st = 0; burst(f.x, f.y, ['#9BE15D', '#FFFFFF'], 6, 2.5); if(actx && save.set.sfx && adx < 12) tone(880, .05, 'square', .04); } }
        else if(f.state === 'hop'){ f.st += dt; if(f.onG && f.vy >= 0 && f.st > .12){ f.state = 'walk'; f.st = 0; f.vx = f.face * f.sp; rings.push({x:f.x, y:f.y - .1, r:.2, R:.9, c:'#9BE15D', l:.25, max:.25}); } }
        if(!save.seenTip.jh && adx < 9 && !st.weekly) tip('jh');
      } else if(f.k === 'c'){ // 크레센도 달팽이: CRESC_T초마다 점점 커지고 단단해져요(최대 3단계). 작을 때 쓰러뜨려요
        f.lv = f.lv || 0; if(f.stun > 0){ f.stun -= dt; f.vx *= .85; } else f.vx = Math.sign(f.vx || 1) * f.sp * (f.flash > 0 ? .3 : 1);
        if(f.lv < CRESC_MAX && adx < 14){ f.gt = (f.gt || 0) + dt; if(f.gt >= CRESC_T){ f.gt = 0; f.lv++; f.hp += CRESC_HP; f.max += CRESC_HP; f.w = .8 + .25 * f.lv; f.h = .6 + .2 * f.lv; rings.push({x:f.x, y:f.y - f.h / 2, r:.3, R:1.2 + f.lv * .3, c:'#FF8FB1', l:.35, max:.35}); texts.push({x:f.x, y:f.y - f.h - .4, s:['', 'mf', 'f', 'ff'][f.lv], c:'#E0457B', t:.7}); if(actx && save.set.sfx && adx < 12) tone(330 + f.lv * 110, .08, 'triangle', .05); } }
        if(!save.seenTip.cr && adx < 9 && !st.weekly) tip('cr');
      } else if(f.k === 'e'){ // 붙임줄 쌍둥이: 둘이 함께 다녀요. 하나를 쓰러뜨리면 남은 쪽이 TIE_T초 안에 안 쓰러지면 짝을 다시 불러요
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; } else f.vx = Math.sign(f.vx || 1) * f.sp * (f.flash > 0 ? .3 : 1);
        const m = f.mate; if(m && !m.dead && Math.abs(m.x - f.x) > 2.2 && Math.sign(m.x - f.x) !== Math.sign(f.vx)) f.vx = Math.sign(m.x - f.x) * f.sp;
        if(f.tieT > 0){ f.tieT -= dt; f.vx *= 1.5; if(f.tieT <= 0 && m && m.dead){ const n = {...m, x:f.x - Math.sign(f.vx || 1) * .7, y:f.y, hx:f.x, hy:f.y, hp:m.max, dead:false, flash:.3, tieT:0, vx:-(f.vx || 1), vy:-3, mate:f}; foes.push(n); f.mate = n; save.stats.tieRevive = (save.stats.tieRevive || 0) + 1; texts.push({x:f.x, y:f.y - 1.4, s:'다시 이어졌어요!', c:'#7A8CFF', t:.9}); burst(f.x, f.y - .4, ['#7A8CFF', '#FFFFFF'], 14, 4); if(actx && save.set.sfx) tone(392, .25, 'triangle', .05); } }
        if(!save.seenTip.ti && adx < 9 && !st.weekly) tip('ti');
      } else if(f.k === 'q'){ // 가시 고슴도치: 가까우면 잠깐 뒤 몸을 돌려 플레이어 쪽으로 다가와요. 앞은 가시 방패
        if(f.stun > 0){ f.stun -= dt; f.vx *= .85; }
        else { const near = adx < 6 && Math.abs(P.y - f.y) < 2 && P.dead <= 0, want = near ? (Math.sign(dx) || f.face) : Math.sign(f.vx || f.face);
          if(want !== f.face){ f.turnT = (f.turnT || 0) + dt; f.vx *= .8; if(f.turnT > .6){ f.face = want; f.turnT = 0; f.vx = want * f.sp; } }
          else { f.turnT = 0; f.vx = f.face * f.sp * (near ? 1.2 : 1); } }
      } else { f.vx = Math.sign(f.vx || 1) * f.sp * (f.flash > 0 ? .3 : 1) + (Math.abs(f.vx) > f.sp * 1.5 ? f.vx * .9 - Math.sign(f.vx) * f.sp : 0); }
      const pvx = f.vx; f.x += f.vx * dt;
      if(collideX(f, f.w, f.h)) f.vx = -pvx;
      // 낭떠러지 앞에서 돌아서요(돌진 중 제외)
      if(f.state !== 'dash' && f.state !== 'hop' && f.onG){ const ax = Math.floor(f.x + Math.sign(f.vx) * (f.w / 2 + .1)), ay = Math.floor(f.y + .1), ch = tileAt(ax, ay); if(!(solidCh(ch) || ch === '=') || tileAt(ax, ay - 1) === '^') f.vx = -f.vx; }
      const py = f.y; f.y += f.vy * dt; collideY(f, f.w, f.h, py);
      if(f.y > ROWS + 3) f.dead = true;
      if(f.k !== 'q' && f.state !== 'tele' && f.state !== 'rest' && f.state !== 'puff' && !(f.stun > 0)) f.face = Math.sign(f.vx) || f.face;
    }
    // 닿으면 아파요
    if(P.dead <= 0 && !(f.stun > 0) && !(f.k === 'm' && f.state !== 'up') && !(f.k === 'g' && !ghostSolid(f)) && Math.abs(f.x - P.x) < (f.w + .5) / 2 && f.y - f.h < P.y && f.y > P.y - 1.3) hurtP(f.k === 'c' && f.lv >= CRESC_MAX ? 2 : 1, f.x);
  }
  foes = foes.filter(f => !f.dead || false);
  // 땅울림: 땅을 따라 미끄러지는 파동. 뛰어서 넘어요
  for(const q of quakes){ q.life -= dt; q.x += q.dir * 7.5 * dt; const tx = Math.floor(q.x), ty = Math.floor(q.y + .1);
    if(!(solidCh(tileAt(tx, ty)) || tileAt(tx, ty) === '=') || solidCh(tileAt(tx, ty - 1))) q.life = 0;
    if(P.dead <= 0 && P.onG && Math.abs(P.x - q.x) < .45 && Math.abs(P.y - q.y) < .35){ hurtP(1, q.x - q.dir); q.life = 0; } }
  quakes = quakes.filter(q => q.life > 0);
}
function drawWind(){
  if(!L.pipes || !L.pipes.length) return;
  for(const pp of L.pipes){ if(!pp.on) continue; const [sx, sy] = world2screen(pp.x, pp.top), [, by] = world2screen(pp.x, pp.y); if(sx < -S * 2 || sx > W + S) continue;
    const g = ctx.createLinearGradient(0, by, 0, sy); g.addColorStop(0, 'rgba(255,236,190,.38)'); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = g; ctx.fillRect(sx + S * .05, sy, S * .9, by - sy);
    ctx.strokeStyle = 'rgba(255,250,235,.7)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for(let i = 0; i < 4; i++){ const k = ((T * 1.6 + i / 4 + pp.x * .13) % 1), yy = by - k * (by - sy), xx = sx + S * (.25 + i * .17) + Math.sin(T * 6 + i) * S * .05; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - S * .7); ctx.stroke(); }
    ctx.globalAlpha = 1; }
}
function drawQuakes(){
  for(const q of quakes){ const [x, y] = world2screen(q.x, q.y), a = Math.min(1, q.life / q.max * 2);
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#FF9F43'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for(let i = 0; i < 3; i++){ const h = S * (.55 - i * .14), w = S * (.18 + i * .08), ox = -q.dir * i * S * .22; ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.quadraticCurveTo(x + ox, y - h * 2, x + ox + w, y); ctx.stroke(); }
    glow(x, y - S * .2, S * .7, 'rgba(255,159,67,.35)'); ctx.restore(); }
}
function stepShots(dt){
  for(const s of shots){
    const sk = st.slowT > 0 && !s.mine ? ADAGIO_K : 1; s.x += s.vx * dt * sk; s.y += s.vy * dt * sk; s.life -= dt * sk; if(s.g) s.vy += s.g * dt * sk;
    if(s.mine && boss && bossShot(s)){ s.life = 0; continue; }
    if(s.mine && cannonShot(s)){ s.life = 0; continue; }
    if(s.ric){ if(P.dead <= 0 && Math.abs(s.x - P.x) < 1.6) s.ricNear = true; if(s.life <= 0) ricEnd(s); }
    if(s.rtn){ s.age += dt * sk; const o = s.rtn; if(!s.back && s.age > RTN_OUT){ s.back = true; s.vx = -s.vx; s.hitOut = s.hitP; } if(s.back && (o.dead || Math.abs(s.x - o.x) < .5)){ rtnEnd(s); s.life = 0; continue; } if(s.life <= 0) rtnEnd(s); }
    if(s.ric && s.bn > 0 && s.vy > 0 && solidCh(tileAt(Math.floor(s.x), Math.floor(s.y))) && !solidCh(tileAt(Math.floor(s.x), Math.floor(s.y) - 1))){ s.y = Math.floor(s.y) - .02; s.vy = -RIC_BV; s.bn--; burst(s.x, s.y, ['#9CCBFF', '#FFFFFF'], 5, 2); continue; }
    if(solidCh(tileAt(Math.floor(s.x), Math.floor(s.y)))){ if(s.rtn && !s.back){ s.back = true; s.vx = -s.vx; s.x += s.vx * dt * 2; continue; } if(s.rtn) rtnEnd(s); if(s.ric) ricEnd(s); if(s.acorn) acornLand(s); if(s.dbow) dbowLand(s); s.life = 0; burst(s.x, s.y, [s.mine ? '#BFE0FF' : '#B98AFF'], 6, 2); continue; }
    if(s.mine){
      for(const it of items) if(it.k === 'S' && !it.lit && Math.hypot(it.x - s.x, it.y - s.y) < .6){ it.lit = true; s.life = 0; sfx('switch'); if(Math.abs(it.x - s.from) > 8) grant('snipe'); openDoors(); }
      for(const f of foes) if(!f.dead && f !== s.hitF && !(f.k === 'g' && !ghostSolid(f)) && Math.abs(f.x - s.x) < f.w / 2 + .2 && s.y < f.y + .1 && s.y > f.y - f.h - .1){ if(f.shell && f.k === 't'){ sfx('clang'); texts.push({x:f.x, y:f.y - 1.2, s:'탱!', c:'#CDE', t:.5}); } else { damage(f, s.dmg, Math.sign(s.vx) * 3); if(s.mrq){ save.stats.mrqHits = (save.stats.mrqHits || 0) + 1; if(save.stats.mrqHits >= 30) grant('mrqHit30'); } if(s.trem && f.dead){ save.stats.tremKills = (save.stats.tremKills || 0) + 1; if(save.stats.tremKills >= 30) grant('tremKill30'); } if(s.arp && f.dead){ save.stats.arpKills = (save.stats.arpKills || 0) + 1; if(save.stats.arpKills >= 10) grant('arpKill10'); } } if(save.up.pierce && !s.pierced && !(f.shell && f.k === 't')){ s.pierced = true; s.hitF = f; continue; } s.life = 0; break; }
    } else if(P.dead <= 0 && Math.abs(s.x - P.x) < .4 && s.y > P.y - 1.3 && s.y < P.y){ if(s.trip) s.trip.tripHit = true; if(s.ost && !s.ost.osHit){ s.ost.osHit = true; save.stats.ostHits = (save.stats.ostHits || 0) + 1; } if(s.cresc && !s.cresc.crHit){ s.cresc.crHit = true; save.stats.crescHits = (save.stats.crescHits || 0) + 1; } if(s.acorn){ s.acorn.acHit = true; save.stats.acornHits = (save.stats.acornHits || 0) + 1; } if(s.dbow){ s.dbow.dbHit = true; save.stats.dbowHits = (save.stats.dbowHits || 0) + 1; } if(s.ric){ s.ric.rcHit = true; save.stats.ricHits = (save.stats.ricHits || 0) + 1; ricEnd(s); } if(s.rtn){ s.rtn.rtHit = true; save.stats.rtnHits = (save.stats.rtnHits || 0) + 1; rtnEnd(s); } hurtP(s.dmg, s.x); s.life = 0; }
  }
  shots = shots.filter(s => s.life > 0);
}
function acornLand(s){ const f = s.acorn; rings.push({x:s.x, y:s.y - .1, r:.2, R:ACORN_R, c:'#B5651D', l:.3, max:.3}); burst(s.x, s.y - .1, ['#B5651D', '#E8C08A', '#FFFFFF'], 10, 3);
  if(P.dead > 0 || f.acHit) return; if(Math.abs(P.x - s.x) < ACORN_R && Math.abs(P.y - s.y) < 1.5){ f.acHit = true; save.stats.acornHits = (save.stats.acornHits || 0) + 1; if(P.inv <= 0) hurtP(1, s.x); return; }
  if(Math.abs(P.x - s.x) < 3.5 && Math.abs(P.y - s.y) < 4){ save.stats.acornDodge = (save.stats.acornDodge || 0) + 1; if(save.stats.acornDodge >= 15) grant('acornDodge15'); texts.push({x:P.x, y:P.y - 2, s:'도토리 피하기!', c:'#B5651D', t:.6}); } }
function openDoors(){ toast('룬 문이 열렸어요'); sfx('door'); shake = .3; for(let y = 0; y < ROWS; y++) for(let x = 0; x < L.w; x++) if(L.g[y][x] === 'B' && Math.abs(x - P.x) < 18){ L.g[y][x] = ' '; fx.push({door:true, x:x + .5, y:y + .5, t:.8, max:.8}); burst(x + .5, y + .5, ['#9CCBFF', '#2F9BFF'], 6, 3); } }

/* ───────── 보스: 침묵의 거목 ───────── */
function startBoss(){
  const ax = L.bossAt; boss = {x0:ax - 1, x1:ax + 28, bx:ax + 24, hp:90, max:90, phase:1, t:0, act:'idle', at:1.5, eye:0, bark:0, telegraphs:[], seeds:[], ex:0, ey:0, dead:false, phaseT:0, intro:2};
  for(let y = 3; y < ROWS; y++) if(tileAt(ax - 1, y) === ' ') L.g[y][ax - 1] = 'W'; // 뒤로 못 나가요
  for(let y = 2; y < 12; y++) for(let x = boss.bx; x < boss.bx + 4; x++) if(tileAt(x, y) === ' ') L.g[y][x] = 'W'; // 줄기는 벽
  Music.boss = true; sfx('boss'); shake = .8; vib([60, 50, 80]);
  $('bossBar').hidden = false; toast('침묵의 거목이 깨어났어요', true);
}
function bossTick(dt){
  const b = boss; if(b.dead){ b.t += dt; return; }
  b.t += dt; b.ex = b.bx - .25; b.ey = 6.4 + Math.sin(b.t * .8) * .2;
  if(b.intro > 0){ b.intro -= dt; return; }
  if(b.bark > 0) b.bark -= dt;
  if(b.eye > 0) b.eye -= dt;
  if(b.phaseT > 0){ b.phaseT -= dt; return; }
  b.at -= dt;
  if(b.at <= 0){
    const fast = b.phase === 2 ? .75 : 1;
    const pick = b.phase === 1 ? ['roots', 'seeds', 'eye'][b.n = ((b.n || 0) + 1) % 3] : ['roots', 'seeds', 'bats', 'eye', 'roots', 'eye'][b.n = ((b.n || 0) + 1) % 6];
    if(pick === 'roots'){ const xs = [P.x, P.x + (Math.random() < .5 ? -2.5 : 2.5), b.x0 + 2 + Math.random() * (b.bx - b.x0 - 4)]; if(b.phase === 2) xs.push(P.x + (Math.random() < .5 ? 4.5 : -4.5)); for(const x of xs) b.telegraphs.push({x:clamp(x, b.x0 + 1, b.bx - .8), t:.95 * fast, up:0}); sfx('warn'); b.at = 2.4 * fast; }
    if(pick === 'seeds'){ for(let i = 0; i < (b.phase === 2 ? 9 : 6); i++) b.seeds.push({x:b.x0 + 1.5 + Math.random() * (b.bx - b.x0 - 3), y:2, vy:0, delay:i * .28 + .6, warn:.6}); b.at = 3.2 * fast; }
    if(pick === 'bats'){ for(let i = 0; i < 2; i++) spawn('b', b.bx - 3 - i * 4, 9); b.at = 2 * fast; }
    if(pick === 'eye'){ b.eye = b.phase === 2 ? 2.4 : 3.2; sfx('switch'); b.at = 3.6 * fast; toast(b.phase === 2 ? '눈이 열렸어요 · 껍질은 A 공명으로 깨요' : '빛나는 눈을 노려요', false); }
  }
  for(const tg of b.telegraphs){ tg.t -= dt; if(tg.t <= 0 && !tg.up){ tg.up = .6; sfx('root'); shake = Math.max(shake, .3); burst(tg.x, 12, ['#3A2A40', '#FF5A5F'], 12, 5); } if(tg.up){ tg.up -= dt; if(P.dead <= 0 && Math.abs(P.x - tg.x) < .9 && P.y > 9.6) hurtP(1, tg.x); } }
  b.telegraphs = b.telegraphs.filter(t => !(t.up < 0 || (t.up === 0 && false)) && !(t.t <= 0 && t.up <= 0 && t.up !== 0));
  b.telegraphs = b.telegraphs.filter(t => t.t > 0 || t.up > 0);
  for(const s of b.seeds){ if(s.delay > 0){ s.delay -= dt; continue; } s.vy += 30 * dt; s.y += s.vy * dt; if(P.dead <= 0 && Math.abs(s.x - P.x) < .6 && Math.abs(s.y - (P.y - .7)) < .8){ hurtP(1, s.x); s.y = 99; } if(s.y > 12){ burst(s.x, 12, ['#6A4A3A', '#FFB020'], 8, 3); s.y = 99; } }
  b.seeds = b.seeds.filter(s => s.y < 50);
}
function bossVulnerable(kind){ const b = boss; return b.eye > 0 || b.bark > 0; }
function bossHit(box, dmg, kind){
  const b = boss; if(!b || b.dead || b.intro > 0) return false;
  const eyeHit = b.eye > 0 && b.ex > box.x0 - .6 && b.ex < box.x1 + .6 && b.ey > box.y0 - .6 && b.ey < box.y1 + .6;
  const trunkHit = box.x1 > b.bx - .3 && box.y1 > 7;
  if(eyeHit){ hitBoss(dmg * 1.5, b.ex, b.ey); return true; }
  if(trunkHit){ if(b.bark > 0 || b.phase === 1 && false){ hitBoss(dmg, b.bx, P.y - .8); } else { sfx('clang'); texts.push({x:b.bx - .3, y:P.y - 1.6, s:b.phase === 2 ? '껍질이 단단해요 · A 공명!' : '눈을 노려요', c:'#DDE', t:.7}); } return true; }
  return false;
}
function bossShot(s){ const b = boss; if(b.dead || b.intro > 0) return false; if(b.eye > 0 && Math.hypot(s.x - b.ex, s.y - b.ey) < .9){ hitBoss(s.dmg * 1.2, b.ex, b.ey); return true; } if(s.x > b.bx - .1 && s.y > 2 && s.y < 12){ if(b.bark > 0) hitBoss(s.dmg * .6, s.x, s.y); else sfx('clang'); return true; } return false; }
function bossWave(R){ const b = boss; if(b.dead || b.phase < 2) return; if(P.x > b.bx - R - .6){ b.bark = 4.5; sfx('crystal'); texts.push({x:b.bx - .5, y:P.y - 2, s:'껍질이 갈라졌어요!', c:COL.A, t:1}); burst(b.bx, P.y - 1, ['#C9F5D5', '#8A6A4A'], 24, 5); } }
function hitBoss(d, x, y){
  const b = boss; d = Math.round(d * 10) / 10; b.hp -= d; b.flash = .12; shake = Math.max(shake, .15); sfx('hit'); vib(15);
  texts.push({x, y:y - .5, s:String(Math.round(d * 10) / 10), c:'#FFE08A', t:.8}); burst(x, y, ['#FFE6A8', COL.G], 12, 4);
  if(b.phase === 1 && b.hp <= b.max * .5){ b.phase = 2; b.phaseT = 1.6; b.eye = 0; b.telegraphs = []; shake = .9; sfx('boss'); toast('거목이 껍질을 둘렀어요 · A 공명으로 깨요', true); }
  if(b.hp <= 0){ b.hp = 0; b.dead = true; b.t = 0; sfx('clear'); shake = 1; vib([80, 60, 120]); for(let i = 0; i < 6; i++) setTimeout(() => burst(b.bx + Math.random() * 4, 4 + Math.random() * 7, [COL.G, COL.D, COL.A, COL.E, '#FFFFFF'], 40, 7), i * 180);
    foes.forEach(f => f.dead = true); b.telegraphs = []; b.seeds = []; for(let y = 0; y < ROWS; y++) for(let x = 0; x < L.w; x++) if(L.g[y][x] === 'W') L.g[y][x] = ' ';
    setTimeout(() => { if(state === 'play') endStage(true); }, 2600); }
  updateBossBar();
}
function updateBossBar(){ if(!boss) return; $('bossFill').style.width = (boss.hp / boss.max * 100) + '%'; }

/* ───────── 끝 ───────── */
function endStage(win){
  if(st.done) return; st.done = true;
  const si = st.si, D = st.def, rec = save.stages[si] || (save.stages[si] = {best:0, sheets:[], clears:0, bestScore:0});
  const secs = Math.round(st.t * 10) / 10;
  let score = 0, prevBest = rec.bestScore || 0;
  if(win){
    sfx('clear'); rec.clears++; save.stats.clears++;
    for(const id of st.sheets) rec.sheets[id] = 1;
    score = Math.max(0, Math.round(20000 - secs * 40)) + st.shards * 20 + st.sheets.length * 1000 + (st.deaths === 0 ? 2000 : 0);
    if(!st.weekly && (!rec.best || secs < rec.best) && ghostRec && ghostRec.p.length){ if(ghost) grant('ghost'); try{ localStorage.setItem(GHOST_KEY(si), JSON.stringify({t:secs, p:ghostRec.p})); }catch(e){} }
    if(!st.weekly){ if(!rec.best || secs < rec.best) rec.best = secs; if(score > (rec.bestScore || 0)) rec.bestScore = score; }
    grant(['s1', 's2', 's3', 's4', 's5', 'boss', 's7', 's8'][si]);
    if(st.deaths === 0) grant('nodeath'); if(si === 0 && secs <= 90) grant('fast1'); if(secs <= D.par) grant('par');
    if(D.boss && st.bossHit === 0) grant('nohitboss');
    const tot = totalSheets(); if(tot >= 1) grant('sheet1'); if(tot >= 9) grant('sheet9'); if(tot >= 18) grant('sheet18');
    if(st.weekly){ const wk = weekKey(); const prev = save.week[wk]; if(!prev || secs < prev) save.week[wk] = secs; save.stats.weekly++; grant('weekly'); }
  }
  save.stats.time += st.t; persist();
  state = 'end'; setHud(false); Music.stop(); $('bossBar').hidden = true;
  $('endEyebrow').textContent = st.weekly ? '이번 주 악보' : D.bonus ? '보너스 스테이지' : `1악장 · ${si + 1}`;
  $('endTitle').textContent = win ? (D.boss ? '침묵이 깨졌어요' : D.name + ' 통과') : '다시 도전해요';
  $('rTime').textContent = fmtT(secs); $('rShard').textContent = st.shards; $('rSheet').textContent = `${st.sheets.length + (win ? 0 : 0)}/${D.sheets}`; $('rDeath').textContent = st.deaths;
  $('rScore').textContent = score.toLocaleString();
  if(window.ResultKit && win && !st.weekly) ResultKit.show($('rScore'), score, prevBest); else { const o = document.querySelector('.rk-cmp'); if(o) o.hidden = true; }
  $('endStory').textContent = win && D.boss ? '숲에 소리가 돌아왔어요. 거목 뿌리 아래에서 다음 악장으로 가는 길이 희미하게 울려요. 2악장 「잠든 오르간 숲」이 곧 열려요.' : win ? D.sub : (st.weekly ? '이번 주 악보는 체력 1로 달려요. 쓰러지면 처음부터예요.' : '');
  // 랭킹
  let sub = null;
  if(win && window.GameRank){
    const entries = [];
    const enc = s => Math.max(1, 1000000 - Math.round(s * 100));
    if(st.weekly) entries.push({board:'week:' + weekKey(), score:enc(secs), detail:{t:secs, s:si}});
    else { entries.push({board:'stage:' + si, score:enc(secs), detail:{t:secs}}); const all = allBest(); if(all) entries.push({board:'time', score:enc(all), detail:{t:Math.round(all * 10) / 10}}); }
    sub = {entries, label:`${st.weekly ? '이번 주 · ' : ''}${D.name} ${fmtT(secs)}`};
  }
  const rs = $('rankSubmit'); rs.innerHTML = ''; if(sub) GameRank.renderSubmit(rs, sub);
  const nx = win && !st.weekly && si + 1 < STAGES.length ? si + 1 : null;
  $('nextBtn').hidden = nx === null; $('nextBtn').textContent = nx !== null ? '다음 · ' + STAGES[nx].name : '';
  $('nextBtn').onclick = () => { sfx('ui'); startStage(nx); };
  $('againBtn').onclick = () => { sfx('ui'); startStage(si, st.weekly); };
  showScreen('scrEnd');
}
function allBest(){ let s = 0; for(let i = 0; i < STAGES.length; i++){ const r = save.stages[i]; if(!r || !r.best) return 0; s += r.best; } return s; }
function totalSheets(){ let n = 0; for(const k in save.stages) n += (save.stages[k].sheets || []).filter(Boolean).length; return n; }
const fmtT = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
function weekKey(){ return window.GameRank ? GameRank.weekKey() : (() => { const d = new Date(), j = new Date(d.getFullYear(), 0, 1); return d.getFullYear() + '-W' + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7); })(); }
function weeklyStage(){ const k = weekKey(), n = parseInt(k.replace(/\D/g, '').slice(-2)) || 0; return n % 5; }
function unlocked(i){ return i === 0 || !!(save.stages[i - 1] && save.stages[i - 1].clears); }

/* ───────── 효과 ───────── */
function burst(x, y, cols, n, sp){ for(let i = 0; i < n; i++){ const a = Math.random() * TAU, s = sp * (.3 + Math.random()); fx.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - sp * .3, t:.5 + Math.random() * .5, max:1, c:cols[i % cols.length], r:.04 + Math.random() * .06}); } }

/* ───────── 그리기 ───────── */
// 배경 실루엣 층(스테이지 색표로 칠해요)
const LAYERS = [];
function mkLayers(){ LAYERS.length = 0; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for(let n = 0; n < 4; n++){ const pts = []; for(let i = 0; i < 160; i++) pts.push(Math.sin(i * .35 + n) * .5 + (rnd() - .5)); const trees = []; for(let i = 0; i < 90; i++) trees.push({x:i * 2.2 + rnd() * 1.5, h:(n === 3 ? 2 : 3) + rnd() * (n === 3 ? 4 : 5), w:.15 + rnd() * .3, b:rnd(), skip:rnd() < .35}); LAYERS.push({pts, trees}); } }
mkLayers();
function sky(D){
  const g = ctx.createLinearGradient(0, 0, 0, H); D.sky.forEach((c, i) => g.addColorStop(i / (D.sky.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 해(달) 빛
  const sx = W * .66 - cam.x * S * .02, sy = H * (D.cave ? .3 : D.boss ? .5 : .55);
  const gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, H * .6); gg.addColorStop(0, D.cave ? 'rgba(160,190,255,.35)' : 'rgba(255,240,210,.85)'); gg.addColorStop(.25, D.cave ? 'rgba(120,140,255,.12)' : 'rgba(255,230,190,.3)'); gg.addColorStop(1, 'rgba(255,230,190,0)');
  ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
  if(!D.cave){ ctx.fillStyle = D.boss ? 'rgba(255,220,220,.9)' : 'rgba(255,250,235,.95)'; ctx.beginPath(); ctx.arc(sx, sy, S * (D.boss ? .9 : .7), 0, TAU); ctx.fill(); }
  // 별 (밤·동굴·보스)
  if(D.cave || D.boss || st.si === 3){ for(let i = 0; i < 70; i++){ const x = (i * 137.5 - cam.x * S * .01) % W, y = (i * 61.3) % (H * .55); ctx.globalAlpha = (.3 + .7 * Math.abs(Math.sin(T * .8 + i))) * (D.cave ? .9 : .5); ctx.fillStyle = '#FFFFFF'; ctx.fillRect((x + W) % W, y, 1.6, 1.6); } ctx.globalAlpha = 1; }
}
function hillLayer(n, par, col, baseY, amp, trees){
  const L0 = LAYERS[n], off = cam.x * S * par, step = S * 1.6, gy = H * baseY;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
  for(let i = -1; i <= W / step + 2; i++){ const wi = i + Math.floor(off / step), sx = i * step - off % step; ctx.lineTo(sx, gy + L0.pts[((wi % 160) + 160) % 160] * amp * S); }
  ctx.lineTo(W, H); ctx.fill();
  const rim = n === 3 ? 'rgba(255,225,200,.10)' : 'rgba(255,235,215,.14)';
  if(trees){ const span = 90 * 2.2 * S; for(const t of L0.trees){ if(t.skip) continue; let X = ((t.x * S - off) % span + span) % span - S * 2; if(X < -S * 2 || X > W + S * 2) continue; const th = t.h * S * (n === 3 ? .8 : .6), by = gy + S * .3;
      const tw = t.w * S; ctx.beginPath(); ctx.moveTo(X - tw * .8, by); ctx.quadraticCurveTo(X - tw * .3, by - th * .5, X - tw * .35, by - th); ctx.lineTo(X + tw * .35, by - th); ctx.quadraticCurveTo(X + tw * .3, by - th * .5, X + tw * .8, by); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, tw * .35); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X, by - th * .55); ctx.quadraticCurveTo(X + S * .4, by - th * .62, X + S * .8, by - th * .78); ctx.moveTo(X, by - th * .45); ctx.quadraticCurveTo(X - S * .4, by - th * .55, X - S * .7, by - th * .7); ctx.stroke();
      const blobs = []; for(let k = 0; k < 5; k++){ const r = S * (n === 3 ? .75 : .52) * (1 + ((t.b * 7 + k) % 3) * .3); blobs.push([X + [0, -1, 1, -.5, .5][k] * r * .7, by - th - S * .1 + [0, .35, .35, -.45, -.45][k] * r * 1.1 + (k ? 0 : -r * .5), r]); }
      ctx.beginPath(); for(const [bx, byy, r] of blobs){ ctx.moveTo(bx + r, byy); ctx.ellipse(bx, byy, r, r * .78, 0, 0, TAU); } ctx.fill();
      ctx.fillStyle = rim; ctx.beginPath(); for(const [bx, byy, r] of blobs){ ctx.moveTo(bx + r * .5, byy - r * .38); ctx.ellipse(bx - r * .18, byy - r * .38, r * .55, r * .28, -.3, 0, TAU); } ctx.fill(); ctx.fillStyle = col; } }
}
function world2screen(x, y){ return [(x - cam.x) * S + W / 2, (y - cam.y) * S + H / 2]; }
function draw(dt){
  const D = st.def;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  sky(D);
  const vy = (cam.y - 9) * S * .15;
  ctx.save(); ctx.translate(0, -vy);
  hillLayer(0, .06, D.hill[0], .5, 1.2, false);
  hillLayer(1, .14, D.hill[1], .58, 1, false);
  // 안개 띠
  { const fg = ctx.createLinearGradient(0, H * .45, 0, H * .8); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, D.cave ? 'rgba(120,120,220,.18)' : 'rgba(255,235,220,.32)'); ctx.fillStyle = fg; ctx.fillRect(0, H * .4, W, H * .45); }
  hillLayer(2, .28, D.hill[2], .64, .7, true);
  if(boss) drawBossBack();
  hillLayer(3, .5, D.hill[3], .72, .6, true);
  ctx.restore();
  // 빛줄기
  if(!D.cave){ ctx.globalCompositeOperation = 'lighter'; for(let i = 0; i < 4; i++){ const lx = ((i * 420 + 200 - cam.x * S * .4) % (W + 600) + W + 600) % (W + 600) - 200; const gr = ctx.createLinearGradient(lx, 0, lx + 200, H); gr.addColorStop(0, 'rgba(255,225,180,.09)'); gr.addColorStop(1, 'rgba(255,225,180,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + 90, 0); ctx.lineTo(lx + 320, H); ctx.lineTo(lx + 170, H); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  const sh = shake > 0 ? (Math.random() - .5) * shake * S * .5 : 0;
  ctx.save(); ctx.translate(sh, sh * .4);
  drawTiles(D);
  drawItems(D);
  for(const lp of L.lamps) drawLamp(lp);
  if(boss) drawBossFront();
  for(const f of foes) drawFoe(f);
  drawQuakes(); drawWind(); drawPends(); drawHarps(); drawBeats(); drawBubbles(); drawEchoes(); drawPads(); drawCrumbs(); drawZips(); drawBells(); drawRSpikes(); drawIces(); drawCannons(); drawLifts(); drawGlasses(); drawFortes(); drawOctaves(); drawWarps(); drawChords(); drawBenches(); drawTris(); drawMboxes(); drawSnares(); drawPedals(); drawArps(); drawAccels(); drawClefs(); drawBises(); drawStaccs(); drawTrems(); drawMarcs(); drawCodas(); drawSosts(); drawVibs(); drawBreaths(); drawTenutos(); drawCadenzas(); drawAcnts(); drawTuttis(); drawRinfs(); drawMarts(); drawPess(); drawSpics(); drawPorts(); drawAtcs(); drawFps(); drawGrvs(); drawMrqs(); drawMrds(); drawDols(); drawAgts(); drawMsts(); drawFurs(); drawGios(); drawSolos(); drawDlrs(); drawTrqs(); drawAnms(); drawDvss(); drawBtas(); drawSegs(); drawFzds(); drawPnts(); drawRtgs(); drawPuns(); drawLegatos(); drawRoars(); drawObls(); drawDims(); drawHarms(); drawStrs(); drawVoltas(); drawHems(); drawClusters(); drawRubatos(); drawSottos(); drawTacets(); drawCalls(); drawBatts(); drawLacs(); drawLegs(); drawMotos(); drawSwallows(); drawRams(); drawPengs(); drawCranes(); drawFrogs(); drawBadgers(); drawBeavers(); drawFoxes(); drawBoars(); drawMagpies(); drawInvert(); drawRits(); drawGuards();
  drawGhost();
  drawPlayer(D);
  drawFx(dt);
  drawNear(D);
  ctx.restore();
  // 화면 가장자리 어둡게 + 다쳤을 때 빨갛게
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, hurtFlash > 0 ? `rgba(200,30,40,${hurtFlash})` : 'rgba(10,10,30,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if(P.dead > 0){ ctx.fillStyle = `rgba(10,12,24,${clamp(1 - P.dead / 1.4, 0, 1) * .8})`; ctx.fillRect(0, 0, W, H); }
}
const INK = '#0B0F18';
function drawTiles(D){
  const x0 = Math.floor(cam.x - W / 2 / S) - 1, x1 = Math.ceil(cam.x + W / 2 / S) + 1, y0 = Math.max(0, Math.floor(cam.y - H / 2 / S) - 1), y1 = Math.min(ROWS - 1, Math.ceil(cam.y + H / 2 / S) + 1);
  const acc = D.acc;
  // 땅 아래가 화면 끝까지 이어지게
  const [, gyB] = world2screen(0, ROWS); if(gyB < H){ ctx.fillStyle = INK; ctx.fillRect(0, gyB - 1, W, H - gyB + 2); }
  for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){
    const ch = tileAt(x, y); if(ch === ' ' || x < 0 || x >= L.w) continue;
    const [sx, sy] = world2screen(x, y);
    if(ch === '#' || ch === 'W'){
      if(ch === 'W' && boss){ continue; }
      ctx.fillStyle = INK; ctx.fillRect(sx - .5, sy - .5, S + 1, S + 1);
      const up = tileAt(x, y - 1), open = !solidCh(up) && up !== '#';
      if(open){ // 윗면: 둥근 끝 + 빛 테두리 + 풀
        const l = !solidCh(tileAt(x - 1, y)) && tileAt(x - 1, y) !== '#', r = !solidCh(tileAt(x + 1, y)) && tileAt(x + 1, y) !== '#';
        if(l || r){ ctx.fillStyle = D.sky[0]; ctx.globalAlpha = 0; }
        ctx.globalAlpha = 1;
        const g = ctx.createLinearGradient(0, sy - 2, 0, sy + S * .35); g.addColorStop(0, hexA(acc, .55)); g.addColorStop(1, hexA(acc, 0)); ctx.fillStyle = g; ctx.fillRect(sx, sy, S, S * .35);
        ctx.fillStyle = hexA(acc, .9); ctx.fillRect(sx, sy, S + .5, Math.max(1.5, S * .045));
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineCap = 'round';
        for(let k = 0; k < 4; k++){ const gx = sx + (k + .3 + hash(x, k) * .5) * S / 4, hh = S * (.16 + hash(k, x) * .22), sw = Math.sin(T * 2 + x * .9 + k) * S * .05; ctx.beginPath(); ctx.moveTo(gx, sy + 1); ctx.quadraticCurveTo(gx + sw, sy - hh * .5, gx + sw * 1.8, sy - hh); ctx.stroke(); }
        if(hash(x, y * 3) < .18 && up === ' '){ const cs = 'GDAE'[Math.floor(hash(y, x) * 4)], fx0 = sx + S * (.3 + hash(x + 3, y) * .4), fy0 = sy - S * .3; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx0, sy); ctx.lineTo(fx0, fy0); ctx.stroke(); glow(fx0, fy0, S * .5, hexA(COL[cs], .45)); ctx.fillStyle = COL[cs]; ctx.beginPath(); ctx.arc(fx0, fy0, S * .07, 0, TAU); ctx.fill(); }
        if(l){ ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(sx + S * .18, sy + S * .18, S * .2, 0, TAU); ctx.fill(); }
      }
      const dn = tileAt(x, y + 1); if(dn === ' ' && y < ROWS - 1){ for(let k = 0; k < 3; k++){ const mx = sx + (k + .5) * S / 3, ml = S * (.15 + hash(x * 7, k) * .5) + Math.sin(T + x + k) * 2; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, sy + S); ctx.lineTo(mx + Math.sin(T * 1.5 + k) * 2, sy + S + ml); ctx.stroke(); } }
    } else if(ch === '='){
      ctx.fillStyle = INK; roundRect(sx - 1, sy, S + 2, S * .28, S * .1); ctx.fill();
      ctx.fillStyle = hexA(acc, .75); ctx.fillRect(sx, sy, S, Math.max(1.5, S * .04));
      if(tileAt(x - 1, y) !== '='){ ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + S * .2, sy + S * .28); ctx.lineTo(sx + S * .1, sy + S * .7); ctx.stroke(); }
      if(tileAt(x + 1, y) !== '='){ ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + S * .8, sy + S * .28); ctx.lineTo(sx + S * .95, sy + S * .65); ctx.stroke(); }
    } else if(ch === '^'){
      ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(sx, sy + S); for(let k = 0; k < 4; k++){ ctx.lineTo(sx + (k + .5) * S / 4, sy + S * (.25 + hash(x, k) * .2)); ctx.lineTo(sx + (k + 1) * S / 4, sy + S); } ctx.fill();
      ctx.fillStyle = '#FF5A5F'; for(let k = 0; k < 4; k++){ ctx.beginPath(); ctx.arc(sx + (k + .5) * S / 4, sy + S * (.28 + hash(x, k) * .2), S * .03, 0, TAU); ctx.fill(); }
    } else if('gdae'.includes(ch)){
      const c = COL[ch.toUpperCase()], on = L.echo[ch], fl = on > 0 && (on > .7 || Math.sin(T * 30) > 0);
      if(fl){ glow(sx + S / 2, sy + S * .15, S * 1.1, hexA(c, .35)); ctx.fillStyle = c; roundRect(sx + 1, sy, S - 2, S * .26, S * .12); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(sx + S * .15, sy + S * .05, S * .7, S * .05);
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); for(let k = 0; k <= 8; k++){ const px = sx + k * S / 8, py = sy + S * .32 + Math.sin(T * 40 + k + x) * S * .04; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      else { ctx.strokeStyle = hexA(c, .55 + Math.sin(T * 3 + x) * .2); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); roundRect(sx + 2, sy + 1, S - 4, S * .24, S * .1); ctx.stroke(); ctx.setLineDash([]);
        if(tileAt(x - 1, y) !== ch){ ctx.fillStyle = c; ctx.font = `800 ${S * .32}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(ch.toUpperCase(), sx + S * .5, sy - S * .2); } }
    } else if(ch === 'V'){ // 오르간 관: 금빛 관 + 입 모양 구멍
      const top = tileAt(x, y - 1) !== 'V', cx = sx + S / 2;
      const gr = ctx.createLinearGradient(sx, 0, sx + S, 0); gr.addColorStop(0, '#8A5A1E'); gr.addColorStop(.35, '#F5D28A'); gr.addColorStop(.6, '#E0A84A'); gr.addColorStop(1, '#7A4A16');
      ctx.fillStyle = gr; ctx.fillRect(sx + S * .14, sy + (top ? S * .18 : 0), S * .72, S - (top ? S * .18 : 0) + 1);
      if(top){ ctx.fillStyle = '#F5D28A'; roundRect(sx + S * .06, sy + S * .08, S * .88, S * .18, S * .06); ctx.fill();
        const pp = L.pipes.find(o => o.x === x && o.y === y), on = pp && pp.on;
        ctx.fillStyle = on ? '#FFF4D6' : '#3A240C'; ctx.beginPath(); ctx.ellipse(cx, sy + S * .62, S * .2, S * (on ? .11 : .07), 0, 0, TAU); ctx.fill();
        if(pp && pp.warn && Math.sin(T * 40) > 0) glow(cx, sy + S * .2, S * .8, 'rgba(255,220,140,.45)'); }
      else { ctx.strokeStyle = 'rgba(60,36,12,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx + S * .3, sy); ctx.lineTo(sx + S * .3, sy + S); ctx.stroke(); }
    } else if(ch === 'J'){ // 공명 꽃: 꽃잎 접시 + 가운데 현 무늬, 밟으면 꽃잎이 활짝
      const k = L.bloom[(x + .5) + ',' + y] || 0, cx = sx + S / 2, cy = sy + S * .55, br = 1 + Math.sin(T * 3 + x) * .04 + k * .35;
      glow(cx, cy, S * 1.2, 'rgba(200,107,255,.3)');
      ctx.fillStyle = INK; ctx.fillRect(cx - S * .06, cy, S * .12, S * .45);
      for(let i = 0; i < 6; i++){ const an = -Math.PI / 2 + (i - 2.5) * .5 * br; ctx.save(); ctx.translate(cx, cy); ctx.rotate(an + Math.PI / 2); ctx.fillStyle = i % 2 ? '#E7B3FF' : '#C86BFF'; ctx.beginPath(); ctx.ellipse(0, -S * .26 * br, S * .12, S * .26 * br, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#FFE7C2'; ctx.beginPath(); ctx.ellipse(cx, cy - S * .05, S * .22, S * .1, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(200,107,255,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); for(let q = -1; q <= 1; q++){ ctx.moveTo(cx - S * .16, cy - S * .05 + q * S * .03); ctx.lineTo(cx + S * .16, cy - S * .05 + q * S * .03); } ctx.stroke();
    } else if(ch === 'C'){
      glow(sx + S / 2, sy + S / 2, S, 'rgba(52,199,89,.22)');
      ctx.fillStyle = 'rgba(160,240,190,.55)'; ctx.beginPath(); ctx.moveTo(sx + S * .2, sy + S); ctx.lineTo(sx + S * .05, sy + S * .3); ctx.lineTo(sx + S * .4, sy); ctx.lineTo(sx + S * .75, sy + S * .1); ctx.lineTo(sx + S * .95, sy + S * .6); ctx.lineTo(sx + S * .8, sy + S); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(230,255,240,.9)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(sx + S * .4, sy); ctx.lineTo(sx + S * .5, sy + S * .6); ctx.lineTo(sx + S * .2, sy + S); ctx.moveTo(sx + S * .5, sy + S * .6); ctx.lineTo(sx + S * .95, sy + S * .6); ctx.stroke();
      const sp = (T * .7 + x * .3 + y * .2) % 1; ctx.fillStyle = `rgba(255,255,255,${1 - sp})`; ctx.beginPath(); ctx.arc(sx + S * .6, sy + S * .3, S * .05 * (1 + sp), 0, TAU); ctx.fill();
    } else if(ch === 'B'){
      ctx.fillStyle = '#141A2C'; ctx.fillRect(sx, sy, S, S); ctx.strokeStyle = 'rgba(47,155,255,.25)'; ctx.lineWidth = 1; ctx.strokeRect(sx + 2, sy + 2, S - 4, S - 4);
      if(tileAt(x, y - 1) !== 'B'){ glow(sx + S / 2, sy + S / 2, S * .9, 'rgba(47,155,255,.4)'); ctx.strokeStyle = '#7CC0FF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + S * .5, sy + S * .2); ctx.lineTo(sx + S * .3, sy + S * .55); ctx.lineTo(sx + S * .7, sy + S * .55); ctx.lineTo(sx + S * .5, sy + S * .85); ctx.stroke(); }
    } else if(ch === 'H'){
      const g = L.gates.find(q => q.x === x); if(!g) continue; if(tileAt(x, y - 1) === 'H') continue; // 맨 위 칸에서 한 번만
      drawGate(g, sx, sy);
    }
  }
  // 울림문 열림 처리
  for(const g of L.gates) if(g.solved){ g.open = Math.min(1, g.open + 1 / 60); if(g.open >= 1 && tileAt(g.x, g.y) === 'H'){ for(let k = 0; k < 3; k++) L.g[g.y - k][g.x] = ' '; } if(g.open < 1){ const [sx, sy] = world2screen(g.x, g.y - 2); ctx.globalAlpha = 1 - g.open; drawGate(g, sx, sy); ctx.globalAlpha = 1; } }
}
function drawGate(g, sx, sy){
  ctx.fillStyle = INK; roundRect(sx + S * .08, sy - S * .1, S * .84, S * 3.1, S * .4); ctx.fill();
  ctx.strokeStyle = hexA(st.def.acc, .6); ctx.lineWidth = 2; roundRect(sx + S * .08, sy - S * .1, S * .84, S * 3.1, S * .4); ctx.stroke();
  const n = g.seq.length, near = Math.abs(g.x + .5 - P.x) < 4;
  g.seq.forEach((s, i) => { const cy = sy + S * (.35 + i * 2.3 / Math.max(1, n - 1)), lit = i < g.prog; glow(sx + S / 2, cy, S * (lit ? 1.2 : near ? .7 : .45), hexA(COL[s], lit ? .7 : .35)); ctx.fillStyle = lit ? '#FFFFFF' : COL[s]; ctx.beginPath(); ctx.arc(sx + S / 2, cy, S * .14, 0, TAU); ctx.fill();
    if(near){ ctx.fillStyle = lit ? COL[s] : '#FFFFFF'; ctx.font = `800 ${S * .2}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, sx + S / 2, cy + 1); ctx.textBaseline = 'alphabetic'; } });
}
function drawItems(D){
  for(const it of items){
    if(it.got && it.k !== 'S' && it.k !== 'X') continue;
    if(it.drop){ it.vy = (it.vy || 0) + 30 / 60; it.y += it.vy / 60; it.x += (it.vx || 0) / 60; if(solidCh(tileAt(Math.floor(it.x), Math.floor(it.y + .2)))){ it.y = Math.floor(it.y + .2) - .2; it.vy = 0; it.vx *= .5; it.drop = it.vy !== 0 && false; } }
    const [sx, sy] = world2screen(it.x, it.y); if(sx < -S * 3 || sx > W + S * 3) continue;
    const bob = Math.sin(T * 3 + it.x) * S * .08;
    if(it.k === 'n'){ glow(sx, sy + bob, S * .55, 'rgba(255,214,120,.5)'); ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.ellipse(sx - S * .05, sy + bob + S * .08, S * .09, S * .07, -.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.beginPath(); ctx.moveTo(sx + S * .03, sy + bob + S * .07); ctx.lineTo(sx + S * .03, sy + bob - S * .15); ctx.quadraticCurveTo(sx + S * .12, sy + bob - S * .1, sx + S * .14, sy + bob - S * .04); ctx.stroke(); }
    else if(it.k === '*'){ glow(sx, sy + bob, S * 1.3, it.got ? 'rgba(255,255,255,.18)' : 'rgba(255,240,200,.55)'); ctx.save(); ctx.translate(sx, sy + bob); ctx.rotate(Math.sin(T * 1.5) * .15); ctx.globalAlpha = it.got ? .35 : 1; ctx.fillStyle = '#FFF8E8'; roundRect(-S * .22, -S * .28, S * .44, S * .56, S * .05); ctx.fill(); ctx.strokeStyle = '#B5651D'; ctx.lineWidth = 1; for(let k = 0; k < 4; k++){ ctx.beginPath(); ctx.moveTo(-S * .16, -S * .16 + k * S * .09); ctx.lineTo(S * .16, -S * .16 + k * S * .09); ctx.stroke(); } ctx.fillStyle = '#B5651D'; ctx.beginPath(); ctx.arc(-S * .05, S * .03, S * .04, 0, TAU); ctx.arc(S * .07, -S * .06, S * .04, 0, TAU); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; }
    else if(it.k === 'O') drawRing(it, sx, sy);
    else if(it.k === 'h'){ glow(sx, sy + bob, S * .7, 'rgba(255,90,95,.5)'); heart(sx, sy + bob, S * .22, '#FF6B6B'); }
    else if(it.k === 'Q'){
      if(it.hid){ const ph = (T * .45 + it.id * .37) % 1; if(ph < .25){ const a = Math.sin(ph / .25 * Math.PI) * .5; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#C9F5D5'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, sy, S * (.2 + ph * 1.6), 0, TAU); ctx.stroke(); ctx.restore(); } continue; }
      it.rev = Math.max(0, it.rev - 1 / 60); const sc = 1 + it.rev * .5, w = S * .62 * sc, h = S * .44 * sc, cy = sy + S * .28 - h / 2;
      glow(sx, cy, S * 1.5, 'rgba(52,199,89,' + (.35 + Math.sin(T * 4) * .12) + ')');
      ctx.fillStyle = '#6B4424'; roundRect(sx - w / 2, cy - h / 2, w, h, S * .06); ctx.fill();
      ctx.fillStyle = '#8A5A30'; roundRect(sx - w / 2, cy - h / 2 - S * .1 * sc, w, S * .18 * sc, S * .06); ctx.fill();
      ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = Math.max(1.5, S * .045); ctx.strokeRect(sx - w / 2 + 1, cy - h / 2 - S * .1 * sc, w - 2, h + S * .1 * sc);
      ctx.fillStyle = COL.A; ctx.font = `900 ${Math.round(S * .3 * sc)}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', sx, cy + S * .04); ctx.textBaseline = 'alphabetic'; }
    else if(it.k === 'R'){ const c = COL[it.abil === 'DJ' ? 'D' : it.abil]; glow(sx, sy + bob, S * 2.4, hexA(c, .5)); ctx.save(); ctx.translate(sx, sy + bob); ctx.rotate(T); for(let k = 0; k < 4; k++){ ctx.rotate(TAU / 4); ctx.fillStyle = hexA(c, .8); ctx.beginPath(); ctx.ellipse(S * .32, 0, S * .22, S * .06, 0, 0, TAU); ctx.fill(); } ctx.restore(); ctx.fillStyle = '#FFFFFF'; ctx.font = `900 ${S * .42}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.abil === 'DJ' ? 'D²' : it.abil, sx, sy + bob + 1); ctx.textBaseline = 'alphabetic'; }
    else if(it.k === 'S'){ const c = it.lit ? '#9CF0B0' : '#2F9BFF'; glow(sx, sy, S * (it.lit ? 1.4 : 1), hexA(c, it.lit ? .6 : .35 + Math.sin(T * 4) * .15)); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(sx, sy, S * .3, 0, TAU); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, sy, S * .2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(sx, sy, S * .07, 0, TAU); ctx.fillStyle = c; ctx.fill(); }
    else if(it.k === 'X'){ const h = S * 3.2; ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(sx - S * .9, sy); ctx.lineTo(sx - S * .9, sy - h * .65); ctx.quadraticCurveTo(sx, sy - h * 1.1, sx + S * .9, sy - h * .65); ctx.lineTo(sx + S * .9, sy); ctx.lineTo(sx + S * .6, sy); ctx.lineTo(sx + S * .6, sy - h * .62); ctx.quadraticCurveTo(sx, sy - h * .95, sx - S * .6, sy - h * .62); ctx.lineTo(sx - S * .6, sy); ctx.fill();
      const gg = ctx.createLinearGradient(0, sy - h, 0, sy); gg.addColorStop(0, 'rgba(255,250,230,.9)'); gg.addColorStop(1, hexA(D.acc, .5)); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(sx - S * .6, sy); ctx.lineTo(sx - S * .6, sy - h * .62); ctx.quadraticCurveTo(sx, sy - h * .95, sx + S * .6, sy - h * .62); ctx.lineTo(sx + S * .6, sy); ctx.fill(); glow(sx, sy - h * .5, S * 3, hexA(D.acc, .35));
      for(let k = 0; k < 5; k++){ const py = sy - ((T * .8 + k / 5) % 1) * h * .8; ctx.fillStyle = `rgba(255,255,255,${.8 - ((T * .8 + k / 5) % 1) * .8})`; ctx.beginPath(); ctx.arc(sx + Math.sin(T * 2 + k * 2) * S * .3, py, S * .04, 0, TAU); ctx.fill(); } }
  }
  items = items.filter(it => !(it.got && it.k === 'n'));
}
function drawLamp(lp){
  const [sx, sy] = world2screen(lp.x, lp.y); if(sx < -S * 2 || sx > W + S * 2) return;
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * .08); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - S * 1.5); ctx.quadraticCurveTo(sx, sy - S * 1.9, sx + S * .3, sy - S * 1.9); ctx.stroke();
  // 소리굽쇠 모양 등불
  ctx.beginPath(); ctx.moveTo(sx + S * .18, sy - S * 1.6); ctx.lineTo(sx + S * .18, sy - S * 2.2); ctx.moveTo(sx + S * .42, sy - S * 1.6); ctx.lineTo(sx + S * .42, sy - S * 2.2); ctx.stroke();
  if(lp.lit){ glow(sx + S * .3, sy - S * 2, S * 2.2, 'rgba(255,214,120,.55)'); ctx.fillStyle = '#FFE8A8'; ctx.beginPath(); ctx.arc(sx + S * .3, sy - S * 1.95, S * .12 + Math.sin(T * 6) * S * .015, 0, TAU); ctx.fill(); }
  else { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(sx + S * .3, sy - S * 1.95, S * .08, 0, TAU); ctx.fill(); }
}
function drawPlayer(D){
  if(P.dead > 0) return;
  const [sx, sy] = world2screen(P.x, P.y);
  if(P.glideOn){ ctx.save(); ctx.strokeStyle = COL.D; ctx.fillStyle = COL.D; ctx.globalAlpha = .85; ctx.lineWidth = 3; ctx.lineCap = 'round'; const gy = sy - S * 1.75 + Math.sin(T * 8) * 2; // 늘임표 𝄐: 반원 + 점
    ctx.beginPath(); ctx.arc(sx, gy, S * .42, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.beginPath(); ctx.arc(sx, gy - S * .08, S * .07, 0, TAU); ctx.fill(); ctx.globalAlpha = .25; ctx.beginPath(); ctx.ellipse(sx, sy - S * 1.2, S * .9, S * .18, 0, Math.PI, TAU); ctx.fill(); ctx.restore(); }
  if(save.up.ward && !st.weekly){ const rd = !(st.wardT > 0); ctx.save(); ctx.globalAlpha = rd ? .55 + Math.sin(T * 3) * .12 : .25; ctx.strokeStyle = '#7FB8FF'; ctx.lineWidth = 2; ctx.beginPath();
    if(rd) ctx.arc(sx, sy - S * .7, S * .95, 0, TAU); else ctx.arc(sx, sy - S * .7, S * .95, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - st.wardT / WARD_CD)); ctx.stroke(); ctx.restore(); }
  if(P.inv > 0 && Math.sin(T * 40) > .3) ctx.globalAlpha = .45;
  // 목도리 (세상 좌표)
  ctx.strokeStyle = D.acc === '#FFB020' ? '#FFB020' : '#FFB020'; ctx.lineWidth = S * .16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); P.scarf.forEach((s, i) => { const [x, y] = world2screen(s.x, s.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = S * .05; ctx.stroke();
  glow(sx, sy - S * 1.2, S * 2.6, 'rgba(255,200,120,.28)');
  ctx.save(); ctx.translate(sx, sy);
  const sq = P.land > 0 ? 1 - P.land * 1.2 : P.onG ? 1 : 1 + Math.min(.15, Math.abs(P.vy) * .006);
  ctx.scale(P.face * (2 - sq) * S / 40, sq * S / 40);
  const ph = P.run, lg = Math.sin(ph) * 9 * (P.onG ? 1 : .2), air = !P.onG;
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -20); ctx.lineTo(-3 + (air ? -4 : lg), air ? -6 : -1); ctx.moveTo(3, -20); ctx.lineTo(3 + (air ? 6 : -lg), air ? -9 : -1); ctx.stroke();
  // 망토 몸통
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(14, -34, 15 + Math.sin(T * 5) * 1.5 - P.vx * .4, -16); ctx.quadraticCurveTo(0, -12, -15 - P.vx * .2, -17); ctx.quadraticCurveTo(-12, -34, 0, -46); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -50, 9.5, 0, TAU); ctx.fill();
  // 뾰족 두건
  ctx.beginPath(); ctx.moveTo(-8, -54); ctx.quadraticCurveTo(-4, -66, -14, -70); ctx.quadraticCurveTo(2, -66, 8, -56); ctx.fill();
  ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.ellipse(5.5, -51, 2.2, 2.6, 0, 0, TAU); ctx.fill();
  // 등에 멘 바이올린
  ctx.fillStyle = '#5A3418'; ctx.beginPath(); ctx.ellipse(-9, -34, 5, 8, -.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E9D8B6'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-12, -40); ctx.lineTo(-5, -27); ctx.stroke();
  // 활
  ctx.strokeStyle = '#E9D8B6'; ctx.lineWidth = 2.2; const ba = P.atkT > 0 ? (-1.7 + (1 - P.atkT / .22) * 2.8) : -.55 + Math.sin(T * 2) * .05; ctx.save(); ctx.translate(7, -30); ctx.rotate(ba); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(40, 0); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(38, 2); ctx.stroke(); ctx.restore();
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawFoe(f){
  const [sx, sy] = world2screen(f.x, f.y); if(sx < -S * 3 || sx > W + S * 3) return;
  const k = S / 40, wh = f.flash > 0;
  if(f.tempo){ ctx.save(); ctx.fillStyle = '#FF8A1F'; ctx.font = `800 ${Math.round(S * .32)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = .65 + .35 * Math.sin(T * 10); ctx.fillText('»', sx, sy - (f.h + .6) * S); ctx.restore(); }
  if(f.k === 'e' && f.lead && f.mate && !f.mate.dead && !f.dead){ const [mx, my] = world2screen(f.mate.x, f.mate.y); ctx.save(); ctx.strokeStyle = '#7A8CFF'; ctx.lineWidth = Math.max(2, S * .07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy - f.h * S - 4); ctx.quadraticCurveTo((sx + mx) / 2, Math.min(sy, my) - f.h * S - S * .55, mx, my - f.h * S - 4); ctx.stroke(); ctx.restore(); }
  if(f.k === 'e' && f.tieT > 0){ ctx.save(); ctx.fillStyle = '#7A8CFF'; ctx.font = `800 ${Math.round(S * .36)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = .7 + .3 * Math.sin(T * 14); ctx.fillText(Math.ceil(f.tieT) + '', sx, sy - (f.h + .8) * S); ctx.restore(); }
  if(f.k === 'y' && (f.state === 'tele' || f.state === 'buzz')){ const by = world2screen(f.x, f.by)[1], L = TRILL_LEN * S; ctx.save(); ctx.lineCap = 'round';
    if(f.state === 'tele'){ ctx.strokeStyle = hexA('#FFC83D', .5 + .4 * Math.sin(T * 30)); ctx.lineWidth = 2; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(sx - L, by); ctx.lineTo(sx + L, by); ctx.stroke(); }
    else { glow(sx, by, L * .6, 'rgba(255,200,61,.25)'); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 5; ctx.beginPath(); for(let i = 0; i <= 44; i++){ const x = sx - L + i * L / 22, yy = by + Math.sin(i * 1.6 + T * 60) * 4; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - L, by); ctx.lineTo(sx + L, by); ctx.stroke(); }
    ctx.restore(); }
  ctx.save(); ctx.translate(sx, sy); ctx.scale((f.face || -1) * -k, k);
  ctx.fillStyle = wh ? '#FFFFFF' : INK;
  const eye = (x, y, c, r = 3) => { glow(x, y, 14, hexA(c, .55)); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : INK; };
  if(f.k === 's'){ const br = Math.sin(f.t * 6) * 2; ctx.beginPath(); ctx.ellipse(0, -11, 17 + br, 11 - br * .5, 0, Math.PI, 0); ctx.lineTo(17, 0); ctx.lineTo(-17, 0); ctx.fill(); for(let i = 0; i < 6; i++){ ctx.beginPath(); ctx.moveTo(-14 + i * 6, -10 - Math.abs(Math.sin(i)) * 6); ctx.lineTo(-12 + i * 6, -24 - (i % 2) * 5); ctx.lineTo(-10 + i * 6, -10); ctx.fill(); } eye(-9, -9, '#FF8A3D', 2.5); }
  else if(f.k === 'w'){ const run = Math.abs(f.vx) > .5, tele = f.state === 'tele'; ctx.beginPath(); ctx.ellipse(2, -20, 24, 12, 0, 0, TAU); ctx.fill(); for(let i = 0; i < 4; i++){ const lx = -14 + i * 10, kk = Math.sin(f.t * (f.state === 'dash' ? 26 : 12) + i * 1.7) * 7 * (run ? 1 : .15); ctx.fillRect(lx + kk * .3, -12, 4, 12); }
    ctx.beginPath(); ctx.ellipse(-22, -26, 10, 8, .3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-26, -32); ctx.lineTo(-24, -42); ctx.lineTo(-18, -32); ctx.fill(); ctx.beginPath(); ctx.moveTo(24, -24); ctx.quadraticCurveTo(36, -30, 34, -18); ctx.fill();
    for(let i = 0; i < 6; i++){ ctx.beginPath(); ctx.moveTo(-10 + i * 6, -30); ctx.lineTo(-8 + i * 6, -38 - (i % 2) * 4); ctx.lineTo(-4 + i * 6, -30); ctx.fill(); } eye(-27, -28, tele ? '#FFFFFF' : '#FF4D6D', tele ? 4.5 : 2.6); if(tele){ ctx.fillStyle = '#FF4D6D'; ctx.font = '900 20px sans-serif'; ctx.fillText('!', -30, -48); } }
  else if(f.k === 'l'){ // 약음기 나방: 회색 날개 넷 + 더듬이 + 몸에 작은 약음기(빗 모양)
    if(f.state === 'tele'){ ctx.restore(); ctx.save(); const R = MUTE_R * S, cy = sy - S * .35, p = 1 - f.st / MUTE_WARN; ctx.strokeStyle = hexA('#8E8E93', .45 + .35 * Math.sin(T * 24)); ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(sx, cy, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = hexA('#AEAEB2', .1 + .12 * p); ctx.beginPath(); ctx.arc(sx, cy, R * p, 0, TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(sx, sy); ctx.scale((f.face || -1) * -k, k); ctx.fillStyle = wh ? '#FFFFFF' : INK; }
    const fl = Math.sin(f.t * (f.state === 'tele' ? 30 : 14)) * 8;
    ctx.fillStyle = wh ? '#FFFFFF' : '#8E8E93'; ctx.beginPath(); ctx.ellipse(-8, -22 - fl * .5, 11, 7 + fl * .3, -.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, -22 - fl * .5, 11, 7 + fl * .3, .5, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#C7C7CC'; ctx.beginPath(); ctx.ellipse(-7, -10 + fl * .3, 8, 5, .4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, -10 + fl * .3, 8, 5, -.4, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : INK; ctx.beginPath(); ctx.ellipse(0, -15, 4.5, 10, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFF' : INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2, -24); ctx.quadraticCurveTo(-6, -32, -10, -33); ctx.moveTo(2, -24); ctx.quadraticCurveTo(6, -32, 10, -33); ctx.stroke();
    ctx.fillStyle = '#5A3A22'; ctx.fillRect(-3.5, -17, 7, 5); ctx.fillStyle = '#E8D6B0'; for(let i = 0; i < 3; i++) ctx.fillRect(-3 + i * 2.4, -12, 1.2, 3);
    eye(-2, -22, f.state === 'tele' ? '#FFFFFF' : '#AEAEB2', 1.8); }
  else if(f.k === 'p'){ // 부리 찌르레기: 날렵한 몸 + 긴 금빛 부리, 겨눌 때 부리 번쩍
    if(f.state === 'tele'){ ctx.restore(); const [tx, ty] = world2screen(f.tx, f.ty); ctx.save(); ctx.strokeStyle = 'rgba(255,210,122,.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(sx, sy - S * .3); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(tx, ty, S * .3, 0, TAU); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(sx, sy); ctx.scale((f.face || -1) * -k, k); ctx.fillStyle = wh ? '#FFFFFF' : INK; }
    const dive = f.state === 'dive' || f.state === 'stuck', fl = dive ? 0 : Math.sin(f.t * 16) * 9;
    ctx.save(); if(dive){ ctx.rotate(f.state === 'stuck' ? -1.2 : -Math.atan2(f.dvy || 1, Math.abs(f.dvx || .01))); }
    ctx.beginPath(); ctx.ellipse(0, -12, 13, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(24, -18); ctx.lineTo(12, -9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, -16); ctx.quadraticCurveTo(-8, -30 - fl, -20, -26 - fl); ctx.quadraticCurveTo(-10, -18, -4, -12); ctx.fill();
    ctx.fillStyle = f.state === 'tele' && Math.sin(f.t * 40) > 0 ? '#FFFFFF' : '#FFC23D'; ctx.beginPath(); ctx.moveTo(-12, -13); ctx.lineTo(-28, -11); ctx.lineTo(-12, -9); ctx.fill();
    eye(-6, -14, f.state === 'tele' ? '#FFFFFF' : '#FFC23D', 2.2); ctx.restore();
    if(f.state === 'stuck'){ ctx.fillStyle = '#FFE6A8'; ctx.font = '800 13px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.save(); ctx.scale((f.face || -1) * -1, 1); ctx.fillText('?!', 0, -34); ctx.restore(); } }
  else if(f.k === 'r'){ // 실 + 둥근 몸 + 다리 8개 + 보라 눈 셋
    const [, ay] = world2screen(f.x, f.ay), th = (sy - ay) / k; ctx.strokeStyle = wh ? '#FFF' : 'rgba(200,190,255,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -th); ctx.lineTo(0, -14); ctx.stroke();
    const tele = f.state === 'tele', lg = f.state === 'drop' ? 4 : Math.sin(f.t * 8) * 2;
    ctx.strokeStyle = wh ? '#FFF' : INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for(let i = 0; i < 4; i++) for(const sd of [-1, 1]){ const a = -8 + i * 5; ctx.beginPath(); ctx.moveTo(sd * 5, a); ctx.quadraticCurveTo(sd * 15, a - 8 + lg * (i % 2 ? 1 : -1), sd * 19, a + 4 + i * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(0, -4, 9, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -15, 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFF' : hexA('#B9A6FF', .7); ctx.lineWidth = 1.2; for(let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.moveTo(-5, -4 + i * 3); ctx.lineTo(5, -4 + i * 3); ctx.stroke(); }
    eye(-3, -16, tele ? '#FFFFFF' : '#B9A6FF', tele ? 2.6 : 1.8); eye(3, -16, tele ? '#FFFFFF' : '#B9A6FF', tele ? 2.6 : 1.8);
    if(tele){ ctx.fillStyle = '#B9A6FF'; ctx.font = '900 16px sans-serif'; ctx.fillText('!', -4, -26); } }
  else if(f.k === 'h'){ // 통통 북공: 둥근 북 몸통 + 빛나는 띠, 튈 때 늘어나고 땅에 닿으면 납작
    const st2 = f.stun > 0, sy2 = f.onG ? 1 - (f.sq || 0) * 1.5 : 1 + Math.min(.18, Math.abs(f.vy) * .012), sx2 = 2 - sy2;
    ctx.save(); ctx.translate(0, -12); ctx.scale(sx2, sy2);
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : hexA('#FF8FB0', st2 ? .4 : .9); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(0, 0, 12, 4, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.2; for(let i = -2; i <= 2; i++){ ctx.beginPath(); ctx.moveTo(i * 4.5, -3.6); ctx.lineTo(i * 4.5 + 2, 3.6); ctx.stroke(); }
    ctx.fillStyle = wh ? '#FFFFFF' : INK; ctx.restore();
    if(st2){ ctx.fillStyle = '#FFB0C8'; ctx.font = '800 9px sans-serif'; ctx.fillText('x', -7, -14); ctx.fillText('x', 2, -14); } else { eye(-4, -15, '#FFB0C8', 2.2); eye(4, -15, '#FFB0C8', 2.2); }
    ctx.strokeStyle = hexA('#FFE3A0', .8); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -26); ctx.lineTo(15, -36); ctx.stroke(); ctx.fillStyle = '#FFE3A0'; ctx.beginPath(); ctx.arc(15, -36, 2.4, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : INK; }
  else if(f.k === 'm'){ // 흙더미 + 고개 내민 두더지(음표 모자), 숨으면 흙더미만
    const up = f.state === 'up' || f.stun > 0, pk = f.state === 'peek', h = up ? Math.min(1, (1.6 - f.st) / .15 + (f.stun > 0 ? 1 : 0)) : pk ? .2 + Math.sin(T * 40) * .08 : 0;
    ctx.fillStyle = '#8A6A44'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 7, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#B08A5A'; for(let i = -2; i <= 2; i++){ ctx.beginPath(); ctx.arc(i * 6, -3 - Math.abs(i % 2) * 2, 3, 0, TAU); ctx.fill(); }
    if(h > 0){ ctx.save(); ctx.beginPath(); ctx.rect(-20, -60, 40, 57); ctx.clip(); const by = -2 - h * 22;
      ctx.fillStyle = wh ? '#FFFFFF' : '#6E5A4A'; ctx.beginPath(); ctx.ellipse(0, by + 8, 11, 13, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#F2C9B0'; ctx.beginPath(); ctx.ellipse(f.face * 3, by + 10, 6, 4.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#E86A7A'; ctx.beginPath(); ctx.arc(f.face * 6, by + 9, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = INK; if(f.stun > 0){ ctx.font = '800 9px sans-serif'; ctx.fillText('x', -7, by + 5); ctx.fillText('x', 2, by + 5); } else { ctx.beginPath(); ctx.arc(-4 + f.face * 2, by + 3, 1.7, 0, TAU); ctx.arc(4 + f.face * 2, by + 3, 1.7, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#2E2F33'; ctx.beginPath(); ctx.ellipse(-2, by - 7, 5, 3.6, -.3, 0, TAU); ctx.fill(); ctx.fillRect(2, by - 20, 2, 13); ctx.beginPath(); ctx.moveTo(4, by - 20); ctx.quadraticCurveTo(11, by - 16, 8, by - 11); ctx.lineTo(4, by - 15); ctx.fill();
      ctx.restore(); ctx.fillStyle = '#8A6A44'; ctx.beginPath(); ctx.ellipse(0, 0, 17, 5, 0, Math.PI, 0); ctx.fill(); }
    if(pk){ ctx.fillStyle = '#C9A06A'; ctx.font = '900 15px sans-serif'; ctx.fillText('!', -3, -14); } }
  else if(f.k === 'y'){ // 트릴 벌: 노랑·검정 줄무늬 몸 + 빠른 날개, 떨 때는 머리 위 tr~
    const fw = f.state === 'tele' || f.state === 'buzz' ? 60 : 30; ctx.fillStyle = 'rgba(220,240,255,.55)'; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sd * 6, -27 + Math.sin(f.t * fw) * 2, 7, 4, sd * .6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFC83D'; ctx.beginPath(); ctx.ellipse(0, -16, 13, 9, 0, 0, TAU); ctx.fill();
    if(!wh){ ctx.fillStyle = '#2A2440'; for(const bx of [-5, 2]){ ctx.fillRect(bx, -24.5, 3.5, 17); } ctx.beginPath(); ctx.moveTo(-13, -16); ctx.lineTo(-19, -14); ctx.lineTo(-13, -12); ctx.fill(); }
    eye(8, -18, '#2A2440', 2.2);
    if(f.state === 'tele' || f.state === 'buzz'){ ctx.save(); ctx.scale(-(f.face || -1), 1); ctx.fillStyle = '#E0A800'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('tr~', 0, -36); ctx.restore(); } }
  else if(f.k === 'W'){ // 다운보우 박쥐: 보라 몸 + 펄럭이는 날개 + 머리 위 ⊓, 예고 땐 덜덜 떨고 아래로 빛
    const aim = f.state === 'aim', sh = aim ? Math.sin(T * 50) * 1.5 : 0, fl = Math.sin(f.t * 16) * 8;
    ctx.fillStyle = wh ? '#FFFFFF' : '#5A3FCF'; ctx.beginPath(); ctx.ellipse(sh, -8, 7, 8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4 + sh, -10); ctx.quadraticCurveTo(-16 + sh, -20 - fl, -24 + sh, -6 - fl * .4); ctx.quadraticCurveTo(-14 + sh, -10, -4 + sh, -4); ctx.moveTo(4 + sh, -10); ctx.quadraticCurveTo(16 + sh, -20 - fl, 24 + sh, -6 - fl * .4); ctx.quadraticCurveTo(14 + sh, -10, 4 + sh, -4); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-2.5 + sh, -10, 1.8, 0, TAU); ctx.arc(2.5 + sh, -10, 1.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = aim ? '#FF5A8A' : '#B9A7FF'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(-4, -23); ctx.lineTo(4, -23); ctx.lineTo(4, -18); ctx.stroke();
    if(aim){ ctx.strokeStyle = 'rgba(122,92,255,.5)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 60); ctx.stroke(); ctx.setLineDash([]); } }
  else if(f.k === 'P'){ // 수비토 카멜레온: 숨으면 거의 투명, 나타나면 초록 몸 + 말린 꼬리 + 큰 눈, 혀는 앞(-x)으로 쭉
    ctx.save(); const hid = f.state === 'hide'; ctx.globalAlpha = hid ? .14 + .06 * Math.sin(T * 3) : 1; const shw = f.state === 'show' ? Math.sin(T * 40) * 1.2 : 0;
    if(f.tgT > 0){ const L = SUB_LEN * 40 * (1 - Math.abs(f.tgT / SUB_T - .5) * 2 * .3); ctx.strokeStyle = '#FF6B8A'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(-16 - L, -10); ctx.stroke(); ctx.fillStyle = '#FF6B8A'; ctx.beginPath(); ctx.arc(-16 - L, -10, 5, 0, TAU); ctx.fill(); }
    if(f.state === 'show'){ const k2 = 1 - f.st / SUB_WARN; ctx.strokeStyle = `rgba(255,107,138,${.25 + .5 * k2})`; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(-16 - SUB_LEN * 40, -10); ctx.stroke(); ctx.setLineDash([]); }
    ctx.translate(shw, 0); ctx.strokeStyle = wh ? '#FFFFFF' : '#2E7A3A'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(14, -8); ctx.quadraticCurveTo(26, -8, 24, -16); ctx.arc(20, -16, 4, 0, Math.PI * 1.5, true); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#4FB860'; ctx.beginPath(); ctx.ellipse(0, -10, 16, 9, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(-4, -22); ctx.lineTo(2, -17); ctx.fill();
    ctx.fillStyle = '#2E7A3A'; for(const lx of [-8, 8]){ ctx.fillRect(lx - 2, -3, 4, 4); }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-10, -13, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#1E2A36'; ctx.beginPath(); ctx.arc(-11, -13, 2, 0, TAU); ctx.fill(); ctx.restore(); }
  else if(f.k === 'N'){ // 마르카토 덩굴: 초록 덩굴 줄기 + 잎 + 머리 위 ^ (표시 중엔 흔들리고 ^가 커져요)
    const mk = f.state === 'mark', k = mk ? 1 - f.st / MAR_WARN : 0, sw = Math.sin(T * (mk ? 30 : 3)) * (mk ? 2 : 1.2);
    ctx.save(); ctx.strokeStyle = wh ? '#FFFFFF' : '#2E6B38'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6 + sw, -10, sw, -22); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#4FA85E'; for(const [lx, ly, a] of [[-5, -8, -.8], [4, -13, .7], [-3, -18, -.5]]){ ctx.save(); ctx.translate(lx + sw * .5, ly); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#E04A6A'; ctx.beginPath(); ctx.arc(sw, -23, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2E8C46'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; const hw = 7 + 4 * k; ctx.beginPath(); ctx.moveTo(sw - hw, -30); ctx.lineTo(sw, -36 - 5 * k); ctx.lineTo(sw + hw, -30); ctx.stroke(); ctx.restore(); }
  else if(f.k === 'Y'){ // 크레셴도 고슴도치: 둥근 갈색 몸 + 가시, 부풀 땐 점점 커지고 머리 위 < 기호가 벌어져요
    const sw = f.state === 'swell', k = sw ? 1 - f.st / CRESC_WARN : 0, sc = 1 + .45 * k, sh = sw ? Math.sin(T * 50) * k * 1.2 : 0;
    ctx.save(); ctx.translate(sh, 0); ctx.scale(sc, sc);
    ctx.fillStyle = wh ? '#FFFFFF' : '#5A3A1A'; for(let i = 0; i < 9; i++){ const a = Math.PI * (1.08 + i * .105); ctx.beginPath(); ctx.moveTo(Math.cos(a - .12) * 9, -8 + Math.sin(a - .12) * 9); ctx.lineTo(Math.cos(a) * (15 + 2 * k), -8 + Math.sin(a) * (15 + 2 * k)); ctx.lineTo(Math.cos(a + .12) * 9, -8 + Math.sin(a + .12) * 9); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#8A5A2B'; ctx.beginPath(); ctx.ellipse(0, -7, 11, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F3D9B5'; ctx.beginPath(); ctx.ellipse(-8, -5, 4.5, 3.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A1A0A'; ctx.beginPath(); ctx.arc(-11.5, -5.5, 1.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-7, -7.5, 1.2, 0, TAU); ctx.fill();
    ctx.restore();
    if(sw){ ctx.strokeStyle = '#8A5A2B'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; const op = 3 + 7 * k; ctx.beginPath(); ctx.moveTo(10, -30 - op); ctx.lineTo(-10, -30); ctx.lineTo(10, -30 + op); ctx.stroke(); } }
  else if(f.k === 'S'){ // 소토 보체 부엉이: 보라 동그란 몸 + 귀깃 + 큰 눈, 머리 위 sotto voce
    const wnd = f.state === 'wind', bl = f.state === 'blast'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#7048E8'; ctx.beginPath(); ctx.ellipse(0, -10, 9, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-7, -17); ctx.lineTo(-9, -24); ctx.lineTo(-3, -19); ctx.moveTo(7, -17); ctx.lineTo(9, -24); ctx.lineTo(3, -19); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#E5DBFF'; ctx.beginPath(); ctx.ellipse(0, -6, 5.5, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; for(const ex of [-3.6, 3.6]){ ctx.beginPath(); ctx.arc(ex, -13, 3.2, 0, TAU); ctx.fill(); } ctx.fillStyle = '#212529'; for(const ex of [-3.6, 3.6]){ ctx.beginPath(); ctx.arc(ex + (wnd ? 1 : 0), -13, bl ? 2 : 1.4, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#F59F00'; ctx.beginPath(); ctx.moveTo(-1.5, -10); ctx.lineTo(1.5, -10); ctx.lineTo(0, bl ? -6 : -8); ctx.closePath(); ctx.fill(); ctx.restore();
    if(wnd || bl){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#5F3DC4'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('sotto voce', 0, -30 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === '4'){ // 볼란테 제비: 남색 몸 + 흰 배 + 갈라진 꼬리, 맴돌 땐 위로 떠올라 날개를 파닥임
    const sw = f.state === 'swoop', up = sw ? -10 - Math.sin(T * 5) * 2 : 0, fl = Math.sin(T * (sw ? 22 : 6)) * (sw ? 5 : 2); ctx.save(); ctx.translate(0, up);
    ctx.fillStyle = wh ? '#FFFFFF' : '#1C3A6E'; ctx.beginPath(); ctx.ellipse(0, -8, 7, 4, -.15, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-14, -12); ctx.lineTo(-10, -8); ctx.lineTo(-14, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-1, -10); ctx.lineTo(-6, -16 - fl); ctx.lineTo(4, -11); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(7, -10, 3.4, 0, TAU); ctx.fill();
    if(!wh){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(1, -6.2, 4.5, 1.8, -.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(8.5, -8.5, 1.2, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.moveTo(10, -10.5); ctx.lineTo(13, -10); ctx.lineTo(10, -9); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(8, -11, .8, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || sw){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#1C7ED6'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('volante', 0, -30 + up - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '3'){ // 콘 모토 치타: 주황 몸 + 검은 점 + 긴 꼬리, 웅크리면 낮아지고 꼬리를 흔듦
    const cr = f.state === 'crouch', sq = cr ? .75 : 1, tw = Math.sin(T * (cr ? 14 : 4)) * (cr ? 4 : 2); ctx.save(); ctx.scale(1, sq);
    ctx.strokeStyle = wh ? '#FFFFFF' : '#E8590C'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.quadraticCurveTo(-15, -12 + tw, -17, -19 + tw); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFA94D'; ctx.beginPath(); ctx.ellipse(0, -8, 9, 5.5, 0, 0, TAU); ctx.fill(); ctx.fillRect(-7, -4, 2, 4); ctx.fillRect(5, -4, 2, 4); ctx.fillRect(-3, -4, 2, 4); ctx.fillRect(2, -4, 2, 4);
    ctx.beginPath(); ctx.ellipse(9, -13, 4.5, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(7, -16); ctx.lineTo(7.5, -19); ctx.lineTo(9, -16.5); ctx.moveTo(10, -16.5); ctx.lineTo(11.5, -19); ctx.lineTo(12, -16); ctx.fill();
    if(!wh){ ctx.fillStyle = '#5C3D1E'; for(const [sx, sy] of [[-5, -10], [-1, -6], [3, -10], [-6, -6], [6, -7], [1, -11]]){ ctx.beginPath(); ctx.arc(sx, sy, .9, 0, TAU); ctx.fill(); } }
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(10.5, -13.5, .9, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#5C3D1E'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(10.5, -12.5); ctx.lineTo(11, -10); ctx.stroke(); ctx.restore();
    if(f.state === 'wind' || cr){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('con moto', 0, -26 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '2'){ // 레지에로 나비: 보라 날개 넷(날갯짓 땐 빨리 펄럭) + 가는 몸 + 더듬이
    const fl = f.state === 'flap', a = Math.sin(T * (fl ? 22 : 5)) * (fl ? .5 : .25); ctx.save(); ctx.translate(0, -9);
    for(const sd of [-1, 1]){ ctx.save(); ctx.scale(sd, 1); ctx.rotate(a); ctx.fillStyle = wh ? '#FFFFFF' : '#CC5DE8'; ctx.beginPath(); ctx.ellipse(5, -3, 5.5, 4, -.5, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#E599F7'; ctx.beginPath(); ctx.ellipse(4, 3, 3.6, 2.8, .4, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(6, -3.5, 1.2, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#5F3DC4'; ctx.beginPath(); ctx.ellipse(0, 0, 1.6, 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#5F3DC4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-.5, -5.5); ctx.quadraticCurveTo(-2, -9, -3.5, -10); ctx.moveTo(.5, -5.5); ctx.quadraticCurveTo(2, -9, 3.5, -10); ctx.stroke(); ctx.restore();
    if(f.state === 'wind' || fl){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#AE3EC9'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('leggiero', 0, -24 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '%'){ // 브릴란테 까치: 검은 머리·흰 배·푸른 날개 끝, 긴 꼬리, 예고 땐 날개를 들썩
    const gl = f.state === 'wind' || f.state === 'gleam', fl = gl ? Math.sin(T * 30) * 2 : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; ctx.beginPath(); ctx.moveTo(-5, -7); ctx.lineTo(-15, -5 - fl * .3); ctx.lineTo(-15, -3); ctx.lineTo(-4, -5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -7, 6.5, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F8F9FA'; ctx.beginPath(); ctx.ellipse(1, -5.5, 4, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#1C7ED6'; ctx.beginPath(); ctx.ellipse(-2, -9 - fl, 4.5, 2, -.3 - fl * .08, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; ctx.beginPath(); ctx.arc(6, -11, 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.moveTo(8.5, -11.5); ctx.lineTo(12.5, -10.5); ctx.lineTo(8.5, -9.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(6.8, -11.8, .9, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#495057'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-1, -3); ctx.lineTo(-1, 0); ctx.moveTo(2, -3); ctx.lineTo(2, 0); ctx.stroke(); ctx.restore();
    if(gl){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E67700'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('brillante ✦', 0, -19); ctx.restore(); }
  }
  else if(f.k === '$'){ // 콘 푸오코 멧돼지: 갈색 털 몸 + 등 갈기 + 흰 엄니, 씩씩대면 콧김
    const sn = f.state === 'snort', jx = sn ? Math.sin(T * 40) * .6 : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#6F4E37'; ctx.beginPath(); ctx.ellipse(-1, -7, 10, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#3B2A1E'; for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.moveTo(-8 + i * 3.4, -12.5); ctx.lineTo(-6.5 + i * 3.4, -16 - (sn ? 1.5 : 0)); ctx.lineTo(-5 + i * 3.4, -12.5); ctx.closePath(); ctx.fill(); }
    for(const lx of [-8, -4, 3, 6]) ctx.fillRect(lx, -2, 2.4, 2.5);
    ctx.fillStyle = wh ? '#FFFFFF' : '#8B5E3C'; ctx.beginPath(); ctx.ellipse(9 + jx, -7, 5.5, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#E599A0'; ctx.beginPath(); ctx.ellipse(14 + jx, -6, 2, 2.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFF9DB'; ctx.beginPath(); ctx.moveTo(11 + jx, -4); ctx.lineTo(13.5 + jx, -8); ctx.lineTo(12.5 + jx, -3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(10 + jx, -9, 1, 0, TAU); ctx.fill();
    if(sn){ ctx.fillStyle = 'rgba(255,255,255,.75)'; const pf = (T * 3) % 1; ctx.beginPath(); ctx.arc(17 + pf * 4, -5 - pf * 2, 1.4 + pf * 1.5, 0, TAU); ctx.fill(); } ctx.restore();
    if(f.state === 'wind' || sn){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#C92A2A'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('con fuoco', 0, -21); ctx.restore(); }
  }
  else if(f.k === '@'){ // 페르덴도시 여우: 주황 몸 + 흰 꼬리 끝 + 뾰족 귀, 캥캥대면 꼬리를 흔들어요
    const hw = f.state === 'howl', wg = hw ? Math.sin(T * 24) * .35 : 0; ctx.save();
    ctx.save(); ctx.translate(-10, -7); ctx.rotate(-.5 + wg); ctx.fillStyle = wh ? '#FFFFFF' : '#E8590C'; ctx.beginPath(); ctx.ellipse(-5, 0, 7, 3.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(-10, 0, 2.6, 2.4, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = wh ? '#FFFFFF' : '#E8590C'; ctx.beginPath(); ctx.ellipse(-1, -6, 9, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#5C3D2E'; for(const lx of [-7, -3, 2, 5]){ ctx.fillRect(lx, -2, 2, 2.5); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#F76707'; ctx.beginPath(); ctx.ellipse(8, -9, 4.5, 4, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(5, -11); ctx.lineTo(6, -17); ctx.lineTo(9, -12); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, -12); ctx.lineTo(11, -17); ctx.lineTo(12, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFF4E6'; ctx.beginPath(); ctx.moveTo(9, -8); ctx.lineTo(15, -7.5); ctx.lineTo(9, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(9.5, -10, 1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(15, -7.4, 1, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || hw){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('perdendosi', 0, -21); ctx.restore(); }
  }
  else if(f.k === '0'){ // 트레몰로 비버: 갈색 몸 + 넓적한 꼬리 + 큰 앞니, 이를 갈면 머리가 덜덜
    const gn = f.state === 'gnaw', jx = gn ? Math.sin(T * 60) * .8 : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#5C3D2E'; ctx.beginPath(); ctx.ellipse(-12, -3, 6, 2.6, -.3, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#8B5E3C'; ctx.beginPath(); ctx.ellipse(-2, -7, 9, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#5C3D2E'; ctx.fillRect(-7, -2, 3, 2.5); ctx.fillRect(2, -2, 3, 2.5);
    ctx.fillStyle = wh ? '#FFFFFF' : '#A47148'; ctx.beginPath(); ctx.ellipse(7 + jx, -9, 5, 4.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFF9DB'; ctx.fillRect(9.5 + jx, -6.5, 2.4, gn ? 3.6 : 2.6); ctx.strokeStyle = '#ADB5BD'; ctx.lineWidth = .6; ctx.strokeRect(9.5 + jx, -6.5, 2.4, gn ? 3.6 : 2.6);
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(8 + jx, -10.5, 1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(11.5 + jx, -8.6, 1.1, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || gn){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#9C36B5'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('tremolo', 0, -20); ctx.restore(); }
  }
  else if(f.k === '9'){ // 아우다체 오소리: 회색 몸 + 흰 줄무늬 머리, 으르렁대면 몸을 낮추고 털이 곤두서요
    const gr = f.state === 'growl', sq = gr ? .85 + Math.sin(T * 22) * .04 : 1; ctx.save(); ctx.scale(1, sq);
    ctx.fillStyle = wh ? '#FFFFFF' : '#495057'; ctx.beginPath(); ctx.ellipse(-2, -6, 10, 5.5, 0, 0, TAU); ctx.fill();
    if(gr){ ctx.strokeStyle = wh ? '#FFFFFF' : '#343A40'; ctx.lineWidth = 1.2; for(let k = -8; k <= 4; k += 3){ ctx.beginPath(); ctx.moveTo(k, -11); ctx.lineTo(k + 1, -14); ctx.stroke(); } }
    ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; for(const lx of [-8, -3, 3]){ ctx.fillRect(lx, -2, 2.5, 2.5); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; ctx.beginPath(); ctx.ellipse(8, -7, 5, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#F8F9FA'; ctx.fillRect(5, -11, 7, 2); ctx.beginPath(); ctx.ellipse(9, -6, 3, 1.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(10, -8, 1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(13, -6.5, 1.2, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || gr){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#495057'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('audace', 0, -20); ctx.restore(); }
  }
  else if(f.k === '8'){ // 살탄도 개구리: 초록 몸 + 큰 눈 둘 + 접힌 뒷다리, 웅크리면 납작해져요
    const cr = f.state === 'crouch', sq = cr ? .75 + Math.sin(T * 18) * .05 : 1; ctx.save(); ctx.scale(1, sq);
    ctx.fillStyle = wh ? '#FFFFFF' : '#2B8A3E'; ctx.beginPath(); ctx.ellipse(-5, -3, 4, 3, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(5, -3, 4, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#40C057'; ctx.beginPath(); ctx.ellipse(0, -7, 8, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#D3F9D8'; ctx.beginPath(); ctx.ellipse(1, -5, 5, 3, 0, 0, TAU); ctx.fill();
    for(const ex of [-3, 4]){ ctx.fillStyle = wh ? '#FFFFFF' : '#40C057'; ctx.beginPath(); ctx.arc(ex, -12, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex, -12.3, 2, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(ex + .6, -12.3, 1, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = wh ? '#FFFFFF' : '#1B5E20'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(1, -8, 3, .2, Math.PI - .2); ctx.stroke(); ctx.restore();
    if(f.state === 'wind' || cr){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#2B8A3E'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('saltando', 0, -20); ctx.restore(); }
  }
  else if(f.k === '7'){ // 모데라토 두루미: 흰 몸 + 검은 꼬리깃 + 긴 다리·목 + 붉은 정수리, 겨눌 땐 목을 길게 뻗어요
    const pk = f.state === 'peck', nk = pk ? 6 + Math.sin(T * 20) * 1.5 : 0; ctx.save();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#495057'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-3, 0); ctx.moveTo(2, -6); ctx.lineTo(3, 0); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F8F9FA'; ctx.beginPath(); ctx.ellipse(0, -11, 8, 5.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(-12, -9); ctx.lineTo(-5, -8); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#F1F3F5'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(5, -13); ctx.quadraticCurveTo(7 + nk * .4, -20, 6 + nk, -24 + nk * .3); ctx.stroke();
    const hx = 6 + nk, hy = -25 + nk * .3; ctx.fillStyle = '#F8F9FA'; ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#E03131'; ctx.beginPath(); ctx.arc(hx, hy - 1.6, 1.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(hx + .8, hy, .7, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#ADB5BD'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx + 2, hy); ctx.lineTo(hx + 7 + (pk ? 2 : 0), hy + 1); ctx.stroke(); ctx.restore();
    if(f.state === 'wind' || pk){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#C92A2A'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('moderato', 0, -34 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '6'){ // 스트레토 펭귄: 검은 등 + 흰 배 + 주황 부리·발, 퍼덕일 땐 날개를 벌려요
    const hd = f.state === 'huddle', fl = hd ? Math.sin(T * 30) * .5 : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F08C00'; ctx.fillRect(-5, -2, 4, 2); ctx.fillRect(1, -2, 4, 2);
    ctx.fillStyle = wh ? '#FFFFFF' : '#212529'; ctx.beginPath(); ctx.ellipse(0, -10, 7, 10, 0, 0, TAU); ctx.fill();
    for(const sd of [-1, 1]){ ctx.save(); ctx.translate(sd * 6, -12); ctx.rotate(sd * (.25 + (hd ? .9 + fl : 0))); ctx.beginPath(); ctx.ellipse(0, 5, 2.2, 6, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(1.5, -8, 4.6, 7.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F08C00'; ctx.beginPath(); ctx.moveTo(6, -15); ctx.lineTo(10, -14); ctx.lineTo(6, -12.5); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(4, -16, 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(4.4, -16, .8, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || hd){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#1C7ED6'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('stretto', 0, -26 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '5'){ // 리솔루토 숫양: 크림색 곱슬 몸 + 갈색 말린 뿔 + 눈, 들이받기 전엔 머리를 낮춰요
    const bt = f.state === 'butt', low = bt ? 4 : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F1F3F5'; for(const [cx, cy, r] of [[-5, -9, 5], [0, -11, 5.5], [5, -9, 5], [-2, -6, 4.5], [3, -6, 4.5]]){ ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); } ctx.fillStyle = wh ? '#FFFFFF' : '#495057'; ctx.fillRect(-6, -3, 2, 4); ctx.fillRect(4, -3, 2, 4);
    ctx.fillStyle = wh ? '#FFFFFF' : '#868E96'; ctx.beginPath(); ctx.ellipse(10, -12 + low, 4, 3.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#A0522D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(8, -15 + low, 3, Math.PI * .9, Math.PI * 2.4); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(11.5, -12.5 + low, 1.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(12, -12.5 + low, .8, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || bt){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('risoluto', 0, -24 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === '1'){ // 라크리모소 사슴: 하늘색 몸 + 가지 뿔 + 큰 눈, 울 땐 눈물 줄기
    const wp = f.state === 'weep'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#A5D8FF'; ctx.beginPath(); ctx.ellipse(0, -8, 8, 6.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#74C0FC'; ctx.fillRect(-6, -3, 2, 4); ctx.fillRect(4, -3, 2, 4);
    ctx.fillStyle = wh ? '#FFFFFF' : '#A5D8FF'; ctx.beginPath(); ctx.ellipse(6, -16, 4.5, 4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#8D6E63'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(5, -19); ctx.lineTo(3, -26); ctx.moveTo(4, -23); ctx.lineTo(0, -25); ctx.moveTo(8, -19); ctx.lineTo(10, -26); ctx.moveTo(9.5, -23); ctx.lineTo(13, -25); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(7.5, -16.5, 1.8, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(8, -16.5, .9, 0, TAU); ctx.fill();
    if(wp){ ctx.strokeStyle = '#4DABF7'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(8, -15); ctx.lineTo(8 + Math.sin(T * 9), -8); ctx.stroke(); } ctx.restore();
    if(f.state === 'wind' || wp){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#1971C2'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('lacrimoso', 0, -31 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'B'){ // 바투타 딱따구리: 파란 몸 + 빨간 머리깃 + 긴 부리, 박자마다 고개를 콕
    const bt = f.state === 'beat', nod = bt ? Math.max(0, 1 - ((f.bt % BT_BEAT) / .12)) : 0; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#1971C2'; ctx.beginPath(); ctx.ellipse(0, -9, 6.5, 9, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(0, -19); ctx.rotate(nod * .5); ctx.fillStyle = wh ? '#FFFFFF' : '#1864AB'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#E03131'; ctx.beginPath(); ctx.moveTo(-4, -3); ctx.lineTo(1, -9); ctx.lineTo(3, -3); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#FAB005'; ctx.beginPath(); ctx.moveTo(4, -1); ctx.lineTo(12, 1); ctx.lineTo(4, 2); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(1.5, -1, 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(2, -1, .8, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = wh ? '#FFFFFF' : '#A5D8FF'; ctx.beginPath(); ctx.ellipse(1.5, -7, 3, 5.5, 0, 0, TAU); ctx.fill(); ctx.restore();
    if(f.state === 'wind' || bt){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#1971C2'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('a battuta', 0, -31 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'C'){ // 콜 앤 리스폰스 미어캣: 모래색 길쭉한 몸으로 곧게 서서, 부를 땐 앞발을 입가에 모아요
    const wnd = f.state === 'wind', cl = f.state === 'call'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#D9A46A'; ctx.beginPath(); ctx.ellipse(0, -9, 6, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -21, 5, 4.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#F3D9B1'; ctx.beginPath(); ctx.ellipse(0, -7, 3.4, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5C3D1E'; for(const ex of [-2, 2]){ ctx.beginPath(); ctx.arc(ex, -22, 1.4, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.arc(3.8, -20, 1, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#B07A43'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); if(wnd || cl){ ctx.moveTo(-4, -13); ctx.lineTo(2, -18); ctx.moveTo(4, -13); ctx.lineTo(5, -18); } else { ctx.moveTo(-4, -13); ctx.lineTo(-2, -9); ctx.moveTo(4, -13); ctx.lineTo(2, -9); } ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, 0); ctx.quadraticCurveTo(10, -1, 9, -6); ctx.stroke(); ctx.restore();
    if((wnd || cl) && f.crS){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText(`call ${f.crS}`, 0, -31 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'E'){ // 타셋 나무늘보: 초록 둥근 몸 + 긴 팔 + 감은 눈, 머리 위 tacet
    const wnd = f.state === 'wind', hs = f.state === 'hush'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#8C6E54'; ctx.beginPath(); ctx.ellipse(0, -9, 10, 8.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#6B5040'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(-13, hs ? -20 : -3); ctx.moveTo(8, -10); ctx.lineTo(13, hs ? -20 : -3); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#E9D8C4'; ctx.beginPath(); ctx.ellipse(0, -11, 6.5, 5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#212529'; ctx.lineWidth = 1.4; for(const ex of [-2.8, 2.8]){ ctx.beginPath(); if(wnd || hs) ctx.arc(ex, -12, 1.6, Math.PI * .1, Math.PI * .9); else { ctx.arc(ex, -12, 1.2, 0, TAU); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-1.5, -8.5); ctx.lineTo(1.5, -8.5); ctx.stroke(); ctx.restore();
    if(wnd || hs){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#2B8A3E'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('tacet', 0, -28 - Math.sin(T * 6) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'M'){ // 루바토 카멜레온: 분홍 몸 + 말린 꼬리 + 큰 눈, 머리 위 rubato
    const wnd = f.state === 'wind', tg = f.state === 'tongue'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#E64980'; ctx.beginPath(); ctx.ellipse(0, -8, 10, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, -11, 6, 5, -.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#C2255C'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-12, -6, 4, -Math.PI * .2, Math.PI * 1.4); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(-7, 0); ctx.moveTo(4, -2); ctx.lineTo(6, 0); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(10, -13, 3.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(10.8 + (wnd ? 1 : 0), -13, 1.5, 0, TAU); ctx.fill(); ctx.restore();
    if(wnd || tg){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#C2255C'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('rubato', 0, -26 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'G'){ // 클러스터 고릴라: 회색 큰 몸 + 건반 무늬 가슴, 예고 땐 두 팔을 번쩍, 머리 위 cluster
    const wnd = f.state === 'wind', up = f.state === 'clus'; ctx.save();
    ctx.fillStyle = wh ? '#FFFFFF' : '#495057'; ctx.beginPath(); ctx.ellipse(0, -11, 11, 10, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(4, -22, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F8F9FA'; ctx.fillRect(-6, -14, 12, 7); ctx.fillStyle = '#212529'; for(let i = 0; i < 3; i++) ctx.fillRect(-4.5 + i * 4, -14, 2, 4);
    ctx.strokeStyle = wh ? '#FFFFFF' : '#343A40'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); if(wnd){ ctx.moveTo(-8, -16); ctx.lineTo(-11, -30); ctx.moveTo(8, -16); ctx.lineTo(12, -30); } else { ctx.moveTo(-9, -12); ctx.lineTo(-12, up ? 0 : -2); ctx.moveTo(9, -12); ctx.lineTo(13, up ? 0 : -2); } ctx.stroke();
    ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.arc(6, -23, 1.4, 0, TAU); ctx.fill(); ctx.restore();
    if(wnd || up){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#495057'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('cluster', 0, -36 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'J'){ // 헤미올라 메뚜기: 연두 몸 + 접힌 뒷다리(뛸 땐 쭉 폄) + 더듬이, 머리 위 hemiola
    const hop = f.state === 'hop', wnd = f.state === 'wind'; ctx.save(); ctx.translate(0, -(f.hopZ || 0) * 20);
    ctx.fillStyle = wh ? '#FFFFFF' : '#74B816'; ctx.beginPath(); ctx.ellipse(0, -7, 10, 5, -.1, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#5C940D'; ctx.beginPath(); ctx.ellipse(8, -9, 4.5, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#2B8A3E'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); if(hop){ ctx.moveTo(-3, -6); ctx.lineTo(-12, 2); } else { ctx.moveTo(-3, -6); ctx.lineTo(-9, -14 + (wnd ? 2 : 0)); ctx.lineTo(-12, 0); } ctx.stroke();
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(10, -12); ctx.quadraticCurveTo(14, -20, 18, -19); ctx.moveTo(9, -12); ctx.quadraticCurveTo(11, -21, 15, -22); ctx.stroke();
    ctx.fillStyle = '#1B1B1B'; ctx.beginPath(); ctx.arc(10, -10, 1.2, 0, TAU); ctx.fill(); ctx.restore();
    if(wnd || hop){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#5C940D'; ctx.font = 'italic 800 11px serif'; ctx.textAlign = 'center'; ctx.fillText('hemiola', 0, -24 - (f.hopZ || 0) * 20 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'V'){ // 볼타 사슴벌레: 주황 등딱지 + 큰 집게 둘(예고 땐 번쩍 들어 올림), 머리 위 volta
    const wnd = f.state === 'wind' || f.state === 'volta', up = f.state === 'wind' ? -4 : 0;
    ctx.fillStyle = wh ? '#FFFFFF' : '#D9480F'; ctx.beginPath(); ctx.ellipse(0, -7, 9, 6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#862E00'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -1); ctx.stroke();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#5C1F00'; ctx.lineWidth = 2.2; for(const k of [-1, 1]){ ctx.beginPath(); ctx.moveTo(7, -9 + k * 2); ctx.quadraticCurveTo(14, -12 + k * 4 + up, 16, -6 + k * 2 + up); ctx.stroke(); }
    ctx.fillStyle = '#FFE8CC'; ctx.beginPath(); ctx.arc(6, -10, 1.3, 0, TAU); ctx.fill();
    if(wnd){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 12px serif'; ctx.textAlign = 'center'; ctx.fillText('volta', 0, -20 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'U'){ // 스트레토 거미: 보라 몸통 + 다리 여섯(예고·그림자 땐 빠르게 꼼지락), 머리 위 str.
    const wnd = f.state === 'wind' || f.state === 'str', wg = Math.sin(T * (wnd ? 26 : 8)) * 2;
    ctx.strokeStyle = wh ? '#FFFFFF' : '#5F3DC4'; ctx.lineWidth = 1.8; for(const k of [-1, 1]) for(let i = 0; i < 3; i++){ const lx = k * (5 + i * 2.5); ctx.beginPath(); ctx.moveTo(k * 3, -7); ctx.quadraticCurveTo(lx + k * 2, -12 + i * 2 + (i % 2 ? wg : -wg), lx + k * 3, 0); ctx.stroke(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#7048E8'; ctx.beginPath(); ctx.ellipse(0, -8, 7, 5.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -14, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#E5DBFF'; ctx.beginPath(); ctx.arc(-1.6, -15, 1.3, 0, TAU); ctx.arc(1.6, -15, 1.3, 0, TAU); ctx.fill();
    if(wnd){ ctx.save(); if(ctx.getTransform().a < 0) ctx.scale(-1, 1); ctx.fillStyle = '#7048E8'; ctx.font = 'italic 800 12px serif'; ctx.textAlign = 'center'; ctx.fillText('str.', 0, -24 - Math.sin(T * 12) * 1.5); ctx.restore(); }
  }
  else if(f.k === 'K'){ // 하모닉스 잠자리: 초록 몸통 + 투명 날개 넷(빠르게 떨림), 예고 땐 머리 위 harm.
    const wnd = f.state === 'wind' || f.state === 'harm', fl = Math.sin(T * (wnd ? 40 : 16)) * 3, hv = Math.sin(T * 3) * 1.5;
    ctx.fillStyle = wh ? '#FFFFFF' : 'rgba(195,250,232,.75)'; for(const k of [-1, 1]){ ctx.beginPath(); ctx.ellipse(k * 7, -15 + hv - fl * .4, 8, 2.6, k * .25, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(k * 6, -11 + hv + fl * .4, 7, 2.2, -k * .25, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#0CA678'; ctx.beginPath(); ctx.ellipse(0, -13 + hv, 2.4, 7, 0, 0, TAU); ctx.fill(); ctx.fillRect(-1, -7 + hv, 2, 7);
    ctx.fillStyle = '#087F5B'; ctx.beginPath(); ctx.arc(-1.8, -19 + hv, 1.8, 0, TAU); ctx.arc(1.8, -19 + hv, 1.8, 0, TAU); ctx.fill();
    if(wnd){ ctx.fillStyle = '#0CA678'; ctx.font = 'italic 800 12px serif'; ctx.textAlign = 'center'; ctx.fillText('harm.', 0, -27 - Math.sin(T * 12) * 1.5); }
  }
  else if(f.k === 'Z'){ // 디미누엔도 박쥐: 잿빛 날개(파닥) + 노란 눈, 예고 땐 머리 위 >
    const wnd = f.state === 'wind' || f.state === 'dim', fl = Math.sin(T * (wnd ? 22 : 9)) * 4;
    ctx.fillStyle = wh ? '#FFFFFF' : '#495057'; ctx.beginPath(); ctx.moveTo(-3, -12); ctx.quadraticCurveTo(-12, -20 - fl, -16, -10 + fl * .3); ctx.quadraticCurveTo(-10, -12, -3, -8); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(3, -12); ctx.quadraticCurveTo(12, -20 - fl, 16, -10 + fl * .3); ctx.quadraticCurveTo(10, -12, 3, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#343A40'; ctx.beginPath(); ctx.ellipse(0, -11, 5.5, 6.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(-2.5, -20); ctx.lineTo(-1, -16.5); ctx.moveTo(4, -16); ctx.lineTo(2.5, -20); ctx.lineTo(1, -16.5); ctx.fill();
    ctx.fillStyle = '#FFD43B'; ctx.beginPath(); ctx.arc(-2, -12, 1.4, 0, TAU); ctx.arc(2, -12, 1.4, 0, TAU); ctx.fill();
    if(wnd){ ctx.fillStyle = '#7048E8'; ctx.font = 'italic 800 12px serif'; ctx.textAlign = 'center'; ctx.fillText('dim.', 0, -25 - Math.sin(T * 12) * 1.5); }
  }
  else if(f.k === 'O'){ // 오블리가토 해파리: 분홍 갓 + 물결 다리 + 예고 땐 머리 위 ♫
    const wnd = f.state === 'wind';
    ctx.fillStyle = wh ? '#FFFFFF' : '#F783AC'; ctx.beginPath(); ctx.ellipse(0, -14, 11, 9, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.strokeStyle = wh ? '#FFFFFF' : '#C2255C'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#E64980'; ctx.lineWidth = 2; ctx.lineCap = 'round'; for(let i = -2; i <= 2; i++){ ctx.beginPath(); ctx.moveTo(i * 4, -14); for(let j = 1; j <= 4; j++) ctx.lineTo(i * 4 + Math.sin(T * 5 + i + j) * 1.8, -14 + j * 3.4); ctx.stroke(); }
    ctx.fillStyle = '#5C1A33'; ctx.beginPath(); ctx.arc(-3.5, -17, 1.3, 0, TAU); ctx.arc(3.5, -17, 1.3, 0, TAU); ctx.fill();
    if(wnd){ ctx.fillStyle = '#D6336C'; ctx.font = '800 13px serif'; ctx.textAlign = 'center'; ctx.fillText('♫', 0, -27 - Math.sin(T * 12) * 1.5); }
  }
  else if(f.k === 'X'){ // 포르티시모 사자: 주황 갈기 + 노란 얼굴(예고 땐 입을 크게) + 머리 위 ff
    const wnd = f.state === 'wind' || f.state === 'roar', op = wnd ? 1 : 0;
    ctx.fillStyle = wh ? '#FFFFFF' : '#E8590C'; for(let i = 0; i < 10; i++){ const a = i / 10 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 8, -12 + Math.sin(a) * 8, 4.2, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFC94D'; ctx.beginPath(); ctx.arc(0, -12, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3B2A1A'; ctx.beginPath(); ctx.arc(-2.6, -14, 1.3, 0, TAU); ctx.arc(2.6, -14, 1.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7A2E05'; ctx.beginPath(); ctx.ellipse(0, -9, 2.2, 1.2 + op * 2.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#C2410C'; ctx.fillRect(-6, -4, 3, 4); ctx.fillRect(3, -4, 3, 4);
    if(wnd){ ctx.save(); ctx.scale(-1, 1); ctx.fillStyle = '#E8590C'; ctx.font = 'italic 800 10px serif'; ctx.textAlign = 'center'; ctx.fillText('ff', 0, -24); ctx.restore(); } }
  else if(f.k === 'H'){ // 전위 거울새: 파란 몸 + 거울 같은 날개(예고 땐 반짝) + 머리 위 ⇄
    const wnd = f.state === 'wind', fl = wnd ? Math.sin(T * 30) * .5 + .5 : 0;
    ctx.fillStyle = wh ? '#FFFFFF' : '#4C6EF5'; ctx.beginPath(); ctx.ellipse(0, -11, 8, 10, 0, 0, TAU); ctx.fill();
    for(const sx of [-1, 1]){ ctx.fillStyle = wh ? '#FFFFFF' : `rgba(200,215,255,${.75 + .25 * fl})`; ctx.beginPath(); ctx.moveTo(sx * 6, -15); ctx.lineTo(sx * 15, -20 - fl * 3); ctx.lineTo(sx * 13, -7); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#364FC7'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-3, -14, 2.4, 0, TAU); ctx.arc(3, -14, 2.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#1B2A6B'; ctx.beginPath(); ctx.arc(-3, -14, 1.2, 0, TAU); ctx.arc(3, -14, 1.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#F2B705'; ctx.beginPath(); ctx.moveTo(-1.5, -11); ctx.lineTo(1.5, -11); ctx.lineTo(0, -8.5); ctx.fill();
    if(wnd){ ctx.save(); ctx.scale(-1, 1); ctx.fillStyle = '#4C6EF5'; ctx.font = '800 9px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⇄', 0, -26); ctx.restore(); } }
  else if(f.k === 'A'){ // 레가토 문어: 분홍 머리 + 다리 여섯(이음줄 땐 꿈틀) + 머리 위 ⌒
    const act = f.state === 'slur' || f.state === 'wind', wv = act ? Math.sin(T * 24) * 2 : Math.sin(T * 4);
    ctx.strokeStyle = wh ? '#FFFFFF' : '#A8306E'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; for(let i = 0; i < 6; i++){ const lx = -8 + i * 3.2; ctx.beginPath(); ctx.moveTo(lx, -6); ctx.quadraticCurveTo(lx + wv * (i % 2 ? 1 : -1), -2, lx + (i < 3 ? -2 : 2), 0); ctx.stroke(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#E05A9E'; ctx.beginPath(); ctx.ellipse(0, -14, 10, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#F7A8CF'; for(const [cx, cy] of [[-5, -18], [4, -20], [6, -12]]){ ctx.beginPath(); ctx.arc(cx, cy, 1.6, 0, TAU); ctx.fill(); }
    for(const ex of [-4, 3]){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex, -12, 2.8, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A1030'; ctx.beginPath(); ctx.arc(ex - 1, -12, 1.4, 0, TAU); ctx.fill(); }
    if(act){ ctx.strokeStyle = '#C2408A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -24, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }
  else if(f.k === 'L'){ // 페르마타 올빼미: 보라 몸통 + 큰 눈(지켜볼 땐 크게) + 머리 위 𝄐
    const stare = f.state === 'stare', wnd = f.state === 'wind', er = stare ? 4.6 : wnd ? 3.4 + Math.sin(T * 30) * .6 : 2.6;
    ctx.fillStyle = wh ? '#FFFFFF' : '#6A4FA8'; ctx.beginPath(); ctx.ellipse(0, -11, 9, 11, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : '#C9B8F0'; ctx.beginPath(); ctx.ellipse(0, -7, 6, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4A3480'; ctx.beginPath(); ctx.moveTo(-8, -19); ctx.lineTo(-6, -25); ctx.lineTo(-3, -20); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -19); ctx.lineTo(6, -25); ctx.lineTo(3, -20); ctx.fill();
    for(const ex of [-4, 4]){ ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex, -15, er, 0, TAU); ctx.fill(); ctx.fillStyle = stare ? '#E0352B' : '#2A1A40'; ctx.beginPath(); ctx.arc(ex, -15, er * .5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#F2B705'; ctx.beginPath(); ctx.moveTo(-1.5, -12); ctx.lineTo(1.5, -12); ctx.lineTo(0, -9.5); ctx.fill();
    if(stare || wnd){ ctx.strokeStyle = stare ? '#E0352B' : '#7A5CB8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -30, 6, Math.PI, 0); ctx.stroke(); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(0, -31.5, 1.6, 0, TAU); ctx.fill(); } }
  else if(f.k === 'I'){ // 오스티나토 딱정벌레: 갈색 등딱지 + 주황 점 셋 + 더듬이, 예고 땐 더듬이를 떨어요
    const w = f.state === 'wind' || f.state === 'ost', sh = w ? Math.sin(T * 40) * 1.2 : 0;
    ctx.save(); ctx.scale(-1, 1);
    ctx.fillStyle = '#3A2414'; for(const lx of [-7, -1, 5]){ ctx.fillRect(lx, -3, 2, 3); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#7A4A22'; ctx.beginPath(); ctx.ellipse(0, -8, 11, 7, 0, Math.PI, 0); ctx.lineTo(11, -4); ctx.lineTo(-11, -4); ctx.fill(); ctx.strokeStyle = '#3A2414'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-2, -15); ctx.lineTo(-2, -4); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#FF9F2E'; for(const [px, py] of [[-7, -9], [3, -11], [6, -7]]){ ctx.beginPath(); ctx.arc(px, py, 1.8, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#2A1A0E'; ctx.beginPath(); ctx.arc(12, -7, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(13.5, -8, 1.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2A1A0E'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(13, -10); ctx.quadraticCurveTo(16, -16 + sh, 20, -15 - sh); ctx.moveTo(11, -10); ctx.quadraticCurveTo(12, -17 - sh, 16, -19 + sh); ctx.stroke(); ctx.restore(); }
  else if(f.k === 'F'){ // 리토르넬로 앵무새: 초록 몸 + 빨간 머리 + 노란 부리, 예고 땐 날개를 위로 들고 떨어요
    const w = f.state === 'wind', sh = w ? Math.sin(T * 40) * 1 : 0;
    ctx.save(); ctx.scale(-1, 1);
    ctx.fillStyle = wh ? '#FFFFFF' : '#3FBF6A'; ctx.beginPath(); ctx.ellipse(sh, -11, 8, 10, .15, 0, TAU); ctx.fill(); ctx.fillStyle = '#2F8F50'; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-14, 4); ctx.lineTo(-4, 0); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#FF4F5E'; ctx.beginPath(); ctx.arc(5 + sh, -22, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FFC83D'; ctx.beginPath(); ctx.moveTo(10 + sh, -24); ctx.quadraticCurveTo(17 + sh, -22, 11 + sh, -17); ctx.fill(); ctx.fillStyle = '#1A1A1A'; ctx.beginPath(); ctx.arc(7 + sh, -23, 1.4, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#2F7FD6'; ctx.beginPath(); if(w){ ctx.moveTo(-2, -14); ctx.lineTo(-10, -30 + sh); ctx.lineTo(2, -16); } else { ctx.ellipse(-3, -11, 4, 7, .2, 0, TAU); } ctx.fill(); ctx.restore(); }
  else if(f.k === 'T'){ // 리코셰 오리: 하늘색 몸 + 주황 부리, 예고 땐 날개를 펴고 떨며 부리에 돌
    const w = f.state === 'wind', sh = w ? Math.sin(T * 40) * 1 : 0;
    ctx.save(); ctx.scale(-1, 1);
    ctx.fillStyle = wh ? '#FFFFFF' : '#7FC4FF'; ctx.beginPath(); ctx.ellipse(sh, -9, 11, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(8 + sh, -18, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FF9F0A'; ctx.beginPath(); ctx.moveTo(13 + sh, -19); ctx.lineTo(20 + sh, -17); ctx.lineTo(13 + sh, -15); ctx.fill(); ctx.fillRect(-4, -2, 2, 3); ctx.fillRect(3, -2, 2, 3);
    ctx.fillStyle = '#1A2A3A'; ctx.beginPath(); ctx.arc(10 + sh, -19.5, 1.4, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFFFFF' : '#2F9BFF'; ctx.beginPath(); if(w){ ctx.moveTo(-2, -12); ctx.lineTo(-16, -24 + sh); ctx.lineTo(-6, -8); } else { ctx.ellipse(-2, -10, 7, 4, -.2, 0, TAU); } ctx.fill();
    if(w){ ctx.fillStyle = '#7D8CA3'; ctx.beginPath(); ctx.ellipse(21 + sh, -17, 3, 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
  else if(f.k === 'R'){ // 피치카토 다람쥐: 갈색 몸 + 크게 말린 꼬리, 예고 땐 꼬리를 곧게 세우고 떨어요
    const w = f.state === 'wind', sh = w ? Math.sin(T * 40) * 1 : 0;
    ctx.save(); ctx.scale(-1, 1);
    ctx.strokeStyle = wh ? '#FFFFFF' : '#C98A4B'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); if(w){ ctx.moveTo(-8, -6); ctx.lineTo(-10 + sh, -26); } else { ctx.moveTo(-8, -6); ctx.quadraticCurveTo(-22, -14, -12, -24); ctx.quadraticCurveTo(-4, -28, -6, -18); } ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#B5651D'; ctx.beginPath(); ctx.ellipse(sh, -9, 9, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(7 + sh, -15, 6, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(5 + sh, -20); ctx.lineTo(7 + sh, -25); ctx.lineTo(9 + sh, -20); ctx.fill(); ctx.fillStyle = '#F3D9B5'; ctx.beginPath(); ctx.ellipse(2 + sh, -7, 4, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2A1A0A'; ctx.beginPath(); ctx.arc(9.5 + sh, -16, 1.4, 0, TAU); ctx.fill();
    if(w){ ctx.fillStyle = '#B5651D'; ctx.beginPath(); ctx.ellipse(-10 + sh, -26, 2.6, 3.2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }
  else if(f.k === 'Q'){ // 글리산도 뱀: 보라 물결 몸 + 머리 위 비스듬한 글리산도 선, 말았을 땐 동그랗게 떨고 미끄러질 땐 길게 늘어나요
    const coil = f.state === 'coil', sl = f.state === 'slide', len = sl ? 1.5 : coil ? .55 : 1, sh = coil ? Math.sin(T * 40) * 1.2 : 0;
    ctx.fillStyle = wh ? '#FFFFFF' : '#8A5CFF'; for(let i = 0; i < 6; i++){ const t = i / 5, xx = (-14 + t * 28) * len + sh, yy = -5 + Math.sin(f.t * 8 + t * 5) * (coil ? 1 : 3); ctx.beginPath(); ctx.arc(xx, yy, 5.5 - t * 1.2, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(12 * len + sh, -7, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#2A1A4A'; ctx.beginPath(); ctx.arc(12.6 * len + sh, -7, 1.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = coil ? '#E0559A' : 'rgba(138,92,255,.7)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, -18); for(let i = 0; i <= 8; i++) ctx.lineTo(-10 + i * 2.5, -18 - i * 1.2 + (i % 2 ? 1.5 : -1.5)); ctx.stroke(); }
  else if(f.k === 'd'){ // 셋잇단 반딧불: 노란 빛 꽁무니 + 작은 날개 + 머리 위 셋잇단 점 셋, 예고 땐 크게 반짝
    const aim = f.state === 'aim', gl = aim ? 1.6 + Math.sin(T * 30) * .4 : 1 + Math.sin(T * 5) * .2;
    ctx.fillStyle = `rgba(255,214,10,${aim ? .45 : .25})`; ctx.beginPath(); ctx.arc(0, -10, 12 * gl, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; for(const sx of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sx * 6, -18 + Math.sin(f.t * 22) * 1.2, 5, 3, sx * .6, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#4A3A1A'; ctx.beginPath(); ctx.ellipse(0, -15, 5, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFD60A'; ctx.beginPath(); ctx.ellipse(0, -8, 5, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = aim ? '#E8B400' : 'rgba(232,180,0,.6)'; for(const i of [-1, 0, 1]){ ctx.beginPath(); ctx.arc(i * 5, -28, 1.8, 0, TAU); ctx.fill(); } }
  else if(f.k === 'f'){ // 피아니시모 방패 요정: 분홍 둥근 몸 + 투명 날개 + 머리 위 작은 거품 방패
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for(const sx of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sx * 9, -20 + Math.sin(f.t * 20) * 1.5, 7, 4, sx * .5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#F59AC8'; ctx.beginPath(); ctx.arc(0, -16, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5A2A45'; for(const ex of [-3, 3]){ ctx.beginPath(); ctx.arc(ex, -17, 1.6, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = f.ward ? '#E0559A' : 'rgba(224,85,154,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -32, 5 + (f.ward ? Math.sin(T * 6) : 0), 0, TAU); ctx.stroke(); }
  else if(f.k === 'a'){ // 리타르단도 구름: 회청색 뭉게구름 + 졸린 눈 + 머리 위 느린 물결(~)
    ctx.fillStyle = wh ? '#FFFFFF' : '#B9C8E2'; for(const [cx, cy, r] of [[-9, -14, 8], [0, -19, 10], [10, -14, 8], [0, -11, 9]]){ ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#4A5A80'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for(const ex of [-4, 4]){ ctx.beginPath(); ctx.arc(ex, -16, 2.6, .2, Math.PI - .2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(74,90,128,.7)'; ctx.lineWidth = 2; ctx.beginPath(); for(let i = 0; i <= 12; i++){ const xx = -9 + i * 1.5, yy = -34 + Math.sin(i * .8 + f.t * 2) * 2; if(i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
  else if(f.k === 'z'){ // 템포 지휘봉 요정: 주황 날개 요정 + 흔들리는 지휘봉
    ctx.fillStyle = 'rgba(255,179,71,.35)'; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sd * 12, -18 + Math.sin(f.t * 20) * 2, 9, 5, sd * .5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFE2B8'; ctx.beginPath(); ctx.arc(0, -16, 10, 0, TAU); ctx.fill(); eye(-3.5, -17, '#7A4A10', 2); eye(3.5, -17, '#7A4A10', 2);
    const ba = -0.9 + Math.sin(f.t * 7) * .7; ctx.strokeStyle = '#2A2440'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(8 + Math.cos(ba) * 18, -12 + Math.sin(ba) * 18); ctx.stroke();
    ctx.fillStyle = '#FFB347'; ctx.beginPath(); ctx.arc(8 + Math.cos(ba) * 18, -12 + Math.sin(ba) * 18, 2.6, 0, TAU); ctx.fill(); }
  else if(f.k === 'c'){ // 크레센도 달팽이: 분홍 껍데기가 단계마다 커지고, 머리 위 < 기호가 벌어져요
    const lv = f.lv || 0, sc = 1 + lv * .3, gt = lv < CRESC_MAX ? (f.gt || 0) / CRESC_T : 1; ctx.save(); ctx.scale(sc, sc);
    ctx.fillStyle = wh ? '#FFFFFF' : '#F7C9D6'; ctx.beginPath(); ctx.ellipse(-2, -3, 18, 4.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-14, -9, 5, 0, TAU); ctx.fill();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#F7C9D6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, -13); ctx.lineTo(-17, -20); ctx.moveTo(-12, -13); ctx.lineTo(-11, -20); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : ['#FF9DBB', '#FF7AA2', '#F0527F', '#D6305E'][lv]; ctx.beginPath(); ctx.arc(3, -12, 10, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); for(let a = 0; a < 9; a += .3){ const r = 1 + a; ctx.lineTo(3 + Math.cos(a) * r * .95, -12 + Math.sin(a) * r * .95); } ctx.stroke();
    eye(-15, -21, '#FFFFFF', 1.8); eye(-11, -21, '#FFFFFF', 1.8); ctx.restore();
    const op = 3 + lv * 3 + gt * 3, hy = -30 * sc - 6; ctx.strokeStyle = '#E0457B'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(10, hy - op); ctx.lineTo(-10, hy); ctx.lineTo(10, hy + op); ctx.stroke(); }
  else if(f.k === 'i'){ // 스포르찬도 폭탄벌레: 주황 둥근 몸 + 심지, 부풀 땐 빨갛게 커지며 떨어요
    const fz = f.state === 'fuse', k = fz ? 1 - f.st / SFZ_WARN : 0, sc = 1 + k * .35, sh = fz ? Math.sin(T * 50) * 1.6 * k : 0;
    ctx.save(); ctx.translate(sh, 0); ctx.fillStyle = wh ? '#FFFFFF' : fz && Math.sin(T * 30) > 0 ? '#FF3B30' : '#FF8A2B';
    ctx.beginPath(); ctx.ellipse(0, -10 * sc, 14 * sc, 10 * sc, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7A3A10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -20 * sc); ctx.quadraticCurveTo(5, -27 * sc, 2, -31 * sc); ctx.stroke();
    ctx.fillStyle = '#FFD23F'; ctx.beginPath(); ctx.arc(2, -32 * sc, 2.5 + (fz ? Math.sin(T * 40) * 1.5 + 1.5 : 0), 0, TAU); ctx.fill();
    eye(-5, -12 * sc, '#FFFFFF', 2.4); eye(4, -12 * sc, '#FFFFFF', 2.4); ctx.restore();
    ctx.strokeStyle = '#C2410C'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, -46 * sc); ctx.lineTo(6, -42 * sc); ctx.lineTo(-6, -38 * sc); ctx.stroke(); }
  else if(f.k === 'e'){ // 붙임줄 쌍둥이: 남보라 음표 머리 + 꼬리 기둥, 짝을 잃으면 빨갛게 떨어요
    const lone = f.tieT > 0, sh = lone ? Math.sin(T * 40) * 1.5 : 0; ctx.fillStyle = wh ? '#FFFFFF' : lone ? '#E0566B' : '#5A63C9';
    ctx.save(); ctx.translate(sh, 0); ctx.rotate(-.35); ctx.beginPath(); ctx.ellipse(0, -9, 11, 8, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = wh ? '#FFFFFF' : '#3A418F'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(9 + sh, -11); ctx.lineTo(9 + sh, -32); ctx.stroke();
    eye(-4 + sh, -11, '#FFFFFF', 2.4); eye(3 + sh, -11, '#FFFFFF', 2.4); }
  else if(f.k === 'x'){ // 카논 개구리: 청록 몸, 큰 눈, 머리 위 돌림노래 화살표(⟲)
    const air = f.state === 'leap' && !f.onG, q = f.jq > 0 ? 1 : 0; ctx.fillStyle = wh ? '#FFFFFF' : q ? '#9BE7E4' : '#3FA9A6';
    ctx.beginPath(); ctx.ellipse(0, -11 + q * 2, 16, 10 - q * 2, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-8, -20 + q * 2, 5.5, 0, TAU); ctx.arc(6, -20 + q * 2, 5.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1F6E6C'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for(const o of [-10, 10]){ ctx.beginPath(); if(air){ ctx.moveTo(o, -6); ctx.lineTo(o * 1.6, 4); } else { ctx.moveTo(o, -4); ctx.lineTo(o * 1.4, 0); } ctx.stroke(); }
    eye(-8, -21 + q * 2, '#FFFFFF', 2.6); eye(6, -21 + q * 2, '#FFFFFF', 2.6);
    ctx.strokeStyle = '#2E9C9A'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, -36, 6, -.3, Math.PI * 1.5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(4, -44); ctx.lineTo(1, -39); ctx.stroke(); }
  else if(f.k === 'j'){ // 스타카토 메뚜기: 연두 몸, 꺾인 뒷다리, 머리 위 스타카토 점
    const cr = f.state === 'crouch' ? 1 : 0, air = f.state === 'hop' && !f.onG; ctx.fillStyle = wh ? '#FFFFFF' : cr ? '#C8F07A' : '#7CCB45';
    ctx.beginPath(); ctx.ellipse(0, -10 + cr * 3, 15, 8 - cr * 2, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-13, -14 + cr * 3, 6.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4E8A2A'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for(const o of [2, 9]){ ctx.beginPath(); if(air){ ctx.moveTo(o, -8); ctx.lineTo(o + 10, -2); ctx.lineTo(o + 16, 4); } else { ctx.moveTo(o, -10 + cr * 3); ctx.lineTo(o + 6, -22 + cr * 8); ctx.lineTo(o + 10, 0); } ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-16, -19 + cr * 3); ctx.quadraticCurveTo(-22, -30, -14, -34); ctx.stroke();
    eye(-15, -15 + cr * 3, '#FFE14D', 2.4); ctx.fillStyle = '#2A2440'; ctx.beginPath(); ctx.arc(0, -26 - Math.abs(Math.sin(f.t * 8)) * 3, 2.8, 0, TAU); ctx.fill(); }
  else if(f.k === 'g'){ // 쉼표 유령: 하얀 천 아래 4분 쉼표 모양, 쉼표일 땐 흐릿한 점선
    const sol = ghostSolid(f), bl = beatLeft(), soon = !sol && bl < .35; ctx.globalAlpha = sol ? 1 : soon ? .55 : .22;
    ctx.fillStyle = wh ? '#FFFFFF' : sol ? '#F4F0FF' : '#D8D0FF'; ctx.beginPath(); ctx.moveTo(-14, 4); for(let i = 0; i <= 6; i++) ctx.lineTo(-14 + i * 28 / 6, 4 + (i % 2 ? -5 : 0) + Math.sin(f.t * 6 + i) * 1.5); ctx.lineTo(14, -20); ctx.quadraticCurveTo(14, -40, 0, -40); ctx.quadraticCurveTo(-14, -40, -14, -20); ctx.closePath(); ctx.fill();
    if(!sol){ ctx.strokeStyle = '#9B87F5'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]); }
    ctx.strokeStyle = '#2A2440'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-2, -34); ctx.lineTo(5, -26); ctx.lineTo(-3, -18); ctx.lineTo(4, -11); ctx.quadraticCurveTo(-4, -12, -2, -5); ctx.stroke();
    eye(-6, -27, sol ? '#B9A7FF' : '#E8E2FF', 2.4); eye(7, -27, sol ? '#B9A7FF' : '#E8E2FF', 2.4); ctx.globalAlpha = 1; }
  else if(f.k === 'u'){ // 반투명 하늘색 갓 + 흔들리는 촉수, 빛나기 시작하면 고리가 커져요
    const tl = f.state === 'tele' ? 1 - f.st / .6 : 0, pu = 1 + Math.sin(f.t * 3) * .06 + tl * .15;
    if(tl > 0){ ctx.strokeStyle = `rgba(127,224,255,${.25 + tl * .5})`; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, -18, JELLY_R * 40 * tl, 0, TAU); ctx.stroke(); ctx.setLineDash([]); glow(0, -18, 30 + tl * 30, `rgba(127,224,255,${.3 + tl * .4})`); }
    ctx.globalAlpha = .9; ctx.strokeStyle = wh ? '#FFFFFF' : '#5FB8D8'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; for(let i = 0; i < 5; i++){ const bx = -10 + i * 5; ctx.beginPath(); ctx.moveTo(bx, -14); ctx.quadraticCurveTo(bx + Math.sin(f.t * 4 + i) * 4, -4, bx + Math.sin(f.t * 3 + i * 1.7) * 3, 6); ctx.stroke(); }
    const g = ctx.createRadialGradient(-4, -26, 2, 0, -20, 18 * pu); g.addColorStop(0, wh ? '#FFFFFF' : '#E8FBFF'); g.addColorStop(1, wh ? '#FFFFFF' : (tl > 0 ? '#7FE0FF' : '#8FCFE8')); ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -18, 15 * pu, 12 * pu, 0, Math.PI, 0); ctx.quadraticCurveTo(10 * pu, -12, 0, -13); ctx.quadraticCurveTo(-10 * pu, -12, -15 * pu, -18); ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(-6, -24, 4, 2.4, -.5, 0, TAU); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4, -18, 1.8, 0, TAU); ctx.arc(4, -18, 1.8, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, -16.5, 2, .2, Math.PI - .2); ctx.stroke(); }
  else if(f.k === 'n'){ // 다 카포 꽃: 초록 줄기 + 잎 두 장 + 꽃잎 다섯, 가운데 도돌이 기호. 피울 땐 꽃이 활짝 + 초록 빛
    const tl = f.state === 'tele', op = tl ? 1 + (1 - f.st / DC_T) * .35 : 1 + Math.sin(f.t * 2) * .05;
    ctx.strokeStyle = wh ? '#FFFFFF' : '#2E8B57'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -14, 0, -30); ctx.stroke();
    ctx.fillStyle = wh ? '#FFFFFF' : '#3DD68C'; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sd * 7, -12 + sd * 3, 7, 3, sd * .6, 0, TAU); ctx.fill(); }
    if(tl) glow(0, -32, 30, 'rgba(124,255,178,.55)');
    for(let i = 0; i < 5; i++){ const a = i / 5 * TAU + f.t * (tl ? 3 : .4); ctx.fillStyle = wh ? '#FFFFFF' : i % 2 ? '#FFB3D9' : '#FF8FC0'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8 * op, -32 + Math.sin(a) * 8 * op, 6 * op, 4 * op, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = wh ? '#FFFFFF' : '#FFE08A'; ctx.beginPath(); ctx.arc(0, -32, 5, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.font = '900 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('D.C', 0, -29.5);
  }
  else if(f.k === 'v'){ // 소리굽쇠 나비: 반짝이는 두 쌍 날개 + 몸통 아래 금빛 소리굽쇠, 울리기 전엔 굽쇠가 떨려요
    const fl = Math.sin(f.t * 14) * .5 + .5, tl = f.state === 'tele';
    for(const [sy2, rx, ry, c] of [[-20, 14, 10, '#FFB3D9'], [-12, 10, 7, '#C7B3FF']]){ ctx.globalAlpha = .85; ctx.fillStyle = wh ? '#FFFFFF' : c; for(const sd of [-1, 1]){ ctx.beginPath(); ctx.ellipse(sd * rx * .7, sy2, rx * (.45 + fl * .55), ry, sd * .5, 0, TAU); ctx.fill(); } }
    ctx.globalAlpha = 1; ctx.fillStyle = wh ? '#FFFFFF' : INK; ctx.beginPath(); ctx.ellipse(0, -16, 3, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-1, -24); ctx.quadraticCurveTo(-5, -32, -8, -31); ctx.moveTo(1, -24); ctx.quadraticCurveTo(5, -32, 8, -31); ctx.stroke();
    const jt = tl ? Math.sin(f.t * 80) * 1.4 : 0; ctx.strokeStyle = '#E8B931'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -4); ctx.moveTo(-3 - jt, 4); ctx.lineTo(-3 - jt, -4); ctx.lineTo(3 + jt, -4); ctx.lineTo(3 + jt, 4); ctx.stroke();
    if(tl){ glow(0, 0, 22, 'rgba(232,185,49,.5)'); ctx.strokeStyle = 'rgba(232,185,49,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 9 + (1 - f.st / .45) * 8, 0, TAU); ctx.stroke(); }
    eye(-1.5, -22, '#FFE27A', 1.6); }
  else if(f.k === 'b'){ const fl = Math.sin(f.t * 18) * 10; ctx.beginPath(); ctx.ellipse(0, -10, 8, 9, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-4, -12); ctx.quadraticCurveTo(-18, -24 - fl, -26, -8 - fl * .4); ctx.quadraticCurveTo(-16, -12, -4, -6); ctx.moveTo(4, -12); ctx.quadraticCurveTo(18, -24 - fl, 26, -8 - fl * .4); ctx.quadraticCurveTo(16, -12, 4, -6); ctx.fill(); ctx.beginPath(); ctx.moveTo(-5, -17); ctx.lineTo(-3, -24); ctx.lineTo(0, -18); ctx.lineTo(3, -24); ctx.lineTo(5, -17); ctx.fill(); eye(-3, -11, '#B98AFF', 2); eye(3, -11, '#B98AFF', 2); }
  else if(f.k === 'o'){ const w = Math.sin(f.t * 3); ctx.globalAlpha = .92; ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(16, -30, 14, -12); for(let i = 0; i < 5; i++) ctx.quadraticCurveTo(10 - i * 6, 2 + Math.sin(f.t * 5 + i) * 3, 8 - i * 6, -4); ctx.quadraticCurveTo(-16, -30, 0, -36); ctx.fill(); ctx.globalAlpha = 1; eye(-5, -22, '#B98AFF', 2.6); eye(5, -22, '#B98AFF', 2.6); ctx.strokeStyle = hexA('#B98AFF', .6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -20, 22 + w * 3, 0, TAU); ctx.stroke(); }
  else if(f.k === 'k'){ const pf = f.state === 'puff' ? Math.min(1, f.st / .7) : 0, up = f.stun > 0;
    if(up){ ctx.rotate(Math.PI); ctx.translate(0, 22); }
    ctx.beginPath(); ctx.ellipse(0, -13, 19 + pf * 5, 13 + pf * 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = wh ? '#FFF' : hexA('#FF9F43', .55 + pf * .4); ctx.beginPath(); ctx.ellipse(-3, -9, 11 + pf * 6, 8 + pf * 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : INK;
    ctx.strokeStyle = wh ? '#FFF' : hexA('#FFD9A8', .8); ctx.lineWidth = 1.5; for(let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.moveTo(-10 + i * 5 - pf * 3, -16); ctx.lineTo(-10 + i * 5 - pf * 3, -3); ctx.stroke(); }
    ctx.fillRect(-16, -3, 7, 4); ctx.fillRect(10, -3, 7, 4);
    ctx.beginPath(); ctx.arc(-11, -26 - pf * 3, 5, 0, TAU); ctx.arc(3, -27 - pf * 3, 5, 0, TAU); ctx.fill();
    if(up){ ctx.fillStyle = '#FFE27A'; for(let i = 0; i < 3; i++){ const a = T * 4 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 12, 8 + Math.sin(a) * 3, 2, 0, TAU); ctx.fill(); } }
    else { eye(-11, -27 - pf * 3, pf > 0 ? '#FFFFFF' : '#FF9F43', pf > 0 ? 3.4 : 2.4); eye(3, -28 - pf * 3, pf > 0 ? '#FFFFFF' : '#FF9F43', pf > 0 ? 3.4 : 2.4); }
    if(pf > 0 && !up){ ctx.fillStyle = '#FF9F43'; ctx.font = '900 18px sans-serif'; ctx.fillText('!', -6, -42); } }
  else if(f.k === 'q'){ const up = f.stun > 0, wob = Math.sin(f.t * 10) * (Math.abs(f.vx) > .3 ? 1.5 : 0), tr = (f.turnT || 0) > 0;
    ctx.beginPath(); ctx.ellipse(4, -12 + wob * .3, 18, 12, 0, 0, TAU); ctx.fill();
    for(let i = 0; i < 7; i++){ const a = -2.6 + i * .42, r1 = 11, r2 = up ? 15 : 22; ctx.beginPath(); ctx.moveTo(6 + Math.cos(a - .14) * r1, -12 + Math.sin(a - .14) * r1); ctx.lineTo(6 + Math.cos(a) * r2, -12 + Math.sin(a) * r2 + (up ? 4 : 0)); ctx.lineTo(6 + Math.cos(a + .14) * r1, -12 + Math.sin(a + .14) * r1); ctx.fill(); }
    ctx.fillRect(-6, -3, 5, 4); ctx.fillRect(8, -3, 5, 4);
    ctx.beginPath(); ctx.ellipse(-13, -10, 7, 6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-20, -9, 2.2, 0, TAU); ctx.fill();
    if(!up){ // 앞쪽 금빛 가시 방패
      glow(-19, -13, 26, 'rgba(255,210,120,.35)'); ctx.fillStyle = wh ? '#FFF' : '#E9B85A';
      for(let i = 0; i < 6; i++){ const a = Math.PI - .9 + i * .36, r1 = 6, r2 = 17 + (i % 2) * 3; ctx.beginPath(); ctx.moveTo(-17 + Math.cos(a - .18) * r1, -13 + Math.sin(a - .18) * r1); ctx.lineTo(-17 + Math.cos(a) * r2, -13 + Math.sin(a) * r2); ctx.lineTo(-17 + Math.cos(a + .18) * r1, -13 + Math.sin(a + .18) * r1); ctx.fill(); }
      ctx.fillStyle = wh ? '#FFF' : '#FFE3A0'; ctx.beginPath(); ctx.arc(-17, -13, 5, 0, TAU); ctx.fill(); ctx.fillStyle = wh ? '#FFFFFF' : INK;
      eye(-12, -13, tr ? '#FFFFFF' : '#FFB547', tr ? 3 : 2.2);
      if(tr){ ctx.fillStyle = '#FFB547'; ctx.font = '900 16px sans-serif'; ctx.fillText('?', 2, -34); ctx.fillStyle = wh ? '#FFFFFF' : INK; } }
    else { ctx.fillStyle = '#9CF0B4'; for(let i = 0; i < 3; i++){ const a = T * 4 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 12, -30 + Math.sin(a) * 3, 2, 0, TAU); ctx.fill(); } ctx.fillStyle = wh ? '#FFFFFF' : INK; } }
  else if(f.k === 't'){ ctx.beginPath(); ctx.ellipse(0, -10, 20, 11, 0, Math.PI, 0); ctx.lineTo(20, -2); ctx.lineTo(-20, -2); ctx.fill(); for(let i = 0; i < 3; i++){ const kk = Math.sin(f.t * 10 + i) * 3; ctx.fillRect(-12 + i * 10 + kk, -4, 3, 5); } ctx.beginPath(); ctx.ellipse(-20, -7, 6, 5, 0, 0, TAU); ctx.fill(); eye(-22, -8, '#FF8A3D', 2);
    if(f.shell){ ctx.fillStyle = wh ? '#FFF' : '#1E2A36'; ctx.beginPath(); ctx.ellipse(0, -13, 21, 13, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = hexA('#34C759', .7 + Math.sin(T * 4) * .2); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -13, 21, 13, 0, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-4, -13); ctx.moveTo(8, -24); ctx.lineTo(4, -13); ctx.stroke(); } }
  ctx.restore();
  if(f.hp < f.max){ const w = S * .8; ctx.fillStyle = 'rgba(0,0,0,.35)'; roundRect(sx - w / 2, sy - f.h * S - S * .45, w, 4, 2); ctx.fill(); ctx.fillStyle = '#FF6B6B'; roundRect(sx - w / 2, sy - f.h * S - S * .45, w * Math.max(0, f.hp / f.max), 4, 2); ctx.fill(); }
}
function drawBossBack(){ /* 거목의 먼 그림자 */ }
function drawBossFront(){
  const b = boss, [sx, sy] = world2screen(b.bx, 12), w = S * 4;
  const fade = b.dead ? Math.max(0, 1 - b.t / 2.4) : 1;
  ctx.save(); ctx.globalAlpha = fade;
  // 줄기와 가지
  ctx.fillStyle = b.flash > 0 ? '#3A3050' : '#140F1E'; b.flash = (b.flash || 0) - 1 / 60;
  ctx.beginPath(); ctx.moveTo(sx - S * 1.5, sy); ctx.quadraticCurveTo(sx - S * .2, sy - S * 2, sx, sy - S * 6); ctx.quadraticCurveTo(sx - S * .4, sy - S * 9, sx - S * 3, sy - S * 11); ctx.lineTo(sx + S * 7, sy - S * 12); ctx.lineTo(sx + S * 7, sy); ctx.closePath(); ctx.fill();
  // 껍질 결과 테두리 빛
  { const gr = ctx.createLinearGradient(sx - S * 1.5, 0, sx + S * 2, 0); gr.addColorStop(0, 'rgba(255,140,170,.35)'); gr.addColorStop(.25, 'rgba(120,90,160,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fill(); }
  ctx.strokeStyle = 'rgba(150,120,190,.22)'; ctx.lineWidth = 2; for(let i = 0; i < 7; i++){ ctx.beginPath(); ctx.moveTo(sx + S * (.3 + i * .8), sy); ctx.bezierCurveTo(sx + S * (.1 + i * .7), sy - S * 4, sx + S * (.5 + i * .75), sy - S * 7, sx + S * (i * .7 - .4), sy - S * 10.5); ctx.stroke(); }
  for(let i = 0; i < 5; i++){ const ry = sy - S * (2.2 + i * 1.6), rx = sx + S * (1 + (i % 2) * .8), a = .25 + .2 * Math.sin(T * 2 + i) + (b.eye > 0 ? .3 : 0); glow(rx, ry, S * .9, `rgba(140,200,255,${a * .5})`); ctx.strokeStyle = `rgba(190,225,255,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(rx - S * .2, ry - S * .25); ctx.lineTo(rx + S * .15, ry); ctx.lineTo(rx - S * .2, ry + S * .25); ctx.stroke(); }
  ctx.fillStyle = b.flash > 0 ? '#3A3050' : '#140F1E';
  // 수관
  for(let i = 0; i < 8; i++){ const cx = sx + S * (-2 + i * 1.3), cy = sy - S * (10.5 + Math.sin(i * 1.7) * 1.2), r = S * (1.6 + (i % 3) * .5); ctx.beginPath(); ctx.ellipse(cx + Math.sin(T * .6 + i) * S * .1, cy, r, r * .7, 0, 0, TAU); ctx.fill(); }
  // 뿌리
  for(let i = 0; i < 5; i++){ ctx.beginPath(); ctx.moveTo(sx + S * .2, sy - S * (.5 + i * .3)); ctx.quadraticCurveTo(sx - S * (1 + i * .6), sy - S * .2, sx - S * (1.6 + i * .8), sy + 2); ctx.lineTo(sx - S * (1.2 + i * .8), sy + 2); ctx.quadraticCurveTo(sx - S * .6, sy - S * .3, sx + S * .4, sy - S * (.2 + i * .3)); ctx.fill(); }
  // 껍질 (2단계)
  if(b.phase === 2 && !b.dead){ ctx.strokeStyle = b.bark > 0 ? hexA(COL.A, .9) : 'rgba(120,100,140,.8)'; ctx.lineWidth = 3; for(let i = 0; i < 6; i++){ ctx.beginPath(); ctx.moveTo(sx + S * .1, sy - S * (1 + i)); ctx.lineTo(sx + S * (.6 + (i % 2) * .3), sy - S * (1.5 + i)); ctx.lineTo(sx + S * .2, sy - S * (2 + i)); ctx.stroke(); } if(b.bark > 0) glow(sx + S * .3, sy - S * 3, S * 3, hexA(COL.A, .3)); }
  // 눈
  { const [hx, hy] = world2screen(b.ex, b.ey); ctx.fillStyle = '#07050C'; ctx.beginPath(); ctx.ellipse(hx + S * .15, hy, S * .8, S * .55, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,140,170,.35)'; ctx.lineWidth = 2; ctx.stroke(); }
  const [ex, ey] = world2screen(b.ex, b.ey), op = b.dead ? 0 : b.eye > 0 ? Math.min(1, b.eye * 3, (b.phase === 2 ? 2.4 : 3.2) - b.eye + .3) : .05;
  glow(ex, ey, S * (1.5 + op * 2), `rgba(140,200,255,${.25 + op * .55})`); ctx.fillStyle = '#E8F6FF'; ctx.beginPath(); ctx.ellipse(ex, ey, S * .5, S * .28 * Math.max(.08, op), 0, 0, TAU); ctx.fill();
  if(op > .3){ ctx.fillStyle = '#1B1F3A'; ctx.beginPath(); ctx.arc(ex + clamp(P.x - b.ex, -1, 1) * S * .15, ey, S * .12 * op, 0, TAU); ctx.fill(); }
  ctx.restore();
  // 뿌리 예고·솟음
  for(const tg of b.telegraphs){ const [tx, ty] = world2screen(tg.x, 12);
    if(tg.t > 0){ const a = .4 + Math.sin(T * 20) * .2; ctx.fillStyle = `rgba(255,90,95,${a})`; ctx.beginPath(); ctx.ellipse(tx, ty, S * .9, S * .15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,90,95,.8)'; ctx.lineWidth = 2; for(let k = -2; k <= 2; k++){ ctx.beginPath(); ctx.moveTo(tx + k * S * .2, ty); ctx.lineTo(tx + k * S * .3, ty - S * .2 * (1 - tg.t)); ctx.stroke(); } }
    else if(tg.up > 0){ const hgt = S * 2.3 * Math.min(1, (.6 - tg.up) * 8 + .2) * Math.min(1, tg.up * 4); ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(tx - S * .5, ty); ctx.quadraticCurveTo(tx - S * .2, ty - hgt * .6, tx, ty - hgt); ctx.quadraticCurveTo(tx + S * .2, ty - hgt * .6, tx + S * .5, ty); ctx.fill(); ctx.strokeStyle = '#FF5A5F'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty - hgt); ctx.lineTo(tx, ty - hgt + S * .3); ctx.stroke(); } }
  for(const s of b.seeds){ if(s.delay > 0){ if(s.delay < .9){ const [tx, ty] = world2screen(s.x, 12); ctx.fillStyle = `rgba(255,176,32,${.5 - s.delay * .4})`; ctx.beginPath(); ctx.ellipse(tx, ty, S * .4, S * .1, 0, 0, TAU); ctx.fill(); } continue; } const [x, y] = world2screen(s.x, s.y); ctx.fillStyle = '#2A1C14'; ctx.beginPath(); ctx.ellipse(x, y, S * .18, S * .24, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFB020'; ctx.fillRect(x - S * .1, y - S * .3, S * .2, S * .08); }
}
function drawFx(dt){
  // 현 고리
  for(const r of rings){ r.l -= dt; const k = 1 - r.l / r.max; const rad = r.big ? r.R * k : r.r + k * 1.6; const [x, y] = world2screen(r.x, r.y); ctx.globalAlpha = Math.max(0, r.l / r.max); ctx.strokeStyle = r.c; ctx.lineWidth = r.big ? S * .14 * (1 - k) + 2 : 2; ctx.beginPath(); ctx.arc(x, y, rad * S, 0, TAU); ctx.stroke(); if(r.big){ ctx.globalAlpha *= .3; ctx.fillStyle = r.c; ctx.fill(); } ctx.globalAlpha = 1; }
  rings = rings.filter(r => r.l > 0);
  // 화살·구슬
  for(const s of shots){ const [x, y] = world2screen(s.x, s.y); if(s.mine){ const a = Math.atan2(s.vy, s.vx); ctx.save(); ctx.translate(x, y); ctx.rotate(a); glow(0, 0, S * .7, 'rgba(47,155,255,.5)'); ctx.strokeStyle = '#DFF0FF'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-S * .6, 0); ctx.lineTo(S * .2, 0); ctx.stroke(); ctx.strokeStyle = 'rgba(47,155,255,.6)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-S * 1, 0); ctx.lineTo(-S * .4, 0); ctx.stroke(); ctx.restore(); }
    else if(s.dbow){ ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#7A5CFF'; ctx.lineWidth = Math.max(2, S * .07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-S * .14, S * .12); ctx.lineTo(-S * .14, -S * .12); ctx.lineTo(S * .14, -S * .12); ctx.lineTo(S * .14, S * .12); ctx.stroke(); glow(0, 0, S * .45, 'rgba(122,92,255,.35)'); ctx.restore(); }
    else if(s.cresc){ ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.strokeStyle = '#5A3A1A'; ctx.lineWidth = Math.max(2, S * .07); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-S * .2, 0); ctx.lineTo(S * .2, 0); ctx.stroke(); ctx.fillStyle = '#E8C08A'; ctx.beginPath(); ctx.arc(S * .2, 0, S * .05, 0, TAU); ctx.fill(); ctx.restore(); }
    else if(s.ost){ ctx.save(); ctx.translate(x, y); ctx.rotate(T * 14 * Math.sign(s.vx || 1)); ctx.fillStyle = '#FF9F2E'; ctx.beginPath(); ctx.arc(0, 0, S * .13, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7A4A22'; ctx.lineWidth = Math.max(1.5, S * .04); ctx.beginPath(); ctx.arc(0, 0, S * .13, 0, TAU); ctx.moveTo(-S * .08, 0); ctx.lineTo(S * .08, 0); ctx.stroke(); ctx.restore(); }
    else if(s.rtn){ ctx.save(); ctx.translate(x, y); ctx.rotate(T * 10 * Math.sign(s.vx || 1)); ctx.fillStyle = '#E0559A'; ctx.beginPath(); ctx.ellipse(0, S * .06, S * .12, S * .09, -.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#E0559A'; ctx.lineWidth = Math.max(2, S * .05); ctx.beginPath(); ctx.moveTo(S * .1, S * .04); ctx.lineTo(S * .1, -S * .2); ctx.quadraticCurveTo(S * .2, -S * .14, S * .22, -S * .06); ctx.stroke(); ctx.restore(); }
    else if(s.ric){ ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#7D8CA3'; ctx.beginPath(); ctx.ellipse(0, 0, S * .17, S * .1, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#C9D3E2'; ctx.beginPath(); ctx.ellipse(-S * .04, -S * .03, S * .08, S * .04, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    else if(s.acorn){ ctx.save(); ctx.translate(x, y); ctx.rotate(T * 8); ctx.fillStyle = '#B5651D'; ctx.beginPath(); ctx.ellipse(0, S * .04, S * .13, S * .16, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6B3E1A'; ctx.beginPath(); ctx.ellipse(0, -S * .1, S * .16, S * .07, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    else if(s.note){ glow(x, y, S * .6, 'rgba(255,120,170,.55)'); ctx.fillStyle = '#FF5A8A'; ctx.font = `800 ${Math.round(S * .55)}px Pretendard, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♪', x, y); ctx.textBaseline = 'alphabetic'; }
    else { glow(x, y, S * .7, 'rgba(185,138,255,.6)'); ctx.fillStyle = '#E8DAFF'; ctx.beginPath(); ctx.arc(x, y, S * .14, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(185,138,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, S * (.22 + Math.sin(T * 20) * .04), 0, TAU); ctx.stroke(); } }
  for(const e of fx){
    e.t -= dt;
    if(e.slash){ const k = 1 - e.t / e.max, [x, y] = world2screen(e.x, e.y); ctx.save(); ctx.translate(x, y); ctx.scale(e.face, 1); ctx.globalAlpha = 1 - k; const c = e.combo === 3 ? '#FFE08A' : '#FFD0A8'; ctx.strokeStyle = c; ctx.lineWidth = S * (e.combo === 3 ? .22 : .14) * (1 - k * .5); ctx.lineCap = 'round'; const a0 = e.combo === 2 ? 1.2 : -1.3, a1 = e.combo === 2 ? -1.1 : 1.1; ctx.beginPath(); ctx.arc(S * .3, 0, S * (1.2 + k * .3), a0, a0 + (a1 - a0) * Math.min(1, k * 2.2), a1 < a0); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1; continue; }
    if(e.shardC || e.door) continue;
    e.vy += 9 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    const [x, y] = world2screen(e.x, e.y); ctx.globalAlpha = Math.max(0, Math.min(1, e.t * 2)); ctx.fillStyle = e.c; ctx.beginPath(); ctx.arc(x, y, Math.max(1, e.r * S), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  fx = fx.filter(e => e.t > 0);
  for(const t of texts){ t.t -= dt; const [x, y] = world2screen(t.x, t.y - (.8 - t.t) * 1.2); ctx.globalAlpha = Math.min(1, t.t * 2.5); ctx.fillStyle = t.c; ctx.font = `900 ${S * .42}px Pretendard Variable, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(11,15,24,.6)'; ctx.strokeText(t.s, x, y); ctx.fillText(t.s, x, y); ctx.globalAlpha = 1; }
  texts = texts.filter(t => t.t > 0);
  // 반딧불·꽃잎
  for(let i = 0; i < 26; i++){ const fx0 = (((i * 173 + T * 18 - cam.x * S * .7) % (W + 200)) + W + 200) % (W + 200) - 100, fy = H * .2 + ((i * 97) % (H * .6)) + Math.sin(T * 2 + i) * 12; glow(fx0, fy, 9, `rgba(255,230,150,${(.35 + .35 * Math.sin(T * 3 + i)) * .9})`); }
}
function drawNear(D){
  // 앞쪽 큰 가지 (화면보다 빨리 지나가요)
  ctx.fillStyle = '#05070C';
  for(let i = 0; i < 40; i++){ const wx = i * 17 + 6; const sx = (wx - cam.x * 1.25) * S + W / 2 - cam.x * S * -.25; const X = (wx - cam.x) * S * 1.25 + W / 2; if(X < -S * 6 || X > W + S * 6) continue; const tw = S * (.8 + (i % 3) * .3);
    if(i % 3 === 0){ // 위에서 늘어진 덩굴과 잎
      ctx.strokeStyle = '#05070C'; ctx.lineWidth = 2; for(let k = 0; k < 3; k++){ const vx = X + k * S * .6, len = S * (1.6 + hash(i, k + 9) * 2.6), sw = Math.sin(T * .8 + i + k) * S * .25; ctx.beginPath(); ctx.moveTo(vx, -4); ctx.quadraticCurveTo(vx + sw, len * .5, vx + sw * 1.4, len); ctx.stroke();
        for(let q = 1; q <= 4; q++){ const f = q / 4.4, lx = vx + sw * 1.4 * f * f, ly = len * f; ctx.beginPath(); ctx.ellipse(lx + (q % 2 ? 5 : -5), ly, S * .2, S * .09, q % 2 ? .6 : -.6, 0, TAU); ctx.fill(); } }
      ctx.beginPath(); ctx.ellipse(X + S * .6, -S * .2, S * 2.2, S * .9, 0, 0, TAU); ctx.fill(); }
    else if(i % 3 === 1){ for(let k = 0; k < 7; k++){ const gx = X + k * S * .25, gh = S * (1 + hash(i, k) * 1.4); ctx.beginPath(); ctx.moveTo(gx - 4, H + 2); ctx.quadraticCurveTo(gx + Math.sin(T + k) * 6, H - gh * .6, gx + Math.sin(T * 1.3 + k) * 10, H - gh); ctx.lineTo(gx + 4, H + 2); ctx.fill(); } } }
}
function glow(x, y, r, c){ const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function heart(x, y, r, c){ ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + r * .9); ctx.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.3, x, y - r * .4); ctx.bezierCurveTo(x + r * .6, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); ctx.fill(); }
function roundRect(x, y, w, h, r){ ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
function hexA(h, a){ const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
function hash(a, b){ const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

/* ───────── 루프 ───────── */
let last = performance.now();
function loop(now){
  const raw = now - last, dt = Math.min(raw / 1000, 1 / 30); last = now; T += dt;
  if(window.AutoQ && state === 'play') AutoQ.frame('echo', raw, () => resize());
  if(state === 'play'){
    st.t += dt; if(P && P.dead <= 0) recordGhost(); shake = Math.max(0, shake - dt * 1.5); hurtFlash = Math.max(0, hurtFlash - dt);
    for(const k in L.echo){ const was = L.echo[k]; L.echo[k] = Math.max(0, was - dt); for(const m of [.9, .6, .3]) if(was > m && L.echo[k] <= m) sfx('echoTick', k.toUpperCase()); }
    stepPlayer(dt); stepGlasses(dt); stepFortes(dt); stepArps(dt); stepAccels(dt); stepClefs(dt); stepBises(dt); stepStaccs(dt); stepTrems(dt); stepCodas(dt); stepSosts(dt); stepVibs(dt); stepBreaths(dt); stepTenutos(dt); stepCadenzas(dt); stepAcnts(dt); stepTuttis(dt); stepRinfs(dt); stepMarts(dt); stepPess(dt); stepSpics(dt); stepPorts(dt); stepAtcs(dt); stepFps(dt); stepGrvs(dt); stepMrqs(dt); stepMrds(dt); stepDols(dt); stepAgts(dt); stepMsts(dt); stepFurs(dt); stepGios(dt); stepSolos(dt); stepDlrs(dt); stepTrqs(dt); stepAnms(dt); stepDvss(dt); stepBtas(dt); stepSegs(dt); stepFzds(dt); stepPnts(dt); stepRtgs(dt); stepPuns(dt); stepInvert(dt); stepOctaves(dt); stepWarps(dt); stepChords(dt); stepBenches(dt); stepTris(dt); stepMboxes(dt); stepSnares(dt); stepPedals(dt); stepCannons(dt); stepFoes(st.slowT > 0 ? dt * ADAGIO_K : dt); stepPends(dt); stepRings(dt); stepShots(dt); if(boss) bossTick(dt);
    // 카메라: 바라보는 쪽을 조금 더 보여 줘요
    const tx = P.x + P.face * 2.2, ty = clamp(P.y - 2, H / 2 / S - .5, ROWS - H / 2 / S + 1.5);
    cam.x += (tx - cam.x) * Math.min(1, dt * 4); cam.y += (ty - cam.y) * Math.min(1, dt * 3);
    if(boss && !boss.dead){ cam.x = clamp(cam.x, boss.x0 + W / 2 / S - .5, boss.bx + 6 - W / 2 / S); }
    cam.x = clamp(cam.x, W / 2 / S, L.w - W / 2 / S);
    draw(dt); hudTick();
  } else if(state === 'pause' || state === 'end'){ if(st) draw(0); }
  else drawMenuBg(dt);
  requestAnimationFrame(loop);
}
function drawMenuBg(dt){
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const D = STAGES[menuStage];
  const fake = {si:menuStage, def:D}; const keep = st; st = fake; cam.x = T * 1.2; cam.y = 9;
  sky(D); hillLayer(0, .06, D.hill[0], .5, 1.2, false); hillLayer(1, .14, D.hill[1], .58, 1, false);
  const fg = ctx.createLinearGradient(0, H * .45, 0, H * .8); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, 'rgba(255,235,220,.3)'); ctx.fillStyle = fg; ctx.fillRect(0, H * .4, W, H * .45);
  hillLayer(2, .28, D.hill[2], .64, .7, true); hillLayer(3, .5, D.hill[3], .72, .6, true);
  ctx.fillStyle = INK; ctx.fillRect(0, H * .86, W, H * .14);
  // 언덕 위에 앉은 연주자
  const px = W * .5, py = H * .86; ctx.save(); ctx.translate(px, py); const k = Math.min(W, H) / 380; ctx.scale(k, k);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(14, -34, 15, -16); ctx.quadraticCurveTo(0, -12, -15, -17); ctx.quadraticCurveTo(-12, -34, 0, -46); ctx.fill(); ctx.beginPath(); ctx.arc(1, -50, 9.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -54); ctx.quadraticCurveTo(-4, -66, -14, -70); ctx.quadraticCurveTo(2, -66, 8, -56); ctx.fill(); ctx.fillRect(-6, -18, 4, 18); ctx.fillRect(2, -18, 4, 18);
  ctx.fillStyle = '#FFF3C4'; ctx.beginPath(); ctx.ellipse(5.5, -51, 2.2, 2.6, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#E9D8B6'; ctx.lineWidth = 2; ctx.save(); ctx.translate(6, -36); ctx.rotate(-.3 + Math.sin(T * 1.6) * .35); ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(24, 0); ctx.stroke(); ctx.restore();
  ctx.restore();
  for(let i = 0; i < 4; i++){ const t = (T * .4 + i / 4) % 1, c = COL['GDAE'[i]]; glow(px + Math.sin(T + i * 2) * 30 * (1 + t * 2), py - 60 * k - t * H * .4, 18, hexA(c, .7 * (1 - t))); }
  for(let i = 0; i < 30; i++){ const fx0 = ((i * 173 + T * 18) % (W + 200)) - 100, fy = H * .25 + ((i * 97) % (H * .55)) + Math.sin(T * 2 + i) * 12; glow(fx0, fy, 8, `rgba(255,230,150,${.3 + .3 * Math.sin(T * 3 + i)})`); }
  st = keep;
}
let menuStage = 0;

/* ───────── HUD·화면 ───────── */
function setHud(on){ $('hud').hidden = !on; $('pad').hidden = !on || !IS_TOUCH; document.documentElement.classList.toggle('nr-hide', on); }
function updateHud(){
  if(!P) return;
  $('hHearts').innerHTML = Array.from({length:P.maxHp}, (_, i) => `<i class="${i < P.hp ? 'on' : ''}"></i>`).join('');
  updateStrings();
}
function updateStrings(){ for(const s of 'GDAE'){ const el = $('str' + s); el.classList.toggle('lock', s !== 'D' && !has(s)); } }
let hudAcc = 0;
function hudTick(){
  hudAcc += 1; if(hudAcc % 6) return;
  $('hTime').textContent = fmtT(st.t); $('hShard').textContent = st.shards; $('hSheet').textContent = `${st.sheets.length + items.filter(i => i.k === '*' && i.got && !i.taken).length}/${st.def.sheets}`;
  for(const s of 'GA E'.replace(' ', '')){ const cd = P.cd[s] || 0, el = $('str' + s).querySelector('em'); if(el) el.textContent = cd > 0 ? cd.toFixed(1) : ''; }
  updateGateHint(); tipCheck();
}
// 처음 만나는 것마다 한 번씩 알려 줘요
const TIP_TXT = {pu:'분홍 a punta 아 푼타 표지에 닿으면 10초 동안, 곁(가로 1칸 남짓)에 적을 하나도 붙이지 않고 그은 G현 활질 피해가 +1 돼요 · 활 끝이 겨우 닿는 거리에서 베어요(술 폰티첼로의 반대)', mg:'주황 브릴란테 까치가 brillante ✦ 하면 내 양옆 3칸 땅에 반짝이 둘을 떨궈요 · 2초 안에 그중 하나에 닿으면 버티고 조각 +1 · 못 닿으면 곁 8칸 안에서 쪼여요', rg:'보라 retro. 레트로그레이드 표지에 닿으면 10초 동안, 지나온 쪽(왼쪽)을 보고 그은 G현 활질 피해가 +1 돼요 · 뒤쫓아오는 적에게 돌아서서 베어요', fc:'붉은 콘 푸오코 멧돼지가 con fuoco 하고 씩씩대면 1.8초 뒤 들이받아요 · 그동안 멧돼지를 한 대라도 맞히면(활질·음파·화살 무엇이든) 기세가 꺾여 버텨요 · 못 맞히면 곁 8칸 안에서 맞아요', po:'연두 sul pont. 술 폰티첼로 표지에 닿으면 10초 동안, 적에게 바짝 붙어(가로 1칸 남짓 안) 그은 G현 활질 피해가 +1 돼요 · 테누토(멀리 닿기)의 반대, 브리지 곁을 긁듯 붙어서 그어요', pv:'주황 페르덴도시 여우가 perdendosi 하고 캥캥대면 1.6초 뒤 덥석 물어요 · 그때 여우에게서 멀어지는 쪽으로 힘껏 달리고 있으면 버텨요 · 멈춰 있거나 여우 쪽으로 달리면 맞아요(아우다체 오소리의 반대)', fz:'주황 fz 포르찬도 표지에 닿으면 10초 동안, 이어 긋기의 첫 활질(한 번 쉬었다 처음 긋는 활)만 피해가 +1 돼요 · 연타 사이를 살짝 끊어 매번 첫 박으로 그어요', bv:'트레몰로 비버가 tremolo 하고 이를 갈면 1.8초 동안 곁에서 G·A·E현(활질·물결·화살)을 3번 넘게 켜 떨림으로 맞받아요 · 모자라면 꼬리에 맞아요', sg:'초록 segue 세궤 표지에 닿으면 10초 동안, A현 음파나 E현 화살을 쓴 뒤 1.5초 안에 이어 그은 G현 활질 피해가 +1 돼요 · 음파·화살로 열고 활로 끊김 없이 이어요', au:'아우다체 오소리가 audace 하고 으르렁대면 1.6초 뒤 덤벼요 · 그때 오소리 쪽으로 힘껏 달려들고 있으면 버텨요 · 멈춰 있거나 도망치면 맞아요', bt:'분홍 battuta 바투타 표지에 닿으면 10초 동안 2초마다 박이 울려요 · 박이 울린 뒤 0.7초 안에 그은 G현 활질 피해가 +1 돼요(머리 위 ● 지금!) · 박에 맞춰 그어요', sa:'살탄도 개구리가 saltando 하고 웅크리면 1.8초 뒤 덮쳐요 · 그 사이 개구리를 훌쩍 뛰어넘어 처음과 반대쪽에 서 있으면 버텨요(초록 띠 쪽) · 같은 쪽에 있으면 맞아요', dv:'보라 divisi 디비지 표지에 닿으면 10초 동안, 내 곁에 적이 셋 넘게 몰려 있을 때 그은 G현 활질 피해가 +1 돼요 · 솔로의 반대, 둘러싸였을 때 오히려 세게 그어요', md:'모데라토 두루미가 moderato 하고 긴 부리를 겨누면 1.6초 뒤 쪼아요 · 두루미와 가로 3~6칸, 붉은 띠 안에 서 있으면 버티고, 너무 가깝거나 조금 떨어져 있으면 맞아요', an:'주황 animato 아니마토 표지에 닿으면 10초 동안, 적을 쓰러뜨린 뒤 2초 안에 그은 G현 활질 피해가 +1 돼요 · 쓰러뜨린 기세를 몰아 다음 적으로 바로 넘어가요', pg:'스트레토 펭귄이 stretto 하고 날개를 퍼덕이면 1.6초 뒤 날갯짓이 몰아쳐요 · 펭귄 곁 2칸 안으로 바짝 붙어 있으면 버티고, 떨어져 있으면 맞아요', tq:'청록 tranquillo 트란퀼로 표지에 닿으면 10초 동안, 마지막으로 맞은 지 4초가 지났을 때 그은 G현 활질 피해가 +1 돼요 · 맞으면 4초를 다시 기다려요(돌로레와 반대)', rr:'리솔루토 숫양이 risoluto 하고 머리를 낮추면 1.4초 뒤 들이받아요 · 숫양 쪽을 마주 보고 있으면 버티고, 등을 보이면 맞아요(라크리모소 사슴과 반대)', dr:'보라 con dolore 돌로레 표지에 닿으면 10초 동안, 적에게 맞은 뒤 2초 안에 그은 G현 활질 피해가 +1 돼요 · 맞았다고 물러서지 말고 곧장 되받아 그어요', sw:'남색 볼란테 제비가 volante 하고 높이 떠오르면 1.4초 뒤 곁 7칸을 낮게 스치며 낚아채요 · 그 순간 뛰어 있으면 맞으니, 막대가 줄어드는 동안은 뛰지 말고 땅에 붙어 있어요(레지에로 나비의 반대)', sl:'청록 solo 솔로 표지에 닿으면 10초 동안 내 곁(6칸) 안 적이 딱 하나일 때 그은 G현 활질 피해가 +1 돼요 · 무리에서 하나씩 떼어 내 맞붙어요(투티의 반대)', cm:'주황 콘 모토 치타가 con moto 하고 웅크리면 1.6초 뒤 곁 7칸으로 뛰어들어 할퀴어요 · 그 순간 멈춰 서 있으면 맞으니, 막대가 줄어드는 동안 왼쪽이든 오른쪽이든 계속 달려요(페르마타의 반대)', gi:'주황 giocoso 지오코소 표지에 닿으면 10초 동안 뛰었다 땅에 내려선 뒤 0.6초 안에 그은 G현 활질 피해가 +1 돼요 · 적 곁으로 뛰어내리자마자 베요(그라베의 반대)', lz:'보라 레지에로 나비가 leggiero 하고 날개를 펄럭이기 시작하면 1.4초 뒤 바람이 땅을 휩쓸어요 · 그 순간 곁 7칸에서 땅에 서 있으면 맞으니, 막대가 다 줄 때 맞춰 뛰어 공중에 떠 있어요', fu:'붉은 furioso 푸리오소 표지에 닿으면 10초 동안 체력이 절반 아래일 때 그은 G현 활질 피해가 +1 돼요 · 마에스토소의 반대, 몰린 순간 거세게', lq:'하늘색 라크리모소 사슴이 lacrimoso 하고 울기 시작하면 1.6초 뒤 눈물을 튀겨요 · 그때 곁 7칸에서 사슴 쪽을 보고 있으면 맞으니 반대쪽으로 한 걸음 돌아서요', ms:'금빛 maestoso 마에스토소 표지에 닿으면 10초 동안 체력이 가득할 때 그은 G현 활질 피해가 +1 돼요 · 한 대라도 맞으면 다시 채울 때까지 안 붙어요', bq:'파란 바투타 딱따구리가 a battuta 하면 똑·똑·딱! 0.5초마다 박을 쳐요 · 셋째 박(딱!)에 맞춰 곁 7칸에서 G·A·E현 하나를 켜면 받아쳐요(앞뒤 0.2초). 못 맞추면 맞아요',gt:'빨간 agitato 아지타토 표지에 닿으면 10초 동안 달리면서 그은 G현 활질 피해가 +1 돼요 · 멈춰 서면 안 붙어요(그라베의 반대)',cq:'주황 콜 앤 리스폰스 미어캣이 call 하며 G·A·E 중 한 현을 부르면 1.6초 안에 곁 7칸에서 그 현을 따라 켜요(G 활질·A 물결·E 화살, 다른 현은 소용없어요) · 못 따라 하면 맞아요',dl:'분홍 dolce 돌체 표지에 닿으면 10초 동안 G현 활질이 적에게 맞을 때 체력이 1 차요(2초에 한 번, 다쳤을 때만) · 부드럽게 붙어서 그어요',tc:'초록 타셋 나무늘보가 tacet 하면 곁 7칸이 1.8초 동안 쉼표 구역이 돼요 · 그동안 G·A·E현(활질·물결·화살)을 켜면 맞아요. D현으로 뛰거나 걷는 건 괜찮아요',mo:'보라 mor. 모렌도 표지에 닿으면 10초 동안 이미 다친 적(체력이 덜 찬 적)에게 G현 활질이 1 더 아파요 · 한 대 친 적을 끝까지 마무리해요',sv:'보라 소토 보체 부엉이가 sotto voce 하면 내 쪽으로 점점 넓어지는 소리 쐐기를 내뿜어요 · 부엉이 바로 곁은 머리 위로만 지나가니 바짝 다가가 서거나, 8칸 밖으로 물러나요 · 뛰면 맞아요',rb:'분홍 루바토 카멜레온이 rubato ≫ 하면 낮은 혀를 내 쪽으로 7칸 뻗어요 · 처음엔 느릿느릿 오다 끝에서 확 빨라지니, 혀끝이 가까워질 때 맞춰 뛰어넘거나 7칸 밖으로 물러나요',gc:'회색 클러스터 고릴라가 cluster ▦ 하면 내 쪽 땅에 건반 기둥 자리 일곱이 깜빡여요 · 초록 "여기!" 빈자리 하나에 서거나 기둥 줄 밖으로 물러나요. 기둥은 높아서 뛰어도 못 넘어요', mq:'파란 marc. ^ 마르카토 표지에 닿으면 10초 동안 E현 화살(가운데 화살)이 1 더 아파요 · 멀리서 또박또박 쏘아 맞혀요',gv:'갈색 grave 그라베 표지에 닿으면 10초 동안 땅에 발을 붙이고 거의 멈춘 채 활로 베면 1 더 아파요 · 달리면서나 공중에선 안 돼요, 한 걸음 멈추고 쿵',fp:'빨간 fp 포르테피아노 표지에 닿으면 10초 동안 아직 한 대도 안 맞은 적에게 주는 첫 한 방이 1 더 아파요 · 한 번 치고 바로 다음 새 적으로 옮겨 가요', he:'연두 hemiola 헤미올라 메뚜기가 울면 내 쪽 땅에 착지 자리 1·2·3이 생겨요 · 곧 차례로 세 번 뛰어 쿵 하니, 다음 번호 자리를 비우거나 착지 순간 뛰어올라 피해요', vo:'주황 volta 볼타 사슴벌레가 울면 내 쪽에 1.·2. 괄호가 생겨요 · 가까운 1.을 먼저 내리찍고 곧바로 먼 2.를 내리찍으니, 먼저 2. 쪽으로 물러났다가 1.이 찍히면 곧바로 1. 쪽으로 파고들어요', at:'보라 attacca 아타카 표지에 닿으면 10초 동안 적을 쓰러뜨릴 때마다 A현 음파와 E현 화살 대기가 곧바로 풀려요 · 쓰러뜨리고 바로 다음 적에게 음파를 터뜨려요', pt:'청록 port. 포르타멘토 표지에 닿으면 10초 동안 활을 그을 때마다 앞으로 한 칸 반 스르륵 미끄러져 들어가며 베어요 · 멀리 있는 적에게 다가가며 베기 좋지만, 낭떠러지 앞에선 조심해요', sr:'보라 str. 스트레토 거미가 울면 3.2초 동안 내 발자국을 0.9초 늦게 그대로 따라오는 그림자가 생겨요 · 멈춰 서면 그림자에 잡히니 계속 움직이고, 왔던 길로 되돌아가지 말아요', sp:'분홍 spicc. 스피카토 표지에 닿으면 10초 동안 공중에서 활로 적을 벨 때 1 더 아프고 통 튀어 올라요 · 튄 뒤 두 번 뛰기도 다시 돼요, 적 머리 위를 통통 건너요', hm:'초록 하모닉스 잠자리가 harm. ◦ 하면 머리 높이에 가로 배음 줄이 떨려요 · 줄이 떨리는 1초 동안은 뛰지 말고 땅에 붙어 있어요, 뛰어 있으면 맞아요', dm:'잿빛 디미누엔도 박쥐가 dim. > 하면 내 자리에 점선 고리를 그리고, 고리가 가운데로 오므라들어요 · 가운데 서 있으면 맞으니 고리 밖으로 빠져나가요', ob:'분홍 오블리가토 해파리가 obbl. ♫ 하면 나를 쫓아오는 음표 방울을 띄워요 · 3초 남짓 계속 움직여 따돌리거나 활로 베어 터뜨려요', lr:'주황 포르티시모 사자가 ff! 하고 입을 크게 벌리면 땅을 따라 양쪽으로 함성 고리가 퍼져요 · 고리가 지나갈 때 뛰어 있으면 안전해요, 땅에 서 있으면 맞아요', ps:'회색 pes. 페산테 표지에 닿으면 10초 동안 활로 벤 적이 1.2초 휘청해요 · 예고하던 적도 멈추니 몰아쳐 베요', mh:'파란 mart. 마르텔라토 표지에 닿으면 10초 동안 뛰었다 착지할 때마다 둘레 땅 위 적에게 쿵 1 피해를 줘요 · 적 곁으로 뛰어내려요', rf:'주황 rf. 린포르찬도 표지에 닿으면 10초 동안 세 번째 활질(마무리 베기)이 1 더 아프고 더 멀리 밀쳐요 · 세 번 이어 베는 리듬을 지켜요', tu:'초록 tutti 투티 표지에 닿으면 10초 동안 적을 쓰러뜨릴 때마다 둘레 3칸 안 다른 적에게도 1 피해가 쿵 퍼져요 · 적이 몰린 곳에서 하나씩 무너뜨려요', iv:'파란 전위 거울새가 inv. ⇄ 하면 2.5초 동안 왼쪽·오른쪽 움직임이 뒤바뀌어요 · 구덩이 근처라면 잠깐 멈춰 기다리거나, 예고 중에 쓰러뜨려요', ax:'주황 > 악센트 표지에 닿으면 10초 동안 예고 중인 적(번쩍이거나 글자를 띄운 적)을 때릴 때 피해가 1 더 들어가요 · 공격 전에 끊어 내요', lg:'분홍 레가토 문어가 legato ⌒ 하면 1.6초 동안 이음줄로 나를 끌어당겨요 · 반대쪽으로 달려 버티거나 9칸 넘게 달아나 줄을 끊어요 · 붙잡히면 찔려요', cz:'분홍 𝄒 카덴차 표지에 닿으면 8초 동안 E현 고음 화살을 두 배 빨리 쏠 수 있어요 · 멀리 있는 적을 연달아 맞혀요', fm:'보라 페르마타 올빼미가 ferm. 하고 눈을 크게 뜨면 1.3초 동안 지켜봐요 · 그동안 움직이면 찔리니 꼼짝 말고 서 있거나, 눈 뜨기 전에 쓰러뜨려요', tn:'주황 – 테누토 표지에 닿으면 10초 동안 G현 활질이 1.6배 멀리 닿아요 · 다가오기 전에 한 걸음 밖에서 베어요', os:'갈색 오스티나토 딱정벌레가 더듬이를 떨며 ost. 하면 발목 높이 음표 셋을 박자 맞춰 굴려요 · 하나, 둘, 셋 박자에 맞춰 뛰어넘거나, 떨 때 먼저 쓰러뜨려요', br:"하늘색 ’ 숨표 표지에 닿으면 10초 동안 A현 공명을 두 배 빨리 다시 켤 수 있어요 · 적이 몰린 곳에서 공명을 연달아 울려요", rn:'초록 리토르넬로 앵무새가 날개를 들고 ritor. 하면 가슴 높이로 음표를 던져요 · 음표는 날아갔다 다시 되돌아오니 두 번 뛰어넘거나, 날개를 들 때 먼저 쓰러뜨려요', vb:'보라 〰 비브라토 표지에 닿으면 10초 동안 A현 공명이 1.6배 넓게 퍼져요 · 멀리 있는 적과 수정까지 한 번에 울려요', rc:'하늘색 리코셰 오리가 날개를 펴고 ric. 하면 돌을 땅에 통통 튕겨 내 쪽으로 보내요 · 돌이 낮게 튈 때 뛰어넘거나, 날개를 펼 때 먼저 쓰러뜨려요', so:'청록 Sos. 소스테누토 표지에 닿으면 10초 동안 공중에서 한 번 더 뛸 수 있어요 · 높은 발판이나 넓은 구덩이 앞에서 써 보세요', sb:'수비토 카멜레온은 거의 안 보이게 숨어 있어요 · 가까이 가면 갑자기 나타나 혀를 쭉 내밀어요. 뛰어넘어 피하고, 숨은 채 먼저 치면 기습 +1', cd:'자주색 코다 표지(𝄌)에 닿으면 12초 동안 적을 3마리 쓰러뜨릴 때마다 체력 +1 (꽉 차 있으면 조각 +2) · 적이 몰린 곳 앞에 있어요', mc:'초록 마르카토 덩굴은 가까이 가면 내 발밑에 ^ 표시를 찍어요 · 0.8초 뒤 그 자리에 가시가 솟으니 표시가 보이면 얼른 옆으로 비켜요(표시는 잠깐 나를 따라오다 멈춰요)', tm:'청록 트레몰로 표지(음표 기둥에 빗금 셋)에 닿으면 8초 동안 앞쪽 12칸 안에 적이 있을 때 E현 화살이 0.4초마다 저절로 나가요 · 화살은 1 약하지만 쉬지 않아요', hg:'갈색 크레셴도 고슴도치가 cresc. < 하며 점점 부풀면 곧 가시 다섯 개를 분수처럼 위로 흩뿌려요 · 가시는 떨어지며 아프니 멀리 물러나거나 가시 사이 빈틈에 서요', sc:'남색 스타카토 점에 닿으면 8초 동안 활 긋기 대기가 거의 절반으로 짧아져요 · 짧게 끊어 톡톡 연타해요', db:'보라 다운보우 박쥐는 내 머리 위로 따라와요 · 바로 위에서 ⊓ 표시와 함께 떨면 곧 침이 아래로 떨어지니 옆으로 비켜요', bs:'분홍 bis 앙코르 표지에 닿으면 10초 동안 줍는 음표 조각이 두 배가 돼요 · 적이 몰린 곳 앞에 있어요', pz:'갈색 피치카토 다람쥐가 꼬리를 세우고 pizz. 하면 내 자리로 도토리가 포물선을 그리며 날아와요 · 던지는 순간 옆으로 비켜요', cl:'금빛 𝄞 높은음자리표 자석에 닿으면 10초 동안 둘레 음표 조각이 저절로 빨려 와요', gs:'보라 글리산도 뱀이 몸을 동그랗게 말면 곧 내 쪽으로 쭉 미끄러져 와요 · 제때 뛰어 넘거나, 말았을 때 먼저 쓰러뜨려요', ac:'주황 » 아첼레란도 기호에 닿으면 6초 동안 달리기가 1.35배 빨라져요 · 빨라진 채 적을 몰아 쓰러뜨려요', tp:'셋잇단 반딧불이 크게 반짝이면 곧 음표 세 발을 부채꼴로 쏴요 · 가운데를 피해 뛰거나 물러서고, 반짝일 때 E현 화살로 먼저 떨어뜨려요', ap:'아르페지오 기호에 닿으면 8초 동안 E현 화살이 세 갈래로 펼쳐져요 · 갈래 화살은 1 약하지만 위아래 적까지 함께 노려요', pf:'피아니시모 방패 요정은 가까운 적 하나에 분홍 거품을 씌워요 · 거품 낀 적은 맞지 않으니 A현 공명으로 톡 터뜨리거나, E현 화살로 요정부터 쓰러뜨려요', pe:'서스테인 페달을 밟으면 8초 동안 G현 활질이 0.3초 뒤 같은 자리에서 한 번 더 울려요 · 한 번만 밟을 수 있어요', rt:'리타르단도 구름 둘레의 점선 원 안에 들어가면 달리기가 느려져요 · 점프는 그대로니 뛰어서 지나가거나 구름을 걷어 내요', sn:'작은북을 G현 활이나 A현 공명으로 치면 칠 때마다 울림 조각 +1 · 다섯 번 치면 퍽! 터지며 +4 (빨리 칠수록 좋아요)', sz:'스포르찬도 폭탄벌레는 가까이 오면 빨갛게 부풀다 쾅 터져요 · 부풀면 얼른 물러서거나, 먼저 쓰러뜨려요', mb:'오르골 상자에 닿으면 태엽이 감겨 8초 동안 노래해요 · 그동안 적을 쓰러뜨릴 때마다 울림 조각 +2 (상자마다 한 번)', ti:'붙임줄 쌍둥이는 둘이 한 몸이에요 · 하나를 쓰러뜨리면 3초 안에 남은 쪽도 쓰러뜨려요. 늦으면 짝이 다시 나타나요', tg:'트라이앵글에 닿으면 땡— 울려 둘레 적 모두에게 2 피해를 줘요 · 적이 몰려올 때 닿아요. 7초 뒤 다시 울려요', cf:'카논 개구리는 내가 뛰면 0.5초 늦게 똑같이 내 쪽으로 뛰어 쿵 내려앉아요 · 뛴 뒤엔 내려앉을 자리에서 비켜요. 공중에 떴을 때가 기회예요', bn:'쉼표 의자에 1.5초 가만히 서 있으면 쉬어 가요 · 체력 +1, 꽉 차 있으면 조각 +3 (의자마다 한 번)', mt:'약음기 나방이 회색 고리를 그리면 곧 가루를 뿜어요 · 고리 안에 있으면 3초 동안 G·A·E현이 막혀요(뛰기는 돼요). 고리 밖으로 물러서거나 먼저 쳐요', ch:'화음 건반: 바닥 건반 셋(도·미·솔)을 머리 위 숫자 순서대로 밟아요 · 화음이 울리면 조각 +6, 체력 +1', tr:'트릴 벌은 가까우면 가슴 높이로 내려와 파르르 떨다가(노란 점선) 좌우로 긴 음파 줄을 그어요 · 점선이 보이면 뛰어서 넘어요', wp:'조옮김 포털(♯)에 들어가면 앞쪽 높은 발판의 출구(♮)로 휙 옮겨져요 · 처음 나오면 조각 +4', cr:'크레센도 달팽이는 점점 커지고 단단해져요 · 작을 때(피아노) 먼저 쓰러뜨려요, 다 크면 닿을 때 더 아파요', ov:'8va 옥타브 기호에 닿으면 8초 동안 한 옥타브 높이 뛰어요 · 공중에서 적을 노려 보세요', tz:'템포 지휘봉 요정이 지휘봉을 흔들면 둘레 적이 빨라져요 · E현 화살이나 높이 뛰어 먼저 쓰러뜨려요', fo:'포르테 기호에 닿으면 8초 동안 다음 공격 세 번이 1씩 더 아파요 · 적이 몰린 곳 앞에 있어요', jh:'스타카토 메뚜기는 웅크렸다가 내 쪽으로 톡 뛰어올라요 · 옆으로 비키고, 공중에 떠 있을 때 치면 더 아파요', gh:'쉼표 유령: 박자에 맞춰 나타났다 사라져요. 흐릿할 땐 맞지도 않고 닿아도 괜찮아요 · 나타나는 순간 때리면 정박 일격', cn:'토카타 대포: 날아오는 음표 탄을 G현(활)으로 되받아치면 대포가 부서져요 · 뛰어넘어도 돼요', ag:'아다지오 모래시계: 4.5초 동안 적과 적이 쏜 음표가 아주 느려져요 · 그 틈에 몰아서 쓰러뜨려요 (보스는 그대로예요)', ic:'레가토 얼음은 미끄러워요 · 잘 멈추지 않고 방향도 천천히 바뀌어요, 미리 속도를 줄이거나 그대로 미끄러져 건너요', dc:'다 카포 꽃은 5초마다 근처에서 쓰러진 적 하나를 다시 일으켜요 · 꽃부터 먼저 쳐요 (되살아난 적은 다시 못 살려요)', gl:'늘임표 활공: 공중에서 뛰기(D현)를 계속 누르고 있으면 천천히 내려와요 · 넓은 구덩이를 멀리 건널 수 있어요', lf:'활 발판: 구덩이 위를 오가는 나무 활이에요. 올라타면 함께 실려 가요 · 건너편에 닿으면 뛰어내려요', rs:'박자 가시: 두 칸씩 번갈아 솟아요. 붉게 깜빡이면 곧 솟아요 · 내려간 칸만 밟거나 뛰어넘어요', bl:'금빛 울림 종을 G현 활이나 A현 공명으로 치면 7칸 안 적이 2.5초 얼어붙어요 · 그 틈에 지나가거나 몰아서 쳐요', Z:'구덩이 위 비스듬한 현에 공중에서 손이 닿으면 매달려 주르륵 건너요 · 뛰면 언제든 놓고 더 높이 날 수 있어요', v:'소리굽쇠 나비가 바로 위에 오면 불협 음표를 떨어뜨려요 · 굽쇠가 떨리면 옆으로 비켜요. E현 화살 한 방이면 떨어져요', cb:'건반 다리는 밟고 0.5초 뒤 무너져요 · 멈추지 말고 끝까지 건너요', pd:'빛나는 질주 현판을 밟으면 2.2초 동안 아주 빨라져요 · 그대로 뛰면 넓은 구덩이도 훌쩍 넘어요', sh:'메아리 그림자가 1.5초 늦게 내 발자취를 그대로 따라와요 · 멈추지 말고 10초 버티거나, A현 공명으로 흩어 버려요', hb:'통통 북공은 제자리에서 높이 튀며 오가요 · 높이 떴을 때 밑으로 빠져나가거나, A현 공명으로 멈춰 세워요', U:'구덩이 위 울림 방울에 공중에서 닿으면 톡 터지며 튀어 올라요 · 그다음 한 번 더 뛸 수 있어요, 방울은 3초 뒤 다시 생겨요', B:'박자 발판은 1.4초마다 파랑·주황이 번갈아 나타나요 · 깜빡이면 곧 사라져요, 다음 발판으로 건너뛰어요', m:'음표 두더지는 땅속에 숨어 있다가 가까이 가면 고개를 내밀고 음표를 던져요 · 고개를 내밀었을 때 치거나, A현 공명으로 끌어내요', H:'구덩이 위 금빛 하프 줄을 밟으면 퉁 하고 높이 튕겨요 · 공중에서 한 번 더 뛸 수 있어요', u:'울림 해파리는 몸이 빛나면 둥근 음파를 내뿜어요 · 고리 밖으로 물러서거나 A현 공명으로 톡 터뜨려요', O:'떠 있는 음표 고리 5개를 3초 안에 모두 지나면 울림 조각 보너스를 받아요 · 첫 고리를 지나면 시계가 돌아요', p:'부리 찌르레기는 부리가 번쩍이면 곧게 내리꽂혀요 · 옆으로 비키면 땅에 꽂혀 잠깐 못 움직여요, 그때 쳐요', Q:'반짝이는 고리가 보이면 그 근처에서 A현 공명을 켜 보세요 · 숨은 울림 상자가 드러나요', q:'가시 고슴도치는 앞을 가시 방패로 막아요 · 머리 위로 뛰어넘어 등 뒤를 치거나, A현 공명으로 가시를 풀어요', M:'메트로놈 진자가 박자에 맞춰 흔들려요 · 진자가 멀어질 때 지나가거나, A현 공명으로 잠깐 멈춰요', r:'현 거미는 실에 매달려 있다가 바로 밑을 지나가면 툭 떨어져요 · 눈이 하얘지면 비켜요, G현이나 E현 화살로 끊어요', V:'금빛 오르간 관이 숨을 내쉬면 바람 기둥이 생겨요 · 위에 서면 높이 떠올라요 (2초 불고 1초 쉬어요)', k:'북 두꺼비가 배를 부풀리면 땅울림이 와요 · 뛰어서 넘거나 A현 공명으로 뒤집어요', J:'보라 공명 꽃을 밟으면 높이 튀어 올라요 · 공중에서 한 번 더 뛸 수 있어요', g:'G 글자가 새겨진 발판은 G현(활)을 켜면 3초 동안 밟을 수 있어요', d:'D 발판은 뛰면(D현) 잠깐 단단해져요', a:'A 발판은 A현 공명을 켜면 깨어나요', e:'E 발판은 E현 화살을 쏘면 깨어나요', C:'초록 수정은 A현 공명으로 깨요 · 가까이 가서 켜요', S:'푸른 과녁을 E현 화살로 맞히면 룬 문이 열려요', fall:'떨어지면 체력 1을 잃고 마지막으로 밟은 땅으로 돌아와요'};
function tip(k){ if(save.seenTip[k] || toastBusy()) return false; save.seenTip[k] = 1; persist(); toast(TIP_TXT[k], true); return true; }
function toastBusy(){ return $('toast').classList.contains('on') && $('toast').classList.contains('big'); }
function tipCheck(){
  if(st.weekly || P.dead > 0) return;
  const x0 = Math.floor(P.x - 2), x1 = Math.ceil(P.x + 12), y0 = Math.max(0, Math.floor(P.y - 6));
  for(let y = y0; y < ROWS; y++) for(let x = x0; x <= x1; x++){ const c = tileAt(x, y);
    if('gdae'.includes(c) && c !== ' ' && (c === 'd' || has(c.toUpperCase()))) { if(tip(c)) return; }
    else if(c === 'C' && has('A')){ if(tip('C')) return; }
    else if(c === 'J'){ if(tip('J')) return; }
    else if(c === 'V'){ if(tip('V')) return; } }
  if(has('A')) for(const it of items) if(it.k === 'Q' && it.hid && Math.abs(it.x - P.x) < 7 && Math.abs(it.y - P.y) < 5){ if(tip('Q')) return; }
  for(const it of items) if(it.k === 'O' && !it.got && it.x - P.x < 11 && it.x > P.x){ if(tip('O')) return; }
  if(L.pends) for(const p of L.pends) if(p.x - P.x < 12 && p.x > P.x - 1){ if(tip('M')) return; }
  for(const f of foes) if(f.k === 'k' && !f.dead && Math.abs(f.x - P.x) < 11 && Math.abs(f.y - P.y) < 6){ if(tip('k')) return; }
  for(const f of foes) if(f.k === 'q' && !f.dead && Math.abs(f.x - P.x) < 10 && Math.abs(f.y - P.y) < 6){ if(tip('q')) return; }
  for(const f of foes) if(f.k === 'r' && !f.dead && Math.abs(f.x - P.x) < 10 && Math.abs(f.y - P.y) < 7){ if(tip('r')) return; }
  if(has('E')) for(const it of items) if(it.k === 'S' && !it.lit && Math.abs(it.x - P.x) < 10 && Math.abs(it.y - P.y) < 6){ if(tip('S')) return; }
}
function updateGateHint(){
  const g = L.gates.find(q => !q.solved && Math.abs(q.x + .5 - P.x) < 5 && Math.abs(q.y - P.y) < 5);
  const el = $('gateHint');
  if(!g){ el.classList.remove('on'); return; }
  el.classList.add('on'); el.innerHTML = '울림문 ' + g.seq.map((s, i) => `<span class="${i < g.prog ? 'lit' : ''}" style="--c:${COL[s]}">${s}</span>`).join('');
  if(!save.seenTip.gate){ save.seenTip.gate = 1; toast('울림문 앞에서는 위에 보이는 순서대로 현을 켜요', true); }
}
let toastT = null;
let bigUntil = 0;
function toast(t, big){ const now = performance.now(); if(!big && now < bigUntil){ setTimeout(() => toast(t), bigUntil - now + 60); return; } if(big) bigUntil = now + 2600; const el = $('toast'); el.textContent = t; el.classList.toggle('big', !!big); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), big ? 2600 : 1800); }
const SCREENS = ['scrTitle', 'scrMap', 'scrTune', 'scrPause', 'scrEnd', 'scrRank', 'scrRecords', 'scrSettings'];
function showScreen(id){ for(const s of SCREENS) $(s).classList.toggle('on', s === id); if(id === 'scrMap') renderMap(); if(id === 'scrTune') renderTune(); if(id === 'scrRecords') renderRecords(); if(id === 'scrRank') renderRank(); if(id === 'scrSettings') renderSettings(); if(id === 'scrTitle') renderTitle(); }
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { audio(); sfx('ui'); if(b.dataset.go === 'scrTitle' && state !== 'title'){ state = 'title'; setHud(false); Music.stop(); } showScreen(b.dataset.go); });
function pause(){ if(state !== 'play') return; state = 'pause'; $('pauseInfo').textContent = `${st.def.name} · ${fmtT(st.t)} · 조각 ${st.shards}`; if(window.PauseKit) $('pauseGoals').innerHTML = PauseKit.goals(ACH, save.ach); showScreen('scrPause'); Music.stop(); }
function resume(){ state = 'play'; showScreen(null); last = performance.now(); if(save.set.music) Music.start(st.si); }
$('pauseBtn').onclick = () => { audio(); pause(); };
$('resumeBtn').onclick = () => { sfx('ui'); resume(); };
$('retryBtn').onclick = () => { sfx('ui'); startStage(st.si, st.weekly); };
$('quitBtn').onclick = () => { sfx('ui'); state = 'title'; setHud(false); Music.stop(); showScreen('scrMap'); };
$('pMusic').onclick = () => { save.set.music = !save.set.music; persist(); applyAudio(); $('pMusic').classList.toggle('off', !save.set.music); };
$('pSfx').onclick = () => { save.set.sfx = !save.set.sfx; persist(); applyAudio(); $('pSfx').classList.toggle('off', !save.set.sfx); };
document.addEventListener('visibilitychange', () => { if(document.hidden) pause(); });
$('playBtn').onclick = () => { audio(); sfx('ui'); showScreen('scrMap'); };
$('weeklyBtn').onclick = () => { audio(); const ws = weeklyStage(); if(!unlocked(ws)){ toast(`${STAGES[ws].name}이 열리면 도전할 수 있어요`); return; } sfx('ui'); startStage(ws, true); };
function renderTitle(){
  $('shardTxt').textContent = save.shards.toLocaleString(); $('sheetTxt').textContent = `${totalSheets()}/${STAGES.length * 3}`;
  const ws = weeklyStage(), wb = save.week[weekKey()]; $('weeklySub').textContent = `${STAGES[ws].name} · 체력 1${wb ? ' · 내 기록 ' + fmtT(wb) : ''}`;
  const cont = STAGES.findIndex((_, i) => unlocked(i) && !(save.stages[i] && save.stages[i].clears)); $('playBtn').textContent = cont > 0 ? `이어서 · ${STAGES[cont].name}` : cont === 0 ? '여정 시작' : '스테이지 고르기';
  menuStage = cont >= 0 ? cont : STAGES.length - 1;
}
function renderMap(){
  const box = $('stageList'); box.innerHTML = '';
  STAGES.forEach((D, i) => {
    const ok = unlocked(i), r = save.stages[i] || {}, sh = (r.sheets || []).filter(Boolean).length;
    const b = document.createElement('button'); b.className = 'stage' + (ok ? '' : ' locked') + (r.clears ? ' done' : '');
    b.style.setProperty('--sky', `linear-gradient(180deg, ${D.sky.join(',')})`); b.style.setProperty('--acc', D.acc);
    b.innerHTML = `<div class="art"><i></i><b>${i + 1}</b></div><div class="tx"><b>${D.name}${D.boss ? ' <em>보스</em>' : ''}</b><span>${ok ? D.sub : '앞 스테이지를 지나면 열려요'}</span><div class="meta">${ok ? `<i>악보 ${'●'.repeat(sh)}${'○'.repeat(D.sheets - sh)}</i>${r.best ? `<i>최고 ${fmtT(r.best)}</i>` : ''}<i>기준 ${fmtT(D.par)}</i>` : ''}</div></div>`;
    b.onclick = () => { if(!ok){ sfx('wrong'); return; } sfx('ui'); startStage(i); };
    box.appendChild(b);
  });
  $('mapShard').textContent = save.shards.toLocaleString();
}
const UPS = [{k:'hp', n:'음표 체력', d:'최대 체력 +1', cost:[60, 140, 260]}, {k:'bow', n:'활 다듬기', d:'G현 활 피해 +1', cost:[50, 120, 240]}, {k:'wave', n:'넓은 공명', d:'A현 공명 범위 +0.5칸', cost:[70, 150, 280]}, {k:'arrow', n:'빠른 화살', d:'E현 화살 피해 +1, 더 자주', cost:[70, 150, 280]},
  // 현 기술: 한 번만 배우는 새 기술
  {k:'fin', n:'마무리 울림', d:'활 3번째 일격이 앞으로 음파를 밀어내요 (3.6칸)', cost:[220], skill:true},
  {k:'echo', n:'긴 메아리', d:'메아리 발판이 1초 더 오래 단단해요', cost:[200], skill:true},
  {k:'pierce', n:'꿰뚫는 화살', d:'E현 화살이 적 하나를 뚫고 지나가요', cost:[240], skill:true},
  {k:'mend', n:'회복의 선율', d:'적을 8마리 물리칠 때마다 체력 +1 (꽉 차 있으면 울림 조각 +5)', cost:[260], skill:true},
  {k:'ward', n:'쉼표 방패', d:'12초마다 한 번, 맞을 피해를 쉼표 막이 대신 막아 줘요 (가시·떨어짐은 빼고)', cost:[280], skill:true},
  {k:'glide', n:'늘임표 활공', d:'공중에서 D현(뛰기)을 누르고 있으면 늘임표처럼 천천히 내려와요', cost:[300], skill:true}];
function renderTune(){
  $('tuneShard').textContent = save.shards.toLocaleString();
  const box = $('tuneList'); box.innerHTML = '';
  for(const u of UPS){ const lv = save.up[u.k] || 0, max = lv >= u.cost.length, cost = u.cost[lv];
    if(u.skill && u === UPS.find(q => q.skill)){ const h = document.createElement('div'); h.className = 'tune-sec'; h.textContent = '현 기술 · 한 번 배우면 계속 써요'; box.appendChild(h); }
    const d = document.createElement('div'); d.className = 'shop' + (u.skill ? ' skill' : '') + (u.skill && max ? ' learned' : '');
    d.innerHTML = `<div class="tx"><b>${u.n}</b><span>${u.d}</span>${u.skill ? '' : `<div class="pips">${[0, 1, 2].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>`}</div><button class="buy" ${max || save.shards < cost ? 'disabled' : ''}>${max ? (u.skill ? '배웠어요' : '최대') : `<span class="note"></span>${cost}`}</button>`;
    d.querySelector('.buy').onclick = () => { if(max || save.shards < cost) return; save.shards -= cost; save.up[u.k] = (save.up[u.k] || 0) + 1; persist(); sfx('relic'); if(UPS.filter(q => !q.skill).every(q => save.up[q.k] >= 3)) grant('upAll'); if(UPS.filter(q => q.skill && save.up[q.k] >= 1).length >= 3) grant('skills3'); if(UPS.filter(q => q.skill && save.up[q.k] >= 1).length >= 4) grant('skills4'); if(UPS.filter(q => q.skill && save.up[q.k] >= 1).length >= 5) grant('skills5'); if(UPS.filter(q => q.skill).every(q => save.up[q.k] >= 1)) grant('skills6'); renderTune(); };
    box.appendChild(d); }
}
function renderRecords(){
  const s = save.stats, cleared = STAGES.filter((_, i) => save.stages[i] && save.stages[i].clears).length;
  $('recStats').innerHTML = [[cleared + '/' + STAGES.length, '지난 스테이지'], [totalSheets() + '/' + STAGES.length * 3, '찾은 악보'], [s.kills.toLocaleString(), '물리친 적'], [allBest() ? fmtT(allBest()) : '-', '악장 최고 합계']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  $('achCount').textContent = `${ACH.filter(a => save.ach[a.id]).length}/${ACH.length}`;
  $('achList').innerHTML = ACH.map(a => `<div class="ach${save.ach[a.id] ? ' done' : ''}"><div class="m">${save.ach[a.id] ? '✓' : '?'}</div><div><b>${a.name}</b><span>${a.desc}</span></div></div>`).join('');
}
function renderRank(){
  if(!window.GameRank){ $('rankBoard').textContent = '랭킹을 불러오지 못했어요'; return; }
  const fmt = r => { const d = r.detail || {}; return {score:d.t ? fmtT(d.t) : String(r.score), sub:d.s !== undefined ? STAGES[d.s].name : ''}; };
  GameRank.renderBoard($('rankBoard'), {boards:[{id:'time', label:'악장 최단'}, {id:'week:' + weekKey(), label:'이번 주 악보'}].concat(STAGES.map((D, i) => ({id:'stage:' + i, label:D.name}))), fmt});
}
function renderSettings(){
  for(const [id, k] of [['setMusic', 'music'], ['setSfx', 'sfx'], ['setVib', 'vib'], ['setGhost', 'ghost']]){ const el = $(id); el.checked = !!save.set[k]; el.onchange = () => { save.set[k] = el.checked; persist(); applyAudio(); }; }
}
let resetArm = 0;
$('resetBtn').onclick = () => { if(Date.now() - resetArm > 3000){ resetArm = Date.now(); $('resetBtn').textContent = '한 번 더 누르면 지워져요'; setTimeout(() => $('resetBtn').textContent = '기록 모두 지우기', 3000); return; } const set = save.set; save = DEF(); save.set = set; persist(); $('resetBtn').textContent = '지웠어요'; };
$('qualityBtn').onclick = () => { if(window.AutoQ){ AutoQ.reset('echo'); resize(); } toast('화질을 처음으로 되돌렸어요'); };

showScreen('scrTitle');
requestAnimationFrame(loop);
if(window.GameRank) GameRank.init('string-echo').then(r => { if(!r) return; showScreen('scrRank'); if(r.error) toast(r.error); else toast(`랭킹에 올렸어요${r.rank ? ' · ' + r.rank + '위' : ''}`); });
// 점검용
window.__se = {punOn, get puns(){ return L && L.puns; }, magpieSpots, get magpies(){ return foes.filter(f => f.k === '%'); }, rtgOn, get rtgs(){ return L && L.rtgs; }, get boars(){ return foes.filter(f => f.k === "$"); }, pntOn, get pnts(){ return L && L.pnts; }, foxFlee, get foxes(){ return foes.filter(f => f.k === '@'); }, fzdOn, get fzds(){ return L && L.fzds; }, get beavers(){ return foes.filter(f => f.k === '0'); }, segOn, get segs(){ return L && L.segs; }, wave, arrow, badgerDare, get badgers(){ return foes.filter(f => f.k === '9'); }, btaOn, get btas(){ return L && L.btas; }, get T(){ return T; }, set T(v){ T = v; }, frogCross, get frogs(){ return foes.filter(f => f.k === '8'); }, dvsOn, get dvss(){ return L && L.dvss; }, craneMid, get cranes(){ return foes.filter(f => f.k === '7').length; }, anmOn, get anms(){ return L && L.anms; }, pengHug, get pengs(){ return foes.filter(f => f.k === '6').length; }, trqOn, get trqs(){ return L && L.trqs; }, get rams(){ return foes.filter(f => f.k === '5').length; }, dlrOn, get dlrs(){ return L && L.dlrs; }, get swallows(){ return foes.filter(f => f.k === '4').length; }, soloN, get solos(){ return L && L.solos; }, get gios(){ return L && L.gios; }, get furs(){ return L && L.furs; }, get msts(){ return L && L.msts; }, get agts(){ return L && L.agts; }, get dols(){ return L && L.dols; }, get mrds(){ return L && L.mrds; }, get mrqs(){ return L && L.mrqs; }, get grvs(){ return L && L.grvs; }, get fps(){ return L && L.fps; }, get atcs(){ return L && L.atcs; }, get ports(){ return L && L.ports; }, get spics(){ return L && L.spics; }, get pess(){ return L && L.pess; }, get marts(){ return L && L.marts; }, get rinfs(){ return L && L.rinfs; }, get acnts(){ return L && L.acnts; }, get tuttis(){ return L && L.tuttis; }, get cadenzas(){ return L && L.cadenzas; }, get tenutos(){ return L && L.tenutos; }, get breaths(){ return L && L.breaths; }, get vibs(){ return L && L.vibs; }, get sosts(){ return L && L.sosts; }, get st(){ return st; }, get codas(){ return L && L.codas; }, get trems(){ return L && L.trems; }, hurtP, doJump, snareHit, slash, wave, arrow, get lifts(){ return L && L.lifts; }, get rsp(){ return L && L.rsp; }, get L(){ return L; }, get bells(){ return L && L.bells; }, get zips(){ return L && L.zips; }, damage, get crumbs(){ return L && L.crumbs; }, beatOn, get bubs(){ return L && L.bubs; }, get pends(){ return L && L.pends; }, get state(){ return state; }, get P(){ return P; }, get st(){ return st; }, get L(){ return L; }, get foes(){ return foes; }, get items(){ return items; }, get boss(){ return boss; }, get shots(){ return shots; }, get save(){ return save; }, startStage, press, keys, endStage, sfx, STAGES, cam};
})();
