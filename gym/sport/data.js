/* 운동방 종목: 헬스 말고도 골프·라켓·클라이밍·수영·러닝·복싱·야구 기록과 카메라 자세 분석 기준
   - rec: 기록 칸(t: num 숫자 / text 글 / sel 고르기 / sets 세트 점수 "6-4 3-6"), main: 목록에 크게 보일 값
   - drills: 카메라로 보는 연습. mode swing(휘두르기 하나씩 잡기) / cycle(반복 동작을 이어서) / hold(버티기)
     cam: 폰을 어디에 둘지, metrics: 분석할 값(analyze.js의 같은 이름 계산), lo~hi 안이면 100점
   - 숫자 기준은 일반 코칭 자료에서 흔히 쓰는 범위를 단순하게 옮긴 참고값이에요(의료·전문 코칭 판정 아님). */
window.GYM_SPORTS = (function(){
  const V = ['VB','V0','V1','V2','V3','V4','V5','V6','V7','V8','V9','V10+'];
  const dur = {k:'dur', n:'운동 시간', t:'num', u:'분', min:1, max:600, def:60};
  const racketRec = [
    {k:'kind', n:'종류', t:'sel', opts:['단식 경기','복식 경기','레슨','랠리 연습','혼자 연습'], def:'단식 경기'},
    {k:'opp', n:'상대(별명)', t:'text', ph:'예: 동호회 민수', show:o => /경기/.test(o.kind)},
    {k:'sets', n:'세트 점수', t:'sets', ph:'예: 6-4 3-6 7-5 (내 점수 먼저)', show:o => /경기/.test(o.kind)},
    dur
  ];
  const SPORTS = [
    {k:'golf', n:'골프', em:'⛳', hand:true, tagline:'스윙 템포·척추각·머리 고정',
      rec:[{k:'kind', n:'어디서', t:'sel', opts:['필드 라운드','스크린 골프','연습장'], def:'스크린 골프'},
        {k:'place', n:'골프장·연습장', t:'text', ph:'예: 동네 스크린'},
        {k:'holes', n:'홀', t:'sel', opts:['18','9'], def:'18', show:o => o.kind!=='연습장'},
        {k:'score', n:'타수', t:'num', u:'타', min:18, max:200, show:o => o.kind!=='연습장'},
        {k:'par', n:'파', t:'num', u:'', min:27, max:80, def:72, show:o => o.kind!=='연습장'},
        {k:'putts', n:'퍼트 수', t:'num', u:'개', min:0, max:80, show:o => o.kind!=='연습장'},
        {k:'fir', n:'페어웨이 안착', t:'num', u:'번', min:0, max:18, show:o => o.kind!=='연습장'},
        {k:'balls', n:'친 공', t:'num', u:'개', min:0, max:1000, show:o => o.kind==='연습장'},
        {...dur, def:120}],
      drills:[
        {k:'golf-swing', n:'풀 스윙', mode:'swing', cam:'정면(얼굴 쪽) 2.5~3m, 머리부터 발끝까지', pre:1.9, post:1.1, speed:2.6,
          metrics:['tempo','spine','head','turn','leadArm','handSpeed','finish'],
          phases:['어드레스','백스윙 탑','임팩트','피니시'],
          tips:['백스윙 3, 다운스윙 1 박자로 세면 템포가 잡혀요.','어드레스 때 숙인 척추 각도를 임팩트까지 그대로 둬요.','머리는 공 뒤에 두고 임팩트 뒤에 고개를 들어요.']},
        {k:'golf-putt', n:'퍼팅 스트로크', mode:'swing', cam:'정면 2m, 허리부터 발까지 보이게', pre:1.6, post:.9, speed:.45,
          metrics:['tempo','head','still','shoulderRock'], ranges:{tempo:[1.6,2.6]}, axis:'x', phases:['어드레스','백스트로크','임팩트','팔로스루'],
          tips:['퍼팅도 백스트로크 2 : 팔로스루 1 리듬이 기본이에요.','손목 대신 어깨를 시소처럼 움직여요.','하체와 머리는 움직이지 않아요.']}
      ],
      sum:'golf'},
    {k:'tennis', n:'테니스', em:'🎾', hand:true, tagline:'타점·팔꿈치·몸통 회전',
      rec:racketRec,
      drills:[
        {k:'tennis-fh', n:'포핸드', mode:'swing', cam:'정면이나 비스듬히 3m, 라켓 쪽 팔이 다 보이게', pre:1.2, post:.8, speed:2.2,
          metrics:['contactH','elbow','turn','knee','handSpeed','head'], band:[.3,1.25], elbowR:[100,165], phases:['준비','테이크백','타점','팔로스루'],
          tips:['타점은 허리~가슴 높이, 몸 앞에서 잡아요.','테이크백에서 어깨를 먼저 돌리고 공을 향해 몸통을 풀어요.','무릎을 굽혀 낮게 준비해요.']},
        {k:'tennis-serve', n:'서브', mode:'swing', cam:'옆(라켓 반대쪽)이나 정면 3m, 라켓 끝까지 보이게', pre:1.8, post:.9, speed:2.4,
          metrics:['contactH','elbow','knee','tossArm','handSpeed'], band:[1.9,3.2], elbowR:[150,180], phases:['준비','트로피 자세','타점','마무리'],
          tips:['팔을 끝까지 펴서 가장 높은 곳에서 맞혀요.','토스한 팔을 높이 들어 겨누고 무릎을 굽혔다가 펴요.']}
      ],
      sum:'racket'},
    {k:'badminton', n:'배드민턴', em:'🏸', hand:true, tagline:'높은 타점·팔 펴기·앞팔 겨누기',
      rec:racketRec.map(f => f.k==='sets' ? {...f, ph:'예: 21-18 19-21 21-15'} : f),
      drills:[
        {k:'bad-clear', n:'하이클리어·스매시', mode:'swing', cam:'옆이나 정면 3m, 머리 위 팔끝까지 보이게', pre:1.2, post:.8, speed:2.2,
          metrics:['contactH','elbow','tossArm','turn','handSpeed'], band:[1.9,3.2], elbowR:[150,180], phases:['준비','겨누기','타점','마무리'],
          tips:['라켓 반대 팔로 셔틀을 겨누면 몸이 옆으로 서요.','팔을 쭉 펴서 머리 앞 높은 곳에서 맞혀요.']},
        {k:'bad-footwork', n:'풋워크 런지', mode:'cycle', cam:'정면 3m, 발끝까지 보이게', secs:30,
          metrics:['lungeDepth','lungeRate','chestUp'], tips:['앞발 무릎은 발끝을 넘지 않게, 뒤꿈치부터 디뎌요.','돌아올 때 가운데로 빠르게 복귀해요.']}
      ],
      sum:'racket'},
    {k:'pingpong', n:'탁구', em:'🏓', hand:true, tagline:'타점 앞에서·짧은 스윙·무릎',
      rec:racketRec.map(f => f.k==='sets' ? {...f, ph:'예: 11-7 9-11 11-8'} : f),
      drills:[
        {k:'pp-fh', n:'포핸드 드라이브', mode:'swing', cam:'정면 2m, 허리 위 팔까지 보이게', pre:.9, post:.6, speed:1.3,
          metrics:['contactH','elbow','turn','knee','handSpeed'], band:[.35,1.35], elbowR:[85,135], phases:['준비','백스윙','타점','마무리'],
          tips:['팔꿈치는 90~120도로 접고 허리 회전으로 쳐요.','타점은 몸 앞, 가슴 아래에서 잡아요.','무릎을 굽힌 낮은 자세를 유지해요.']}
      ],
      sum:'racket'},
    {k:'climb', n:'클라이밍', em:'🧗', tagline:'팔 펴기·엉덩이 벽에 붙이기',
      rec:[{k:'kind', n:'종류', t:'sel', opts:['볼더링','리드','지구력·트래버스','홈 행보드'], def:'볼더링'},
        {k:'place', n:'암장', t:'text', ph:'예: 동네 암장'},
        {k:'grade', n:'최고 완등', t:'sel', opts:V, def:'V2', hint:'암장 색 난이도는 V 등급에 가장 가까운 걸로 골라요'},
        {k:'sends', n:'완등', t:'num', u:'개', min:0, max:200},
        {k:'tries', n:'시도', t:'num', u:'번', min:0, max:400},
        {...dur, def:90}],
      grades:V,
      drills:[
        {k:'climb-side', n:'벽 옆에서 찍기', mode:'cycle', cam:'벽 옆 2~4m, 벽과 몸이 같이 보이게', secs:60, open:true,
          metrics:['wallDist','straightArm','moves','pace'], tips:['엉덩이를 벽에 붙이면 발에 무게가 실려 팔이 덜 지쳐요.','쉴 때는 팔을 쭉 펴서 뼈로 매달려요.']},
        {k:'climb-back', n:'뒤에서 찍기', mode:'cycle', cam:'벽 뒤쪽 바닥 3~5m, 몸 전체가 보이게', secs:60, open:true,
          metrics:['straightArm','hipCenter','moves','pace'], tips:['엉덩이를 두 발 사이 가운데 두면 균형이 좋아요.','팔은 펴고 다리로 밀어 올라가요.']}
      ],
      sum:'climb'},
    {k:'swim', n:'수영', em:'🏊', tagline:'물 밖 드릴로 스트로크 다듬기',
      rec:[{k:'stroke', n:'영법', t:'sel', opts:['자유형','배영','평영','접영','섞어서','강습'], def:'자유형'},
        {k:'pool', n:'수영장 길이', t:'sel', opts:['25','50'], def:'25', u:'m'},
        {k:'laps', n:'바퀴(편도)', t:'num', u:'번', min:0, max:400},
        {k:'dist', n:'거리', t:'num', u:'m', min:0, max:20000, hint:'비우면 바퀴 수 × 길이로 계산해요'},
        {...dur, def:50}],
      drills:[
        {k:'swim-free', n:'자유형 팔 젓기(지상)', mode:'cycle', cam:'정면 2.5m, 상체를 살짝 숙이고 팔끝까지 보이게', secs:30,
          metrics:['strokeRate','reach','highElbow','roll','symmetry'], tips:['물속 촬영은 어려워서 물 밖에서 팔 동작만 봐요.','손이 들어갈 때 팔을 끝까지 뻗고, 당길 때는 팔꿈치를 높게 둬요.','어깨를 좌우로 30~45도 굴려요.']},
        {k:'swim-stream', n:'스트림라인 버티기', mode:'hold', cam:'정면 2.5m, 머리 위 손끝까지', secs:30,
          metrics:['streamHold','streamForm'], tips:['손을 겹치고 팔로 귀를 꽉 눌러요.','배에 힘을 줘서 몸을 길게 늘려요.']}
      ],
      sum:'swim'},
    {k:'run', n:'러닝', em:'🏃', tagline:'케이던스·상체 기울기·보폭',
      rec:[{k:'kind', n:'어디서', t:'sel', opts:['야외','러닝머신','트랙'], def:'야외'},
        {k:'dist', n:'거리', t:'num', u:'km', min:0, max:100, step:.01},
        {...dur, def:30}],
      drills:[
        {k:'run-form', n:'러닝 자세(러닝머신)', mode:'cycle', cam:'러닝머신 옆 2~3m, 몸 옆모습 전체', secs:30,
          metrics:['cadence','lean','overstride','bounce'], tips:['발은 몸 바로 아래에 디뎌요.','케이던스는 분당 165~185걸음이 흔한 목표예요.','상체는 발목부터 살짝 앞으로 기울여요.']}
      ],
      sum:'run'},
    {k:'boxing', n:'복싱', em:'🥊', tagline:'가드·펀치 뻗기·회수',
      rec:[{k:'kind', n:'종류', t:'sel', opts:['섀도복싱','샌드백','미트','스파링'], def:'섀도복싱'},
        {k:'rounds', n:'라운드', t:'num', u:'R', min:0, max:40, def:6},
        {...dur, def:40}],
      drills:[
        {k:'box-shadow', n:'잽·스트레이트', mode:'cycle', cam:'정면 2.5m, 허리 위가 다 보이게', secs:30,
          metrics:['punches','extend','guard','retract'], tips:['안 치는 손은 턱 옆에 붙여요.','팔을 끝까지 뻗고 같은 길로 빠르게 돌아와요.']}
      ],
      sum:'boxing'},
    {k:'baseball', n:'야구 타격', em:'⚾', hand:true, tagline:'머리 고정·몸통 회전·스윙 속도',
      rec:[{k:'kind', n:'어디서', t:'sel', opts:['배팅 연습장','사회인 경기','스윙 연습'], def:'배팅 연습장'},
        {k:'swings', n:'스윙·타석', t:'num', u:'번', min:0, max:1000},
        {k:'hits', n:'안타·좋은 타구', t:'num', u:'번', min:0, max:1000},
        {...dur, def:40}],
      drills:[
        {k:'bat-swing', n:'타격 스윙', mode:'swing', cam:'정면(홈플레이트 앞쪽) 3m, 몸 전체', pre:1.3, post:.8, speed:2.4,
          metrics:['contactH','head','turn','handSpeed','knee'], band:[.5,1.5], phases:['준비','로드','컨택','팔로스루'],
          tips:['스윙 내내 머리를 공 쪽에 고정해요.','엉덩이가 먼저 돌고 어깨가 따라와요.']}
      ],
      sum:'bat'}
  ];
  // 분석 값 설명: n 이름, u 단위, lo~hi 좋은 범위(없으면 한쪽만), soft 범위를 벗어나 40점까지 떨어지는 폭, cue 고칠 점, why 설명
  const METRICS = {
    tempo:{n:'템포(백:다운)', u:':1', lo:2.4, hi:3.6, soft:1.6, cue:'백스윙을 조금 더 천천히, 다운스윙은 한 번에', why:'백스윙 시간 ÷ 다운스윙 시간. 투어 선수 평균은 약 3:1이에요.'},
    spine:{n:'척추각 변화', u:'°', lo:0, hi:8, soft:12, cue:'임팩트까지 숙인 각도를 지켜요(일어서지 않기)', why:'어드레스와 임팩트의 상체 숙임 차이예요.'},
    head:{n:'머리 움직임', u:'어깨폭', lo:0, hi:.35, soft:.5, cue:'머리를 공 뒤에 고정해요', why:'준비에서 타점까지 머리가 옆으로 움직인 거리(어깨너비 기준)예요.'},
    turn:{n:'어깨 회전', u:'°', lo:55, hi:120, soft:40, cue:'어깨를 더 돌려 몸통으로 쳐요', why:'백스윙에서 타점까지 어깨선이 돈 크기예요. 카메라 한 대로 추정한 값이에요.'},
    leadArm:{n:'앞팔 펴짐(탑)', u:'°', lo:155, hi:180, soft:30, cue:'백스윙 탑에서 앞팔을 곧게 펴요', why:'백스윙 탑에서 앞쪽 팔의 팔꿈치 각도예요.'},
    handSpeed:{n:'손 속도', u:'m/s', lo:0, hi:99, soft:1, info:true, why:'라켓·클럽을 쥔 손의 가장 빠른 속도 추정치예요. 지난 기록과 비교해서 봐요.'},
    finish:{n:'피니시 균형', u:'%', lo:70, hi:100, soft:40, cue:'피니시에서 앞발에 체중을 싣고 2초 멈춰요', why:'피니시에서 골반이 앞발 위에 얼마나 올라섰고 흔들리지 않았는지예요.'},
    still:{n:'하체 고정', u:'%', lo:80, hi:100, soft:40, cue:'무릎과 골반을 움직이지 말아요', why:'스트로크 동안 골반이 움직이지 않은 정도예요.'},
    shoulderRock:{n:'어깨 시소', u:'°', lo:4, hi:25, soft:8, cue:'손목 말고 어깨를 시소처럼 움직여요', why:'스트로크 동안 어깨선이 기울어진 크기예요.'},
    contactH:{n:'타점 높이', u:'', lo:0, hi:9, soft:.6, band:true, cue:'타점 높이를 맞춰요', why:'타점 때 손 높이(골반=0, 어깨=1, 머리 위로 팔을 쭉 펴면 약 2.5)예요.'},
    elbow:{n:'타점 팔꿈치', u:'°', lo:0, hi:180, soft:30, band:true, cue:'타점에서 팔꿈치 각도를 맞춰요', why:'타점 순간 라켓 쪽 팔꿈치 각도예요.'},
    knee:{n:'무릎 굽힘', u:'°', lo:110, hi:160, soft:25, cue:'무릎을 더 굽혀 낮게 준비해요', why:'준비 동작에서 가장 많이 굽힌 무릎 각도예요(180=곧게 폄).'},
    tossArm:{n:'앞팔 겨누기', u:'%', lo:60, hi:100, soft:60, cue:'라켓 반대 팔을 높이 들어 겨눠요', why:'타점 전 라켓 반대 손이 어깨보다 높이 올라갔는지예요.'},
    lungeDepth:{n:'런지 깊이', u:'°', lo:85, hi:125, soft:30, cue:'앞무릎을 더 굽혀 깊게 디뎌요', why:'런지 때 앞무릎이 가장 많이 굽은 각도예요.'},
    lungeRate:{n:'런지 속도', u:'회/분', lo:20, hi:60, soft:15, cue:'디디고 돌아오는 속도를 높여요', why:'1분에 몇 번 디디고 돌아왔는지예요.'},
    chestUp:{n:'상체 세우기', u:'°', lo:0, hi:30, soft:20, cue:'디딜 때 상체를 세워요', why:'런지 때 상체가 앞으로 숙여진 각도예요.'},
    wallDist:{n:'엉덩이-벽 거리', u:'몸통', lo:0, hi:.45, soft:.5, cue:'엉덩이를 벽 쪽으로 붙여요', why:'손발이 닿은 벽 선에서 골반까지 거리(몸통 길이 기준)예요.'},
    straightArm:{n:'팔 펴고 매달리기', u:'%', lo:55, hi:100, soft:45, cue:'쉴 때 팔을 쭉 펴서 매달려요', why:'손이 어깨보다 위에 있을 때 팔꿈치를 편(150도 넘게) 시간의 비율이에요.'},
    hipCenter:{n:'무게 중심', u:'%', lo:60, hi:100, soft:45, cue:'엉덩이를 두 발 사이 가운데 둬요', why:'골반이 두 발 사이에 들어와 있던 시간의 비율이에요.'},
    moves:{n:'손 이동', u:'번', lo:0, hi:999, soft:1, info:true, why:'손이 새 홀드로 올라간 횟수 추정치예요.'},
    pace:{n:'이동 속도', u:'번/분', lo:6, hi:30, soft:6, info:true, why:'1분당 손 이동 수예요. 같은 문제를 다시 할 때 비교해 봐요.'},
    strokeRate:{n:'스트로크 수', u:'회/분', lo:40, hi:80, soft:20, cue:'일정한 리듬으로 저어요', why:'두 팔을 합친 1분당 스트로크 수예요.'},
    reach:{n:'입수 팔 뻗기', u:'°', lo:155, hi:180, soft:30, cue:'손이 들어갈 때 팔을 끝까지 뻗어요', why:'손이 가장 앞(위)에 왔을 때 팔꿈치 각도예요.'},
    highElbow:{n:'하이 엘보', u:'%', lo:55, hi:100, soft:45, cue:'당기기 시작할 때 팔꿈치를 손보다 높게 둬요', why:'당기기 시작할 때 팔꿈치가 손목보다 위에 있던 비율이에요.'},
    roll:{n:'몸 굴리기', u:'°', lo:25, hi:60, soft:20, cue:'어깨를 좌우로 더 굴려요', why:'스트로크 동안 어깨선이 돈 크기예요.'},
    symmetry:{n:'좌우 균형', u:'%', lo:80, hi:100, soft:30, cue:'양팔 리듬을 똑같이 맞춰요', why:'왼팔·오른팔 스트로크 수와 시간이 얼마나 같은지예요.'},
    streamHold:{n:'버틴 시간', u:'초', lo:0, hi:999, soft:1, info:true, why:'바른 스트림라인으로 버틴 시간이에요.'},
    streamForm:{n:'바른 자세', u:'%', lo:75, hi:100, soft:45, cue:'팔꿈치를 펴고 팔로 귀를 눌러요', why:'두 팔이 머리 위에서 곧게 모여 있던 시간 비율이에요.'},
    cadence:{n:'케이던스', u:'걸음/분', lo:160, hi:190, soft:25, cue:'보폭을 줄이고 발을 더 자주 디뎌요', why:'1분당 걸음 수예요.'},
    lean:{n:'상체 기울기', u:'°', lo:3, hi:14, soft:10, cue:'상체를 발목부터 살짝 앞으로 기울여요', why:'몸통이 세로에서 앞으로 기운 각도예요.'},
    overstride:{n:'앞으로 디딤', u:'다리', lo:0, hi:.25, soft:.25, cue:'발을 몸 바로 아래에 디뎌요', why:'발이 닿을 때 발목이 골반보다 앞에 나간 거리(다리 길이 기준)예요.'},
    bounce:{n:'위아래 흔들림', u:'다리', lo:0, hi:.09, soft:.08, cue:'위로 튀지 말고 앞으로 나가요', why:'달릴 때 골반이 위아래로 움직인 폭(다리 길이 기준)이에요.'},
    punches:{n:'펀치 수', u:'번/분', lo:40, hi:200, soft:40, info:true, why:'1분당 뻗은 펀치 수예요.'},
    extend:{n:'펀치 뻗기', u:'°', lo:155, hi:180, soft:30, cue:'팔을 끝까지 뻗어요', why:'펀치 끝에서 팔꿈치 각도예요.'},
    guard:{n:'가드 유지', u:'%', lo:75, hi:100, soft:45, cue:'안 치는 손은 턱 옆에 붙여요', why:'펀치할 때 반대 손이 얼굴 높이에 있던 비율이에요.'},
    retract:{n:'회수 속도', u:'초', lo:0, hi:.4, soft:.35, cue:'뻗은 손을 같은 길로 빨리 거둬요', why:'끝까지 뻗은 뒤 가드로 돌아오는 데 걸린 시간이에요.'}
  };
  return {SPORTS, METRICS, V};
})();
