// 자동 화질: 프레임이 계속 느리면(평균 26ms 넘게, 약 38fps 아래) 화면 해상도를 한 단계씩 낮춰요.
// 단계는 기기에 저장돼서 다음에 열 때도 그대로예요. 게임 설정 화면의 "화질 초기화"나 AutoQ.reset()으로 되돌려요.
// 쓰는 법: DPR = Math.min(AutoQ.cap('게임키', 2), devicePixelRatio)  /  루프에서 AutoQ.frame('게임키', 프레임ms, 낮췄을 때 할 일)
(function(){
  const LV = [2, 1.5, 1.25, 1], K = k => 'nook.q.' + k, st = {};
  function lv(k){ const v = +localStorage.getItem(K(k)); return v > 0 && v < LV.length ? v : 0; }
  window.AutoQ = {
    cap(k, max = 2){ return Math.min(max, LV[lv(k)]); },
    level: lv,
    reset(k){ localStorage.removeItem(K(k)); },
    frame(k, ms, onDrop){
      if(document.hidden || !(ms > 0) || ms > 250) return; // 탭 전환·멈춤은 빼요
      const now = performance.now(), s = st[k] || (st[k] = {sum:0, n:0, from:now + 2500});
      if(now < s.from) return; // 시작 직후·단계를 바꾼 직후 2.5초는 빼요
      s.sum += ms; s.n++;
      if(s.n < 30 || s.sum < 2000) return; // 2초 넘게 모아서 평균을 봐요
      const avg = s.sum / s.n; s.sum = 0; s.n = 0;
      const cur = lv(k);
      if(avg > 26 && cur < LV.length - 1){ localStorage.setItem(K(k), cur + 1); s.from = now + 2500; if(onDrop) onDrop(LV[cur + 1]); }
    },
  };
})();
