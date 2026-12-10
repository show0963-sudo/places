/* 생활가전 픽 · 점수 계산 (화면 없이도 돌아가요: window.PicksScore)
   모든 점수는 같은 종류 안에서 서로 비교한 상대 점수(20~100)예요. */
(function () {
  var CARE = ["음이온케어", "온도제어시스템", "두피보호모드", "냉온풍자동순환", "스마트메모리", "플라즈마"];
  var CONV = ["오토클리닝", "자동전원차단", "일시정지감지", "프리볼트", "LED온도표시", "외부쿨버튼", "전자파차단", "마그네틱거치대"];
  var CLEAN = ["LED라이트", "먼지감지센서", "오토스탑앤고", "레이저흡입구", "AI청소", "헤파필터", "워셔블헤파필터", "싸이클론흡입"];
  var STATION = { "먼지비움": 3, "스탠드거치": 2, "벽걸이거치": 1 };

  function count(list, pool) { return list.filter(function (f) { return pool.indexOf(f) >= 0; }).length; }

  /* 축 정의: raw(제품) → 원값(null이면 자료 없음), low:true면 작을수록 좋음, log:true면 로그 눈금 */
  var AXES = {
    dryer: [
      { k: "power", label: "바람 힘", raw: function (p) { return p.watt; }, unit: "W",
        how: "소비전력(W). 바람 세기를 직접 잰 값이 아니라 가장 흔히 공개되는 값이라 대신 써요." },
      { k: "light", label: "가벼움", raw: function (p) { return p.g; }, low: true, unit: "g",
        how: "본체 무게(g). 가벼울수록 높아요." },
      { k: "ctrl", label: "세밀한 조절", raw: function (p) { return p.heat && p.speed ? p.heat * p.speed : null; }, unit: "가지",
        how: "온도 단계 × 바람 단계. 고를 수 있는 조합이 많을수록 높아요." },
      { k: "care", label: "모발 케어", raw: function (p) { return count(p.feats, CARE); }, unit: "개",
        how: "음이온·온도 제어·두피 보호·냉온풍 자동·스마트 메모리 중 갖춘 개수." },
      { k: "conv", label: "편의", raw: function (p) {
          return (p.cord == null ? 0 : p.cord) + p.nozzles * 0.5 + (p.magnet ? 1 : 0) + count(p.feats, CONV) * 0.5; }, unit: "점",
        how: "코드 길이(m) + 노즐 수×0.5 + 자석형 노즐 1 + 편의 기능(자동 꺼짐·오토 클리닝·프리볼트 등)×0.5." },
      { k: "price", label: "가격", raw: function (p) { return p.price; }, low: true, log: true, unit: "원",
        how: "다나와 최저가. 로그 눈금이라 1만→2만 원 차이와 20만→40만 원 차이를 같게 봐요." }
    ],
    vacuum: [
      { k: "power", label: "흡입력", raw: function (p) { return p.watt; }, unit: "W",
        how: "제조사 표기 흡입력(W). 재는 방법이 회사마다 달라 참고용이에요." },
      { k: "light", label: "가벼움", raw: function (p) { return p.kg; }, low: true, unit: "kg",
        how: "무게(kg). 다나와 실측이 있으면 실측을 써요." },
      { k: "auto", label: "자동 관리", raw: function (p) {
          var s = STATION[p.station] || 0; if (p.empty) s += Math.max(0, (40 - p.empty) / 30); return s; }, unit: "점",
        how: "먼지비움 스테이션 3, 스탠드 거치 2, 벽걸이 1, 없음 0. 먼지비움이 빠를수록 조금 더해요." },
      { k: "smart", label: "청소 기능", raw: function (p) { return count(p.feats, CLEAN); }, unit: "개",
        how: "LED 라이트·먼지 감지·오토 스탑앤고·레이저·헤파 필터·싸이클론 중 갖춘 개수." },
      { k: "kit", label: "구성", raw: function (p) { return p.brushes; }, unit: "개",
        how: "기본으로 들어 있는 추가 브러시 수." },
      { k: "price", label: "가격", raw: function (p) { return p.price; }, low: true, log: true, unit: "원",
        how: "다나와 최저가. 로그 눈금이에요." }
    ]
  };

  function norm(vals, ax) {
    var xs = vals.filter(function (v) { return v != null; }).map(function (v) { return ax.log ? Math.log(v) : v; });
    var mn = Math.min.apply(null, xs), mx = Math.max.apply(null, xs);
    return vals.map(function (v) {
      if (v == null) return null;
      var x = ax.log ? Math.log(v) : v, t = mx === mn ? 1 : (x - mn) / (mx - mn);
      if (ax.low) t = 1 - t;
      return Math.round(20 + 80 * t);
    });
  }
  function mean(a) { a = a.filter(function (v) { return v != null; }); return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
  function volume(p) { return p.size ? p.size[0] * p.size[1] * p.size[2] : null; }

  /* 순위 기준 */
  var CRITERIA = [
    { k: "value", label: "가성비", how: "성능 점수 ÷ √(가격/10만 원). 가격이 4배면 성능이 2배여야 같은 점수예요. 1위를 100으로 맞춰요." },
    { k: "hex", label: "육각형", how: "여섯 칸 평균 50% + 가장 약한 칸 50%. 빠지는 데 없이 고른 제품이 올라가요." },
    { k: "perf", label: "성능", how: "가격을 뺀 다섯 칸의 평균이에요." },
    { k: "design", label: "디자인·휴대", how: "가벼움 50% + 작은 부피 50%(크기 자료 없으면 무게만). 생김새 취향은 점수로 만들지 않았어요." },
    { k: "review", label: "리뷰 만족", how: "다나와 상품평 별점을 리뷰 수로 보정(리뷰 50개 분량은 평균 4.6점으로 채워 계산). 리뷰가 적은 새 제품이 과하게 오르지 않아요." }
  ];

  function score(catKey, cat) {
    var axes = AXES[catKey], items = cat.items;
    var cols = axes.map(function (ax) { return norm(items.map(ax.raw), ax); });
    var vols = items.map(volume), lightRaw = items.map(axes[1].raw);
    var volN = norm(vols, { low: true }), lightN = norm(lightRaw, { low: true });
    var rows = items.map(function (p, i) {
      var s = cols.map(function (c) { return c[i]; });
      var perf = mean(s.slice(0, 5));
      var known = s.filter(function (v) { return v != null; });
      var hex = 0.5 * mean(known) + 0.5 * Math.min.apply(null, known);
      var value = perf / Math.sqrt(p.price / 100000);
      var design = volN[i] == null ? lightN[i] : 0.5 * lightN[i] + 0.5 * volN[i];
      var review = (p.rating * p.reviews + 4.6 * 50) / (p.reviews + 50);
      return { p: p, axes: s, raw: axes.map(function (ax) { return ax.raw(p); }), perf: perf, hex: hex, value: value, design: design, review: review };
    });
    var vmax = Math.max.apply(null, rows.map(function (r) { return r.value; }));
    rows.forEach(function (r) { r.value = 100 * r.value / vmax; });
    return { axes: axes, rows: rows };
  }

  function band(price, bands) {
    for (var i = 0; i < bands.length; i++) if (price >= bands[i][0] && price < bands[i][1]) return i;
    return -1;
  }

  window.PicksScore = { AXES: AXES, CRITERIA: CRITERIA, score: score, band: band };
})();
