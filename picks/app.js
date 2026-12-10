/* 생활가전 픽 · 화면 */
(function () {
  var D = window.PICKS_DATA, S = window.PicksScore;
  var SERIES = ["#007AFF", "#FF9500", "#34C759"];
  var st = { cat: "dryer", crit: "value", band: -1, cmp: [] };
  try { var saved = JSON.parse(localStorage.getItem("picks.v1") || "{}"); if (D.cats[saved.cat]) st.cat = saved.cat; if (saved.crit) st.crit = saved.crit; } catch (e) {}
  var h = location.hash.slice(1).split("/");
  if (D.cats[h[0]]) st.cat = h[0];
  if (S.CRITERIA.some(function (c) { return c.k === h[1]; })) st.crit = h[1];

  var $ = function (id) { return document.getElementById(id); };
  var won = function (n) { return n.toLocaleString("ko-KR") + "원"; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var full = function (p) { return p.brand + " " + p.name + (p.model ? " " + p.model : ""); };
  var data = {};
  for (var k in D.cats) data[k] = S.score(k, D.cats[k]);

  /* 육각형 그림 */
  function radar(series, labels, size, opt) {
    opt = opt || {};
    var c = size / 2, R = size / 2 - (opt.pad == null ? 34 : opt.pad), n = labels.length, out = [];
    function pt(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [c + Math.cos(a) * R * v / 100, c + Math.sin(a) * R * v / 100]; }
    var ex = opt.mini ? 0 : 72;
    out.push('<svg class="radar" viewBox="' + (-ex) + " 0 " + (size + 2 * ex) + " " + size + '" role="img" aria-label="' + esc(opt.aria || "여섯 칸 점수") + '">');
    [25, 50, 75, 100].forEach(function (lv) {
      out.push('<polygon class="rg" points="' + labels.map(function (_, i) { return pt(i, lv).join(","); }).join(" ") + '"/>');
    });
    labels.forEach(function (_, i) { var p = pt(i, 100); out.push('<line class="rg" x1="' + c + '" y1="' + c + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'); });
    series.forEach(function (s, si) {
      var col = SERIES[si % SERIES.length];
      out.push('<polygon points="' + s.map(function (v, i) { return pt(i, v == null ? 0 : v).join(","); }).join(" ") +
        '" fill="' + col + '" fill-opacity="' + (series.length > 1 ? .14 : .18) + '" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/>');
      if (!opt.mini) s.forEach(function (v, i) { if (v == null) return; var p = pt(i, v); out.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="#fff" stroke="' + col + '" stroke-width="2"/>'); });
    });
    if (!opt.mini) labels.forEach(function (l, i) {
      var p = pt(i, 100), a = -Math.PI / 2 + i * 2 * Math.PI / n, dx = Math.cos(a), dy = Math.sin(a);
      var x = p[0] + dx * 14, y = p[1] + dy * 14 + 4, anchor = Math.abs(dx) < .2 ? "middle" : dx > 0 ? "start" : "end";
      var val = series.length === 1 ? series[0][i] : null;
      out.push('<text class="rl" x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + esc(l) +
        (series.length === 1 ? '<tspan class="rv" dx="4">' + (val == null ? "—" : val) + "</tspan>" : "") + "</text>");
    });
    out.push("</svg>");
    return out.join("");
  }

  function rawText(ax, v, p) {
    if (v == null) return "자료 없음";
    if (ax.k === "price") return won(v);
    if (ax.k === "light" && p.kgNote) return v + ax.unit + " (" + p.kgNote + ")";
    if (ax.k === "conv" || ax.k === "auto") return (Math.round(v * 10) / 10) + ax.unit;
    return v + ax.unit;
  }
  function critOf(k) { return S.CRITERIA.filter(function (c) { return c.k === k; })[0]; }
  function fmtScore(r, k) { return k === "review" ? r.review.toFixed(2) + "점" : Math.round(r[k]) + "점"; }

  function rows() {
    var cat = D.cats[st.cat], d = data[st.cat];
    return d.rows.filter(function (r) { return st.band < 0 || S.band(r.p.price, cat.bands) === st.band; })
      .sort(function (a, b) { return b[st.crit] - a[st.crit] || a.p.price - b.p.price; });
  }

  function why(r, axes) {
    var idx = r.axes.map(function (v, i) { return [v == null ? -1 : v, i]; }).sort(function (a, b) { return b[0] - a[0]; });
    var low = r.axes.map(function (v, i) { return [v == null ? 999 : v, i]; }).sort(function (a, b) { return a[0] - b[0]; })[0];
    return "강점 " + axes[idx[0][1]].label + "·" + axes[idx[1][1]].label + " / 아쉬운 점 " + axes[low[1]].label;
  }

  function renderTop() {
    $("cats").innerHTML = Object.keys(D.cats).map(function (k) {
      return '<button role="tab" aria-selected="' + (k === st.cat) + '" data-cat="' + k + '">' + D.cats[k].name + "</button>";
    }).join("");
    $("crit").innerHTML = S.CRITERIA.map(function (c) {
      return '<button class="chip" role="radio" aria-checked="' + (c.k === st.crit) + '" data-crit="' + c.k + '">' + c.label + "</button>";
    }).join("");
    var cat = D.cats[st.cat];
    $("bands").innerHTML = '<button class="chip" role="radio" aria-checked="' + (st.band < 0) + '" data-band="-1">전체</button>' +
      cat.bands.map(function (b, i) {
        var n = data[st.cat].rows.filter(function (r) { return S.band(r.p.price, cat.bands) === i; }).length;
        return '<button class="chip" role="radio" aria-checked="' + (i === st.band) + '" data-band="' + i + '"' + (n ? "" : " disabled") + ">" + b[2] + ' <small>' + n + "</small></button>";
      }).join("");
    $("critHow").textContent = critOf(st.crit).how;
  }

  function renderHero(list) {
    var d = data[st.cat], labels = d.axes.map(function (a) { return a.label; });
    if (!list.length) { $("hero").innerHTML = '<p class="empty">이 가격대에는 아직 모은 제품이 없어요. 다른 가격대를 골라 보세요.</p>'; return; }
    var r = list[0], p = r.p, c = critOf(st.crit);
    $("hero").innerHTML =
      '<div class="hero-chart">' + radar([r.axes], labels, 320, { aria: full(p) + " 여섯 칸 점수" }) + "</div>" +
      '<div class="hero-info">' +
        '<span class="badge">' + c.label + " 1위</span>" +
        "<h1>" + esc(p.brand) + " <b>" + esc(p.name) + "</b></h1>" +
        (p.model ? '<p class="muted">' + esc(p.model) + "</p>" : "") +
        '<div class="hero-nums"><div><small>' + c.label + ' 점수</small><strong>' + fmtScore(r, st.crit) + "</strong></div>" +
        "<div><small>최저가</small><strong>" + won(p.price) + "</strong></div>" +
        "<div><small>리뷰</small><strong>★ " + p.rating.toFixed(1) + '</strong><small>' + (p.reviews + (p.reviewsPlus ? "+" : "")) + "개</small></div></div>" +
        '<p class="why">' + why(r, d.axes) + "</p>" +
        (p.note ? '<p class="note">' + esc(p.note) + "</p>" : "") +
        '<div class="hero-act"><button class="btn primary" data-open="' + p.id + '" type="button">자세히 보기</button>' +
        '<button class="btn" data-cmp="' + p.id + '" type="button">' + (st.cmp.indexOf(p.id) >= 0 ? "비교에서 빼기" : "비교에 담기") + "</button></div>" +
      "</div>";
  }

  function renderList(list) {
    var d = data[st.cat], labels = d.axes.map(function (a) { return a.label; });
    $("listTitle").textContent = critOf(st.crit).label + " 순위";
    $("listCount").textContent = list.length + D.cats[st.cat].unit;
    $("list").innerHTML = list.map(function (r, i) {
      var p = r.p, on = st.cmp.indexOf(p.id) >= 0, sc = st.crit === "review" ? (r.review - 4) * 100 : r[st.crit];
      return '<li class="item card' + (on ? " on" : "") + '">' +
        '<button class="item-main" data-open="' + p.id + '" type="button" aria-label="' + esc(full(p)) + ' 자세히">' +
          '<span class="rank">' + (i + 1) + "</span>" +
          '<span class="mini">' + radar([r.axes], labels, 72, { mini: true, pad: 4 }) + "</span>" +
          '<span class="item-txt"><b>' + esc(p.brand + " " + p.name) + "</b>" +
            "<small>" + won(p.price) + " · ★ " + p.rating.toFixed(1) + " (" + p.reviews + (p.reviewsPlus ? "+" : "") + ")</small>" +
            '<span class="bar"><i style="width:' + Math.max(4, Math.min(100, sc)) + '%"></i></span></span>' +
          '<span class="item-score">' + fmtScore(r, st.crit) + "</span>" +
        "</button>" +
        '<button class="pick' + (on ? " on" : "") + '" data-cmp="' + p.id + '" type="button" aria-pressed="' + on + '" aria-label="비교에 담기">' +
          (on ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>') + "</button>" +
      "</li>";
    }).join("") || "";
  }

  function renderMethod() {
    var d = data[st.cat], cat = D.cats[st.cat];
    $("axesHow").innerHTML = d.axes.map(function (a) { return "<dt>" + a.label + "</dt><dd>" + esc(a.how) + "</dd>"; }).join("");
    $("critAll").innerHTML = S.CRITERIA.map(function (c) { return "<dt>" + c.label + "</dt><dd>" + esc(c.how) + "</dd>"; }).join("");
    $("tips").innerHTML = cat.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    $("checked").textContent = "사양·가격·별점 확인일 " + D.checked + " · 헤어드라이기 " + D.cats.dryer.items.length + "종, 무선청소기 " + D.cats.vacuum.items.length + "종";
    $("sources").innerHTML = D.sources.map(function (s) { return '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + "</a></li>"; }).join("");
  }

  function renderCmp() {
    var bar = $("cmpBar");
    bar.hidden = !st.cmp.length;
    var all = data[st.cat].rows;
    $("cmpNames").innerHTML = st.cmp.map(function (id, i) {
      var r = all.filter(function (x) { return x.p.id === id; })[0];
      return r ? '<span><i style="background:' + SERIES[i] + '"></i>' + esc(r.p.name) + "</span>" : "";
    }).join("") + (st.cmp.length < 2 ? '<span class="muted">하나 더 담으면 겹쳐 볼 수 있어요</span>' : "");
    $("cmpOpen").disabled = st.cmp.length < 2;
  }

  function render() {
    renderTop();
    var list = rows();
    renderHero(list); renderList(list); renderMethod(); renderCmp();
    try { localStorage.setItem("picks.v1", JSON.stringify({ cat: st.cat, crit: st.crit })); } catch (e) {}
    history.replaceState(null, "", "#" + st.cat + "/" + st.crit);
  }

  function find(id) { return data[st.cat].rows.filter(function (r) { return r.p.id === id; })[0]; }

  function openDetail(id) {
    var r = find(id), d = data[st.cat], p = r.p, labels = d.axes.map(function (a) { return a.label; });
    var specs = [["브랜드", p.brand], ["모델", p.model || "—"], ["다나와 최저가", won(p.price) + " (" + D.checked + ")"], ["출시가", p.launch ? won(p.launch) : "자료 없음"]];
    if (st.cat === "dryer") specs.push(["소비전력", p.watt + "W"], ["무게", p.g + "g"], ["모터", p.motor || "자료 없음"], ["온도·바람 단계", p.heat + "단 · " + p.speed + "단"],
      ["코드 길이", p.cord == null ? "자료 없음" : p.cord + "m"], ["노즐", p.nozzles ? p.nozzles + "개" + (p.magnet ? " (자석형)" : "") : "미포함"]);
    else specs.push(["흡입력", p.watt + "W (제조사 표기)"], ["무게", p.kg + "kg" + (p.kgNote ? " (" + p.kgNote + ")" : "")], ["거치·스테이션", p.station || "없음"],
      ["먼지비움 시간", p.empty ? p.empty + "초" : "—"], ["흡입구", p.head], ["추가 브러시", p.brushes + "개"]);
    specs.push(["크기(가로×세로×깊이)", p.size ? p.size.join("×") + "mm" : "자료 없음"], ["다나와 등록", p.reg]);
    (p.extra || []).forEach(function (e) { specs.push(e); });
    specs.push(["소음", "자료 없음 (공개된 같은 조건 측정값을 찾지 못했어요)"]);
    var q = encodeURIComponent(p.brand + " " + (p.model && p.model !== "해외구매" && p.model !== "기프트에디션" ? p.model : p.name));
    var links = [["다나와에서 사양·상품평 보기", "https://search.danawa.com/dsearch.php?query=" + q]].concat(p.links || []);
    $("sheetBody").innerHTML =
      '<div class="sheet-head"><div><small class="muted">' + esc(p.brand) + "</small><h2 id=\"sheetTitle\">" + esc(p.name) + (p.model ? ' <span class="muted">' + esc(p.model) + "</span>" : "") + "</h2></div>" +
      '<button class="x" data-close type="button" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="sheet-grid"><div class="sheet-chart">' + radar([r.axes], labels, 300, { aria: full(p) + " 여섯 칸 점수" }) + "</div>" +
      '<div><div class="scores">' + S.CRITERIA.map(function (c) { return "<div><small>" + c.label + "</small><b>" + fmtScore(r, c.k) + "</b></div>"; }).join("") + "</div>" +
      '<table class="axes-t"><tbody>' + d.axes.map(function (a, i) { return "<tr><th>" + a.label + "</th><td>" + esc(rawText(a, r.raw[i], p)) + "</td><td class=\"num\">" + (r.axes[i] == null ? "—" : r.axes[i]) + "</td></tr>"; }).join("") + "</tbody></table></div></div>" +
      (p.note ? '<p class="note">' + esc(p.note) + "</p>" : "") +
      "<h3>사양</h3><dl class=\"specs\">" + specs.map(function (s) { return "<dt>" + esc(s[0]) + "</dt><dd>" + esc(s[1]) + "</dd>"; }).join("") + "</dl>" +
      "<h3>기능</h3><div class=\"tags\">" + p.feats.map(function (f) { return "<span>" + esc(f) + "</span>"; }).join("") + "</div>" +
      "<h3>리뷰·출처</h3><p class=\"muted\">다나와 상품평 ★ " + p.rating.toFixed(1) + " · " + p.reviews + (p.reviewsPlus ? "개 이상" : "개") + "</p>" +
      "<ul class=\"links\">" + links.map(function (l) { return '<li><a href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + "</a></li>"; }).join("") + "</ul>" +
      '<div class="sheet-act"><button class="btn" data-cmp="' + p.id + '" type="button">' + (st.cmp.indexOf(p.id) >= 0 ? "비교에서 빼기" : "비교에 담기") + "</button></div>";
    show();
  }

  function openCompare() {
    var d = data[st.cat], labels = d.axes.map(function (a) { return a.label; });
    var rs = st.cmp.map(find).filter(Boolean);
    $("sheetBody").innerHTML =
      '<div class="sheet-head"><div><small class="muted">' + D.cats[st.cat].name + '</small><h2 id="sheetTitle">겹쳐 비교</h2></div>' +
      '<button class="x" data-close type="button" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="cmp-chart">' + radar(rs.map(function (r) { return r.axes; }), labels, 340, { aria: "겹쳐 비교" }) + "</div>" +
      '<div class="legend">' + rs.map(function (r, i) { return '<span><i style="background:' + SERIES[i] + '"></i>' + esc(r.p.brand + " " + r.p.name) + "</span>"; }).join("") + "</div>" +
      '<div class="tbl-wrap"><table class="cmp-t"><thead><tr><th></th>' + rs.map(function (r, i) { return '<th style="color:' + SERIES[i] + '">' + esc(r.p.name) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      d.axes.map(function (a, ai) {
        var best = Math.max.apply(null, rs.map(function (r) { return r.axes[ai] == null ? -1 : r.axes[ai]; }));
        return "<tr><th>" + a.label + "</th>" + rs.map(function (r) { var v = r.axes[ai]; return '<td class="' + (v === best ? "best" : "") + '">' + esc(rawText(a, r.raw[ai], r.p)) + "<small>" + (v == null ? "—" : v + "점") + "</small></td>"; }).join("") + "</tr>";
      }).join("") +
      S.CRITERIA.map(function (c) {
        var best = Math.max.apply(null, rs.map(function (r) { return r[c.k]; }));
        return "<tr class=\"crit\"><th>" + c.label + "</th>" + rs.map(function (r) { return '<td class="' + (r[c.k] === best ? "best" : "") + '">' + fmtScore(r, c.k) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
    show();
  }

  function show() { var s = $("sheet"); if (!s.open) s.showModal(); s.scrollTop = 0; }

  function toggleCmp(id) {
    var i = st.cmp.indexOf(id);
    if (i >= 0) st.cmp.splice(i, 1); else { if (st.cmp.length >= 3) st.cmp.shift(); st.cmp.push(id); }
    render();
    var s = $("sheet"); if (s.open) s.close();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cat],[data-crit],[data-band],[data-open],[data-cmp],[data-close]");
    if (!t) { if (e.target === $("sheet")) $("sheet").close(); return; }
    if (t.dataset.cat) { if (st.cat !== t.dataset.cat) { st.cat = t.dataset.cat; st.band = -1; st.cmp = []; render(); } }
    else if (t.dataset.crit) { st.crit = t.dataset.crit; render(); }
    else if (t.dataset.band != null) { st.band = +t.dataset.band; render(); }
    else if (t.dataset.open) openDetail(t.dataset.open);
    else if (t.dataset.cmp) toggleCmp(t.dataset.cmp);
    else if (t.hasAttribute("data-close")) $("sheet").close();
  });
  $("cmpOpen").addEventListener("click", openCompare);
  $("cmpClear").addEventListener("click", function () { st.cmp = []; render(); });

  render();
  window.__picks = { st: st, data: data, render: render, openDetail: openDetail, openCompare: openCompare, toggleCmp: toggleCmp };
})();
