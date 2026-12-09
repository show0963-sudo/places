/* 현의 메아리 — 1악장 「새벽 현의 숲」 스테이지 6개
   조각(seg)을 이어 붙여 지도를 만들어요. 문자열 배열: 위쪽 높이부터, 마지막 줄은 땅.
   땅 줄: '#' 땅, ' ' 구덩이, '^' 땅 + 가시.  위 칸: '#' 바위, '=' 한쪽 발판, '^' 가시,
   'g d a e' 메아리 발판(그 현을 켜면 3초 동안 단단해져요), 'C' 수정 벽(A 공명으로 깨요),
   'B' 룬 문(E 화살로 스위치 'S'를 맞히면 열려요), 'H' 울림문(3칸 높이, 정해진 순서로 현을 켜요),
   'P' 시작, 'X' 출구, 'K' 조율 등불(되살아나는 곳), 'R' 새 현, 'n' 울림 조각, '*' 잃어버린 악보, 'h' 체력, 'J' 공명 꽃(밟으면 높이 튀어 올라요),
   적: 's' 가시 이끼, 'w' 그림자 늑대, 'b' 소음 박쥐, 'o' 불협 정령, 't' 껍질 딱정벌레, 'Z' 보스 */
(function(root){
'use strict';
const ROWS = 16;
function Builder(){ this.cols = []; this.y = 12; this.gates = []; this.gq = []; }
Builder.prototype.up = function(n){ this.y -= n; return this; };
Builder.prototype.down = function(n){ this.y += n; return this; };
Builder.prototype.gate = function(seq){ this.gq.push(seq); return this; };
Builder.prototype.seg = function(rows){
  const g = rows[rows.length - 1], n = g.length, above = rows.slice(0, -1);
  for(let i = 0; i < n; i++){
    const c = Array(ROWS).fill(' '), gc = g[i];
    if(gc !== ' ') for(let r = this.y; r < ROWS; r++) c[r] = '#';
    if(gc === '^') c[this.y - 1] = '^';
    above.forEach((s, k) => { const h = above.length - k, ch = s[i] || ' '; if(ch !== ' ' && this.y - h >= 0) c[this.y - h] = ch; });
    if(c[this.y - 1] === 'H'){ const id = this.gates.length; this.gates.push({x:this.cols.length, y:this.y - 1, seq:this.gq.shift() || ['G', 'D', 'G']}); c[this.y - 2] = 'H'; c[this.y - 3] = 'H'; }
    this.cols.push(c);
  }
  return this;
};
Builder.prototype.done = function(){ const rows = []; for(let r = 0; r < ROWS; r++) rows.push(this.cols.map(c => c[r]).join('')); return {rows, gates:this.gates, w:this.cols.length, h:ROWS}; };

const STAGES = [];
// 1. 새벽 숲 — 활(G)과 도약(D)만
(function(){ const b = new Builder();
  b.seg(['                ', '   P   n  n  n  ', '################']);
  b.up(1).seg(['    n    ', '#########']);
  b.up(1).seg(['           ', '  n   s  n ', '###########']);
  b.seg(['  n  ', '#  ##']);
  b.seg(['   n n   ', '  K      ', '#########']);
  b.seg(['      ', '  nn  ', '#^^###']);
  b.seg(['       *   ', '     ====  ', '   n       ', '  ====     ', '           ', '#######  ##']);
  b.seg(['  n  s   n ', '###########']);
  b.up(2).seg(['  n   ', '######']);
  b.down(2).seg(['           ', ' n   b   n ', '###########']);
  b.gate(['G', 'D', 'G']).seg(['            ', '   H    n   ', '############']);
  b.seg(['   K  n  ', '#########']);
  b.seg(['    ggggg    ', '  n       n  ', '##         ##']);
  b.seg(['        *  ', '       ##  ', '  w   ###  ', '###########']);
  b.seg(['   n ', '#   #']);
  b.seg(['  n  s  n  ', '###^^######']);
  b.up(1).seg(['           ', '   b   n  n', '###########']);
  b.seg(['          *   ', '         ===  ', '      ===     ', '   ===        ', ' n            ', '##############']);
  b.down(1).seg(['  n  w   n  ', '############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'새벽 현의 숲', sub:'활을 긋고 뛰어올라요', sky:['#2D4A6B', '#9FB6C9', '#FFD3A8', '#FFB48A'], hill:['#F4C7A8', '#C99A9A', '#9A8FA6', '#3A3F58'], acc:'#FFB020', abil:['G', 'D'], par:110}));
})();
// 2. 이슬 협곡 — A(공명) 현을 되찾아요
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['   s   n  ', '##########']);
  b.seg(['    n     ', '  K   R   ', '##########']);
  b.seg(['  C   n  ', '  C      ', '  C      ', '#########']);
  b.seg(['  t   n  t ', '###########']);
  b.seg(['   aaaaaa   ', ' n        n ', '##        ##']);
  b.up(1).seg(['             ', '  n   o   n  ', '#############']);
  b.seg(['       CCC  ', '  ##   C*C  ', '  ##   ###  ', '  ## n      ', '############']);
  b.down(1).seg(['   K  n  ', '#########']);
  b.gate(['A', 'D', 'G', 'A']).seg(['           ', '  H   n    ', '###########']);
  b.seg(['  t   n  s  ', '############']);
  b.seg(['  n   ', '#^^^##']);
  b.seg(['    o       ', '            ', '  n   ===   ', '############']);
  b.seg(['        *  ', '      =====', '   ===     ', '  C        ', '  C   t    ', '###########']);
  b.seg(['   aaaa  aaaa   ', '  n           n ', '##            ##']);
  b.seg(['   K   n  ', '##########']);
  b.up(1).seg(['    w     ', '##########']);
  b.up(1).seg(['           ', '  n  b  n  ', '###########']);
  b.down(2).seg(['  C    *  ', '  C   ### ', '  C  n    ', '##########']);
  b.seg(['  t  n  o  n ', '#############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'이슬 협곡', sub:'A현의 공명으로 수정을 깨요', sky:['#3E6E8E', '#8FC7D8', '#CFEFE4', '#F3F7E8'], hill:['#BFE3DA', '#8EC2B8', '#5E8E8C', '#24414A'], acc:'#34C759', abil:['G', 'D', 'A'], relic:'A', par:150}));
})();
// 3. 바람 언덕 — 두 번 뛰기(D현 메아리)
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['    n   R    ', '   K         ', '#############']);
  b.seg(['   n   ', '   ##  ', '   ##  ', '   ##  ', '#######']);
  b.seg(['   n  n  ', '#      ##']);
  b.up(1).seg(['    b      ', '  n    n   ', '###########']);
  b.seg(['      *   ', '      ##  ', '          ', '          ', '   ##     ', '   ##  n  ', '##########']);
  b.seg(['    dddddd    ', '  n        n  ', '##          ##']);
  b.seg(['   K   n   ', '###########']);
  b.gate(['D', 'D', 'A', 'G']).seg(['            ', '   H   n    ', '############']);
  b.seg(['   w   n   b  ', '##############']);
  b.up(2).seg(['  n   ', '######']);
  b.up(1).seg(['   n  t  ', '#########']);
  b.seg(['  n   n ', '#     ##']);
  b.down(3).seg(['    o     ', '  n    n  ', '##########']);
  b.seg(['         *   ', '         #   ', '      ===    ', '             ', '   ===       ', '             ', '  n          ', '#############']);
  b.seg(['   K  n  ', '#########']);
  b.seg(['   ddd   ddd    ', '  n          n  ', '##   ^^^^^^   ##']);
  b.seg(['   s   w  n  ', '#############']);
  b.up(1).seg(['  CC   *  ', '  CC  ### ', '  CC n    ', '##########']);
  b.down(1).seg(['    b   n   ', '############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'바람 언덕', sub:'공중에서 한 번 더 뛰어요', sky:['#5A8FD0', '#9CC8F0', '#E8F3FF', '#FFF2D6'], hill:['#DCE8F7', '#A9C3E3', '#7E94BC', '#2F3B5C'], acc:'#FFD23F', abil:['G', 'D', 'A'], relic:'DJ', par:160}));
})();
// 4. 노을 폐허 — E(화살) 현을 되찾아요
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['      n    ', '   K    R  ', '###########']);
  b.seg(['         S   ', '             ', '             ', '  n      B   ', '         B   ', '  o      B   ', '#############']);
  b.seg(['    eeeeee    ', '  n        n  ', '##          ##']);
  b.seg(['   t   n   ', '###########']);
  b.up(1).seg(['   o     n  ', '############']);
  b.seg(['                ', '      S         ', '                ', '                ', '    ###    *    ', '  n     B  ===  ', '        B       ', '        B   n   ', '################']);
  b.down(1).seg(['   K  n  ', '#########']);
  b.gate(['E', 'A', 'D', 'G']).seg(['            ', '   H   n    ', '############']);
  b.seg(['   b    b    ', '  n  w    n  ', '#############']);
  b.seg(['   eee   eee   ', ' n           n ', '##  ^^^^^^^  ##']);
  b.seg(['  s   n  t  ', '############']);
  b.up(2).seg(['  *  ', '     ', '  n  ', '#####']);
  b.down(2).seg(['   K  n   ', '##########']);
  b.seg(['      *      ', '          S  ', '     ===     ', '             ', '  ===        ', '        BBB  ', '  n     B B  ', '#############']);
  b.seg(['   o   n   w  ', '##############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'노을 폐허', sub:'E현의 화살로 먼 스위치를 맞혀요', sky:['#3B2A5A', '#9E5A8A', '#FF9E6B', '#FFD08A'], hill:['#F6B49A', '#C9788A', '#7A4B72', '#2B1F3C'], acc:'#FF6B8B', abil:['G', 'D', 'A', 'E'], relic:'E', par:170}));
})();
// 5. 별빛 동굴 — 네 현 모두
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['   s  n  b  ', '############']);
  b.seg(['  C   n   ', '  C       ', '  C   K   ', '##########']);
  b.seg(['   gggg  dddd   ', '  n           n ', '##            ##']);
  b.seg(['   t  o   n  ', '#############']);
  b.up(1).seg(['         S  ', '            ', '            ', '  n    B    ', '       B    ', '  w    B  n ', '############']);
  b.down(1).seg(['   K   n  ', '##########']);
  b.gate(['G', 'D', 'A', 'E']).seg(['            ', '   H   n    ', '############']);
  b.seg(['     *      ', '    ===     ', '            ', '  CC        ', '  CC  aaaa  ', '  CC        ', '  n      n  ', '###     ###']);
  b.seg(['  b   t  n  o  ', '###############']);
  b.seg(['   eee  ddd  eee   ', ' n               n ', '##  ^^^^^^^^^^^  ##']);
  b.seg(['   K   n  ', '##########']);
  b.up(2).seg(['   *   ', '       ', '  ===  ', '       ', '    n  ', '#######']);
  b.seg(['  n   w   n  ', '#############']);
  b.seg(['          *    ', '          #    ', '       S       ', '               ', '    ===        ', '         BB    ', '  n      BB  n ', '###############']);
  b.down(2).seg(['   o  b  n  t  ', '###############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'별빛 동굴', sub:'네 현을 모두 써요', sky:['#0D1430', '#1E2558', '#3A3070', '#5A4A8A'], hill:['#4A4A8A', '#363870', '#242656', '#0E1028'], acc:'#2F9BFF', abil:['G', 'D', 'A', 'E'], cave:true, par:190}));
})();
// 6. 침묵의 거목 — 보스
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['          *   ', '         ===  ', '              ', '      ===     ', '   n   K   n  ', '##############']);
  b.seg(['        *   ', '       ===  ', '            ', '   ===      ', '  n      n  ', '############']);
  b.seg(['   h   n   ', '###########']);
  b.seg(['                              ', '                              ', '      *                       ', '     ===           ===        ', '                              ', '                              ', '  Z                           ', '##############################']);
  b.seg(['##', '##', '##', '##', '##', '##', '##', '##', '##']);
  STAGES.push(Object.assign(b.done(), {name:'침묵의 거목', sub:'숲의 소리를 삼킨 거목', sky:['#1B1F3A', '#3D3560', '#A26B8A', '#E0A08A'], hill:['#8A6A8A', '#5E4A70', '#3A2E52', '#14122A'], acc:'#FF5A5F', abil:['G', 'D', 'A', 'E'], boss:true, par:200}));
})();
// 7. 여운의 다리 — 보너스: 공명 꽃(J)을 밟으면 높이 튀어 올라요
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['   n   n   ', '  K   J    ', '###########']);
  b.seg(['  n   ', '      ', '######', '######', '######', '######', '######']);
  b.seg(['   n  s  n  ', '############']);
  b.seg(['      n     ', '            ', '   J     J  ', '###^^^^^^###']);
  b.up(2).seg(['  n  b  n ', '##########']);
  b.down(2).seg(['   K  n   ', '##########']);
  b.seg(['      *      ', '     ===     ', '             ', '             ', '             ', '             ', '  n  J    n  ', '#############']);
  b.seg(['   t   o  n  ', '#############']);
  b.gate(['D', 'E', 'A', 'G']).seg(['             ', '   H   n   J ', '#############']);
  b.seg(['  n  ', '     ', '#####', '#####', '#####', '#####', '#####', '#####', '#####']);
  b.up(7).seg(['                ', '  n  w    n   * ', '################']);
  b.down(7).seg(['   n   n   ', '  J  J  J  ', '###########']);
  b.seg(['   K  n   ', '##########']);
  b.seg(['    dddd    ', '  J      n  ', '##        ##']);
  b.seg(['   b   n   o  ', '##############']);
  b.seg(['        *  ', '       === ', '           ', '  C        ', '  C        ', '  C        ', '  C  J   n ', '###########']);
  b.seg(['  n  w   n  t ', '##############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'여운의 다리', sub:'공명 꽃을 밟고 높이 튀어 올라요', sky:['#3A2E6B', '#8E7BD8', '#FFC3D8', '#FFE7C2'], hill:['#F3C6E0', '#C3A3E0', '#8A77C2', '#2E2752'], acc:'#C86BFF', abil:['G', 'D', 'A', 'E'], bonus:true, par:170}));
})();
// 8. 오르간 숲 입구 — 보너스: 오르간 관(V)이 숨을 쉬면 바람 기둥이 위로 밀어 올려요
(function(){ const b = new Builder();
  b.seg(['        ', '  P  n  ', '########']);
  b.seg(['       *    ', '      ===   ', '            ', '            ', '            ', '     n      ', '            ', '  K  V   n  ', '############']);
  b.seg(['   n  s  n  ', '############']);
  b.seg(['  n   ', '    V ', '######']);
  b.up(8).seg(['   n   n  ', '##########']);
  b.seg(['  n  w  n   ', '############']);
  b.down(8).seg(['   K  n   ', '##########']);
  b.seg(['     n n    ', '            ', '    V       ', '#####      ']);
  b.seg(['   n  t  n  ', '############']);
  b.seg(['            *  ', '           === ', '               ', '               ', '               ', '               ', '               ', '               ', '  n   V   b  n ', '###############']);
  b.gate(['A', 'G', 'D', 'E']).seg(['             ', '   H   n   K ', '#############']);
  b.seg(['  n   ', '   V  ', '######']);
  b.up(8).seg(['                 ', '  n  o    n    * ', '#################']);
  b.down(8).seg(['   n   n   ', '  J  V  J  ', '###########']);
  b.seg(['  C  n  w  n   ', '  C            ', '  C            ', '  C   k     n  ', '###############']);
  b.seg(['    X   ', '########']);
  STAGES.push(Object.assign(b.done(), {name:'오르간 숲 입구', sub:'오르간 관이 숨 쉴 때 바람을 타요', sky:['#10333A', '#1F5E66', '#5FA8A0', '#F2D7A6'], hill:['#7FB8A8', '#4E8C82', '#2C5E5A', '#0F2A2E'], acc:'#E0A84A', abil:['G', 'D', 'A', 'E'], bonus:true, par:100}));
})();
// 3번째 악보: 보스 스테이지는 진입로에 1개뿐이라 숨은 곳 2개를 더 둬요
STAGES.forEach(s => { s.sheets = 0; for(const r of s.rows) for(const ch of r) if(ch === '*') s.sheets++; });
const api = {STAGES, ROWS};
if(typeof module !== 'undefined') module.exports = api; else root.SE_LEVELS = api;
})(typeof window !== 'undefined' ? window : globalThis);
